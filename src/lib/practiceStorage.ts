import type {
  QuestionAttemptDetail,
  QuestionStatus,
  QuizAttemptRecord,
  QuizSessionConfig,
  QuizUiTheme,
  UserAnswer,
} from "@/types/quiz";

const BOOKMARKS_STORAGE_KEY = "excell_practice_bookmarks_v1";
const MISTAKES_STORAGE_KEY = "excell_practice_mistakes_v1";
const STUDY_SYNC_USER_KEY = "excell_practice_study_sync_user_v1";
const STUDY_GUEST_DIRTY_KEY = "excell_practice_study_guest_dirty_v1";
const TOPIC_PROGRESS_STORAGE_KEY = "excell_practice_topic_progress_v1";
const ATTEMPT_HISTORY_STORAGE_KEY = "excell_practice_attempt_history_v1";
export const TOPIC_PROGRESS_EVENT = "excell-topic-progress-change";
export const IN_PROGRESS_EXAM_STORAGE_KEY = "excell_practice_in_progress_draft_v1";
export const IN_PROGRESS_EXAM_EVENT = "excell-practice-draft-change";
const MAX_STORED_TOPIC_SUMMARIES = 100;
export const EMPTY_ATTEMPT_TOPIC_SUMMARIES: AttemptTopicSummary[] = [];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function normalizeStudyIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

export function mergeUniqueStudyIds(
  primary: ReadonlyArray<string>,
  secondary: ReadonlyArray<string>
): string[] {
  return normalizeStudyIdList([...primary, ...secondary]);
}

export function haveSameStudyIds(
  a: ReadonlyArray<string>,
  b: ReadonlyArray<string>
): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

function readIdList(storageKey: string): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return normalizeStudyIdList(parsed);
  } catch {
    return [];
  }
}

function writeIdList(
  storageKey: string,
  ids: ReadonlyArray<string>,
  markDirty = true
): string[] {
  const normalized = normalizeStudyIdList(ids);
  if (!isBrowser()) return normalized;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalized));
    if (markDirty) {
      window.localStorage.setItem(STUDY_GUEST_DIRTY_KEY, "1");
    }
  } catch {
    // Ignore storage quota or private browsing restrictions gracefully.
  }
  return normalized;
}

export function markStudySyncedUser(userId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STUDY_SYNC_USER_KEY, userId);
    window.localStorage.removeItem(STUDY_GUEST_DIRTY_KEY);
  } catch {
    // Ignore storage quota or private browsing restrictions gracefully.
  }
}

export function shouldMergeGuestStudyState(userId: string): boolean {
  if (!isBrowser()) return false;
  try {
    const lastSyncedUser = window.localStorage.getItem(STUDY_SYNC_USER_KEY);
    const isGuestDirty =
      window.localStorage.getItem(STUDY_GUEST_DIRTY_KEY) === "1";
    return lastSyncedUser !== userId || isGuestDirty;
  } catch {
    return false;
  }
}

export function writeSyncedStudyCache(
  bookmarkedIds: ReadonlyArray<string>,
  mistakeIds: ReadonlyArray<string>,
  userId?: string
): { bookmarkedIds: string[]; mistakeIds: string[] } {
  const normalizedBookmarks = writeIdList(
    BOOKMARKS_STORAGE_KEY,
    bookmarkedIds,
    false
  );
  const normalizedMistakes = writeIdList(
    MISTAKES_STORAGE_KEY,
    mistakeIds,
    false
  );
  if (userId) {
    markStudySyncedUser(userId);
  }
  return {
    bookmarkedIds: normalizedBookmarks,
    mistakeIds: normalizedMistakes,
  };
}

export function readBookmarkedIds(): string[] {
  return readIdList(BOOKMARKS_STORAGE_KEY);
}

export function writeBookmarkedIds(ids: ReadonlyArray<string>): string[] {
  return writeIdList(BOOKMARKS_STORAGE_KEY, ids, true);
}

export function toggleBookmarkedId(questionId: string): string[] {
  const trimmed = questionId.trim();
  if (!trimmed) return readBookmarkedIds();

  const current = readBookmarkedIds();
  const exists = current.includes(trimmed);
  const next = exists
    ? current.filter((id) => id !== trimmed)
    : [trimmed, ...current];

  return writeBookmarkedIds(next);
}

export function readMistakeIds(): string[] {
  return readIdList(MISTAKES_STORAGE_KEY);
}

