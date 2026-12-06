"use client";
import { useState } from "react";
import MathText from "@/components/MathText";
import QuestionDiagram from "@/components/practice/QuestionDiagram";
import SendToFlashcardButton from "@/components/SendToFlashcardButton";
import {
  MISTAKE_CAUSE_OPTIONS,
  type MistakeRootCause,
} from "@/lib/practiceStorage";
import {
  formatCorrectAnswerDisplay,
  formatUserAnswerDisplay,
  formatDuration,
} from "@/services/quizService";
import {
  OPTION_IDS,
  type QuizQuestion,
  type QuestionAttemptDetail,
} from "@/types/quiz";
export default function ReviewQuestionCard({
  question,
  detail,
  questionNumber,
  isBookmarked,
  isTimeTrap,
  isFastWin,
  activeRootCause,
  initialRevealStep,
  onSelectRootCause,
  onToggleBookmark,
  onReportQuestion,
}: {
  question: QuizQuestion;
  detail: QuestionAttemptDetail;
  questionNumber: number;
  isBookmarked: boolean;
  isTimeTrap: boolean;
  isFastWin: boolean;
  activeRootCause: MistakeRootCause | null;
  initialRevealStep: 0 | 1 | 2 | 3;
  onSelectRootCause: (cause: MistakeRootCause) => void;
  onToggleBookmark: (questionId: string) => void;
  onReportQuestion: (question: QuizQuestion) => void;
}) {
  const [open, setOpen] = useState(initialRevealStep > 0);
  const resolved =
    question.correctAnswer === undefined
      ? ({ ...question, correctAnswer: detail.correctAnswer } as QuizQuestion)
      : question;
  const explanation = resolved.explanation ?? detail.explanation;
  const outcome = !detail.isAttempted
    ? "Skipped"
    : detail.isCorrect
      ? "Correct"
      : "Try again";
  return (
    <article
      data-review-question-card={question.id}
      className="rounded-xl border border-[var(--color-border)] p-5 sm:p-6 print:break-inside-avoid"
    >
      <div className="mb-4 flex items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
        <span>
          Question {questionNumber} · {question.topic}
        </span>
        <span className="font-medium">
          {outcome} · {detail.marksAwarded}/{detail.maxMarks}
        </span>
      </div>
      <MathText
        text={question.prompt}
        className="mb-4 text-base leading-relaxed"
      />
      <QuestionDiagram
        key={question.id}
        imageUrl={question.imageUrl}
        imageAlt={question.imageAlt}
        fallbackLabel={`Diagram for question ${questionNumber}`}
        className="mb-4"
      />
      <div className="mb-4 space-y-1 text-sm leading-relaxed">
        <p className="m-0 text-[var(--color-text-secondary)]">
          Your answer:{" "}
          <MathText
            text={formatUserAnswerDisplay(resolved, detail.selectedAnswer)}
            inline
          />
        </p>
        {!detail.isCorrect && (
          <p className="m-0">
            Correct answer:{" "}
            <MathText text={formatCorrectAnswerDisplay(resolved)} inline />
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm print:hidden">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="cursor-pointer rounded-lg border border-[var(--color-border)] px-3 py-2"
        >
          {open ? "Hide explanation" : "Show explanation"}
        </button>
        <button
          type="button"
          aria-pressed={isBookmarked}
          onClick={() => onToggleBookmark(question.id)}
          className="cursor-pointer"
        >
          {isBookmarked ? "Saved" : "Save question"}
        </button>
        <details>
          <summary className="cursor-pointer text-[var(--color-text-secondary)]">
            More
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-xs text-[var(--color-text-secondary)]">
              {question.subject} · {question.type} ·{" "}
              {formatDuration(detail.timeSpentSec)}
              {isTimeTrap ? " · Took longer than other questions" : ""}
              {isFastWin ? " · Answered quickly" : ""}
            </p>
            <SendToFlashcardButton
              sourceId={`question-${question.id}`}
              subject={question.subject}
              topic={question.topic}
              concept={question.prompt}
              formulaRule={formatCorrectAnswerDisplay(resolved)}
              quickNote={explanation ?? ""}
              compact
            />
            <button
              type="button"
              onClick={() => onReportQuestion(question)}
              className="ml-3 cursor-pointer text-xs"
            >
              Report an issue
            </button>
          </div>
        </details>
      </div>
      <div
        className={`${open ? "block" : "hidden"} mt-5 border-t border-[var(--color-border)] pt-5 print:block`}
      >
        {question.options.length > 0 && (
          <ul className="mb-5 space-y-2 pl-5 text-sm">
            {question.options.map((option, index) => (
              <li key={index}>
                <span className="mr-2 font-medium">{OPTION_IDS[index]}.</span>
                <MathText text={option} inline />
              </li>
            ))}
          </ul>
        )}
        <MathText
          text={
            explanation ||
            "An explanation is not available for this question yet."
          }
          className="text-sm leading-relaxed text-[var(--color-text-secondary)]"
        />
        {detail.isAttempted && !detail.isCorrect && (
          <label className="mt-5 block text-sm print:hidden">
            What would help next time?{" "}
            <span className="text-[var(--color-text-muted)]">(optional)</span>
            <select
              aria-label={`Reflection for question ${questionNumber}`}
              value={activeRootCause ?? ""}
              onChange={(event) => {
                if (event.target.value)
                  onSelectRootCause(event.target.value as MistakeRootCause);
              }}
              className="mt-2 block rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-2"
            >
              <option value="">Choose a reminder</option>
              {MISTAKE_CAUSE_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </article>
  );
}
