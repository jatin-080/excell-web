"use client";

import type { QuizQuestion, QuizSessionConfig, QuizUiTheme } from "@/types/quiz";
import { formatDuration } from "@/services/quizService";

export interface PracticeInstructionsViewProps {
  config: QuizSessionConfig;
  questions: QuizQuestion[];
  uiTheme: QuizUiTheme;
  isStarting?: boolean;
  onChangeUiTheme: (theme: QuizUiTheme) => void;
  onBack: () => void;
  onStartExam: () => void;
}

const PALETTE_LEGEND_ITEMS = [
  {
    status: "not_visited",
    label: "Not Visited",
    description: "You have not opened this question yet.",
    excellBadge:
      "border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] rounded-lg",
    tcsBadge:
      "border border-[#bdbdbd] bg-[#eeeeee] text-[#333333] rounded-sm",
  },
  {
    status: "not_answered",
    label: "Not Answered",
    description: "You have visited the question, but have not answered it.",
    excellBadge:
      "border border-rose-300 bg-rose-500 text-white rounded-lg",
    tcsBadge:
      "border border-[#c62828] bg-[#e53935] text-white rounded-t-lg rounded-b-none",
  },
  {
    status: "answered",
    label: "Answered",
    description: "You have selected and saved a response for this question.",
    excellBadge:
      "border border-emerald-600 bg-emerald-600 text-white rounded-lg",
    tcsBadge:
      "border border-[#2e7d32] bg-[#43a047] text-white rounded-b-lg rounded-t-none",
  },
  {
    status: "marked_review",
    label: "Marked for Review",
    description:
      "Flagged for review without a response. Not counted in final score.",
    excellBadge:
      "border border-violet-600 bg-violet-600 text-white rounded-full",
    tcsBadge:
      "border border-[#4a148c] bg-[#6a1b9a] text-white rounded-full",
  },
  {
    status: "answered_marked",
    label: "Answered & Marked for Review",
    description:
      "Answered and flagged for review. This WILL be considered for evaluation.",
    excellBadge:
      "relative border border-violet-600 bg-violet-600 text-white rounded-full",
    tcsBadge:
      "relative border border-[#4a148c] bg-[#6a1b9a] text-white rounded-full",
    hasGreenDot: true,
  },
];

