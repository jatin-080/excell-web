import type { SupabaseClient } from "@supabase/supabase-js";
import importedQuestionsRaw from "@/data/importedQuestions.json";
import { mockQuestions } from "@/data/mockQuestions";
import {
  clearAttemptTopicSummaries,
  haveSameStudyIds,
  isDetailUngraded,
  markStudySyncedUser,
  mergeUniqueStudyIds,
  normalizeStudyIdList,
  readBookmarkedIds,
  readMistakeIds,
  recordAttemptTopicSummary,
  shouldMergeGuestStudyState,
  writeSyncedStudyCache,
} from "@/lib/practiceStorage";

export { isDetailUngraded };
import { getSupabaseClient, type Database } from "@/lib/supabase";
import type {
  Json,
  QuizAttemptAnswerRow,
  QuizAttemptRow,
  QuizQuestionCatalogRow,
  QuizTopicAnalyticsRow,
} from "@/lib/supabase/types";
import {
  OPTION_IDS,
  type CorrectAnswer,
  type OptionId,
  type PerformanceBand,
  type QuestionAttemptDetail,
  type QuestionStatus,
  type QuestionType,
  type QuizAnalyticsSummary,
  type QuizAttemptRecord,
  type QuizExamType,
  type QuizFilterOptions,
  type QuizLevel,
  type QuizLevelFilter,
  type QuizQuestion,
  type QuizSessionConfig,
  type QuizSubject,
  type QuizUiTheme,
  type SubjectPerformanceItem,
  type TopicPerformanceItem,
  type UserAnswer,
} from "@/types/quiz";

const ATTEMPT_HISTORY_STORAGE_KEY = "excell_practice_attempt_history_v1";
const ATTEMPT_META_STORAGE_KEY = "excell_practice_attempt_meta_v1";
const UI_THEME_STORAGE_KEY = "excell_practice_ui_theme_v1";
const MAX_STORED_ATTEMPTS = 50;

const CANONICAL_SUBJECTS: readonly QuizSubject[] = [
  "Basic Circuits",
  "Digital Logic & Systems",
  "Engineering Math",
  "C Programming",
];
const ALL_LEVEL_FILTERS: readonly QuizLevelFilter[] = [
  "All Levels",
  "Foundation",
  "Intermediate",
  "Advanced",
];
const VALID_LEVELS: readonly QuizLevel[] = [
  "Foundation",
  "Intermediate",
  "Advanced",
];
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface StoredAttemptMeta {
  config: QuizSessionConfig;
  timeSpentMap: Record<string, number>;
  statusMap: Record<string, QuestionStatus>;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isOptionId(value: unknown): value is OptionId {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

function isQuizSubject(value: unknown): value is QuizSubject {
  return (
    typeof value === "string" &&
    (CANONICAL_SUBJECTS as readonly string[]).includes(value)
  );
}

function isQuizLevel(value: unknown): value is QuizLevel {
  return (
    typeof value === "string" &&
    (VALID_LEVELS as readonly string[]).includes(value)
  );
}

function isQuestionType(value: unknown): value is QuestionType {
  return value === "MCQ" || value === "MSQ" || value === "NAT";
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

function normalizeOptionalText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseImportedQuestion(raw: unknown): QuizQuestion | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const id = normalizeOptionalText(candidate.id);
  const topic = normalizeOptionalText(candidate.topic);
  const examType = normalizeOptionalText(candidate.examType);
  const prompt = normalizeOptionalText(candidate.prompt);
  const hint = normalizeOptionalText(candidate.hint);
  const explanation = normalizeOptionalText(candidate.explanation);
  const marks = Number(candidate.marks);
  const negativeMarks = Number(candidate.negativeMarks ?? 0);

  if (
    !id ||
    !topic ||
    !examType ||
    !prompt ||
    !isQuizSubject(candidate.subject) ||
    !isQuizLevel(candidate.level) ||
    !isQuestionType(candidate.type) ||
    (marks !== 1 && marks !== 2) ||
    !Number.isFinite(negativeMarks) ||
    negativeMarks < 0
  ) {
    return null;
  }

  const imageUrl = normalizeOptionalText(candidate.imageUrl);
  const imageAlt = normalizeOptionalText(candidate.imageAlt);

  const base = {
    id,
    subject: candidate.subject,
    topic,
    level: candidate.level,
    examType: examType as QuizExamType,
    prompt,
    ...(hint ? { hint } : {}),
    marks,
    negativeMarks,
    ...(imageUrl ? { imageUrl } : {}),
    ...(imageAlt ? { imageAlt } : {}),
    ...(explanation ? { explanation } : {}),
  };

  if (candidate.type === "NAT") {
    const parsedCorrect =
      typeof candidate.correctAnswer === "number" &&
      Number.isFinite(candidate.correctAnswer)
        ? candidate.correctAnswer === 0
          ? 0
          : candidate.correctAnswer
        : undefined;
    return {
      ...base,
      type: "NAT",
      options: [],
      ...(parsedCorrect !== undefined ? { correctAnswer: parsedCorrect } : {}),
    };
  }

  if (
    !Array.isArray(candidate.options) ||
    candidate.options.length !== 4 ||
    candidate.options.some((opt) => typeof opt !== "string" || !opt.trim())
  ) {
    return null;
  }

  const tupleOptions: [string, string, string, string] = [
    String(candidate.options[0]),
    String(candidate.options[1]),
    String(candidate.options[2]),
    String(candidate.options[3]),
  ];

  if (candidate.type === "MCQ") {
    const correctAnswer = isOptionId(candidate.correctAnswer)
      ? candidate.correctAnswer
      : undefined;
    return {
      ...base,
      type: "MCQ",
      options: tupleOptions,
      ...(correctAnswer ? { correctAnswer } : {}),
    };
  }

  const correctAnswer = Array.isArray(candidate.correctAnswer)
    ? Array.from(new Set(candidate.correctAnswer.filter(isOptionId))).sort()
    : undefined;
  return {
    ...base,
    type: "MSQ",
    options: tupleOptions,
    ...(correctAnswer && correctAnswer.length > 0 ? { correctAnswer } : {}),
  };
}

function buildLocalQuestionBank(): QuizQuestion[] {
  const seenIds = new Set<string>();
  const combined: QuizQuestion[] = [];

  for (const q of mockQuestions) {
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      combined.push(q);
    }
  }

  const rawList: unknown[] = Array.isArray(importedQuestionsRaw)
    ? importedQuestionsRaw
    : [];
  for (const item of rawList) {
    const parsed = parseImportedQuestion(item);
    if (parsed && !seenIds.has(parsed.id)) {
      seenIds.add(parsed.id);
      combined.push(parsed);
    }
  }

  return combined;
}

const LOCAL_QUESTIONS: QuizQuestion[] = buildLocalQuestionBank();

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function readSavedUiTheme(): QuizUiTheme {
  if (!isBrowser()) return "excell";
  try {
    const raw = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return raw === "tcs" ? "tcs" : "excell";
  } catch {
    return "excell";
  }
}

export function saveUiTheme(theme: QuizUiTheme): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(UI_THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or private mode restrictions safely.
  }
}