export function writeMistakeIds(ids: ReadonlyArray<string>): string[] {
  return writeIdList(MISTAKES_STORAGE_KEY, ids, true);
}

/**
 * Returns true when an attempted question has no authoritative grade/answer key yet.
 */
export function isDetailUngraded(
  detail: Pick<QuestionAttemptDetail, "isAttempted" | "isUngraded">
): boolean {
  return Boolean(detail.isAttempted && detail.isUngraded === true);
}

/**
 * Reconciles the persisted Mistake Notebook after an exam submission:
 * - Adds any question answered incorrectly (`isAttempted && !isCorrect && !isUngraded`)
 * - Removes any question subsequently answered correctly (`isAttempted && isCorrect`)
 * - Leaves unattempted and ungraded questions unchanged
 */
export function reconcileMistakesFromAttempt(
  details: ReadonlyArray<
    Pick<
      QuestionAttemptDetail,
      "questionId" | "isAttempted" | "isCorrect" | "isUngraded"
    >
  >
): string[] {
  const currentSet = new Set(readMistakeIds());

  for (const detail of details) {
    if (!detail.isAttempted || isDetailUngraded(detail)) continue;
    const qId = detail.questionId.trim();
    if (!qId) continue;

    if (detail.isCorrect) {
      currentSet.delete(qId);
    } else {
      currentSet.add(qId);
    }
  }

  return writeMistakeIds(Array.from(currentSet));
}

// ── Per-Attempt Topic Accuracy Summaries & Weakness Heatmap ──────────────────

export interface AttemptTopicStat {
  subject: string;
  topic: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
}

export interface AttemptTopicSummary {
  attemptId: string;
  timestamp: string;
  score: number;
  maxScore: number;
  accuracy: number;
  totalTimeSec: number;
  source: "local" | "supabase";
  topics: AttemptTopicStat[];
}

export type HeatmapBand = "strong" | "moderate" | "weak" | "unattempted";

export interface AggregatedTopicCell {
  subject: string;
  topic: string;
  questionCountInBank: number;
  totalSeen: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPct: number | null;
  band: HeatmapBand;
}

export interface TopicHeatmapOverview {
  totalAttempts: number;
  overallAccuracyPct: number;
  totalAttemptedQuestions: number;
  totalCorrectQuestions: number;
  strongestTopic: AggregatedTopicCell | null;
  weakestTopic: AggregatedTopicCell | null;
  cells: AggregatedTopicCell[];
}

export function buildAttemptTopicSummary(
  record: QuizAttemptRecord
): AttemptTopicSummary {
  const bucketMap = new Map<string, AttemptTopicStat>();

  for (const detail of record.details) {
    const subject = detail.subject?.trim() || "General";
    const topic = detail.topic?.trim() || "Core Concept";
    const key = `${subject}::${topic}`;

    const entry = bucketMap.get(key) ?? {
      subject,
      topic,
      totalQuestions: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
    };

    entry.totalQuestions += 1;
    if (detail.isAttempted && !isDetailUngraded(detail)) {
      entry.attemptedCount += 1;
      if (detail.isCorrect) {
        entry.correctCount += 1;
      } else {
        entry.incorrectCount += 1;
      }
    }

    bucketMap.set(key, entry);
  }

  return {
    attemptId: record.id,
    timestamp: record.timestamp,
    score: record.score,
    maxScore: record.maxScore,
    accuracy: record.accuracy,
    totalTimeSec: record.totalTimeSec,
    source: record.source === "supabase" ? "supabase" : "local",
    topics: Array.from(bucketMap.values()),
  };
}

function isValidAttemptTopicStat(raw: unknown): raw is AttemptTopicStat {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<AttemptTopicStat>;
  return (
    typeof candidate.subject === "string" &&
    typeof candidate.topic === "string" &&
    typeof candidate.totalQuestions === "number" &&
    typeof candidate.attemptedCount === "number" &&
    typeof candidate.correctCount === "number" &&
    typeof candidate.incorrectCount === "number"
  );
}

function isValidAttemptTopicSummary(raw: unknown): raw is AttemptTopicSummary {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<AttemptTopicSummary>;
  return (
    typeof candidate.attemptId === "string" &&
    typeof candidate.timestamp === "string" &&
    typeof candidate.score === "number" &&
    typeof candidate.maxScore === "number" &&
    typeof candidate.accuracy === "number" &&
    typeof candidate.totalTimeSec === "number" &&
    Array.isArray(candidate.topics) &&
    candidate.topics.every(isValidAttemptTopicStat)
  );
}

