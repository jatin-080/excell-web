"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import { useState, useSyncExternalStore } from "react";
import AdSlot from "@/components/AdSlot";
import EmptyStateCard from "@/components/EmptyStateCard";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import SendToFlashcardButton from "@/components/SendToFlashcardButton";
import {
  EMPTY_MISTAKE_CAUSES,
  MISTAKE_CAUSE_OPTIONS,
  readMistakeCauses,
  setQuestionMistakeCause,
  subscribeMistakeCauses,
  type InProgressExamDraft,
  type MistakeCauseMap,
} from "@/lib/practiceStorage";
import { getQuestionFormulaCue, getQuestionHint } from "@/lib/questionHints";
import {
  formatCorrectAnswerDisplay,
  formatDuration,
} from "@/services/quizService";
import type {
  QuestionType,
  QuizAttemptRecord,
  QuizExamType,
  QuizFilterOptions,
  QuizLevel,
  QuizLevelFilter,
  QuizMode,
  QuizQuestion,
  QuizSessionConfig,
  QuizUiTheme,
} from "@/types/quiz";

export type PracticeSetupMode = "standard" | "custom";

export interface PracticeSetupViewProps {
  filters: QuizFilterOptions;
  config: QuizSessionConfig;
  setupMode: PracticeSetupMode;
  matchedCount: number;
  matchedMarks: number;
  expandTargetSubject?: string | null;
  uiTheme: QuizUiTheme;
  attemptHistory: QuizAttemptRecord[];
  bookmarkedCount: number;
  mistakeCount: number;
  mistakeQuestions?: QuizQuestion[];
  dataMode?: "supabase" | "local";
  isLoading: boolean;
  inProgressDraft?: InProgressExamDraft | null;
  isResumingDraft?: boolean;
  isSharedPreset?: boolean;
  onChangeSetupMode: (mode: PracticeSetupMode) => void;
  onChangeConfig: (next: QuizSessionConfig) => void;
  onChangeUiTheme: (theme: QuizUiTheme) => void;
  onContinueToInstructions: () => void;
  onLaunchCustomMock: (options: {
    questionCount: number;
    durationMinutes: number;
    subject?: string;
  }) => void;
  onResumeDraft?: () => void;
  onDiscardDraft?: () => void;
  onStartBookmarkedPractice: () => void;
  onStartMistakeNotebook: () => void;
  onInspectAttempt: (attempt: QuizAttemptRecord) => void;
  onClearHistory: () => void;
}

const DURATION_OPTIONS_MIN = [15, 30, 45, 60];
const CUSTOM_TIMER_PRESETS_MIN = [10, 15, 25, 45, 60];
const QUESTION_TYPES: Array<{ id: QuestionType; label: string; hint: string }> =
  [
    { id: "MCQ", label: "MCQ", hint: "Single choice" },
    { id: "MSQ", label: "MSQ", hint: "Multiple select" },
    { id: "NAT", label: "NAT", hint: "Numerical" },
  ];
const DIFFICULTY_LEVELS: readonly QuizLevel[] = [
  "Foundation",
  "Intermediate",
  "Advanced",
];