export function parseNatInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return parsed === 0 ? 0 : parsed;
}

export function normalizeAnswerForQuestion(
  type: QuestionType,
  raw: unknown
): UserAnswer {
  if (raw === null || raw === undefined) return null;

  if (type === "MCQ") {
    return isOptionId(raw) ? raw : null;
  }

  if (type === "MSQ") {
    if (!Array.isArray(raw)) return null;
    const distinct = Array.from(new Set(raw.filter(isOptionId))).sort();
    return distinct.length > 0 ? distinct : null;
  }

  if (type === "NAT") {
    if (typeof raw === "number") {
      if (!Number.isFinite(raw)) return null;
      return raw === 0 ? 0 : raw;
    }
    if (typeof raw === "string") {
      return parseNatInput(raw);
    }
    return null;
  }

  return null;
}

function parseCorrectAnswerJson(
  type: QuestionType,
  raw: Json | null | undefined
): CorrectAnswer | undefined {
  if (raw === null || raw === undefined) return undefined;

  if (type === "MCQ") {
    return isOptionId(raw) ? raw : undefined;
  }

  if (type === "MSQ") {
    if (!Array.isArray(raw)) return undefined;
    const distinct = Array.from(new Set(raw.filter(isOptionId))).sort();
    return distinct.length > 0 ? distinct : undefined;
  }

  if (type === "NAT") {
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return raw === 0 ? 0 : raw;
    }
    if (typeof raw === "string") {
      const parsed = parseNatInput(raw);
      return parsed ?? undefined;
    }
    return undefined;
  }

  return undefined;
}

function inferQuestionTypeFromCorrectAnswer(
  raw: Json | null | undefined
): QuestionType {
  if (Array.isArray(raw)) return "MSQ";
  if (typeof raw === "number") return "NAT";
  if (typeof raw === "string" && isOptionId(raw)) return "MCQ";
  return "NAT";
}

function mapCatalogRowToQuestion(
  row: QuizQuestionCatalogRow
): QuizQuestion | null {
  if (
    !isQuizSubject(row.subject) ||
    !isQuizLevel(row.level) ||
    !isQuestionType(row.question_type)
  ) {
    return null;
  }

  const imageUrl = normalizeOptionalText(row.image_url);
  const imageAlt = normalizeOptionalText(row.image_alt);

  const base = {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    level: row.level,
    examType: row.exam_type as QuizExamType,
    prompt: row.prompt,
    marks: Number(row.marks),
    negativeMarks: Number(row.negative_marks),
    ...(imageUrl ? { imageUrl } : {}),
    ...(imageAlt ? { imageAlt } : {}),
  };

  if (row.question_type === "NAT") {
    return {
      ...base,
      type: "NAT",
      options: [],
    };
  }

  if (
    !Array.isArray(row.options) ||
    row.options.length !== 4 ||
    row.options.some((opt) => typeof opt !== "string")
  ) {
    return null;
  }

  const tupleOptions: [string, string, string, string] = [
    String(row.options[0]),
    String(row.options[1]),
    String(row.options[2]),
    String(row.options[3]),
  ];

  return {
    ...base,
    type: row.question_type,
    options: tupleOptions,
  };
}

async function getAuthenticatedContext(): Promise<{
  client: SupabaseClient<Database>;
  userId: string;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return null;
  }

  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user?.id) {
      return null;
    }
    return { client, userId: data.session.user.id };
  } catch {
    return null;
  }
}

export async function getQuizServiceMode(): Promise<"supabase" | "local"> {
  const auth = await getAuthenticatedContext();
  return auth ? "supabase" : "local";
}

function buildFilterOptionsFromQuestions(
  questions: ReadonlyArray<{
    subject: QuizSubject;
    examType: string;
  }>
): QuizFilterOptions {
  const questionCountBySubject: Record<string, number> = {};
  const examTypeSet = new Set<string>();

  for (const question of questions) {
    questionCountBySubject[question.subject] =
      (questionCountBySubject[question.subject] ?? 0) + 1;
    if (question.examType && question.examType !== "Custom Practice") {
      examTypeSet.add(question.examType);
    }
  }

  const subjects = CANONICAL_SUBJECTS.filter(
    (subj) => (questionCountBySubject[subj] ?? 0) > 0
  );
  const examTypes: QuizExamType[] = [
    ...(examTypeSet.size > 0
      ? Array.from(examTypeSet)
      : ["Engineering Mock"]),
    "Custom Practice",
  ];

  return {
    levels: [...ALL_LEVEL_FILTERS],
    examTypes,
    subjects: subjects.length > 0 ? subjects : [...CANONICAL_SUBJECTS],
    totalQuestions: questions.length,
    questionCountBySubject,
  };
}

export function shuffleQuestions<T>(items: ReadonlyArray<T>): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function getCanonicalTopicsBySubject(): Array<{
  subject: QuizSubject;
  topic: string;
  questionCount: number;
}> {
  const map = new Map<
    string,
    { subject: QuizSubject; topic: string; questionCount: number }
  >();

  for (const q of LOCAL_QUESTIONS) {
    const key = `${q.subject}::${q.topic}`;
    const existing = map.get(key);
    if (existing) {
      existing.questionCount += 1;
    } else {
      map.set(key, {
        subject: q.subject,
        topic: q.topic,
        questionCount: 1,
      });
    }
  }

  return Array.from(map.values());
}

function filterLocalQuestions(config: QuizSessionConfig): QuizQuestion[] {
  if (config.questionIds && config.questionIds.length > 0) {
    const idSet = new Set(config.questionIds);
    const byId = new Map<string, QuizQuestion>(
      LOCAL_QUESTIONS.map((q) => [q.id, q])
    );
    return config.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is QuizQuestion => Boolean(q && idSet.has(q.id)));
  }

  if (config.subjects.length === 0) {
    return [];
  }

  if (config.levels && config.levels.length === 0) {
    return [];
  }

  if (config.questionTypes && config.questionTypes.length === 0) {
    return [];
  }

  const normalizedTopics =
    config.topics && config.topics.length > 0
      ? config.topics.map((t) => t.trim().toLowerCase()).filter(Boolean)
      : null;

  return LOCAL_QUESTIONS.filter((question) => {
    if (config.levels && config.levels.length > 0) {
      if (!config.levels.includes(question.level)) return false;
    } else if (config.level !== "All Levels" && question.level !== config.level) {
      return false;
    }

    if (config.questionTypes && config.questionTypes.length > 0) {
      if (!config.questionTypes.includes(question.type)) return false;
    }

    if (normalizedTopics && normalizedTopics.length > 0) {
      const qTopic = question.topic.trim().toLowerCase();
      if (!normalizedTopics.includes(qTopic)) return false;
    }

    if (
      config.examType !== "Custom Practice" &&
      question.examType !== config.examType
    ) {
      return false;
    }

    return config.subjects.includes(question.subject);
  });
}