let cachedTopicProgressRaw: string | null | undefined = undefined;
let cachedAttemptHistoryFallbackRaw: string | null | undefined = undefined;
let cachedTopicSummaries: AttemptTopicSummary[] = EMPTY_ATTEMPT_TOPIC_SUMMARIES;

function parseAttemptRecordFallback(raw: string): AttemptTopicSummary[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_ATTEMPT_TOPIC_SUMMARIES;
    const summaries: AttemptTopicSummary[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const rec = item as Partial<QuizAttemptRecord>;
      if (
        typeof rec.id === "string" &&
        typeof rec.timestamp === "string" &&
        typeof rec.score === "number" &&
        typeof rec.maxScore === "number" &&
        typeof rec.accuracy === "number" &&
        typeof rec.totalTimeSec === "number" &&
        Array.isArray(rec.details) &&
        rec.config &&
        typeof rec.config === "object"
      ) {
        summaries.push(buildAttemptTopicSummary(rec as QuizAttemptRecord));
      }
    }
    return summaries.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch {
    return EMPTY_ATTEMPT_TOPIC_SUMMARIES;
  }
}

export function subscribeAttemptTopicSummaries(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === TOPIC_PROGRESS_STORAGE_KEY ||
      event.key === ATTEMPT_HISTORY_STORAGE_KEY
    ) {
      cachedTopicProgressRaw = undefined;
      cachedAttemptHistoryFallbackRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedTopicProgressRaw = undefined;
    cachedAttemptHistoryFallbackRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(TOPIC_PROGRESS_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(TOPIC_PROGRESS_EVENT, handleCustom);
  };
}

export function readAttemptTopicSummariesSnapshot(): AttemptTopicSummary[] {
  if (!isBrowser()) return EMPTY_ATTEMPT_TOPIC_SUMMARIES;
  try {
    const raw = window.localStorage.getItem(TOPIC_PROGRESS_STORAGE_KEY);
    const historyRaw = raw
      ? null
      : window.localStorage.getItem(ATTEMPT_HISTORY_STORAGE_KEY);

    if (
      raw === cachedTopicProgressRaw &&
      historyRaw === cachedAttemptHistoryFallbackRaw
    ) {
      return cachedTopicSummaries;
    }

    cachedTopicProgressRaw = raw;
    cachedAttemptHistoryFallbackRaw = historyRaw;

    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = parsed
          .filter(isValidAttemptTopicSummary)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
        cachedTopicSummaries =
          clean.length > 0 ? clean : EMPTY_ATTEMPT_TOPIC_SUMMARIES;
        return cachedTopicSummaries;
      }
    }

    if (historyRaw) {
      const fallback = parseAttemptRecordFallback(historyRaw);
      cachedTopicSummaries =
        fallback.length > 0 ? fallback : EMPTY_ATTEMPT_TOPIC_SUMMARIES;
      return cachedTopicSummaries;
    }

    cachedTopicSummaries = EMPTY_ATTEMPT_TOPIC_SUMMARIES;
    return EMPTY_ATTEMPT_TOPIC_SUMMARIES;
  } catch {
    cachedTopicProgressRaw = undefined;
    cachedAttemptHistoryFallbackRaw = undefined;
    cachedTopicSummaries = EMPTY_ATTEMPT_TOPIC_SUMMARIES;
    return EMPTY_ATTEMPT_TOPIC_SUMMARIES;
  }
}

export function readAttemptTopicSummaries(): AttemptTopicSummary[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(TOPIC_PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidAttemptTopicSummary)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  } catch {
    return [];
  }
}

export function writeAttemptTopicSummaries(
  summaries: ReadonlyArray<AttemptTopicSummary>
): AttemptTopicSummary[] {
  const deduped = new Map<string, AttemptTopicSummary>();
  for (const item of summaries) {
    if (item.attemptId && !deduped.has(item.attemptId)) {
      deduped.set(item.attemptId, item);
    }
  }
  const sorted = Array.from(deduped.values())
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, MAX_STORED_TOPIC_SUMMARIES);

  if (isBrowser()) {
    try {
      const serialized = JSON.stringify(sorted);
      window.localStorage.setItem(TOPIC_PROGRESS_STORAGE_KEY, serialized);
      cachedTopicProgressRaw = serialized;
      cachedAttemptHistoryFallbackRaw = null;
      cachedTopicSummaries = sorted;
      window.dispatchEvent(new Event(TOPIC_PROGRESS_EVENT));
    } catch {
      // Ignore storage quota or private browsing restrictions gracefully.
    }
  }
  return sorted;
}

