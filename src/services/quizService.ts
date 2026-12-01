import { MOCK_QUESTIONS } from "@/data/mockQuestions";
import type {
  NatAnswerSpec,
  PerformanceBand,
  QuestionAttemptDetail,
  QuestionStatus,
  QuizAnalyticsSummary,
  QuizAttemptRecord,
  QuizExamType,
  QuizFilterOptions,
  QuizLevel,
  QuizQuestion,
  QuizSessionConfig,
  QuizUiTheme,
  SubjectPerformanceItem,
  TopicPerformanceItem,
  UserAnswer,
} from "@/types/quiz";

const ATTEMPT_HISTORY_STORAGE_KEY = "excell_practice_attempt_history_v1";
const UI_THEME_STORAGE_KEY = "excell_practice_ui_theme_v1";
const MAX_STORED_ATTEMPTS = 50;

const ALL_LEVELS: QuizLevel[] = ["Foundation", "Intermediate", "Advanced"];
const ALL_EXAM_TYPES: QuizExamType[] = [
  "Quiz 1",
  "Quiz 2",
  "End Term",
  "Custom Practice",
];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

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

/**
 * Returns available filter facets and per-subject question counts.
 * TODO: Replace with Supabase query (e.g. aggregate query on `quiz_questions` table).
 */
export async function getAvailableFilters(): Promise<QuizFilterOptions> {
  // TODO: Replace with Supabase query fetching distinct subjects, levels, and exam types.
  const questionCountBySubject: Record<string, number> = {};
  for (const question of MOCK_QUESTIONS) {
    questionCountBySubject[question.subject] =
      (questionCountBySubject[question.subject] ?? 0) + 1;
  }

  return {
    levels: ALL_LEVELS,
    examTypes: ALL_EXAM_TYPES,
    subjects: Object.keys(questionCountBySubject),
    totalQuestions: MOCK_QUESTIONS.length,
    questionCountBySubject,
  };
}

/**
 * Fetches matching questions for a session configuration (or explicit question IDs).
 * TODO: Replace with Supabase query filtering `quiz_questions` by level, exam_type, and subject.
 */
export async function fetchQuizQuestions(
  config: QuizSessionConfig
): Promise<QuizQuestion[]> {
  // TODO: Replace with Supabase query:
  // const supabase = createBrowserSupabaseClient();
  // Build filter query on `quiz_questions` with `.eq('level', config.level)`, `.in('subject', config.subjects)`, etc.

  if (config.questionIds && config.questionIds.length > 0) {
    const idSet = new Set(config.questionIds);
    const byId = new Map(MOCK_QUESTIONS.map((q) => [q.id, q]));
    return config.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is QuizQuestion => Boolean(q && idSet.has(q.id)));
  }

  return MOCK_QUESTIONS.filter((question) => {
    if (question.level !== config.level) {
      return false;
    }

    if (
      config.examType !== "Custom Practice" &&
      question.examType !== config.examType
    ) {
      return false;
    }

    if (
      config.subjects.length > 0 &&
      !config.subjects.includes(question.subject)
    ) {
      return false;
    }

    return true;
  });
}

/**
 * Fetches questions by explicit IDs for past attempt review.
 * TODO: Replace with Supabase query (`in('id', ids)`).
 */