/**
 * Returns available filter facets and per-subject question counts.
 * Online + Authenticated: fetches from `quiz_question_catalog`.
 * Offline / Missing Env Vars / Guest: falls back to `LOCAL_QUESTIONS`.
 */
export async function getAvailableFilters(): Promise<QuizFilterOptions> {
  const auth = await getAuthenticatedContext();
  if (auth) {
    try {
      const { data, error } = await auth.client
        .from("quiz_question_catalog")
        .select("subject, exam_type");

      if (!error && Array.isArray(data) && data.length > 0) {
        const mapped = data
          .filter((row) => isQuizSubject(row.subject))
          .map((row) => ({
            subject: row.subject,
            examType: row.exam_type,
          }));
        if (mapped.length > 0) {
          return buildFilterOptionsFromQuestions(mapped);
        }
      }
    } catch {
      // Fall back cleanly to local question bank.
    }
  }

  return buildFilterOptionsFromQuestions(LOCAL_QUESTIONS);
}

/**
 * Fetches matching questions for a session configuration (or explicit question IDs).
 * Online + Authenticated: queries `quiz_question_catalog` (answer keys remain server-side).
 * Offline / Missing Env Vars / Guest: filters local 30-question `mockQuestions`.
 */
export async function fetchQuizQuestions(
  config: QuizSessionConfig
): Promise<QuizQuestion[]> {
  const auth = await getAuthenticatedContext();
  if (auth) {
    try {
      let query = auth.client.from("quiz_question_catalog").select("*");

      if (config.questionIds && config.questionIds.length > 0) {
        query = query.in("id", config.questionIds);
      } else {
        if (config.subjects.length === 0) {
          return [];
        }
        if (config.levels) {
          if (config.levels.length === 0) return [];
          query = query.in("level", config.levels);
        } else if (config.level !== "All Levels") {
          query = query.eq("level", config.level);
        }
        if (config.questionTypes) {
          if (config.questionTypes.length === 0) return [];
          query = query.in("question_type", config.questionTypes);
        }
        if (config.topics && config.topics.length > 0) {
          query = query.in("topic", config.topics);
        }
        if (config.examType !== "Custom Practice") {
          query = query.eq("exam_type", config.examType);
        }
        query = query.in("subject", config.subjects as QuizSubject[]);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        const mapped = data
          .map(mapCatalogRowToQuestion)
          .filter((q): q is QuizQuestion => Boolean(q));

        if (mapped.length > 0) {
          if (config.questionIds && config.questionIds.length > 0) {
            const byId = new Map(mapped.map((q) => [q.id, q]));
            return config.questionIds
              .map((id) => byId.get(id))
              .filter((q): q is QuizQuestion => Boolean(q));
          }

          return mapped;
        }

        // Fall back to the local bank if the remote catalog has not been seeded yet.
        const { count, error: countError } = await auth.client
          .from("quiz_question_catalog")
          .select("id", { count: "exact", head: true });
        if (!countError && !count) {
          return filterLocalQuestions(config);
        }

        return [];
      }
    } catch {
      // Fall back cleanly to local question bank.
    }
  }

  return filterLocalQuestions(config);
}

/**
 * Fetches questions by explicit IDs for past attempt review.
 * When Online + Authenticated and `attemptId` is a server UUID, hydrates
 * answer keys and explanations from `quiz_attempt_answers` alongside
 * prompts/options from `quiz_question_catalog` (or local fallback).
 */
export async function fetchQuestionsByIds(
  ids: string[],
  attemptId?: string
): Promise<QuizQuestion[]> {
  if (ids.length === 0) return [];

  const localById = new Map<string, QuizQuestion>(
    LOCAL_QUESTIONS.map((q) => [q.id, q])
  );

  const auth = await getAuthenticatedContext();
  if (auth) {
    try {
      const [catalogResult, answersResult] = await Promise.all([
        auth.client.from("quiz_question_catalog").select("*").in("id", ids),
        isUuid(attemptId)
          ? auth.client
              .from("quiz_attempt_answers")
              .select("*")
              .eq("attempt_id", attemptId)
          : Promise.resolve({
              data: null as QuizAttemptAnswerRow[] | null,
              error: null,
            }),
      ]);

      const catalogMap = new Map<string, QuizQuestion>();
      if (!catalogResult.error && Array.isArray(catalogResult.data)) {
        for (const row of catalogResult.data) {
          const mapped = mapCatalogRowToQuestion(row);
          if (mapped) catalogMap.set(mapped.id, mapped);
        }
      }

      const answerMap = new Map<string, QuizAttemptAnswerRow>();
      if (!answersResult.error && Array.isArray(answersResult.data)) {
        for (const row of answersResult.data) {
          answerMap.set(row.question_id, row);
        }
      }

      if (catalogMap.size > 0 || answerMap.size > 0) {
        const resolved: QuizQuestion[] = [];
        for (const id of ids) {
          const base = catalogMap.get(id) ?? localById.get(id);
          const ansRow = answerMap.get(id);

          if (base) {
            const parsedKey = ansRow
              ? parseCorrectAnswerJson(base.type, ansRow.correct_answer)
              : undefined;
            const explanation = ansRow?.explanation ?? base.explanation;
            if (base.type === "MCQ") {
              resolved.push({
                ...base,
                correctAnswer: isOptionId(parsedKey)
                  ? parsedKey
                  : base.correctAnswer,
                explanation,
              });
            } else if (base.type === "MSQ") {
              resolved.push({
                ...base,
                correctAnswer: Array.isArray(parsedKey)
                  ? parsedKey
                  : base.correctAnswer,
                explanation,
              });
            } else {
              resolved.push({
                ...base,
                correctAnswer:
                  typeof parsedKey === "number"
                    ? parsedKey
                    : base.correctAnswer,
                explanation,
              });
            }
          } else if (ansRow && isQuizSubject(ansRow.subject) && isQuizLevel(ansRow.level)) {
            const inferredType = inferQuestionTypeFromCorrectAnswer(
              ansRow.correct_answer
            );
            const parsedKey = parseCorrectAnswerJson(
              inferredType,
              ansRow.correct_answer
            );
            if (inferredType === "NAT") {
              resolved.push({
                id,
                subject: ansRow.subject,
                topic: ansRow.topic,
                level: ansRow.level,
                examType: "Engineering Mock",
                type: "NAT",
                prompt: `Archived question (${id})`,
                options: [],
                correctAnswer: typeof parsedKey === "number" ? parsedKey : undefined,
                explanation: ansRow.explanation ?? undefined,
                marks: Number(ansRow.max_marks),
                negativeMarks: 0,
              });
            } else {
              resolved.push({
                id,
                subject: ansRow.subject,
                topic: ansRow.topic,
                level: ansRow.level,
                examType: "Engineering Mock",
                type: inferredType,
                prompt: `Archived question (${id})`,
                options: ["Option A", "Option B", "Option C", "Option D"],
                correctAnswer:
                  inferredType === "MCQ"
                    ? isOptionId(parsedKey)
                      ? parsedKey
                      : undefined
                    : Array.isArray(parsedKey)
                    ? parsedKey
                    : undefined,
                explanation: ansRow.explanation ?? undefined,
                marks: Number(ansRow.max_marks),
                negativeMarks:
                  inferredType === "MCQ"
                    ? roundTwo(Number(ansRow.max_marks) * 0.25)
                    : 0,
              } as QuizQuestion);
            }
          }
        }
        if (resolved.length > 0) {
          return resolved;
        }
      }
    } catch {
      // Fall back cleanly to local bank.
    }
  }

  return ids
    .map((id) => localById.get(id))
    .filter((q): q is QuizQuestion => Boolean(q));
}

