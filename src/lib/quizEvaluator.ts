/**
 * Modular TypeScript stub for the Quiz Evaluator tool.
 * Ready for future integration with an automated answer-key parser & scoring engine.
 */

export type QuizEvaluationStatus = "pending";

export type AssessmentKind = "quiz1" | "quiz2" | "end_term" | "practice";

export interface QuizTranscriptInput {
  transcriptText: string;
  fileName?: string;
  fileSizeBytes?: number;
  courseCode?: string;
  assessmentKind?: AssessmentKind;
}

export interface TranscriptInspection {
  characterCount: number;
  wordCount: number;
  lineCount: number;
  detectedQuestionMarkers: number;
  hasSubstantialContent: boolean;
  fileName: string | null;
  fileSizeBytes: number | null;
}

export interface QuizEvaluationResult {
  status: QuizEvaluationStatus;
  statusLabel: string;
  headline: string;
  summary: string;
  courseCode: string;
  assessmentKind: AssessmentKind;
  estimatedScore: null;
  maxScore: null;
  inspection: TranscriptInspection;
  nextSteps: string[];
  integrationNote: string;
}

const QUESTION_MARKER_REGEX = /(?:^|\n)\s*(?:Q\.?\s*\d+|Question\s+\d+|\d+\))/gi;

export function inspectTranscript(input: QuizTranscriptInput): TranscriptInspection {
  const trimmed = input.transcriptText.trim();
  const characterCount = trimmed.length;
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const lineCount = trimmed ? trimmed.split(/\r?\n/).length : 0;
  const matches = trimmed.match(QUESTION_MARKER_REGEX);

  return {
    characterCount,
    wordCount,
    lineCount,
    detectedQuestionMarkers: matches ? matches.length : 0,
    hasSubstantialContent: characterCount >= 20,
    fileName: input.fileName ?? null,
    fileSizeBytes:
      typeof input.fileSizeBytes === "number" ? input.fileSizeBytes : null,
  };
}

/**
 * Placeholder evaluation entrypoint (`evaluateQuizTranscript`).
 * Validates and inspects submitted transcript data and returns a structured
 * pending response until automated rubric/answer-key scoring is connected.
 */
export async function evaluateQuizTranscript(
  input: QuizTranscriptInput
): Promise<QuizEvaluationResult> {
  const inspection = inspectTranscript(input);
  const courseCode = input.courseCode?.trim() || "GENERAL";
  const assessmentKind: AssessmentKind = input.assessmentKind ?? "quiz1";

  return {
    status: "pending",
    statusLabel: "Pending · Scoring logic coming soon",
    headline: "Transcript received — automated scoring is coming soon",
    summary: inspection.hasSubstantialContent
      ? `Captured ${inspection.lineCount} lines (${inspection.wordCount} words) for ${courseCode}. Automated question segmentation and answer-key verification are not active yet, so no marks were calculated.`
      : inspection.fileName
      ? `Recorded file "${inspection.fileName}" for ${courseCode}. Text extraction and automated scoring logic will be enabled in a future release.`
      : `Submission recorded for ${courseCode}. Paste or upload your response transcript once the scoring module is connected.`,
    courseCode,
    assessmentKind,
    estimatedScore: null,
    maxScore: null,
    inspection,
    nextSteps: [
      "Normalize question numbers and response boundaries from pasted text or uploaded files.",
      "Match extracted answers against course-specific rubric keys and partial-credit rules.",
      "Output per-question breakdown with total projected score.",
    ],
    integrationNote:
      "Wired to evaluateQuizTranscript() stub in src/lib/quizEvaluator.ts — swap this function body when the backend scoring service is ready.",
  };
}