export default function PracticeSetupView({
  filters,
  config,
  setupMode,
  matchedCount,
  matchedMarks,
  expandTargetSubject = null,
  uiTheme,
  attemptHistory,
  bookmarkedCount,
  mistakeCount,
  mistakeQuestions = [],
  dataMode = "local",
  isLoading,
  inProgressDraft = null,
  isResumingDraft = false,
  isSharedPreset = false,
  onChangeSetupMode,
  onChangeConfig,
  onChangeUiTheme,
  onContinueToInstructions,
  onLaunchCustomMock,
  onResumeDraft,
  onDiscardDraft,
  onStartBookmarkedPractice,
  onStartMistakeNotebook,
  onInspectAttempt,
  onClearHistory,
}: PracticeSetupViewProps) {
  const shouldReduce = useReducedMotion();
  const [confirmClear, setConfirmClear] = useState(false);
  const [shortSubject, setShortSubject] = useState(
    config.subjects[0] || filters.subjects[0] || "",
  );
  const [desiredCustomCount, setDesiredCustomCount] = useState<number>(
    () => config.questionCount ?? 10,
  );
  const [customCountDraft, setCustomCountDraft] = useState<string | null>(null);
  const [customMinutes, setCustomMinutes] = useState<number>(() =>
    Math.max(1, Math.min(180, Math.round(config.durationSec / 60))),
  );
  const [customMinutesDraft, setCustomMinutesDraft] = useState<string | null>(
    null,
  );
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [mistakeTagDrawerOpen, setMistakeTagDrawerOpen] =
    useState<boolean>(false);

  const mistakeCauses = useSyncExternalStore<MistakeCauseMap>(
    subscribeMistakeCauses,
    readMistakeCauses,
    () => EMPTY_MISTAKE_CAUSES,
  );

  const allSubjectsSelected =
    filters.subjects.length > 0 &&
    filters.subjects.every((s) => config.subjects.includes(s));

  const selectedCustomLevels: QuizLevel[] = config.levels ?? [
    ...DIFFICULTY_LEVELS,
  ];
  const selectedCustomTypes: QuestionType[] = config.questionTypes ?? [
    "MCQ",
    "MSQ",
    "NAT",
  ];

  const clampedCustomCount =
    matchedCount <= 0
      ? 0
      : Math.max(1, Math.min(desiredCustomCount, matchedCount));

  function toggleSubject(subject: string) {
    const exists = config.subjects.includes(subject);
    const nextSubjects = exists
      ? config.subjects.filter((s) => s !== subject)
      : [...config.subjects, subject];
    onChangeConfig({
      ...config,
      subjects: nextSubjects,
      questionIds: undefined,
    });
  }

  function handleSelectAllSubjects() {
    onChangeConfig({
      ...config,
      subjects: [...filters.subjects],
      questionIds: undefined,
    });
  }

  function toggleCustomLevel(lvl: QuizLevel) {
    const exists = selectedCustomLevels.includes(lvl);
    const nextLevels = exists
      ? selectedCustomLevels.filter((l) => l !== lvl)
      : [...selectedCustomLevels, lvl];
    onChangeConfig({
      ...config,
      levels: nextLevels,
      questionIds: undefined,
    });
  }

  function toggleCustomQuestionType(qType: QuestionType) {
    const exists = selectedCustomTypes.includes(qType);
    const nextTypes = exists
      ? selectedCustomTypes.filter((t) => t !== qType)
      : [...selectedCustomTypes, qType];
    onChangeConfig({
      ...config,
      questionTypes: nextTypes,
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

  function handleCustomCountInput(rawValue: string) {
    setCustomCountDraft(rawValue);
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const maxCap = Math.max(1, matchedCount);
    setDesiredCustomCount(Math.max(1, Math.min(Math.round(parsed), maxCap)));
  }

  function handleCustomCountBlur() {
    setCustomCountDraft(null);
  }

  function handleCustomTimerInput(rawValue: string) {
    setCustomMinutesDraft(rawValue);
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(1, Math.min(180, Math.round(parsed)));
    setCustomMinutes(clamped);
    onChangeConfig({ ...config, durationSec: clamped * 60 });
  }

  function handleCustomTimerBlur() {
    setCustomMinutesDraft(null);
  }

  function handleSelectCustomTimerPreset(mins: number) {
    setCustomMinutesDraft(null);
    setCustomMinutes(mins);
    onChangeConfig({ ...config, durationSec: mins * 60 });
  }

  async function handleCopyShareLink() {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (config.subjects.length > 0) {
      params.set("subject", config.subjects.join(","));
    }
    if (config.topics && config.topics.length > 0) {
      params.set("topic", config.topics.join(","));
    }
    params.set("types", selectedCustomTypes.join(","));
    params.set("levels", selectedCustomLevels.join(","));
    params.set("count", String(Math.max(1, clampedCustomCount)));
    params.set("mode", config.mode);
    params.set("timer", String(customMinutes));
    const url = `${window.location.origin}/practice?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      window.prompt("Copy this shareable test link:", url);
    }
  }

  function handleClearTopicFilter() {
    onChangeConfig({
      ...config,
      topics: undefined,
      title: undefined,
      questionIds: undefined,
      subjects: [...filters.subjects],
      examType: filters.examTypes[0] ?? "Engineering Mock",
    });
  }

  function handleExpandTopicToSubjectDrill() {
    const targetSubject = expandTargetSubject?.trim() || null;
    const nextSubjects = targetSubject
      ? [targetSubject]
      : [...filters.subjects];
    onChangeConfig({
      ...config,
      topics: undefined,
      questionIds: undefined,
      subjects: nextSubjects,
      level: "All Levels",
      levels:
        setupMode === "custom"
          ? matchedCount === 0
            ? [...DIFFICULTY_LEVELS]
            : (config.levels ?? [...DIFFICULTY_LEVELS])
          : undefined,
      questionTypes:
        setupMode === "custom"
          ? matchedCount === 0
            ? ["MCQ", "MSQ", "NAT"]
            : (config.questionTypes ?? ["MCQ", "MSQ", "NAT"])
          : undefined,
      examType:
        setupMode === "custom"
          ? "Custom Practice"
          : (filters.examTypes[0] ?? "Engineering Mock"),
      title: targetSubject ? `${targetSubject} Drill` : undefined,
    });
  }

  function handleResetDefaults() {
    onChangeConfig({
      ...config,
      level: "All Levels",
      levels: setupMode === "custom" ? [...DIFFICULTY_LEVELS] : undefined,
      questionTypes: setupMode === "custom" ? ["MCQ", "MSQ", "NAT"] : undefined,
      topics: undefined,
      title: undefined,
      examType:
        setupMode === "custom"
          ? "Custom Practice"
          : (filters.examTypes[0] ?? "Engineering Mock"),
      subjects: [...filters.subjects],
      questionIds: undefined,
    });
  }

  const bestScorePct =
    attemptHistory.length > 0
      ? Math.round(
          Math.max(
            ...attemptHistory.map((a) =>
              a.maxScore > 0 ? Math.max(0, (a.score / a.maxScore) * 100) : 0,
            ),
          ),
        )
      : 0;

  const avgAccuracyPct =
    attemptHistory.length > 0
      ? Math.round(
          attemptHistory.reduce((sum, a) => sum + a.accuracy, 0) /
            attemptHistory.length,
        )
      : 0;

  const durationMinutes = Math.round(config.durationSec / 60);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Practice &amp; Mock Test Simulator
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Practice
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base leading-relaxed text-[var(--color-text-secondary)]">
            Try a few questions, revisit mistakes, or set up a timed test.
          </p>
        </div>

        {/* Preferred Interface Toggle */}
        <details className="shrink-0">
          <summary className="cursor-pointer text-xs text-[var(--color-text-secondary)]">
            Exam appearance
          </summary>
          <span className="mb-1 block text-[0.7rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Default CBT Interface
          </span>
          <LayoutGroup id="practice-setup-theme">
            <div
              role="group"
              aria-label="Select exam interface theme"
              className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 shadow-[var(--shadow-card)]"
            >
              <button
                type="button"
                onClick={() => onChangeUiTheme("excell")}
                className={`relative cursor-pointer rounded-md border-0 bg-transparent px-3 py-1.5 text-xs font-semibold transition-colors ${
                  uiTheme === "excell"
                    ? "text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {uiTheme === "excell" && (
                  <motion.span
                    layoutId="practice-setup-theme-pill"
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-[var(--color-accent)] will-change-transform"
                  />
                )}
                <span className="relative z-10">Calm layout</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeUiTheme("tcs")}
                className={`relative cursor-pointer rounded-md border-0 bg-transparent px-3 py-1.5 text-xs font-semibold transition-colors ${
                  uiTheme === "tcs"
                    ? "text-white"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {uiTheme === "tcs" && (
                  <motion.span
                    layoutId="practice-setup-theme-pill"
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-[#2c5b8c] will-change-transform"
                  />
                )}
                <span className="relative z-10">Classic exam layout</span>
              </button>
            </div>
          </LayoutGroup>
        </details>
      </div>

      {/* Interrupted Session Resume Banner */}
      {inProgressDraft && (
        <div
          role="region"
          aria-label="In-progress test available to resume"
          className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/70 p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[var(--color-accent)] px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-white uppercase">
                Unfinished Session
              </span>
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                {inProgressDraft.config.mode === "exam"
                  ? "Timed Exam Mode"
                  : "Practice Mode"}{" "}
                · Question{" "}
                {Math.min(
                  inProgressDraft.questionIds.length,
                  inProgressDraft.currentIdx + 1,
                )}{" "}
                of {inProgressDraft.questionIds.length}
              </span>
            </div>
            <h2 className="mt-1.5 mb-0 text-sm font-bold text-[var(--color-text-primary)] sm:text-base">
              {inProgressDraft.config.title || "Resume In-Progress Test"}
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              {
                Object.values(inProgressDraft.statusMap).filter(
                  (st) => st === "answered" || st === "answered_marked",
                ).length
              }{" "}
              answered · Elapsed {formatDuration(inProgressDraft.elapsedSec)}
              {inProgressDraft.config.mode === "exam"
                ? ` · ${formatDuration(
                    Math.max(
                      0,
                      inProgressDraft.config.durationSec -
                        inProgressDraft.elapsedSec,
                    ),
                  )} left`
                : ""}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isResumingDraft}
              onClick={onResumeDraft}
              className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50 sm:text-sm"
            >
              {isResumingDraft ? "Restoring..." : "Resume In-Progress Test →"}
            </button>
            <button
              type="button"
              disabled={isResumingDraft}
              onClick={onDiscardDraft}
              className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-rose-300 hover:text-rose-700"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {isSharedPreset && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-xs text-[var(--color-text-secondary)]">
          <span>
            Loaded shared mock configuration ({clampedCustomCount} Qs ·{" "}
            {config.mode === "exam"
              ? `${customMinutes} min timed`
              : "untimed practice"}
            ).
          </span>
          <span className="font-semibold text-[var(--color-accent)]">
            Adjust filters below or launch immediately
          </span>
        </div>
      )}

      <section
        aria-label="Short practice"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 sm:p-6"
      >
        <h2 className="mt-0 text-lg font-medium">Start with five questions</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          No timer. A small check of what you remember.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Subject
            <select
              value={shortSubject}
              onChange={(event) => setShortSubject(event.target.value)}
              className="mt-2 block max-w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-2"
            >
              {filters.subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={isLoading || !shortSubject}
            onClick={() =>
              onLaunchCustomMock({
                questionCount: 5,
                durationMinutes: 10,
                subject: shortSubject,
              })
            }
            className="cursor-pointer rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {isLoading ? "Loading…" : "Start a short practice"}
          </button>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Session Configurator & Focused Notebooks */}
        <div className="space-y-6 lg:col-span-7">
          <details
            open={isSharedPreset || undefined}
            aria-label="Configure test session"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
          >
            <summary className="mb-5 cursor-pointer text-sm font-medium">
              Build a longer or timed session
            </summary>
            {/* Mode Switcher: Standard vs Custom Mock Builder */}
            <div className="mb-5 flex flex-col gap-3 border-b border-[var(--color-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                1. Configure Your Session
              </h2>

              <LayoutGroup id="practice-setup-mode">
                <div
                  role="tablist"
                  aria-label="Session builder mode"
                  className="inline-flex self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5 sm:self-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupMode === "standard"}
                    onClick={() => onChangeSetupMode("standard")}
                    className={`relative cursor-pointer rounded-md border-0 bg-transparent px-3 py-1.5 text-xs font-semibold transition-colors ${
                      setupMode === "standard"
                        ? "text-white"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {setupMode === "standard" && (
                      <motion.span
                        layoutId="practice-setup-mode-pill"
                        transition={
                          shouldReduce ? { duration: 0 } : EXEC_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-[var(--color-accent)] will-change-transform"
                      />
                    )}
                    <span className="relative z-10">Standard</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupMode === "custom"}
                    onClick={() => onChangeSetupMode("custom")}
                    className={`relative cursor-pointer rounded-md border-0 bg-transparent px-3 py-1.5 text-xs font-semibold transition-colors ${
                      setupMode === "custom"
                        ? "text-white"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {setupMode === "custom" && (
                      <motion.span
                        layoutId="practice-setup-mode-pill"
                        transition={
                          shouldReduce ? { duration: 0 } : EXEC_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-[var(--color-accent)] will-change-transform"
                      />
                    )}
                    <span className="relative z-10">Custom Mock Builder</span>
                  </button>
                </div>
              </LayoutGroup>
            </div>

            {/* Active Topic Drill Banner + Inline Expansion Pill */}
            <AnimatePresence initial={false}>
              {config.topics && config.topics.length > 0 && (
                <motion.div
                  key="topic-drill-banner"
                  initial={
                    shouldReduce ? { opacity: 1 } : { opacity: 0, y: -6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={
                    shouldReduce
                      ? { duration: 0 }
                      : { duration: 0.18, ease: EXEC_EASE }
                  }
                  className="mb-5 rounded-lg border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/75 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[var(--color-text-primary)]">
                      <span className="font-semibold text-[var(--color-accent)] uppercase">
                        Topic Drill:
                      </span>{" "}
                      <strong>{config.topics.join(", ")}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearTopicFilter}
                      className="cursor-pointer rounded border border-[var(--color-accent)]/40 bg-white px-2.5 py-1 text-[0.72rem] font-semibold text-[var(--color-accent)] hover:bg-[var(--color-bg-muted)]"
                    >
                      Clear Topic Filter
                    </button>
                  </div>

                  {!isLoading && matchedCount < 5 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--color-accent)]/20 pt-2">
                      <button
                        type="button"
                        data-expand-topic-drill="true"
                        onClick={handleExpandTopicToSubjectDrill}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-accent)]/45 bg-[var(--color-bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-accent)] shadow-2xs transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                      >
                        <span>
                          Only {matchedCount} {matchedCount === 1 ? "Q" : "Qs"}{" "}
                          in this topic · Expand to full{" "}
                          {expandTargetSubject ?? "Subject"} drill →
                        </span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {setupMode === "standard" ? (
              <>
                {/* Standard: Single Difficulty Level */}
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

                {/* Standard: Exam Type */}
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
              </>
            ) : (
              <>
                {/* Custom Mock Builder: Multi-select Difficulty Levels */}
                <div className="mb-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                      Difficulty Levels (Multi-select)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          levels: [...DIFFICULTY_LEVELS],
                          questionIds: undefined,
                        })
                      }
                      disabled={
                        selectedCustomLevels.length === DIFFICULTY_LEVELS.length
                      }
                      className="cursor-pointer rounded border-0 bg-transparent px-1.5 py-0.5 text-xs font-semibold text-[var(--color-accent)] hover:underline disabled:cursor-default disabled:opacity-50"
                    >
                      All Levels
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {DIFFICULTY_LEVELS.map((lvl) => {
                      const active = selectedCustomLevels.includes(lvl);
                      return (
                        <button
                          key={lvl}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleCustomLevel(lvl)}
                          className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                            active
                              ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/75 text-[var(--color-text-primary)]"
                              : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40"
                          }`}
                        >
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
                          <span>{lvl}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Mock Builder: Multi-select Question Types */}
                <div className="mb-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                      Question Types (Multi-select)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          questionTypes: ["MCQ", "MSQ", "NAT"],
                          questionIds: undefined,
                        })
                      }
                      disabled={selectedCustomTypes.length === 3}
                      className="cursor-pointer rounded border-0 bg-transparent px-1.5 py-0.5 text-xs font-semibold text-[var(--color-accent)] hover:underline disabled:cursor-default disabled:opacity-50"
                    >
                      All Types
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {QUESTION_TYPES.map((qt) => {
                      const active = selectedCustomTypes.includes(qt.id);
                      return (
                        <button
                          key={qt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleCustomQuestionType(qt.id)}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                            active
                              ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/75 text-[var(--color-text-primary)]"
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
                            <span className="text-xs font-bold sm:text-sm">
                              {qt.label}
                            </span>
                          </span>
                          <span className="text-[0.68rem] text-[var(--color-text-muted)]">
                            {qt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Subjects (Multi-select for both Standard and Custom Mock Builder) */}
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

            {/* Custom Mock Builder: Question Count (Clamped) & Custom Timer */}
            {setupMode === "custom" && (
              <div className="mb-5 grid grid-cols-1 gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="custom-q-count"
                      className="text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
                    >
                      Question Count
                    </label>
                    <span className="text-[0.7rem] font-semibold text-[var(--color-accent)]">
                      {matchedCount} matching{" "}
                      {matchedCount === 1 ? "question" : "questions"} available
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-q-count"
                      type="number"
                      min={matchedCount > 0 ? 1 : 0}
                      max={Math.max(1, matchedCount)}
                      disabled={matchedCount === 0}
                      value={customCountDraft ?? String(clampedCustomCount)}
                      onChange={(e) => handleCustomCountInput(e.target.value)}
                      onBlur={handleCustomCountBlur}
                      className="w-24 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 font-mono text-sm font-bold text-[var(--color-text-primary)]"
                    />
                    <input
                      type="range"
                      aria-label="Select number of questions"
                      min={matchedCount > 0 ? 1 : 0}
                      max={Math.max(1, matchedCount)}
                      disabled={matchedCount === 0}
                      value={clampedCustomCount}
                      onChange={(e) => {
                        setCustomCountDraft(null);
                        handleCustomCountInput(e.target.value);
                      }}
                      className="flex-1 cursor-pointer accent-[var(--color-accent)]"
                    />
                  </div>
                  <p className="mt-1.5 mb-0 text-[0.7rem] text-[var(--color-text-muted)]">
                    Shuffled randomly from matching questions on launch.
                  </p>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="custom-timer-min"
                      className="text-xs font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase"
                    >
                      Custom Timer (Minutes)
                    </label>
                    <span className="text-[0.7rem] text-[var(--color-text-muted)]">
                      1–180 min
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      id="custom-timer-min"
                      type="number"
                      min={1}
                      max={180}
                      value={customMinutesDraft ?? String(customMinutes)}
                      onChange={(e) => handleCustomTimerInput(e.target.value)}
                      onBlur={handleCustomTimerBlur}
                      className="w-20 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-sm font-bold text-[var(--color-text-primary)]"
                    />
                    {CUSTOM_TIMER_PRESETS_MIN.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSelectCustomTimerPreset(m)}
                        className={`cursor-pointer rounded border px-2 py-1 text-xs font-semibold ${
                          customMinutes === m
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                            : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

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
                      Guided + Hints
                    </span>
                  </div>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    Includes conceptual hints, instant &ldquo;Show Answer &amp;
                    Explanation&rdquo;, and relaxed elapsed time tracking.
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

            {/* Standard Mode Exam Timer Duration */}
            {setupMode === "standard" && config.mode === "exam" && (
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
              <EmptyStateCard
                icon="search"
                compact
                dataTestAttr="practice-filter-empty"
                title="No questions match the selected filters"
                description={`The question bank includes ${filters.totalQuestions} questions across 4 subjects (Engineering Math starts at Intermediate).`}
                primaryAction={{
                  label: "Reset Filters to Defaults",
                  onClick: handleResetDefaults,
                }}
              />
            ) : setupMode === "custom" ? (
              <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                  <span>
                    <strong className="text-sm text-[var(--color-text-primary)]">
                      {clampedCustomCount}
                    </strong>{" "}
                    of {matchedCount} Qs selected
                  </span>
                  <span>
                    <strong className="text-sm text-[var(--color-text-primary)]">
                      Shuffled
                    </strong>
                  </span>
                  <span>
                    <strong className="text-sm text-[var(--color-text-primary)]">
                      {config.mode === "exam"
                        ? `${customMinutes} min`
                        : "Untimed"}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={matchedCount === 0}
                    onClick={() => {
                      void handleCopyShareLink();
                    }}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2.5 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {linkCopied
                      ? "Copied Test Link ✓"
                      : "Copy Shareable Test Link"}
                  </button>
                  <button
                    type="button"
                    disabled={isLoading || clampedCustomCount === 0}
                    onClick={() =>
                      onLaunchCustomMock({
                        questionCount: clampedCustomCount,
                        durationMinutes: customMinutes,
                      })
                    }
                    className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isLoading ? "Loading..." : "Launch Custom Mock →"}
                  </button>
                </div>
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
          </details>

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
              <span id="saved-questions" className="scroll-mt-32" />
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
              <div
                data-empty-state={
                  mistakeCount === 0 ? "mistake-notebook-empty" : undefined
                }
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-primary)]">
                      {mistakeCount === 0 && (
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="text-emerald-700"
                        >
                          <circle cx="10" cy="10" r="7.5" />
                          <polyline points="6.8 10.2 9.1 12.5 13.5 7.8" />
                        </svg>
                      )}
                      <span>Mistake Notebook</span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        mistakeCount > 0
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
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
                      : "All clear — missed questions from completed tests are collected here automatically."}
                  </p>
                </div>

                {mistakeCount === 0 ? (
                  <button
                    type="button"
                    disabled={isLoading || matchedCount === 0}
                    onClick={onContinueToInstructions}
                    className="w-full cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-accent-light)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Start First Practice Session →
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={onStartMistakeNotebook}
                      className="w-full cursor-pointer rounded-lg border border-rose-300 bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors duration-150 hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-[var(--color-border)] disabled:bg-[var(--color-bg-muted)] disabled:text-[var(--color-text-muted)]"
                    >
                      Mistake Notebook — Retry Wrong ({mistakeCount})
                    </button>
                    {mistakeQuestions.length > 0 && (
                      <button
                        type="button"
                        data-mistake-drawer-toggle="true"
                        onClick={() => setMistakeTagDrawerOpen((v) => !v)}
                        className="w-full cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-[0.72rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                      >
                        {mistakeTagDrawerOpen
                          ? "Hide Mistake Notebook Items"
                          : `Review & Tag Mistakes (${mistakeQuestions.length})`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Inline Mistake Notebook 1-Click Root-Cause Tagger & Flashcard Export */}
            {mistakeTagDrawerOpen && mistakeQuestions.length > 0 && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
                  Mistake Notebook — Root-Cause Tagging &amp; Flashcard Export
                </div>
                {mistakeQuestions.map((mq) => {
                  const activeCause = mistakeCauses[mq.id] ?? null;
                  return (
                    <div
                      key={mq.id}
                      data-mistake-notebook-item={mq.id}
                      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3"
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[0.7rem]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 font-semibold text-[var(--color-accent)]">
                            {mq.subject}
                          </span>
                          <span className="font-medium text-[var(--color-text-secondary)]">
                            {mq.topic}
                          </span>
                        </div>
                        <SendToFlashcardButton
                          sourceId={`q:${mq.id}`}
                          subject={mq.subject}
                          topic={mq.topic}
                          concept={mq.prompt}
                          formulaRule={`${getQuestionFormulaCue(mq)}\n\nCorrect Answer: ${formatCorrectAnswerDisplay(mq)}`}
                          quickNote={mq.explanation || getQuestionHint(mq)}
                          compact
                        />
                      </div>
                      <div className="mb-2 text-xs text-[var(--color-text-primary)]">
                        <MathText text={mq.prompt} inline />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {MISTAKE_CAUSE_OPTIONS.map((opt) => {
                          const isSelected = activeCause === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                setQuestionMistakeCause(mq.id, opt.id)
                              }
                              className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold transition-colors ${
                                isSelected
                                  ? opt.pillClasses
                                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
                  {dataMode === "supabase"
                    ? "Account connected"
                    : "On this device"}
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
                      attempt.timestamp,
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