function readAttemptMetaMap(): Record<string, StoredAttemptMeta> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(ATTEMPT_META_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, StoredAttemptMeta>;
  } catch {
    return {};
  }
}

function writeAttemptMeta(attemptId: string, meta: StoredAttemptMeta): void {
  if (!isBrowser()) return;
  try {
    const current = readAttemptMetaMap();
    const next: Record<string, StoredAttemptMeta> = {
      [attemptId]: meta,
    };
    const entries = Object.entries(current).filter(([id]) => id !== attemptId);
    for (const [id, val] of entries.slice(0, MAX_STORED_ATTEMPTS - 1)) {
      next[id] = val;
    }
    window.localStorage.setItem(ATTEMPT_META_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota restrictions safely.
  }
}

function isValidAttemptRecord(candidate: unknown): candidate is QuizAttemptRecord {
  if (!candidate || typeof candidate !== "object") return false;
  const rec = candidate as Partial<QuizAttemptRecord>;
  return (
    typeof rec.id === "string" &&
    typeof rec.timestamp === "string" &&
    typeof rec.score === "number" &&
    typeof rec.maxScore === "number" &&
    typeof rec.accuracy === "number" &&
    typeof rec.totalTimeSec === "number" &&
    Array.isArray(rec.details) &&
    Boolean(rec.config && typeof rec.config === "object")
  );
}

function readLocalAttemptHistory(): QuizAttemptRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(ATTEMPT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidAttemptRecord)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  } catch {
    return [];
  }
}

function mapSupabaseAttemptToRecord(
  attempt: QuizAttemptRow,
  answerRows: QuizAttemptAnswerRow[],
  meta?: StoredAttemptMeta
): QuizAttemptRecord {
  const answerByQuestionId = new Map(
    answerRows.map((row) => [row.question_id, row])
  );
  const localById = new Map(LOCAL_QUESTIONS.map((q) => [q.id, q]));

  const details: QuestionAttemptDetail[] = attempt.question_ids.map((qId) => {
    const row = answerByQuestionId.get(qId);
    const localQ = localById.get(qId);
    const qType =
      localQ?.type ??
      inferQuestionTypeFromCorrectAnswer(row?.correct_answer);
    const selectedAnswer = normalizeAnswerForQuestion(
      qType,
      row?.selected_answer ?? null
    );
    const isAttempted = selectedAnswer !== null;
    const isUngraded = isAttempted && !row;
    const isCorrect = Boolean(row?.is_correct);
    const marksAwarded = roundTwo(Number(row?.score_awarded ?? 0));
    const maxMarks = roundTwo(Number(row?.max_marks ?? localQ?.marks ?? 0));
    const negativeMarksDeducted =
      marksAwarded < 0 ? roundTwo(Math.abs(marksAwarded)) : 0;
    const status = meta?.statusMap?.[qId];
    const isMarkedForReview =
      status === "marked_review" || status === "answered_marked";

    return {
      questionId: qId,
      selectedAnswer,
      isCorrect,
      isAttempted,
      ...(isUngraded ? { isUngraded: true } : {}),
      timeSpentSec: meta?.timeSpentMap?.[qId] ?? 0,
      isMarkedForReview,
      status,
      marksAwarded,
      maxMarks,
      negativeMarksDeducted,
      subject: row?.subject ?? localQ?.subject,
      topic: row?.topic ?? localQ?.topic,
      level: isQuizLevel(row?.level) ? row.level : localQ?.level,
      correctAnswer: parseCorrectAnswerJson(qType, row?.correct_answer),
      explanation: row?.explanation ?? undefined,
    };
  });

  const correctCount =
    attempt.correct_count ?? details.filter((d) => d.isCorrect).length;
  const incorrectCount =
    attempt.incorrect_count ??
    details.filter((d) => d.isAttempted && !d.isCorrect && !isDetailUngraded(d))
      .length;
  const attemptedCount = correctCount + incorrectCount;
  const accuracy =
    attemptedCount > 0 ? roundTwo((correctCount / attemptedCount) * 100) : 0;

  const inferredSubjects = Array.from(
    new Set(
      details
        .map((d) => d.subject)
        .filter((s): s is string => typeof s === "string" && s.length > 0)
    )
  );
  const inferredLevels = Array.from(
    new Set(
      details
        .map((d) => d.level)
        .filter((l): l is QuizLevel => isQuizLevel(l))
    )
  );

  const fallbackConfig: QuizSessionConfig = meta?.config ?? {
    level: inferredLevels.length === 1 ? inferredLevels[0] : "All Levels",
    examType: "Engineering Mock",
    subjects:
      inferredSubjects.length > 0 ? inferredSubjects : [...CANONICAL_SUBJECTS],
    mode: "exam",
    durationSec: Math.max(attempt.duration_seconds ?? 0, 45 * 60),
    questionIds: attempt.question_ids,
  };

  return {
    id: attempt.id,
    timestamp: attempt.submitted_at ?? attempt.started_at,
    config: fallbackConfig,
    score: roundTwo(Number(attempt.score ?? 0)),
    maxScore: roundTwo(Number(attempt.max_marks)),
    accuracy,
    totalTimeSec: Math.max(0, Number(attempt.duration_seconds ?? 0)),
    details,
    source: "supabase",
  };
}

/**
 * Loads saved mock/practice attempt history (newest first).
 * Online + Authenticated: fetches finalized attempts & answers from Supabase.
 * Offline / Missing Env Vars / Guest: reads from `localStorage`.
 */
