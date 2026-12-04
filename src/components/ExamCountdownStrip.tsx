"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import Link from "next/link";
import {
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import { FLASHCARDS } from "@/data/flashcards";
import {
  MAX_EXAM_COUNTDOWNS,
  addExamCountdown,
  computeDaysLeft,
  getSuggestedExamDateYmd,
  readExamCountdowns,
  removeExamCountdown,
  subscribeExamCountdowns,
  type ExamCountdownEntry,
} from "@/lib/examCountdownStorage";
import {
  EMPTY_CUSTOM_FLASHCARDS,
  EMPTY_FLASHCARD_PROGRESS,
  getTodayDateString,
  isCardDueToday,
  readCustomFlashcards,
  readFlashcardProgress,
  subscribeCustomFlashcards,
  subscribeFlashcardMastery,
  type CustomFlashcardItem,
  type FlashcardProgressMap,
} from "@/lib/flashcardStorage";
import {
  EMPTY_ATTEMPT_TOPIC_SUMMARIES,
  aggregateTopicHeatmap,
  readAttemptTopicSummariesSnapshot,
  subscribeAttemptTopicSummaries,
  type AttemptTopicSummary,
} from "@/lib/practiceStorage";

const emptySubscribe = () => () => {};
const EMPTY_EXAMS: ExamCountdownEntry[] = [];

const QUICK_DATE_PRESETS = [
  { label: "Mid-Sem", offsetDays: 14, chipLabel: "Mid-Sem (+14d)" },
  { label: "End-Sem", offsetDays: 45, chipLabel: "End-Sem (+45d)" },
  { label: "GATE", offsetDays: 90, chipLabel: "GATE (+90d)" },
] as const;

export default function ExamCountdownStrip() {
  const shouldReduce = useReducedMotion();
  const [editorOpen, setEditorOpen] = useState(false);
  const [labelInput, setLabelInput] = useState("Mid-Sem");
  const [dateInput, setDateInput] = useState(() => getSuggestedExamDateYmd(14));

  // Reset transient drawer state when Next.js Activity hides this route.
  useLayoutEffect(() => {
    return () => {
      setEditorOpen(false);
    };
  }, []);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const exams = useSyncExternalStore<ExamCountdownEntry[]>(
    subscribeExamCountdowns,
    readExamCountdowns,
    () => EMPTY_EXAMS
  );

  const flashcardProgress = useSyncExternalStore<FlashcardProgressMap>(
    subscribeFlashcardMastery,
    readFlashcardProgress,
    () => EMPTY_FLASHCARD_PROGRESS
  );

  const customFlashcards = useSyncExternalStore<CustomFlashcardItem[]>(
    subscribeCustomFlashcards,
    readCustomFlashcards,
    () => EMPTY_CUSTOM_FLASHCARDS
  );

  const topicSummaries = useSyncExternalStore<AttemptTopicSummary[]>(
    subscribeAttemptTopicSummaries,
    readAttemptTopicSummariesSnapshot,
    () => EMPTY_ATTEMPT_TOPIC_SUMMARIES
  );

  const dueCount = useMemo(() => {
    if (!isClient) return FLASHCARDS.length;
    const todayYmd = getTodayDateString();
    const allCards = [...customFlashcards, ...FLASHCARDS];
    return allCards.filter((card) =>
      isCardDueToday(flashcardProgress[card.id], todayYmd)
    ).length;
  }, [isClient, flashcardProgress, customFlashcards]);

  const weakestTopic = useMemo(() => {
    if (!isClient || topicSummaries.length === 0) return null;
    return aggregateTopicHeatmap(topicSummaries, []).weakestTopic;
  }, [isClient, topicSummaries]);

  const nearestExam = useMemo(() => {
    if (!isClient || exams.length === 0) return null;
    const mapped = exams.map((exam) => ({
      exam,
      days: computeDaysLeft(exam.dateYmd),
    }));
    return mapped.find((item) => item.days >= 0) ?? mapped[0];
  }, [isClient, exams]);

  const weakestTopicHref = useMemo(() => {
    if (!weakestTopic) return null;
    const params = new URLSearchParams({
      subject: weakestTopic.subject,
      topic: weakestTopic.topic,
      mode: "custom",
    });
    return `/practice?${params.toString()}`;
  }, [weakestTopic]);

  function handleSaveExam(event: FormEvent) {
    event.preventDefault();
    if (!labelInput.trim() || !dateInput) return;
    addExamCountdown(labelInput, dateInput);
    setEditorOpen(false);
  }

  function handleQuickPreset(preset: (typeof QUICK_DATE_PRESETS)[number]) {
    const presetDate = getSuggestedExamDateYmd(preset.offsetDays);
    setLabelInput(preset.label);
    setDateInput(presetDate);
    addExamCountdown(preset.label, presetDate);
    setEditorOpen(false);
  }

  const hasExams = isClient && exams.length > 0 && nearestExam !== null;
  const urgencyRatio =
    nearestExam === null
      ? 0
      : nearestExam.days <= 0
      ? 1
      : Math.max(
          0.1,
          Math.min(1, (90 - Math.min(nearestExam.days, 90)) / 90)
        );

  const nearestDaysLabel =
    nearestExam === null
      ? ""
      : nearestExam.days < 0
      ? "Completed"
      : nearestExam.days === 0
      ? "Today"
      : nearestExam.days === 1
      ? "1 day remaining"
      : `${nearestExam.days} days remaining`;

  return (
    <section
      aria-label="Exam countdown and daily study session"
      className="border-b border-[var(--color-border)] bg-[var(--color-bg-base)]/85"
    >
      <div className="mx-auto w-full max-w-[1800px] px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
        <div className="sheen-surface rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Exam Countdowns with tactile AnimatePresence + layout */}
            <LayoutGroup id="exam-countdown-chips">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Exam Countdowns
                </span>

                <motion.div
                  layout
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {isClient && exams.length > 0 ? (
                      exams.map((exam) => {
                        const days = computeDaysLeft(exam.dateYmd);
                        const badgeText =
                          days < 0
                            ? "Completed"
                            : days === 0
                            ? "Today"
                            : days === 1
                            ? "1d left"
                            : `${days}d left`;

                        return (
                          <motion.span
                            key={exam.id}
                            layout
                            initial={
                              shouldReduce
                                ? { opacity: 1 }
                                : { opacity: 0, scale: 0.9, y: 4 }
                            }
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={
                              shouldReduce
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.88, y: -2 }
                            }
                            transition={
                              shouldReduce ? { duration: 0 } : EXEC_SPRING
                            }
                            data-exam-countdown-badge={exam.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] py-0.5 pr-1.5 pl-2.5 text-xs will-change-transform"
                          >
                            <span className="font-semibold text-[var(--color-text-primary)]">
                              {exam.label}
                            </span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-mono text-[0.68rem] font-bold ${
                                days <= 7 && days >= 0
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                              }`}
                            >
                              {badgeText}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${exam.label} countdown`}
                              onClick={() => removeExamCountdown(exam.id)}
                              className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[0.68rem] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-muted)] hover:text-rose-700"
                            >
                              ×
                            </button>
                          </motion.span>
                        );
                      })
                    ) : (
                      <motion.span
                        key="empty-countdown-hint"
                        layout
                        initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
                        transition={
                          shouldReduce ? { duration: 0 } : { duration: 0.16 }
                        }
                        className="text-xs text-[var(--color-text-secondary)]"
                      >
                        Track up to 3 upcoming exam dates locally.
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>

                {(!isClient || exams.length < MAX_EXAM_COUNTDOWNS) && (
                  <motion.button
                    layout={!shouldReduce}
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    type="button"
                    id="exam-countdown-add-btn"
                    aria-expanded={editorOpen}
                    onClick={() => setEditorOpen((v) => !v)}
                    className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
                  >
                    {editorOpen ? "Close" : "+ Set Exam Date"}
                  </motion.button>
                )}
              </div>
            </LayoutGroup>

            {/* Right: Days Remaining Badge + Smart Cue + 1-Click Today's 20-Min Session */}
            <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
              {hasExams && nearestExam ? (
                <>
                  <span
                    data-exam-days-remaining-badge="true"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      nearestExam.days <= 7 && nearestExam.days >= 0
                        ? "border-amber-200 bg-amber-50 text-amber-900"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)]"
                    }`}
                  >
                    <span>{nearestExam.exam.label}</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--color-text-muted)]"
                    >
                      ·
                    </span>
                    <span className="font-mono text-[0.7rem] text-[var(--color-accent)]">
                      {nearestDaysLabel}
                    </span>
                  </span>

                  <div
                    data-exam-smart-cue="true"
                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]"
                  >
                    <Link
                      href="/flashcards?subject=Due+Today"
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-primary)] no-underline hover:text-[var(--color-accent)]"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
                      />
                      <span className="font-mono font-bold text-[var(--color-accent)]">
                        {dueCount}
                      </span>
                      <span>due {dueCount === 1 ? "card" : "cards"}</span>
                    </Link>

                    <span
                      aria-hidden="true"
                      className="text-[var(--color-text-muted)]"
                    >
                      ·
                    </span>

                    {weakestTopic && weakestTopicHref ? (
                      <Link
                        href={weakestTopicHref}
                        data-smart-cue-weak-topic="true"
                        className="inline-flex items-center gap-1 font-medium text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
                      >
                        <span>Weakest:</span>
                        <strong className="font-semibold text-[var(--color-text-primary)]">
                          {weakestTopic.topic}
                        </strong>
                        {weakestTopic.accuracyPct !== null && (
                          <span className="font-mono text-[0.68rem] text-[var(--color-text-muted)]">
                            ({weakestTopic.accuracyPct}%)
                          </span>
                        )}
                      </Link>
                    ) : (
                      <span className="text-[var(--color-text-muted)]">
                        Timed focus ready
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <Link
                  href="/flashcards?subject=Due+Today"
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--color-accent)]"
                  />
                  <span>Due Flashcards</span>
                  <span className="rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 font-mono text-[0.68rem] font-bold text-[var(--color-accent)]">
                    {dueCount}
                  </span>
                </Link>
              )}

              <Link
                id="launch-20min-session-btn"
                href="/practice?mode=exam&count=10&timer=20&drill=1&title=Today%27s%2020-Min%20Session"
                className="inline-flex items-center justify-center rounded-lg bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[var(--color-accent-hover)]"
              >
                Start Today&apos;s 20-Min Session →
              </Link>
            </div>
          </div>

          {/* Sleek thin GPU-composited progress/urgency bar when at least 1 exam date is set */}
          <AnimatePresence initial={false}>
            {hasExams && nearestExam && (
              <motion.div
                key="exam-urgency-bar"
                data-exam-urgency-bar="true"
                initial={
                  shouldReduce ? { opacity: 1 } : { opacity: 0, y: -3 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={
                  shouldReduce
                    ? { duration: 0 }
                    : { duration: 0.2, ease: EXEC_EASE }
                }
                aria-label={`${nearestExam.exam.label} urgency timeline`}
                className="mt-2.5 flex items-center gap-3 border-t border-[var(--color-border)]/70 pt-2"
              >
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
                  <motion.div
                    initial={
                      shouldReduce
                        ? { scaleX: urgencyRatio }
                        : { scaleX: 0 }
                    }
                    animate={{ scaleX: urgencyRatio }}
                    transition={
                      shouldReduce
                        ? { duration: 0 }
                        : { duration: 0.45, ease: EXEC_EASE }
                    }
                    className={`h-full w-full origin-left rounded-full will-change-transform ${
                      nearestExam.days <= 7 && nearestExam.days >= 0
                        ? "bg-amber-600"
                        : "bg-[var(--color-accent)]"
                    }`}
                  />
                </div>
                <span className="shrink-0 font-mono text-[0.66rem] font-medium text-[var(--color-text-muted)]">
                  {nearestExam.days <= 0
                    ? "Exam day"
                    : nearestExam.days <= 7
                    ? "Final sprint"
                    : nearestExam.days <= 30
                    ? "Active prep"
                    : "Early horizon"}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Inline Exam Date Editor Drawer with 1-Click Quick Preset Chips */}
        <AnimatePresence initial={false}>
          {editorOpen && (
            <motion.form
              onSubmit={handleSaveExam}
              initial={
                shouldReduce ? { opacity: 1 } : { opacity: 0, y: -6 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.18, ease: EXEC_EASE }
              }
              className="will-change-transform"
            >
              <div className="mt-2.5 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-end lg:justify-between">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <span className="mb-1 block text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                      1-Click Quick Presets
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_DATE_PRESETS.map((preset) => (
                        <button
                          key={preset.chipLabel}
                          type="button"
                          data-exam-preset={preset.label}
                          onClick={() => handleQuickPreset(preset)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            labelInput === preset.label
                              ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                              : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                          }`}
                        >
                          {preset.chipLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="exam-countdown-label"
                      className="mb-1 block text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase"
                    >
                      Exam Label
                    </label>
                    <input
                      id="exam-countdown-label"
                      type="text"
                      maxLength={28}
                      required
                      value={labelInput}
                      onChange={(e) => setLabelInput(e.target.value)}
                      placeholder="e.g. Mid-Sem"
                      className="w-36 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="exam-countdown-date"
                      className="mb-1 block text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase"
                    >
                      Exam Date
                    </label>
                    <input
                      id="exam-countdown-date"
                      type="date"
                      required
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                  >
                    Save Countdown
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
