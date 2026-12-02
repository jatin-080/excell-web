"use client";

import { useState } from "react";
import AdSlot from "@/components/AdSlot";
import { formatDuration } from "@/services/quizService";
import type {
  QuizAttemptRecord,
  QuizExamType,
  QuizFilterOptions,
  QuizLevelFilter,
  QuizMode,
  QuizSessionConfig,
  QuizUiTheme,
} from "@/types/quiz";

export interface PracticeSetupViewProps {
  filters: QuizFilterOptions;
  config: QuizSessionConfig;
  matchedCount: number;
  matchedMarks: number;
  uiTheme: QuizUiTheme;
  attemptHistory: QuizAttemptRecord[];
  bookmarkedCount: number;
  mistakeCount: number;
  dataMode?: "supabase" | "local";
  isLoading: boolean;
  onChangeConfig: (next: QuizSessionConfig) => void;
  onChangeUiTheme: (theme: QuizUiTheme) => void;
  onContinueToInstructions: () => void;
  onStartBookmarkedPractice: () => void;
  onStartMistakeNotebook: () => void;
  onInspectAttempt: (attempt: QuizAttemptRecord) => void;
  onClearHistory: () => void;
}

const DURATION_OPTIONS_MIN = [15, 30, 45, 60];

export default function PracticeSetupView({
  filters,
  config,
  matchedCount,
  matchedMarks,
  uiTheme,
  attemptHistory,
  bookmarkedCount,
  mistakeCount,
  dataMode = "local",
  isLoading,
  onChangeConfig,
  onChangeUiTheme,
  onContinueToInstructions,
  onStartBookmarkedPractice,
  onStartMistakeNotebook,
  onInspectAttempt,
  onClearHistory,
}: PracticeSetupViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const allSubjectsSelected =
    filters.subjects.length > 0 &&
    filters.subjects.every((s) => config.subjects.includes(s));

  function toggleSubject(subject: string) {
    const exists = config.subjects.includes(subject);
    const nextSubjects = exists
      ? config.subjects.filter((s) => s !== subject)
      : [...config.subjects, subject];
    onChangeConfig({ ...config, subjects: nextSubjects, questionIds: undefined });
  }

  function handleSelectAllSubjects() {
    onChangeConfig({
      ...config,
      subjects: [...filters.subjects],
      questionIds: undefined,
    });
  }

  function handleLevelChange(level: QuizLevelFilter) {
    onChangeConfig({ ...config, level, questionIds: undefined });
  }

  function handleExamTypeChange(examType: QuizExamType) {
    onChangeConfig({ ...config, examType, questionIds: undefined });
  }

  function handleModeChange(mode: QuizMode) {
    onChangeConfig({ ...config, mode });
  }

  function handleDurationMinutesChange(minutes: number) {
    onChangeConfig({ ...config, durationSec: minutes * 60 });
  }

  function handleResetDefaults() {
    onChangeConfig({
      ...config,
      level: "All Levels",
      examType: filters.examTypes[0] ?? "Engineering Mock",
      subjects: [...filters.subjects],
      questionIds: undefined,
    });
  }

  const bestScorePct =
    attemptHistory.length > 0
      ? Math.round(
          Math.max(
            ...attemptHistory.map((a) =>
              a.maxScore > 0 ? Math.max(0, (a.score / a.maxScore) * 100) : 0
            )
          )
        )
      : 0;

  const avgAccuracyPct =
    attemptHistory.length > 0
      ? Math.round(
          attemptHistory.reduce((sum, a) => sum + a.accuracy, 0) /
            attemptHistory.length
        )
      : 0;

  const durationMinutes = Math.round(config.durationSec / 60);

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Practice &amp; Mock Test Simulator
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Quiz Prep &amp; Exam Simulator
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base leading-relaxed text-[var(--color-text-secondary)]">
            Configure a focused practice session or timed CBT mock test across
            core engineering subjects with instant performance analytics.
          </p>
        </div>

        {/* Preferred Interface Toggle */}
        <div className="shrink-0">
          <span className="mb-1 block text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Default CBT Interface
          </span>
          <div
            role="group"
            aria-label="Select exam interface theme"
            className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 shadow-[var(--shadow-card)]"
          >
            <button
              type="button"
              onClick={() => onChangeUiTheme("excell")}
              className={`cursor-pointer rounded-md border-0 px-3 py-1.5 text-xs font-semibold transition-colors ${
                uiTheme === "excell"
                  ? "bg-[var(--color-accent)] text-white"
                  : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              EXCELL UI
            </button>
            <button
              type="button"
              onClick={() => onChangeUiTheme("tcs")}
              className={`cursor-pointer rounded-md border-0 px-3 py-1.5 text-xs font-semibold transition-colors ${
                uiTheme === "tcs"
                  ? "bg-[#2c5b8c] text-white"
                  : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              TCS iON Classic UI
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Session Configurator & Focused Notebooks */}
        <div className="space-y-6 lg:col-span-7">
          <section
            aria-label="Configure test session"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
          >
          <h2 className="mt-0 mb-4 text-lg font-semibold text-[var(--color-text-primary)]">
            1. Configure Your Session
          </h2>

          {/* Level */}
          <div className="mb-5">
            <span className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Difficulty Level
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {filters.levels.map((lvl) => {
                const active = config.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleLevelChange(lvl)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      active
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exam Type */}
          <div className="mb-5">
            <span className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Exam Type
            </span>
            <div
              className={`grid gap-2 ${
                filters.examTypes.length <= 2
                  ? "grid-cols-2"
                  : "grid-cols-2 sm:grid-cols-4"
              }`}
            >
              {filters.examTypes.map((type) => {
                const active = config.examType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleExamTypeChange(type)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subjects */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                Subjects
              </span>
              <button
                type="button"
                onClick={handleSelectAllSubjects}
                disabled={allSubjectsSelected}
                className="cursor-pointer rounded border-0 bg-transparent px-1.5 py-0.5 text-xs font-semibold text-[var(--color-accent)] hover:underline disabled:cursor-default disabled:opacity-50"
              >
                {allSubjectsSelected ? "All Selected" : "Select All"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filters.subjects.map((subject) => {
                const active = config.subjects.includes(subject);
                const count = filters.questionCountBySubject[subject] ?? 0;
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/70 text-[var(--color-text-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-4 w-4 items-center justify-center rounded border text-[0.65rem] font-bold ${
                          active
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                            : "border-[var(--color-border)] bg-white text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                      <span>{subject}</span>
                    </span>
                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-xs font-semibold text-[var(--color-text-muted)]">
                      {count} Qs
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode */}
          <div className="mb-5">
            <span className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Session Mode
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleModeChange("practice")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  config.mode === "practice"
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/65"
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:border-[var(--color-accent)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                    Practice Mode
                  </span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-semibold text-emerald-800">
                    Guided
                  </span>
                </div>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Includes instant &ldquo;Show Answer &amp; Explanation&rdquo;
                  per question with relaxed elapsed time tracking.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("exam")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  config.mode === "exam"
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/65"
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:border-[var(--color-accent)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                    Exam Mode
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[0.68rem] font-semibold text-amber-800">
                    Strict Timer
                  </span>
                </div>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Auto-submits when countdown expires. Answers &amp;
                  explanations unlock after final submission.
                </p>
              </button>
            </div>
          </div>

          {/* Exam Timer Duration */}
          {config.mode === "exam" && (
            <div className="mb-5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase">
                  Countdown Duration
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_OPTIONS_MIN.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleDurationMinutesChange(mins)}
                      className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-semibold ${
                        durationMinutes === mins
                          ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                          : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Match Summary & CTA */}
          {matchedCount === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              <p className="m-0 font-medium">
                No questions match the selected filter combination yet.
              </p>
              <p className="mt-1 mb-2.5 text-xs text-amber-800">
                The question bank includes {filters.totalQuestions} questions
                across 4 subjects (Engineering Math starts at Intermediate).
              </p>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="cursor-pointer rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                Reset to All Levels &amp; All Subjects
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                <span>
                  <strong className="text-sm text-[var(--color-text-primary)]">
                    {matchedCount}
                  </strong>{" "}
                  {matchedCount === 1 ? "Question" : "Questions"}
                </span>
                <span>
                  <strong className="text-sm text-[var(--color-text-primary)]">
                    {matchedMarks}
                  </strong>{" "}
                  Total Marks
                </span>
                <span>
                  <strong className="text-sm text-[var(--color-text-primary)]">
                    {config.mode === "exam"
                      ? `${durationMinutes} min`
                      : "Untimed"}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                disabled={isLoading || matchedCount === 0}
                onClick={onContinueToInstructions}
                className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "Loading..." : "Continue to Instructions →"}
              </button>
            </div>
          )}
          </section>

          {/* Focused Practice Notebooks (Bookmarked & Mistake Notebook) */}
          <section
            aria-label="Focused practice notebooks"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                  2. Focused Revision Sets
                </h2>
                <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                  {dataMode === "supabase"
                    ? "Launch targeted practice sessions synced with your account."
                    : "Launch targeted practice sessions saved locally in your browser."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {/* Practice Bookmarked */}
              <div className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                      Practice Bookmarked
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        bookmarkedCount > 0
                          ? "bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                          : "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                      }`}
                    >
                      {bookmarkedCount}
                    </span>
                  </div>
                  <p className="mt-1.5 mb-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    {bookmarkedCount > 0
                      ? `Review ${bookmarkedCount} bookmarked ${
                          bookmarkedCount === 1 ? "question" : "questions"
                        } in guided Practice Mode.`
                      : "Bookmark questions during an exam or review to build your custom set."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={bookmarkedCount === 0 || isLoading}
                  onClick={onStartBookmarkedPractice}
                  className="w-full cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-accent-light)] disabled:cursor-not-allowed disabled:border-[var(--color-border)] disabled:bg-[var(--color-bg-muted)] disabled:text-[var(--color-text-muted)]"
                >
                  Practice Bookmarked ({bookmarkedCount})
                </button>
              </div>

              {/* Mistake Notebook — Retry Wrong */}
              <div className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                      Mistake Notebook
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        mistakeCount > 0
                          ? "bg-rose-100 text-rose-800"
                          : "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                      }`}
                    >
                      {mistakeCount}
                    </span>
                  </div>
                  <p className="mt-1.5 mb-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    {mistakeCount > 0
                      ? `Retry ${mistakeCount} previously missed ${
                          mistakeCount === 1 ? "question" : "questions"
                        }. Solving them right removes them automatically.`
                      : "No missed questions logged yet. Incorrect answers are added after you submit a test."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={mistakeCount === 0 || isLoading}
                  onClick={onStartMistakeNotebook}
                  className="w-full cursor-pointer rounded-lg border border-rose-300 bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors duration-150 hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-[var(--color-border)] disabled:bg-[var(--color-bg-muted)] disabled:text-[var(--color-text-muted)]"
                >
                  Mistake Notebook — Retry Wrong ({mistakeCount})
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Past Attempts / Progress Quick Card */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
          <section
            aria-label="Past attempts and progress"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                Past Attempts / Progress
              </h2>
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[0.68rem] font-semibold ${
                    dataMode === "supabase"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  {dataMode === "supabase" ? "Cloud Synced" : "Guest / Local"}
                </span>
                {attemptHistory.length > 0 && (
                  <span className="rounded-full bg-[var(--color-accent-light)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                    {attemptHistory.length} saved
                  </span>
                )}
              </div>
            </div>

            {attemptHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
                <p className="mt-0 mb-1 text-sm font-medium text-[var(--color-text-primary)]">
                  No completed mock attempts yet
                </p>
                <p className="m-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Complete any Practice or Exam session to save your score
                  history and unlock accuracy trends, topic strength breakdowns,
                  and question-by-question pacing insights.
                </p>
              </div>
            ) : (
              <div>
                {/* Quick Summary */}
                <div className="mb-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
                  <div>
                    <div className="text-[0.7rem] text-[var(--color-text-muted)] uppercase">
                      Attempts
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[var(--color-text-primary)]">
                      {attemptHistory.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.7rem] text-[var(--color-text-muted)] uppercase">
                      Best Score
                    </div>
                    <div className="mt-0.5 text-base font-bold text-emerald-700">
                      {bestScorePct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.7rem] text-[var(--color-text-muted)] uppercase">
                      Avg Acc.
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                      {avgAccuracyPct}%
                    </div>
                  </div>
                </div>

                {/* Recent List */}
                <div className="space-y-2.5">
                  {attemptHistory.slice(0, 4).map((attempt) => {
                    const pct =
                      attempt.maxScore > 0
                        ? Math.round((attempt.score / attempt.maxScore) * 100)
                        : 0;
                    const dateLabel = new Date(
                      attempt.timestamp
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <div
                        key={attempt.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                              {attempt.config.title || attempt.config.examType}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase ${
                                attempt.config.mode === "exam"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {attempt.config.mode}
                            </span>
                          </div>
                          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-muted)]">
                            {attempt.score}/{attempt.maxScore} ({pct}%) ·{" "}
                            {attempt.accuracy}% acc ·{" "}
                            {formatDuration(attempt.totalTimeSec)} · {dateLabel}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onInspectAttempt(attempt)}
                          className="shrink-0 cursor-pointer rounded-md border border-[var(--color-accent)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
                        >
                          Analytics
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Clear history (local guest attempts only) */}
                {dataMode === "local" && (
                  <div className="mt-3 flex items-center justify-end border-t border-[var(--color-border)] pt-3">
                    {confirmClear ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[var(--color-text-secondary)]">
                          Clear saved history?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmClear(false);
                            onClearHistory();
                          }}
                          className="cursor-pointer rounded border-0 bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                        >
                          Yes, Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClear(false)}
                          className="cursor-pointer rounded border border-[var(--color-border)] bg-white px-2.5 py-1 font-medium text-[var(--color-text-secondary)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className="cursor-pointer rounded border-0 bg-transparent px-1 py-0.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-rose-600"
                      >
                        Clear local history
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Setup Banner Ad Slot */}
      <AdSlot
        variant="banner"
        slotId="practice-setup-banner"
        className="mt-8"
      />
    </div>
  );
}