export async function getAttemptHistory(): Promise<QuizAttemptRecord[]> {
  const localAttempts = readLocalAttemptHistory();
  const auth = await getAuthenticatedContext();
  if (auth) {
    try {
      const { data: attempts, error } = await auth.client
        .from("quiz_attempts")
        .select("*")
        .not("submitted_at", "is", null)
        .order("submitted_at", { ascending: false })
        .limit(MAX_STORED_ATTEMPTS);

      if (!error && Array.isArray(attempts)) {
        if (attempts.length === 0) {
          return localAttempts;
        }

        const attemptIds = attempts.map((a) => a.id);
        const { data: answers, error: answersError } = await auth.client
          .from("quiz_attempt_answers")
          .select("*")
          .in("attempt_id", attemptIds);

        if (!answersError && Array.isArray(answers)) {
          const answersByAttempt = new Map<string, QuizAttemptAnswerRow[]>();
          for (const row of answers) {
            const list = answersByAttempt.get(row.attempt_id) ?? [];
            list.push(row);
            answersByAttempt.set(row.attempt_id, list);
          }

          const metaMap = readAttemptMetaMap();
          const remoteRecords = attempts.map((attempt) =>
            mapSupabaseAttemptToRecord(
              attempt,
              answersByAttempt.get(attempt.id) ?? [],
              metaMap[attempt.id]
            )
          );
          const remoteIdSet = new Set(remoteRecords.map((rec) => rec.id));
          const merged = [
            ...remoteRecords,
            ...localAttempts.filter((rec) => !remoteIdSet.has(rec.id)),
          ].sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );

          return merged.slice(0, MAX_STORED_ATTEMPTS);
        }
      }
    } catch {
      // Fall back cleanly to local attempt history.
    }
  }

  return localAttempts;
}

/**
 * Persists a completed quiz attempt record to localStorage and returns updated history.
 */
export async function saveQuizAttempt(
  record: QuizAttemptRecord
): Promise<QuizAttemptRecord[]> {
  const existing = readLocalAttemptHistory();
  const deduped = existing.filter((item) => item.id !== record.id);
  const updated = [{ ...record, source: "local" as const }, ...deduped].slice(
    0,
    MAX_STORED_ATTEMPTS
  );

  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        ATTEMPT_HISTORY_STORAGE_KEY,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage quota errors gracefully.
    }
  }

  return updated;
}

/**
 * Clears locally cached attempt history.
 */
export async function clearAttemptHistory(): Promise<void> {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ATTEMPT_HISTORY_STORAGE_KEY);
    window.localStorage.removeItem(ATTEMPT_META_STORAGE_KEY);
    clearAttemptTopicSummaries();
  } catch {
    // Ignore errors safely.
  }
}

/**
 * Synchronizes `bookmarkedIds` and `mistakeIds` between `localStorage` and
 * `public.user_study_state`. On first sign-in (or after guest edits), local
 * items are unioned with cloud items so no guest progress is lost.
 */
export async function syncStudyState(): Promise<{
  bookmarkedIds: string[];
  mistakeIds: string[];
  mode: "supabase" | "local";
}> {
  const localBookmarks = readBookmarkedIds();
  const localMistakes = readMistakeIds();
  const auth = await getAuthenticatedContext();

  if (!auth) {
    return {
      bookmarkedIds: localBookmarks,
      mistakeIds: localMistakes,
      mode: "local",
    };
  }

  try {
    const { data, error } = await auth.client
      .from("user_study_state")
      .select("bookmarked_ids, mistake_ids")
      .eq("user_id", auth.userId)
      .maybeSingle();

    if (error) {
      return {
        bookmarkedIds: localBookmarks,
        mistakeIds: localMistakes,
        mode: "local",
      };
    }

    if (!data) {
      const { error: upsertError } = await auth.client
        .from("user_study_state")
        .upsert(
          {
            user_id: auth.userId,
            bookmarked_ids: localBookmarks,
            mistake_ids: localMistakes,
          },
          { onConflict: "user_id" }
        );

      if (!upsertError) {
        writeSyncedStudyCache(localBookmarks, localMistakes, auth.userId);
      }

      return {
        bookmarkedIds: localBookmarks,
        mistakeIds: localMistakes,
        mode: upsertError ? "local" : "supabase",
      };
    }

    const remoteBookmarks = normalizeStudyIdList(data.bookmarked_ids);
    const remoteMistakes = normalizeStudyIdList(data.mistake_ids);

    if (shouldMergeGuestStudyState(auth.userId)) {
      const mergedBookmarks = mergeUniqueStudyIds(localBookmarks, remoteBookmarks);
      const mergedMistakes = mergeUniqueStudyIds(localMistakes, remoteMistakes);

      const needsCloudWrite =
        !haveSameStudyIds(mergedBookmarks, remoteBookmarks) ||
        !haveSameStudyIds(mergedMistakes, remoteMistakes);

      if (needsCloudWrite) {
        const { error: upsertError } = await auth.client
          .from("user_study_state")
          .upsert(
            {
              user_id: auth.userId,
              bookmarked_ids: mergedBookmarks,
              mistake_ids: mergedMistakes,
            },
            { onConflict: "user_id" }
          );

        if (upsertError) {
          return {
            bookmarkedIds: mergedBookmarks,
            mistakeIds: mergedMistakes,
            mode: "local",
          };
        }
      }

      writeSyncedStudyCache(mergedBookmarks, mergedMistakes, auth.userId);
      return {
        bookmarkedIds: mergedBookmarks,
        mistakeIds: mergedMistakes,
        mode: "supabase",
      };
    }

    writeSyncedStudyCache(remoteBookmarks, remoteMistakes, auth.userId);
    return {
      bookmarkedIds: remoteBookmarks,
      mistakeIds: remoteMistakes,
      mode: "supabase",
    };
  } catch {
    return {
      bookmarkedIds: localBookmarks,
      mistakeIds: localMistakes,
      mode: "local",
    };
  }
}

async function persistStudyFieldToCloud(
  field: "bookmarked_ids" | "mistake_ids",
  ids: ReadonlyArray<string>
): Promise<void> {
  const auth = await getAuthenticatedContext();
  if (!auth) return;

  const normalized = normalizeStudyIdList(ids);

  try {
    const payload =
      field === "bookmarked_ids"
        ? { bookmarked_ids: normalized }
        : { mistake_ids: normalized };

    const { data: updatedRows, error: updateError } = await auth.client
      .from("user_study_state")
      .update(payload)
      .eq("user_id", auth.userId)
      .select("user_id");

    if (!updateError && Array.isArray(updatedRows) && updatedRows.length > 0) {
      markStudySyncedUser(auth.userId);
      return;
    }

    if (!updateError && (!updatedRows || updatedRows.length === 0)) {
      const { error: upsertError } = await auth.client
        .from("user_study_state")
        .upsert(
          {
            user_id: auth.userId,
            bookmarked_ids:
              field === "bookmarked_ids" ? normalized : readBookmarkedIds(),
            mistake_ids:
              field === "mistake_ids" ? normalized : readMistakeIds(),
          },
          { onConflict: "user_id" }
        );
      if (!upsertError) {
        markStudySyncedUser(auth.userId);
      }
    }
  } catch {
    // Keep guest dirty marker so the next online sync reconciles cleanly.
  }
}

export async function syncBookmarkedIdsToCloud(
  ids: ReadonlyArray<string>
): Promise<void> {
  await persistStudyFieldToCloud("bookmarked_ids", ids);
}

