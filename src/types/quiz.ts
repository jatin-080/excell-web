/**
 * TypeScript interfaces for the Quiz Practice & Mock Test Simulator.
 * Strictly aligned with `supabase/migrations/001_quiz_schema.sql`:
 * - MCQ answers: "A" | "B" | "C" | "D"
 * - MSQ answers: array of distinct "A".."D" strings (order-independent)
 * - NAT answers: numeric value (number)
 */

export type QuestionType = "MCQ" | "MSQ" | "NAT";

export type OptionId = "A" | "B" | "C" | "D";

export const OPTION_IDS: readonly OptionId[] = ["A", "B", "C", "D"] as const;

export type Subject =
  | "Basic Circuits"
  | "Digital Logic & Systems"
  | "Engineering Math"
  | "C Programming";

export type QuizSubject = Subject;

export type Level = "Foundation" | "Intermediate" | "Advanced";

export type QuizLevel = Level;

export type QuizLevelFilter = QuizLevel | "All Levels";

export type ExamType = "Engineering Mock";

export type QuizExamType = ExamType | "Custom Practice" | (string & {});

export type QuizMode = "practice" | "exam";

export type QuizUiTheme = "excell" | "tcs";

export type QuestionStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked_review"
  | "answered_marked";

export type McqAnswer = OptionId;
export type MsqAnswer = OptionId[];
export type NatAnswer = number;

/**
 * - MCQ: single option id ("A" | "B" | "C" | "D")
 * - MSQ: array of distinct option ids (order-independent)
 * - NAT: numeric value (number)
 */
export type CorrectAnswer = McqAnswer | MsqAnswer | NatAnswer;

/**
 * - MCQ: single option id ("A" | "B" | "C" | "D")
 * - MSQ: array of distinct option ids (order-independent)
 * - NAT: numeric value (number)
 * - Unanswered: null
 */
export type UserAnswer = McqAnswer | MsqAnswer | NatAnswer | null;

interface QuizQuestionBase {
  id: string;
  subject: QuizSubject;
  topic: string;
  level: QuizLevel;
  examType: QuizExamType;
  prompt: string;
  hint?: string;
  marks: number;
  negativeMarks: number;
  imageUrl?: string;
  imageAlt?: string;
}

/**
 * Full question record with answer key and explanation (seed/offline fallback).
 */
export type MockQuestion =
  | (QuizQuestionBase & {
      examType: ExamType;
      marks: 1 | 2;
      type: "MCQ";
      options: [string, string, string, string];
      correctAnswer: OptionId;
      explanation: string;
    })
  | (QuizQuestionBase & {
      examType: ExamType;
      marks: 1 | 2;
      type: "MSQ";
      options: [string, string, string, string];
      correctAnswer: [OptionId, OptionId, ...OptionId[]];
      explanation: string;
    })
  | (QuizQuestionBase & {
      examType: ExamType;
      marks: 1 | 2;
      type: "NAT";
      options: [];
      correctAnswer: number;
      explanation: string;
    });

/**
 * Client-facing question shape.
 * When fetched from `quiz_question_catalog` before submission, `correctAnswer`
 * and `explanation` are omitted by the server and populated only after grading.
 */
export type QuizQuestion =
  | (QuizQuestionBase & {
      type: "MCQ";
      options: [string, string, string, string];
      correctAnswer?: OptionId;
      explanation?: string;
    })
  | (QuizQuestionBase & {
      type: "MSQ";
      options: [string, string, string, string];
      correctAnswer?: OptionId[];
      explanation?: string;
    })
  | (QuizQuestionBase & {
      type: "NAT";
      options: [];
      correctAnswer?: number;
      explanation?: string;
    });

export interface QuizSessionConfig {
  level: QuizLevelFilter;
  examType: QuizExamType;
  subjects: string[];
  mode: QuizMode;
  durationSec: number;
  questionIds?: string[];
  title?: string;
  levels?: QuizLevel[];
  questionTypes?: QuestionType[];
  topics?: string[];
  questionCount?: number;
  shuffle?: boolean;
}

export interface QuizFilterOptions {
  levels: QuizLevelFilter[];
  examTypes: QuizExamType[];
  subjects: QuizSubject[];
  totalQuestions: number;
  questionCountBySubject: Record<string, number>;
}

export interface QuestionAttemptDetail {
  questionId: string;
  selectedAnswer: UserAnswer;
  isCorrect: boolean;
  isAttempted: boolean;
  isUngraded?: boolean;
  timeSpentSec: number;
  isMarkedForReview?: boolean;
  status?: QuestionStatus;
  marksAwarded: number;
  maxMarks: number;
  negativeMarksDeducted: number;
  subject?: string;
  topic?: string;
  level?: QuizLevel;
  correctAnswer?: CorrectAnswer;
  explanation?: string;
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
  source?: "local" | "supabase";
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
  ungradedCount: number;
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