export function recordAttemptTopicSummary(
  record: QuizAttemptRecord
): AttemptTopicSummary[] {
  const summary = buildAttemptTopicSummary(record);
  const existing = readAttemptTopicSummaries();
  return writeAttemptTopicSummaries([summary, ...existing]);
}

export function clearAttemptTopicSummaries(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(TOPIC_PROGRESS_STORAGE_KEY);
    cachedTopicProgressRaw = null;
    cachedAttemptHistoryFallbackRaw = undefined;
    cachedTopicSummaries = EMPTY_ATTEMPT_TOPIC_SUMMARIES;
    window.dispatchEvent(new Event(TOPIC_PROGRESS_EVENT));
  } catch {
    // Ignore storage errors safely.
  }
}

export function mergeAttemptTopicSummaries(
  localSummaries: ReadonlyArray<AttemptTopicSummary>,
  records: ReadonlyArray<QuizAttemptRecord>
): AttemptTopicSummary[] {
  const byId = new Map<string, AttemptTopicSummary>();

  for (const record of records) {
    byId.set(record.id, buildAttemptTopicSummary(record));
  }
  for (const summary of localSummaries) {
    if (!byId.has(summary.attemptId)) {
      byId.set(summary.attemptId, summary);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function classifyHeatmapBand(
  accuracyPct: number | null,
  attemptedCount: number
): HeatmapBand {
  if (attemptedCount === 0 || accuracyPct === null) return "unattempted";
  if (accuracyPct >= 75) return "strong";
  if (accuracyPct >= 50) return "moderate";
  return "weak";
}

export function aggregateTopicHeatmap(
  summaries: ReadonlyArray<AttemptTopicSummary>,
  canonicalCatalog: ReadonlyArray<{
    subject: string;
    topic: string;
    questionCount: number;
  }>
): TopicHeatmapOverview {
  const cellMap = new Map<string, AggregatedTopicCell>();

  for (const item of canonicalCatalog) {
    const key = `${item.subject}::${item.topic}`;
    cellMap.set(key, {
      subject: item.subject,
      topic: item.topic,
      questionCountInBank: item.questionCount,
      totalSeen: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      accuracyPct: null,
      band: "unattempted",
    });
  }

  let totalAttemptedQuestions = 0;
  let totalCorrectQuestions = 0;

  for (const summary of summaries) {
    for (const stat of summary.topics) {
      const key = `${stat.subject}::${stat.topic}`;
      const existing = cellMap.get(key) ?? {
        subject: stat.subject,
        topic: stat.topic,
        questionCountInBank: 0,
        totalSeen: 0,
        attemptedCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        accuracyPct: null,
        band: "unattempted",
      };

      existing.totalSeen += stat.totalQuestions;
      existing.attemptedCount += stat.attemptedCount;
      existing.correctCount += stat.correctCount;
      existing.incorrectCount += stat.incorrectCount;

      totalAttemptedQuestions += stat.attemptedCount;
      totalCorrectQuestions += stat.correctCount;

      cellMap.set(key, existing);
    }
  }

  const cells = Array.from(cellMap.values()).map((cell) => {
    const accuracyPct =
      cell.attemptedCount > 0
        ? Math.round((cell.correctCount / cell.attemptedCount) * 100)
        : null;
    return {
      ...cell,
      accuracyPct,
      band: classifyHeatmapBand(accuracyPct, cell.attemptedCount),
    };
  });

  const attemptedCells = cells.filter((c) => c.attemptedCount > 0 && c.accuracyPct !== null);

  const strongestTopic =
    attemptedCells.length > 0
      ? [...attemptedCells].sort((a, b) => {
          const accDiff = (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0);
          if (accDiff !== 0) return accDiff;
          const corrDiff = b.correctCount - a.correctCount;
          if (corrDiff !== 0) return corrDiff;
          return b.attemptedCount - a.attemptedCount;
        })[0]
      : null;

  const weakestTopic =
    attemptedCells.length > 0
      ? [...attemptedCells].sort((a, b) => {
          const accDiff = (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0);
          if (accDiff !== 0) return accDiff;
          const incDiff = b.incorrectCount - a.incorrectCount;
          if (incDiff !== 0) return incDiff;
          return b.attemptedCount - a.attemptedCount;
        })[0]
      : null;

  const overallAccuracyPct =
    totalAttemptedQuestions > 0
      ? Math.round((totalCorrectQuestions / totalAttemptedQuestions) * 100)
      : 0;

  return {
    totalAttempts: summaries.length,
    overallAccuracyPct,
    totalAttemptedQuestions,
    totalCorrectQuestions,
    strongestTopic,
    weakestTopic,
    cells,
  };
}

export interface InProgressExamDraft {
  version: 1;
  savedAt: string;
  attemptId: string | null;
  config: QuizSessionConfig;
  questionIds: string[];
  uiTheme: QuizUiTheme;
  currentIdx: number;
  answers: Record<string, UserAnswer>;
  natDraftMap: Record<string, string>;
  statusMap: Record<string, QuestionStatus>;
  timeSpentMap: Record<string, number>;
  elapsedSec: number;
  scratchpadNotes: string;
}

let cachedDraftRaw: string | null | undefined = undefined;
let cachedDraftValue: InProgressExamDraft | null = null;

function isValidInProgressDraft(raw: unknown): raw is InProgressExamDraft {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<InProgressExamDraft>;
  if (candidate.version !== 1) return false;
  if (!candidate.config || typeof candidate.config !== "object") return false;
  if (!Array.isArray(candidate.questionIds) || candidate.questionIds.length === 0) {
    return false;
  }
  if (
    typeof candidate.currentIdx !== "number" ||
    !Number.isFinite(candidate.currentIdx) ||
    candidate.currentIdx < 0
  ) {
    return false;
  }
  if (
    typeof candidate.elapsedSec !== "number" ||
    !Number.isFinite(candidate.elapsedSec) ||
    candidate.elapsedSec < 0
  ) {
    return false;
  }
  if (!candidate.answers || typeof candidate.answers !== "object") return false;
  if (!candidate.statusMap || typeof candidate.statusMap !== "object") return false;
  return true;
}

export function subscribeInProgressExamDraft(
  callback: () => void
): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === IN_PROGRESS_EXAM_STORAGE_KEY) {
      cachedDraftRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedDraftRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(IN_PROGRESS_EXAM_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(IN_PROGRESS_EXAM_EVENT, handleCustom);
  };
}

export function readInProgressExamDraft(): InProgressExamDraft | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(IN_PROGRESS_EXAM_STORAGE_KEY);
    if (raw === cachedDraftRaw) {
      return cachedDraftValue;
    }
    cachedDraftRaw = raw;
    if (!raw) {
      cachedDraftValue = null;
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidInProgressDraft(parsed)) {
      cachedDraftValue = null;
      return null;
    }
    cachedDraftValue = parsed;
    return parsed;
  } catch {
    cachedDraftRaw = undefined;
    cachedDraftValue = null;
    return null;
  }
}