export async function syncMistakeIdsToCloud(
  ids: ReadonlyArray<string>
): Promise<void> {
  await persistStudyFieldToCloud("mistake_ids", ids);
}

/**
 * Starts a quiz attempt.
 * Online + Authenticated: creates a row in `quiz_attempts` so server timestamps
 * and max_marks are assigned immediately.
 * Offline / Missing Env Vars / Guest: generates a local attempt ID.
 */
export async function startQuizAttempt(
  questionIds: string[]
): Promise<{ attemptId: string; mode: "supabase" | "local" }> {
  const distinctIds = Array.from(new Set(questionIds)).slice(0, 100);
  const auth = await getAuthenticatedContext();

  if (auth && distinctIds.length > 0) {
    try {
      const { data, error } = await auth.client
        .from("quiz_attempts")
        .insert({ question_ids: distinctIds })
        .select()
        .single();

      if (!error && data?.id) {
        return { attemptId: data.id, mode: "supabase" };
      }
    } catch {
      // Fall back cleanly to local attempt ID.
    }
  }

  return { attemptId: `attempt-${Date.now()}`, mode: "local" };
}

function hydrateQuestionsWithLocalFallback(
  questions: QuizQuestion[]
): QuizQuestion[] {
  const localById = new Map(LOCAL_QUESTIONS.map((q) => [q.id, q]));
  return questions.map((q) => {
    if (q.correctAnswer !== undefined && q.explanation !== undefined) {
      return q;
    }
    const localMatch = localById.get(q.id);
    if (!localMatch) return q;
    const hint = q.hint ?? localMatch.hint;
    if (q.type === "MCQ" && localMatch.type === "MCQ") {
      return {
        ...q,
        ...(hint ? { hint } : {}),
        correctAnswer: q.correctAnswer ?? localMatch.correctAnswer,
        explanation: q.explanation ?? localMatch.explanation,
      };
    }
    if (q.type === "MSQ" && localMatch.type === "MSQ") {
      return {
        ...q,
        ...(hint ? { hint } : {}),
        correctAnswer: q.correctAnswer ?? localMatch.correctAnswer,
        explanation: q.explanation ?? localMatch.explanation,
      };
    }
    if (q.type === "NAT" && localMatch.type === "NAT") {
      return {
        ...q,
        ...(hint ? { hint } : {}),
        correctAnswer: q.correctAnswer ?? localMatch.correctAnswer,
        explanation: q.explanation ?? localMatch.explanation,
      };
    }
    return q;
  });
}

function hydrateQuestionsFromServerAnswers(
  questions: QuizQuestion[],
  answerRows: QuizAttemptAnswerRow[]
): QuizQuestion[] {
  const answerById = new Map(answerRows.map((row) => [row.question_id, row]));
  return questions.map((q) => {
    const ansRow = answerById.get(q.id);
    if (!ansRow) return q;
    const parsedKey = parseCorrectAnswerJson(q.type, ansRow.correct_answer);
    const explanation = ansRow.explanation ?? q.explanation;

    if (q.type === "MCQ") {
      return {
        ...q,
        correctAnswer: isOptionId(parsedKey) ? parsedKey : q.correctAnswer,
        explanation,
      };
    }
    if (q.type === "MSQ") {
      return {
        ...q,
        correctAnswer: Array.isArray(parsedKey) ? parsedKey : q.correctAnswer,
        explanation,
      };
    }
    return {
      ...q,
      correctAnswer:
        typeof parsedKey === "number" ? parsedKey : q.correctAnswer,
      explanation,
    };
  });
}

/**
 * Submits and grades a completed quiz attempt.
 * Online + Authenticated: ensures an attempt row in `quiz_attempts`, invokes
 * `supabase.rpc('submit_quiz_attempt', ...)`, and retrieves graded review rows
 * from `quiz_attempt_answers`.
 * Offline / Missing Env Vars / Guest (or on transient error): grades locally
 * against `mockQuestions` and persists to `localStorage`.
 */
export async function submitQuizAttempt(params: {
  attemptId?: string;
  config: QuizSessionConfig;
  questions: QuizQuestion[];
  answers: Record<string, UserAnswer>;
  timeSpentMap: Record<string, number>;
  statusMap: Record<string, QuestionStatus>;
  totalTimeSec: number;
}): Promise<{
  record: QuizAttemptRecord;
  reviewQuestions: QuizQuestion[];
  history: QuizAttemptRecord[];
  mode: "supabase" | "local";
}> {
  const auth = await getAuthenticatedContext();

  if (auth && params.questions.length > 0) {
    try {
      let attemptId = isUuid(params.attemptId) ? params.attemptId : null;

      if (!attemptId) {
        const distinctIds = Array.from(
          new Set(params.questions.map((q) => q.id))
        ).slice(0, 100);
        const { data: created, error: createError } = await auth.client
          .from("quiz_attempts")
          .insert({ question_ids: distinctIds })
          .select()
          .single();

        if (!createError && created?.id) {
          attemptId = created.id;
        }
      }

      if (attemptId) {
        const pAnswers: Record<string, Json> = {};
        for (const q of params.questions) {
          const normalized = normalizeAnswerForQuestion(
            q.type,
            params.answers[q.id] ?? null
          );
          if (normalized !== null) {
            pAnswers[q.id] = normalized;
          }
        }

        const { data: gradedAttempt, error: rpcError } = await auth.client.rpc(
          "submit_quiz_attempt",
          {
            p_attempt_id: attemptId,
            p_answers: pAnswers,
          }
        );

        if (!rpcError && gradedAttempt) {
          const { data: answerRows, error: answersError } = await auth.client
            .from("quiz_attempt_answers")
            .select("*")
            .eq("attempt_id", gradedAttempt.id);

          if (!answersError && Array.isArray(answerRows)) {
            const meta: StoredAttemptMeta = {
              config: params.config,
              timeSpentMap: params.timeSpentMap,
              statusMap: params.statusMap,
            };
            writeAttemptMeta(gradedAttempt.id, meta);

            const record = mapSupabaseAttemptToRecord(
              gradedAttempt,
              answerRows,
              meta
            );
            recordAttemptTopicSummary(record);
            const reviewQuestions = hydrateQuestionsFromServerAnswers(
              params.questions,
              answerRows
            );
            const history = await getAttemptHistory();

            return {
              record,
              reviewQuestions,
              history:
                history.length > 0
                  ? history
                  : [record],
              mode: "supabase",
            };
          }
        }
      }
    } catch {
      // Fall back cleanly to local grading & localStorage.
    }
  }

  const hydratedQuestions = hydrateQuestionsWithLocalFallback(params.questions);
  const localAttemptId =
    params.attemptId && !isUuid(params.attemptId)
      ? params.attemptId
      : `attempt-${Date.now()}`;

  const record = buildQuizAttemptRecord({
    id: localAttemptId,
    timestamp: new Date().toISOString(),
    config: params.config,
    questions: hydratedQuestions,
    answers: params.answers,
    timeSpentMap: params.timeSpentMap,
    statusMap: params.statusMap,
    totalTimeSec: params.totalTimeSec,
  });

  const history = await saveQuizAttempt(record);
  recordAttemptTopicSummary(record);
  return {
    record,
    reviewQuestions: hydratedQuestions,
    history,
    mode: "local",
  };
}

