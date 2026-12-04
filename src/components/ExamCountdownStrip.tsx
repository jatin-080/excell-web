"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { EXEC_EASE } from "@/components/MotionPrimitives";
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
  EMPTY_FLASHCARD_PROGRESS,
  getTodayDateString,
  isCardDueToday,
  readFlashcardProgress,
  subscribeFlashcardMastery,
  type FlashcardProgressMap,
} from "@/lib/flashcardStorage";

const emptySubscribe = () => () => {};
const EMPTY_EXAMS: ExamCountdownEntry[] = [];
const EXAM_PRESETS = ["Mid-Sem", "End-Sem", "GATE"] as const;

export default function ExamCountdownStrip() {
  const shouldReduce = useReducedMotion();
  const [editorOpen, setEditorOpen] = useState(false);
  const [labelInput, setLabelInput] = useState("Mid-Sem");
  const [dateInput, setDateInput] = useState(() => getSuggestedExamDateYmd(21));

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

  const dueCount = useMemo(() => {
    if (!isClient) return FLASHCARDS.length;
    const todayYmd = getTodayDateString();
    return FLASHCARDS.filter((card) =>
      isCardDueToday(flashcardProgress[card.id], todayYmd)
    ).length;
  }, [isClient, flashcardProgress]);

  function handleSaveExam(event: FormEvent) {
    event.preventDefault();
    if (!labelInput.trim() || !dateInput) return;
    addExamCountdown(labelInput, dateInput);
    setEditorOpen(false);
  }

  return (
    <section
      aria-label="Exam countdown and daily study session"
      className="border-b border-[var(--color-border)] bg-[var(--color-bg-base)]/85"
    >
      <div className="mx-auto w-full max-w-[1800px] px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
        <div className="sheen-surface flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Exam Countdowns */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
              Exam Countdowns
            </span>

            {isClient && exams.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {exams.map((exam) => {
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
                    <span
                      key={exam.id}
                      data-exam-countdown-badge={exam.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] py-0.5 pr-1.5 pl-2.5 text-xs"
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
                    </span>
                  );
                })}
              </div>
            ) : (
              <span className="text-xs text-[var(--color-text-secondary)]">
                Track up to 3 upcoming exam dates locally.
              </span>
            )}

            {(!isClient || exams.length < MAX_EXAM_COUNTDOWNS) && (
              <button
                type="button"
                id="exam-countdown-add-btn"
                aria-expanded={editorOpen}
                onClick={() => setEditorOpen((v) => !v)}
                className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
              >
                {editorOpen ? "Close" : "+ Set Exam Date"}
              </button>
            )}
          </div>

          {/* Right: Due Leitner Flashcards + 1-Click Today's 20-Min Session */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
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

            <Link
              id="launch-20min-session-btn"
              href="/practice?mode=exam&count=10&timer=20&drill=1&title=Today%27s%2020-Min%20Session"
              className="inline-flex items-center justify-center rounded-lg bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              Start Today&apos;s 20-Min Session →
            </Link>
          </div>
        </div>

        {/* Inline Exam Date Editor Drawer */}
        <AnimatePresence initial={false}>
          {editorOpen && (
            <motion.form
              onSubmit={handleSaveExam}
              initial={
                shouldReduce ? { opacity: 1 } : { opacity: 0, height: 0 }
              }
              animate={{ opacity: 1, height: "auto" }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.18, ease: EXEC_EASE }
              }
              className="overflow-hidden"
            >
              <div className="mt-2.5 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <span className="mb-1 block text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                      Quick Presets
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {EXAM_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setLabelInput(preset)}
                          className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            labelInput === preset
                              ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                              : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)]"
                          }`}
                        >
                          {preset}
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