export function writeInProgressExamDraft(draft: InProgressExamDraft): void {
  if (!isBrowser()) return;
  try {
    const serialized = JSON.stringify(draft);
    window.localStorage.setItem(IN_PROGRESS_EXAM_STORAGE_KEY, serialized);
    cachedDraftRaw = serialized;
    cachedDraftValue = draft;
    window.dispatchEvent(new Event(IN_PROGRESS_EXAM_EVENT));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function clearInProgressExamDraft(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(IN_PROGRESS_EXAM_STORAGE_KEY);
    cachedDraftRaw = null;
    cachedDraftValue = null;
    window.dispatchEvent(new Event(IN_PROGRESS_EXAM_EVENT));
  } catch {
    // Ignore storage removal errors.
  }
}

// ── Mistake Root-Cause Tagging ──────────────────────────────────────────────

export type MistakeRootCause =
  | "concept_gap"
  | "formula_forgot"
  | "silly_mistake"
  | "time_pressure";

export type MistakeCauseMap = Record<string, MistakeRootCause>;

export const MISTAKE_CAUSES_STORAGE_KEY = "excell_practice_mistake_causes_v1";
export const MISTAKE_CAUSES_EVENT = "excell-mistake-causes-change";
export const EMPTY_MISTAKE_CAUSES: MistakeCauseMap = {};

export const MISTAKE_CAUSE_OPTIONS: ReadonlyArray<{
  id: MistakeRootCause;
  label: string;
  barHex: string;
  pillClasses: string;
}> = [
  {
    id: "concept_gap",
    label: "Concept Gap",
    barHex: "#3b5f94",
    pillClasses: "border-[#3b5f94]/40 bg-[#e8edf5] text-[#2d4b78]",
  },
  {
    id: "formula_forgot",
    label: "Formula Forgot",
    barHex: "#9a6726",
    pillClasses: "border-amber-300 bg-amber-50 text-amber-900",
  },
  {
    id: "silly_mistake",
    label: "Silly Mistake",
    barHex: "#e11d48",
    pillClasses: "border-rose-300 bg-rose-50 text-rose-800",
  },
  {
    id: "time_pressure",
    label: "Time Pressure",
    barHex: "#2a7a78",
    pillClasses: "border-teal-300 bg-teal-50 text-teal-900",
  },
];

let cachedCausesRaw: string | null | undefined = undefined;
let cachedCausesVal: MistakeCauseMap = EMPTY_MISTAKE_CAUSES;

function isValidMistakeCause(val: unknown): val is MistakeRootCause {
  return (
    val === "concept_gap" ||
    val === "formula_forgot" ||
    val === "silly_mistake" ||
    val === "time_pressure"
  );
}

export function subscribeMistakeCauses(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MISTAKE_CAUSES_STORAGE_KEY) {
      cachedCausesRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedCausesRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(MISTAKE_CAUSES_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(MISTAKE_CAUSES_EVENT, handleCustom);
  };
}

export function readMistakeCauses(): MistakeCauseMap {
  if (!isBrowser()) return EMPTY_MISTAKE_CAUSES;
  try {
    const raw = window.localStorage.getItem(MISTAKE_CAUSES_STORAGE_KEY);
    if (raw === cachedCausesRaw) {
      return cachedCausesVal;
    }
    cachedCausesRaw = raw;
    if (!raw) {
      cachedCausesVal = EMPTY_MISTAKE_CAUSES;
      return EMPTY_MISTAKE_CAUSES;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      cachedCausesVal = EMPTY_MISTAKE_CAUSES;
      return EMPTY_MISTAKE_CAUSES;
    }
    const clean: MistakeCauseMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k.trim() && isValidMistakeCause(v)) {
        clean[k] = v;
      }
    }
    cachedCausesVal = clean;
    return clean;
  } catch {
    cachedCausesRaw = undefined;
    cachedCausesVal = EMPTY_MISTAKE_CAUSES;
    return EMPTY_MISTAKE_CAUSES;
  }
}