/**
 * Queries personal topic analytics from `quiz_topic_analytics` when Online + Authenticated.
 * Returns empty array in offline/guest mode.
 */
export async function fetchServerTopicAnalytics(): Promise<
  QuizTopicAnalyticsRow[]
> {
  const auth = await getAuthenticatedContext();
  if (!auth) return [];

  try {
    const { data, error } = await auth.client
      .from("quiz_topic_analytics")
      .select("*");
    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

export function hasAnswerValue(
  question: QuizQuestion,
  selectedAnswer: UserAnswer
): boolean {
  return normalizeAnswerForQuestion(question.type, selectedAnswer) !== null;
}

function getOptionText(question: QuizQuestion, optionId: OptionId): string | null {
  const idx = OPTION_IDS.indexOf(optionId);
  if (idx < 0 || idx >= question.options.length) return null;
  return question.options[idx] ?? null;
}

export function formatCorrectAnswerDisplay(question: QuizQuestion): string {
  if (question.correctAnswer === undefined) {
    return "Submitted on server";
  }

  if (typeof question.correctAnswer === "number") {
    return String(question.correctAnswer);
  }

  if (Array.isArray(question.correctAnswer)) {
    return question.correctAnswer
      .map((id) => {
        const text = getOptionText(question, id);
        return text ? `${id} (${text})` : id;
      })
      .join(", ");
  }

  const singleId = question.correctAnswer;
  const text = getOptionText(question, singleId);
  return text ? `${singleId} (${text})` : singleId;
}

export function formatUserAnswerDisplay(
  question: QuizQuestion,
  selectedAnswer: UserAnswer
): string {
  const normalized = normalizeAnswerForQuestion(question.type, selectedAnswer);
  if (normalized === null) {
    return "Not Attempted";
  }

  if (typeof normalized === "number") {
    return String(normalized);
  }

  if (Array.isArray(normalized)) {
    return normalized
      .map((id) => {
        const text = getOptionText(question, id);
        return text ? `${id} (${text})` : id;
      })
      .join(", ");
  }

  const text = getOptionText(question, normalized);
  return text ? `${normalized} (${text})` : normalized;
}

function hasQuestionAnswerKey(question: QuizQuestion): boolean {
  if (question.type === "MCQ") {
    return isOptionId(question.correctAnswer);
  }
  if (question.type === "MSQ") {
    return (
      Array.isArray(question.correctAnswer) &&
      question.correctAnswer.some(isOptionId)
    );
  }
  return (
    typeof question.correctAnswer === "number" &&
    Number.isFinite(question.correctAnswer)
  );
}

export function scoreQuestionAttempt(
  question: QuizQuestion,
  selectedAnswer: UserAnswer,
  timeSpentSec: number,
  status?: QuestionStatus
): QuestionAttemptDetail {
  const normalizedSelected = normalizeAnswerForQuestion(
    question.type,
    selectedAnswer
  );
  const isAttempted = normalizedSelected !== null;
  const isMarkedForReview =
    status === "marked_review" || status === "answered_marked";

  if (!isAttempted) {
    return {
      questionId: question.id,
      selectedAnswer: null,
      isCorrect: false,
      isAttempted: false,
      isMarkedForReview,
      status,
      marksAwarded: 0,
      maxMarks: question.marks,
      negativeMarksDeducted: 0,
      timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
      subject: question.subject,
      topic: question.topic,
      level: question.level,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
    };
  }

  // If the question was answered but no answer key is available locally,
  // preserve the user's response in an ungraded state with zero negative penalty.
  if (!hasQuestionAnswerKey(question)) {
    return {
      questionId: question.id,
      selectedAnswer: Array.isArray(normalizedSelected)
        ? [...normalizedSelected].sort()
        : normalizedSelected,
      isCorrect: false,
      isAttempted: true,
      isUngraded: true,
      isMarkedForReview,
      status,
      marksAwarded: 0,
      maxMarks: question.marks,
      negativeMarksDeducted: 0,
      timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
      subject: question.subject,
      topic: question.topic,
      level: question.level,
      correctAnswer: undefined,
      explanation: question.explanation,
    };
  }

  let isCorrect = false;

  if (question.type === "MCQ") {
    isCorrect =
      typeof normalizedSelected === "string" &&
      typeof question.correctAnswer === "string" &&
      normalizedSelected === question.correctAnswer;
  } else if (question.type === "MSQ") {
    if (
      Array.isArray(normalizedSelected) &&
      Array.isArray(question.correctAnswer)
    ) {
      const normalizedUser = Array.from(new Set(normalizedSelected)).sort();
      const normalizedExpected = Array.from(
        new Set(question.correctAnswer)
      ).sort();
      isCorrect =
        normalizedUser.length === normalizedExpected.length &&
        normalizedUser.every((val, idx) => val === normalizedExpected[idx]);
    }
  } else if (question.type === "NAT") {
    if (
      typeof normalizedSelected === "number" &&
      typeof question.correctAnswer === "number"
    ) {
      isCorrect = normalizedSelected === question.correctAnswer;
    }
  }

  // Exact marking scheme aligned with 001_quiz_schema.sql:
  // Wrong MCQ = -negativeMarks (25% of marks in starter bank);
  // Wrong MSQ / NAT = 0; no partial credit.
  const wrongPenalty =
    question.type === "MCQ" ? Math.abs(question.negativeMarks) : 0;
  const marksAwarded = isCorrect ? question.marks : -wrongPenalty;
  const negativeMarksDeducted = isCorrect ? 0 : wrongPenalty;

  return {
    questionId: question.id,
    selectedAnswer: Array.isArray(normalizedSelected)
      ? [...normalizedSelected].sort()
      : normalizedSelected,
    isCorrect,
    isAttempted: true,
    isMarkedForReview,
    status,
    marksAwarded: roundTwo(marksAwarded),
    maxMarks: question.marks,
    negativeMarksDeducted: roundTwo(negativeMarksDeducted),
    timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
    subject: question.subject,
    topic: question.topic,
    level: question.level,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
  };
}

export function buildQuizAttemptRecord(params: {
  id: string;
  timestamp: string;
  config: QuizSessionConfig;
  questions: QuizQuestion[];
  answers: Record<string, UserAnswer>;
  timeSpentMap: Record<string, number>;
  statusMap: Record<string, QuestionStatus>;
  totalTimeSec: number;
}): QuizAttemptRecord {
  const details: QuestionAttemptDetail[] = params.questions.map((question) =>
    scoreQuestionAttempt(
      question,
      params.answers[question.id] ?? null,
      params.timeSpentMap[question.id] ?? 0,
      params.statusMap[question.id] ?? "not_visited"
    )
  );

  const score = roundTwo(
    details.reduce((sum, item) => sum + item.marksAwarded, 0)
  );
  const maxScore = roundTwo(
    details.reduce((sum, item) => sum + item.maxMarks, 0)
  );
  const gradedAttemptedCount = details.filter(
    (d) => d.isAttempted && !isDetailUngraded(d)
  ).length;
  const correctCount = details.filter((d) => d.isCorrect).length;
  const accuracy =
    gradedAttemptedCount > 0
      ? roundTwo((correctCount / gradedAttemptedCount) * 100)
      : 0;

  return {
    id: params.id,
    timestamp: params.timestamp,
    config: params.config,
    score,
    maxScore,
    accuracy,
    totalTimeSec: Math.max(0, Math.round(params.totalTimeSec)),
    details,
    source: "local",
  };
}

function classifyBand(
  accuracyPct: number,
  attemptedCount: number
): PerformanceBand {
  if (attemptedCount === 0) return "Needs Revision";
  if (accuracyPct >= 75) return "Strong";
  if (accuracyPct >= 45) return "Moderate";
  return "Needs Revision";
}

export function computeQuizAnalytics(
  record: QuizAttemptRecord,
  questions: QuizQuestion[]
): QuizAnalyticsSummary {
  const questionById = new Map(questions.map((q) => [q.id, q]));

  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let ungradedCount = 0;
  let markedForReviewCount = 0;
  let marksGained = 0;
  let negativeMarksLost = 0;
  let timeOnCorrectSec = 0;
  let timeOnIncorrectSec = 0;
  let timeOnUnattemptedSec = 0;

  interface BucketAccumulator {
    subject: string;
    totalQuestions: number;
    attemptedCount: number;
    correctCount: number;
    incorrectCount: number;
    unattemptedCount: number;
    score: number;
    maxScore: number;
    timeSpentSec: number;
  }

  const subjectMap = new Map<string, BucketAccumulator>();
  const topicMap = new Map<string, BucketAccumulator & { topic: string }>();

  for (const detail of record.details) {
    const q = questionById.get(detail.questionId);
    const subject = q?.subject ?? detail.subject ?? "General";
    const topic = q?.topic ?? detail.topic ?? "Core Concept";
    const ungraded = isDetailUngraded(detail);

    if (detail.isMarkedForReview) {
      markedForReviewCount += 1;
    }

    if (!detail.isAttempted) {
      unattemptedCount += 1;
      timeOnUnattemptedSec += detail.timeSpentSec;
    } else if (ungraded) {
      ungradedCount += 1;
    } else if (detail.isCorrect) {
      correctCount += 1;
      marksGained += detail.marksAwarded;
      timeOnCorrectSec += detail.timeSpentSec;
    } else {
      incorrectCount += 1;
      negativeMarksLost += detail.negativeMarksDeducted;
      timeOnIncorrectSec += detail.timeSpentSec;
    }

    const subjEntry = subjectMap.get(subject) ?? {
      subject,
      totalQuestions: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unattemptedCount: 0,
      score: 0,
      maxScore: 0,
      timeSpentSec: 0,
    };
    subjEntry.totalQuestions += 1;
    if (detail.isAttempted && !ungraded) subjEntry.attemptedCount += 1;
    if (detail.isCorrect) subjEntry.correctCount += 1;
    else if (detail.isAttempted && !ungraded) subjEntry.incorrectCount += 1;
    else if (!detail.isAttempted) subjEntry.unattemptedCount += 1;
    subjEntry.score += detail.marksAwarded;
    subjEntry.maxScore += detail.maxMarks;
    subjEntry.timeSpentSec += detail.timeSpentSec;
    subjectMap.set(subject, subjEntry);

    const topicKey = `${subject}::${topic}`;
    const topicEntry = topicMap.get(topicKey) ?? {
      topic,
      subject,
      totalQuestions: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unattemptedCount: 0,
      score: 0,
      maxScore: 0,
      timeSpentSec: 0,
    };
    topicEntry.totalQuestions += 1;
    if (detail.isAttempted && !ungraded) topicEntry.attemptedCount += 1;
    if (detail.isCorrect) topicEntry.correctCount += 1;
    else if (detail.isAttempted && !ungraded) topicEntry.incorrectCount += 1;
    else if (!detail.isAttempted) topicEntry.unattemptedCount += 1;
    topicEntry.score += detail.marksAwarded;
    topicEntry.maxScore += detail.maxMarks;
    topicEntry.timeSpentSec += detail.timeSpentSec;
    topicMap.set(topicKey, topicEntry);
  }

  const totalQuestions = record.details.length;
  const percentage =
    record.maxScore > 0 ? roundTwo((record.score / record.maxScore) * 100) : 0;
  const avgTimePerQuestionSec =
    totalQuestions > 0 ? roundTwo(record.totalTimeSec / totalQuestions) : 0;

  const subjectBreakdown: SubjectPerformanceItem[] = Array.from(
    subjectMap.values()
  ).map((item) => {
    const accuracyPct =
      item.attemptedCount > 0
        ? roundTwo((item.correctCount / item.attemptedCount) * 100)
        : 0;
    const scorePct =
      item.maxScore > 0
        ? Math.max(0, roundTwo((item.score / item.maxScore) * 100))
        : 0;
    return {
      ...item,
      score: roundTwo(item.score),
      maxScore: roundTwo(item.maxScore),
      accuracyPct,
      scorePct,
      band: classifyBand(accuracyPct, item.attemptedCount),
    };
  });

  const topicBreakdown: TopicPerformanceItem[] = Array.from(
    topicMap.values()
  ).map((item) => {
    const accuracyPct =
      item.attemptedCount > 0
        ? roundTwo((item.correctCount / item.attemptedCount) * 100)
        : 0;
    const scorePct =
      item.maxScore > 0
        ? Math.max(0, roundTwo((item.score / item.maxScore) * 100))
        : 0;
    return {
      ...item,
      score: roundTwo(item.score),
      maxScore: roundTwo(item.maxScore),
      accuracyPct,
      scorePct,
      band: classifyBand(accuracyPct, item.attemptedCount),
    };
  });

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unattemptedCount,
    ungradedCount,
    markedForReviewCount,
    score: roundTwo(record.score),
    maxScore: roundTwo(record.maxScore),
    percentage,
    accuracy: roundTwo(record.accuracy),
    totalTimeSec: record.totalTimeSec,
    avgTimePerQuestionSec,
    marksGained: roundTwo(marksGained),
    negativeMarksLost: roundTwo(negativeMarksLost),
    timeOnCorrectSec,
    timeOnIncorrectSec,
    timeOnUnattemptedSec,
    subjectBreakdown,
    topicBreakdown,
  };
}