export default function PracticeInstructionsView({
  config,
  questions,
  uiTheme,
  isStarting = false,
  onChangeUiTheme,
  onBack,
  onStartExam,
}: PracticeInstructionsViewProps) {
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
  const subjectsSummary =
    config.subjects.length > 0
      ? config.subjects.join(", ")
      : Array.from(new Set(questions.map((q) => q.subject))).join(", ");
  const hasNegativeQuestions = questions.some((q) => q.negativeMarks > 0);

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mt-0 mb-1 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Stage 2 · General Instructions
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            {config.title || `${config.examType} — ${config.level}`}
          </h1>
        </div>

        {/* UI Theme Switch */}
        <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 shadow-[var(--shadow-card)]">
          <button
            type="button"
            onClick={() => onChangeUiTheme("excell")}
            className={`cursor-pointer rounded-md border-0 px-3 py-1.5 text-xs font-semibold ${
              uiTheme === "excell"
                ? "bg-[var(--color-accent)] text-white"
                : "bg-transparent text-[var(--color-text-secondary)]"
            }`}
          >
            EXCELL UI
          </button>
          <button
            type="button"
            onClick={() => onChangeUiTheme("tcs")}
            className={`cursor-pointer rounded-md border-0 px-3 py-1.5 text-xs font-semibold ${
              uiTheme === "tcs"
                ? "bg-[#2c5b8c] text-white"
                : "bg-transparent text-[var(--color-text-secondary)]"
            }`}
          >
            TCS iON Classic UI
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <section
        aria-label="Session overview"
        className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:grid-cols-4"
      >
        <div className="rounded-lg bg-[var(--color-bg-base)] p-3">
          <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Questions
          </div>
          <div className="mt-0.5 text-xl font-bold text-[var(--color-text-primary)]">
            {questions.length}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--color-bg-base)] p-3">
          <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Max Marks
          </div>
          <div className="mt-0.5 text-xl font-bold text-[var(--color-text-primary)]">
            {totalMarks}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--color-bg-base)] p-3">
          <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Mode
          </div>
          <div className="mt-0.5 text-base font-bold text-[var(--color-accent)] capitalize">
            {config.mode} Mode
          </div>
        </div>
        <div className="rounded-lg bg-[var(--color-bg-base)] p-3">
          <div className="text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Timer
          </div>
          <div className="mt-0.5 text-base font-bold text-[var(--color-text-primary)]">
            {config.mode === "exam"
              ? formatDuration(config.durationSec)
              : "Relaxed (Elapsed)"}
          </div>
        </div>
        <div className="col-span-2 border-t border-[var(--color-border)] pt-2.5 text-xs text-[var(--color-text-secondary)] sm:col-span-4">
          <strong className="text-[var(--color-text-primary)]">Subjects:</strong>{" "}
          {subjectsSummary}
        </div>
      </section>

      {/* 5-State Question Palette Legend */}
      <section
        aria-label="Question palette symbol legend"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
      >
        <h2 className="mt-0 mb-1 text-lg font-semibold text-[var(--color-text-primary)]">
          5-State Question Palette Legend
        </h2>
        <p className="mt-0 mb-4 text-xs text-[var(--color-text-secondary)]">
          Showing badge preview for{" "}
          <strong>
            {uiTheme === "tcs" ? "TCS iON Classic UI" : "EXCELL UI"}
          </strong>{" "}
          (you can switch UI modes anytime during the test from the top bar).
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PALETTE_LEGEND_ITEMS.map((item, idx) => (
            <div
              key={item.status}
              className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3"
            >
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold ${
                  uiTheme === "tcs" ? item.tcsBadge : item.excellBadge
                }`}
              >
                {idx + 1}
                {item.hasGreenDot && (
                  <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                )}
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {item.label}
                </div>
                <p className="mt-0.5 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rules */}
      <section
        aria-label="Assessment guidelines"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
      >
        <h2 className="mt-0 mb-3 text-base font-semibold text-[var(--color-text-primary)]">
          Exam Guidelines &amp; Question Types
        </h2>
        <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          <li>
            <strong>MCQ (Multiple Choice):</strong> Select one best option
            (A–D).{" "}
            {hasNegativeQuestions
              ? "Wrong answers incur 25% negative marking (−0.25 on 1-mark, −0.5 on 2-mark questions); skipped questions score 0."
              : "No negative marking on this selection."}
          </li>
          <li>
            <strong>MSQ (Multiple Select):</strong> Select ALL correct options
            (A–D, order-independent). Full marks are awarded only when the exact
            set is chosen, with <strong>0 negative marking</strong> and no
            partial credit.
          </li>
          <li>
            <strong>NAT (Numerical Answer Type):</strong> Enter the exact
            numeric value without units using your keyboard or the on-screen
            keypad. <strong>0 negative marking</strong> applies on wrong or
            skipped answers.
          </li>
          <li>
            An on-screen <strong>Scientific Calculator</strong> is available in
            the top bar throughout the session.
          </li>
          <li>
            {config.mode === "practice"
              ? "Practice Mode lets you inspect answers and full explanations inline when keys are available locally."
              : "Exam Mode enforces a live countdown timer and submits automatically when time expires."}
          </li>
        </ul>
      </section>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isStarting}
          className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← Back to Setup
        </button>

        <button
          type="button"
          onClick={onStartExam}
          disabled={isStarting}
          className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-white shadow-[var(--shadow-card)] hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isStarting ? "Preparing Session..." : "Start Exam →"}
        </button>
      </div>
    </div>
  );
}
