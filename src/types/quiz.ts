/**
 * Backend-ready TypeScript interfaces for the Quiz Practice & Mock Test Simulator.
 * Designed so static mock data and localStorage attempt persistence can be swapped
 * cleanly for Supabase queries without rewriting UI components.
 */

export type QuestionType = "MCQ" | "MSQ" | "NAT";

export type QuizLevel = "Foundation" | "Intermediate" | "Advanced";

export type QuizExamType =
  | "Quiz 1"
  | "Quiz 2"
  | "End Term"
  | "Custom Practice";

export type QuizMode = "practice" | "exam";

export type QuizUiTheme = "excell" | "tcs";

export type QuestionStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked_review"
  | "answered_marked";

export interface QuizOption {
  id: string;
  text: string;
}

export interface NatAnswerSpec {
  value: number;
  tolerance: number;
  unit?: string;
}

/**
 * - MCQ: single option id (e.g. "B")
 * - MSQ: sorted array of option ids (e.g. ["A", "B"])
 * - NAT: numeric answer specification with optional tolerance and unit
 */
export type CorrectAnswer = string | string[] | NatAnswerSpec;

/**
 * - MCQ: option id string (e.g. "B")
 * - MSQ: array of option id strings (e.g. ["A", "B"])
 * - NAT: raw numeric input string (e.g. "2.5")
 */
export type UserAnswer = string | string[] | null;

export interface QuizQuestion {
  id: string;
  subject: string;
  topic: string;
  level: QuizLevel;
  examType: Exclude<QuizExamType, "Custom Practice"> | "Custom Practice";
  type: QuestionType;
  prompt: string;
  options: QuizOption[];
  correctAnswer: CorrectAnswer;
  explanation: string;
  marks: number;
  negativeMarks: number;
}

export interface QuizSessionConfig {
  level: QuizLevel;
  examType: QuizExamType;
  subjects: string[];
  mode: QuizMode;
  durationSec: number;
  questionIds?: string[];
  title?: string;
}

export interface QuizFilterOptions {
  levels: QuizLevel[];
  examTypes: QuizExamType[];
  subjects: string[];
  totalQuestions: number;
  questionCountBySubject: Record<string, number>;
}

export interface QuestionAttemptDetail {
  questionId: string;
  selectedAnswer: UserAnswer;
  isCorrect: boolean;
  isAttempted: boolean;
  timeSpentSec: number;
  isMarkedForReview?: boolean;
  status?: QuestionStatus;
  marksAwarded: number;
  maxMarks: number;
  negativeMarksDeducted: number;
}

export interface QuizAttemptRecord {
  id: string;
  timestamp: string;
  config: QuizSessionConfig;
  score: number;
  maxScore: number;
  accuracy: number;
  totalTimeSec: number;
  details: QuestionAttemptDetail[];
}

export type PerformanceBand = "Strong" | "Moderate" | "Needs Revision";

export interface SubjectPerformanceItem {
  subject: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  accuracyPct: number;
  scorePct: number;
  timeSpentSec: number;
  band: PerformanceBand;
}

export interface TopicPerformanceItem {
  topic: string;
  subject: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  accuracyPct: number;
  scorePct: number;
  timeSpentSec: number;
  band: PerformanceBand;
}

export interface QuizAnalyticsSummary {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  markedForReviewCount: number;
  score: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  totalTimeSec: number;
  avgTimePerQuestionSec: number;
  marksGained: number;
  negativeMarksLost: number;
  timeOnCorrectSec: number;
  timeOnIncorrectSec: number;
  timeOnUnattemptedSec: number;
  subjectBreakdown: SubjectPerformanceItem[];
  topicBreakdown: TopicPerformanceItem[];
}