export async function fetchQuestionsByIds(
  ids: string[]
): Promise<QuizQuestion[]> {
  // TODO: Replace with Supabase query on `quiz_questions` filtered by `id`.
  const map = new Map(MOCK_QUESTIONS.map((q) => [q.id, q]));
  return ids
    .map((id) => map.get(id))
    .filter((q): q is QuizQuestion => Boolean(q));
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

/**
 * Loads saved mock/practice attempt history from localStorage (newest first).
 * TODO: Replace with Supabase query selecting from `quiz_attempts` for the signed-in user.
 */
export async function getAttemptHistory(): Promise<QuizAttemptRecord[]> {
  // TODO: Replace with Supabase query:
  // supabase.from('quiz_attempts').select('*').order('created_at', { ascending: false })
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

/**
 * Persists a completed quiz attempt record to localStorage and returns updated history.
 * TODO: Replace with Supabase query inserting into `quiz_attempts` (and `quiz_attempt_details`).
 */
export async function saveQuizAttempt(
  record: QuizAttemptRecord
): Promise<QuizAttemptRecord[]> {
  // TODO: Replace with Supabase query:
  // await supabase.from('quiz_attempts').insert(...)
  const existing = await getAttemptHistory();
  const deduped = existing.filter((item) => item.id !== record.id);
  const updated = [record, ...deduped].slice(0, MAX_STORED_ATTEMPTS);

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
 * TODO: Replace with Supabase mutation if user-requested deletion is supported.
 */
export async function clearAttemptHistory(): Promise<void> {
  // TODO: Replace with Supabase delete mutation if needed.
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ATTEMPT_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore errors safely.
  }
}

export function hasAnswerValue(
  question: QuizQuestion,
  selectedAnswer: UserAnswer
): boolean {
  if (selectedAnswer === null || selectedAnswer === undefined) return false;
  if (question.type === "MSQ") {
    return Array.isArray(selectedAnswer) && selectedAnswer.length > 0;
  }
  if (question.type === "NAT") {
    return typeof selectedAnswer === "string" && selectedAnswer.trim().length > 0;
  }
  return typeof selectedAnswer === "string" && selectedAnswer.length > 0;
}

export function isNatCorrectAnswer(
  answer: QuizQuestion["correctAnswer"]
): answer is NatAnswerSpec {
  return (
    typeof answer === "object" &&
    answer !== null &&
    !Array.isArray(answer) &&
    typeof answer.value === "number"
  );
}

export function formatCorrectAnswerDisplay(question: QuizQuestion): string {
  if (question.type === "NAT" && isNatCorrectAnswer(question.correctAnswer)) {
    const unit = question.correctAnswer.unit ? ` ${question.correctAnswer.unit}` : "";
    const tol =
      question.correctAnswer.tolerance > 0
        ? ` (±${question.correctAnswer.tolerance})`
        : "";
    return `${question.correctAnswer.value}${unit}${tol}`;
  }

  if (Array.isArray(question.correctAnswer)) {
    const labels = question.correctAnswer.map((id) => {
      const opt = question.options.find((o) => o.id === id);
      return opt ? `${id} (${opt.text})` : id;
    });
    return labels.join(", ");
  }

  const singleId = String(question.correctAnswer);
  const opt = question.options.find((o) => o.id === singleId);
  return opt ? `${singleId} (${opt.text})` : singleId;
}

export function formatUserAnswerDisplay(
  question: QuizQuestion,
  selectedAnswer: UserAnswer
): string {
  if (!hasAnswerValue(question, selectedAnswer)) {
    return "Not Attempted";
  }

  if (question.type === "NAT") {
    const unit =
      isNatCorrectAnswer(question.correctAnswer) && question.correctAnswer.unit
        ? ` ${question.correctAnswer.unit}`
        : "";
    return `${String(selectedAnswer).trim()}${unit}`;
  }

  if (Array.isArray(selectedAnswer)) {
    return selectedAnswer
      .map((id) => {
        const opt = question.options.find((o) => o.id === id);
        return opt ? `${id} (${opt.text})` : id;
      })
      .join(", ");
  }

  const opt = question.options.find((o) => o.id === selectedAnswer);
  return opt ? `${selectedAnswer} (${opt.text})` : String(selectedAnswer);
}

export function scoreQuestionAttempt(
  question: QuizQuestion,
  selectedAnswer: UserAnswer,
  timeSpentSec: number,
  status?: QuestionStatus
): QuestionAttemptDetail {
  const isAttempted = hasAnswerValue(question, selectedAnswer);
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
    };
  }

  let isCorrect = false;

  if (question.type === "MCQ") {
    isCorrect =
      typeof selectedAnswer === "string" &&
      typeof question.correctAnswer === "string" &&
      selectedAnswer === question.correctAnswer;
  } else if (question.type === "MSQ") {
    if (
      Array.isArray(selectedAnswer) &&
      Array.isArray(question.correctAnswer)
    ) {
      const normalizedUser = [...new Set(selectedAnswer)].sort();
      const normalizedExpected = [...new Set(question.correctAnswer)].sort();
      isCorrect =
        normalizedUser.length === normalizedExpected.length &&
        normalizedUser.every((val, idx) => val === normalizedExpected[idx]);
    }
  } else if (question.type === "NAT") {
    if (
      typeof selectedAnswer === "string" &&
      isNatCorrectAnswer(question.correctAnswer)
    ) {
      const numericInput = Number(selectedAnswer.trim());
      if (Number.isFinite(numericInput)) {
        const diff = Math.abs(numericInput - question.correctAnswer.value);
        isCorrect = diff <= question.correctAnswer.tolerance + 1e-9;
      }
    }
  }

  const marksAwarded = isCorrect
    ? question.marks
    : -Math.abs(question.negativeMarks);
  const negativeMarksDeducted = isCorrect
    ? 0
    : Math.abs(question.negativeMarks);

  return {
    questionId: question.id,
    selectedAnswer: Array.isArray(selectedAnswer)
      ? [...selectedAnswer].sort()
      : selectedAnswer,
    isCorrect,
    isAttempted: true,
    isMarkedForReview,
    status,
    marksAwarded: roundTwo(marksAwarded),
    maxMarks: question.marks,
    negativeMarksDeducted: roundTwo(negativeMarksDeducted),
    timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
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
  const attemptedCount = details.filter((d) => d.isAttempted).length;
  const correctCount = details.filter((d) => d.isCorrect).length;
  const accuracy =
    attemptedCount > 0 ? roundTwo((correctCount / attemptedCount) * 100) : 0;

  return {
    id: params.id,
    timestamp: params.timestamp,
    config: params.config,
    score,
    maxScore,
    accuracy,
    totalTimeSec: Math.max(0, Math.round(params.totalTimeSec)),
    details,
  };
}

function classifyBand(accuracyPct: number, attemptedCount: number): PerformanceBand {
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
    const subject = q?.subject ?? "General";
    const topic = q?.topic ?? "Core Concept";

    if (detail.isMarkedForReview) {
      markedForReviewCount += 1;
    }

    if (!detail.isAttempted) {
      unattemptedCount += 1;
      timeOnUnattemptedSec += detail.timeSpentSec;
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
    if (detail.isAttempted) subjEntry.attemptedCount += 1;
    if (detail.isCorrect) subjEntry.correctCount += 1;
    else if (detail.isAttempted) subjEntry.incorrectCount += 1;
    else subjEntry.unattemptedCount += 1;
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
    if (detail.isAttempted) topicEntry.attemptedCount += 1;
    if (detail.isCorrect) topicEntry.correctCount += 1;
    else if (detail.isAttempted) topicEntry.incorrectCount += 1;
    else topicEntry.unattemptedCount += 1;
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