export function setQuestionMistakeCause(
  questionId: string,
  cause: MistakeRootCause | null
): MistakeCauseMap {
  const qId = questionId.trim();
  if (!qId) return readMistakeCauses();
  const current = { ...readMistakeCauses() };
  if (cause === null || current[qId] === cause) {
    delete current[qId];
  } else {
    current[qId] = cause;
  }
  if (!isBrowser()) return current;
  try {
    const serialized = JSON.stringify(current);
    window.localStorage.setItem(MISTAKE_CAUSES_STORAGE_KEY, serialized);
    window.localStorage.setItem(STUDY_GUEST_DIRTY_KEY, "1");
    cachedCausesRaw = serialized;
    cachedCausesVal = current;
    window.dispatchEvent(new Event(MISTAKE_CAUSES_EVENT));
  } catch {
    // Ignore storage quota errors gracefully.
  }
  return current;
}

export function aggregateMistakeCauses(
  causesMap: MistakeCauseMap,
  filterQuestionIds?: ReadonlyArray<string>
): Array<{
  id: MistakeRootCause;
  label: string;
  count: number;
  pct: number;
  barHex: string;
  pillClasses: string;
}> {
  const counts: Record<MistakeRootCause, number> = {
    concept_gap: 0,
    formula_forgot: 0,
    silly_mistake: 0,
    time_pressure: 0,
  };

  const entries = filterQuestionIds
    ? filterQuestionIds
        .map((id) => causesMap[id])
        .filter((c): c is MistakeRootCause => Boolean(c))
    : Object.values(causesMap);

  for (const cause of entries) {
    counts[cause] += 1;
  }

  const total = entries.length;
  return MISTAKE_CAUSE_OPTIONS.map((opt) => ({
    ...opt,
    count: counts[opt.id],
    pct: total > 0 ? Math.round((counts[opt.id] / total) * 100) : 0,
  }));
}
