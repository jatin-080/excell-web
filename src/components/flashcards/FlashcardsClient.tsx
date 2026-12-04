"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import PinToggleButton from "@/components/PinToggleButton";
import {
  copyTextWithFallback,
  normalizeFormulaForCopy,
} from "@/lib/clipboard";
import {
  FLASHCARD_SUBJECTS,
  FLASHCARDS,
  type FlashcardItem,
  type FlashcardSubject,
} from "@/data/flashcards";
import {
  EMPTY_CUSTOM_FLASHCARDS,
  EMPTY_FLASHCARD_PROGRESS,
  FLASHCARD_DAILY_GOAL_TARGET,
  clearFlashcardMastery,
  getLeitnerIntervalLabel,
  getTodayDateString,
  isCardDueToday,
  readCustomFlashcards,
  readFlashcardDailyReview,
  readFlashcardProgress,
  recordCardRating,
  recordLeitnerBoxRating,
  removeCustomFlashcard,
  subscribeCustomFlashcards,
  subscribeFlashcardDailyReview,
  subscribeFlashcardMastery,
  type CustomFlashcardItem,
  type FlashcardDailyReview,
  type FlashcardMasteryStatus,
  type FlashcardProgressMap,
  type LeitnerBox,
} from "@/lib/flashcardStorage";

type SubjectFilter =
  | "All"
  | "Due Today"
  | "Custom"
  | FlashcardSubject
  | "Review Queue";

type AnyFlashcardItem = FlashcardItem | CustomFlashcardItem;

function isCustomFlashcard(card: AnyFlashcardItem): card is CustomFlashcardItem {
  return "isCustom" in card && card.isCustom === true;
}

const emptySubscribe = () => () => {};
const EMPTY_DAILY: FlashcardDailyReview = { date: "", reviewedCount: 0 };

function shuffleArray<T>(items: ReadonlyArray<T>): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 40 : -40,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.24,
      ease: EXEC_EASE,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -40 : 40,
    transition: {
      duration: 0.18,
      ease: EXEC_EASE,
    },
  }),
};

function FlashcardsInner({ initialSubject }: { initialSubject: SubjectFilter }) {
  const shouldReduce = useReducedMotion();
  const [subjectFilter, setSubjectFilter] =
    useState<SubjectFilter>(initialSubject);
  const [shuffleOn, setShuffleOn] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  const isLoaded = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const progressMap = useSyncExternalStore<FlashcardProgressMap>(
    subscribeFlashcardMastery,
    readFlashcardProgress,
    () => EMPTY_FLASHCARD_PROGRESS
  );

  const dailyReview = useSyncExternalStore<FlashcardDailyReview>(
    subscribeFlashcardDailyReview,
    readFlashcardDailyReview,
    () => EMPTY_DAILY
  );

  const customCards = useSyncExternalStore<CustomFlashcardItem[]>(
    subscribeCustomFlashcards,
    readCustomFlashcards,
    () => EMPTY_CUSTOM_FLASHCARDS
  );

  const allCards = useMemo<AnyFlashcardItem[]>(
    () => (isLoaded ? [...customCards, ...FLASHCARDS] : [...FLASHCARDS]),
    [isLoaded, customCards]
  );

  const todayYmd = isLoaded ? getTodayDateString() : "";

  const dueTodayCount = useMemo(
    () =>
      isLoaded
        ? allCards.filter((c) => isCardDueToday(progressMap[c.id], todayYmd))
            .length
        : FLASHCARDS.length,
    [isLoaded, allCards, progressMap, todayYmd]
  );

  const reviewAgainCount = useMemo(
    () =>
      allCards.filter((c) => progressMap[c.id]?.status === "review_again")
        .length,
    [allCards, progressMap]
  );

  const gotItCount = useMemo(
    () =>
      allCards.filter((c) => progressMap[c.id]?.status === "got_it").length,
    [allCards, progressMap]
  );

  const filteredDeck: AnyFlashcardItem[] = useMemo(() => {
    const base = allCards.filter((card) => {
      if (subjectFilter === "All") return true;
      if (subjectFilter === "Custom") {
        return isCustomFlashcard(card);
      }
      if (subjectFilter === "Due Today") {
        return !isLoaded || isCardDueToday(progressMap[card.id], todayYmd);
      }
      if (subjectFilter === "Review Queue") {
        return progressMap[card.id]?.status === "review_again";
      }
      return card.subject === subjectFilter;
    });

    if (!shuffleOn || shuffleSeed === 0) {
      return base;
    }
    return shuffleArray(base);
  }, [allCards, subjectFilter, progressMap, isLoaded, todayYmd, shuffleOn, shuffleSeed]);

  const safeIndex =
    filteredDeck.length === 0
      ? 0
      : Math.min(currentIndex, filteredDeck.length - 1);
  const activeCard = filteredDeck[safeIndex] ?? null;

  const goToPrev = useCallback(() => {
    if (filteredDeck.length === 0) return;
    setSlideDirection(-1);
    setCurrentIndex((idx) =>
      idx <= 0 ? filteredDeck.length - 1 : idx - 1
    );
    setIsFlipped(false);
  }, [filteredDeck.length]);

  const goToNext = useCallback(() => {
    if (filteredDeck.length === 0) return;
    setSlideDirection(1);
    setCurrentIndex((idx) =>
      idx >= filteredDeck.length - 1 ? 0 : idx + 1
    );
    setIsFlipped(false);
  }, [filteredDeck.length]);

  const toggleFlip = useCallback(() => {
    if (!activeCard) return;
    setIsFlipped((prev) => !prev);
  }, [activeCard]);

  const handleSelectBoxRating = useCallback(
    (box: LeitnerBox) => {
      if (!activeCard) return;
      recordLeitnerBoxRating(activeCard.id, box);
      if (filteredDeck.length > 1) {
        setSlideDirection(1);
        setCurrentIndex((idx) =>
          idx >= filteredDeck.length - 1 ? 0 : idx + 1
        );
        setIsFlipped(false);
      }
    },
    [activeCard, filteredDeck.length]
  );

  // Keyboard shortcuts: Space to flip, ArrowLeft/ArrowRight to navigate, 1-4 Leitner rating
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target instanceof HTMLElement ? event.target : null;
      const activeEl =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      const isTypingTarget = (el: HTMLElement | null) =>
        Boolean(
          el &&
            (el.tagName === "INPUT" ||
              el.tagName === "TEXTAREA" ||
              el.tagName === "SELECT" ||
              el.isContentEditable)
        );

      if (isTypingTarget(target) || isTypingTarget(activeEl)) return;

      if (event.code === "Space" || event.key === " ") {
        if (
          target?.closest("button, a") ||
          activeEl?.closest("button, a")
        ) {
          return;
        }
        event.preventDefault();
        toggleFlip();
        return;
      }

      if (event.key === "1" || event.key === "2" || event.key === "3" || event.key === "4") {
        event.preventDefault();
        handleSelectBoxRating(Number(event.key) as LeitnerBox);
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToPrev();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [toggleFlip, goToPrev, goToNext, handleSelectBoxRating]);

  function handleSelectFilter(filter: SubjectFilter) {
    setSubjectFilter(filter);
    setSlideDirection(1);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  function handleToggleShuffle() {
    if (!shuffleOn) {
      setShuffleOn(true);
      setShuffleSeed((s) => s + 1);
    } else {
      setShuffleOn(false);
    }
    setSlideDirection(1);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  function handleMarkMastery(status: FlashcardMasteryStatus) {
    if (!activeCard) return;
    recordCardRating(activeCard.id, status);

    if (filteredDeck.length > 1) {
      setSlideDirection(1);
      setCurrentIndex((idx) =>
        idx >= filteredDeck.length - 1 ? 0 : idx + 1
      );
      setIsFlipped(false);
    }
  }

  function handleResetMastery() {
    clearFlashcardMastery();
    if (subjectFilter === "Review Queue" || subjectFilter === "Due Today") {
      setSubjectFilter("All");
    }
    setSlideDirection(-1);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  function handleCopyFormula(card: FlashcardItem) {
    const text = normalizeFormulaForCopy(card.formulaRule);
    void copyTextWithFallback(text).then((copied) => {
      if (!copied) return;
      setCopiedCardId(card.id);
      window.setTimeout(() => {
        setCopiedCardId((cur) => (cur === card.id ? null : cur));
      }, 1800);
    });
  }

  function handlePrintTwoColFormulaSheet() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    document.documentElement.dataset.printMode = "formula-sheet-2col";
    const cleanup = () => {
      delete document.documentElement.dataset.printMode;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    window.requestAnimationFrame(() => {
      window.print();
      window.setTimeout(cleanup, 1500);
    });
  }

  function handleDeleteCustomCard(cardId: string) {
    removeCustomFlashcard(cardId);
    setIsFlipped(false);
    setCurrentIndex((idx) => Math.max(0, Math.min(idx, filteredDeck.length - 2)));
  }

  const totalCardCount = allCards.length;
  const masteryPct =
    totalCardCount > 0 ? Math.round((gotItCount / totalCardCount) * 100) : 0;
  const currentEntry = activeCard ? progressMap[activeCard.id] : undefined;
  const currentMastery = currentEntry?.status;
  const currentIntervalLabel = getLeitnerIntervalLabel(currentEntry);
  const dailyCount = isLoaded ? dailyReview.reviewedCount : 0;
  const isCurrentCustom = activeCard ? isCustomFlashcard(activeCard) : false;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      <div data-print-hide-on-formula-sheet="true">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Quick-Recall Mode
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Engineering Formula Flashcards
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            {totalCardCount} recall cards across core circuits, digital logic,
            signals, mathematics, and C programming
            {isLoaded && customCards.length > 0
              ? ` (including ${customCards.length} saved custom ${
                  customCards.length === 1 ? "card" : "cards"
                })`
              : ""}
            .
          </p>
        </div>

        {/* Live Mastery Progress Card */}
        <div className="w-full shrink-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3.5 shadow-[var(--shadow-card)] sm:w-72">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--color-text-primary)]">
              Deck Mastery
            </span>
            <span className="font-mono font-bold text-[var(--color-accent)]">
              {isLoaded
                ? `${gotItCount}/${totalCardCount} (${masteryPct}%)`
                : `0/${FLASHCARDS.length}`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Flashcard deck mastery progress"
            aria-valuenow={isLoaded ? masteryPct : 0}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]"
          >
            <motion.div
              data-print-bar="true"
              className="h-full rounded-full bg-[var(--color-accent)]"
              style={
                {
                  "--print-width": `${isLoaded ? masteryPct : 0}%`,
                } as CSSProperties
              }
              initial={{ width: "0%" }}
              animate={{ width: `${isLoaded ? masteryPct : 0}%` }}
              transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[0.7rem] text-[var(--color-text-muted)]">
            <span>
              Daily goal: {dailyCount}/{FLASHCARD_DAILY_GOAL_TARGET} ·{" "}
              {isLoaded ? reviewAgainCount : 0} review
            </span>
            {isLoaded && (gotItCount > 0 || reviewAgainCount > 0) && (
              <button
                type="button"
                onClick={handleResetMastery}
                className="cursor-pointer border-0 bg-transparent p-0 text-[0.7rem] font-semibold text-rose-700 hover:underline"
              >
                Reset Mastery
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar & Shuffle Toggle */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <LayoutGroup id="flashcard-subject-filters">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectFilter("All")}
              className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                subjectFilter === "All"
                  ? "border-[var(--color-accent)] text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              {subjectFilter === "All" && (
                <motion.span
                  layoutId="flashcard-subject-pill"
                  transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                />
              )}
              <span className="relative z-10">All ({totalCardCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectFilter("Due Today")}
              className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                subjectFilter === "Due Today"
                  ? "border-[var(--color-accent)] text-white"
                  : "border-[var(--color-accent)]/35 bg-[var(--color-accent-light)]/75 text-[var(--color-accent)] hover:border-[var(--color-accent)]"
              }`}
            >
              {subjectFilter === "Due Today" && (
                <motion.span
                  layoutId="flashcard-subject-pill"
                  transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                />
              )}
              <span className="relative z-10">
                Due Today ({dueTodayCount})
              </span>
            </button>

            {isLoaded && customCards.length > 0 && (
              <button
                type="button"
                data-flashcard-filter-custom="true"
                onClick={() => handleSelectFilter("Custom")}
                className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  subjectFilter === "Custom"
                    ? "border-[var(--color-accent)] text-white"
                    : "border-[var(--color-accent)]/35 bg-[var(--color-bg-base)] text-[var(--color-accent)] hover:border-[var(--color-accent)]"
                }`}
              >
                {subjectFilter === "Custom" && (
                  <motion.span
                    layoutId="flashcard-subject-pill"
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                  />
                )}
                <span className="relative z-10">
                  Custom ({customCards.length})
                </span>
              </button>
            )}

            {FLASHCARD_SUBJECTS.map((subj) => {
              const active = subjectFilter === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => handleSelectFilter(subj)}
                  className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--color-accent)] text-white"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="flashcard-subject-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                    />
                  )}
                  <span className="relative z-10">{subj}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleSelectFilter("Review Queue")}
              className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                subjectFilter === "Review Queue"
                  ? "border-amber-600 text-white"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-300"
              }`}
            >
              {subjectFilter === "Review Queue" && (
                <motion.span
                  layoutId="flashcard-subject-pill"
                  transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[7px] bg-amber-600"
                />
              )}
              <span className="relative z-10">
                Review Again ({isLoaded ? reviewAgainCount : 0})
              </span>
            </button>
          </div>
        </LayoutGroup>

        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <button
            type="button"
            disabled={filteredDeck.length === 0}
            onClick={handlePrintTwoColFormulaSheet}
            className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Print 2-Col Formula Sheet
          </button>

          <button
            type="button"
            aria-pressed={shuffleOn}
            onClick={handleToggleShuffle}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              shuffleOn
                ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            {shuffleOn ? "Shuffle: On" : "Shuffle: Off"}
          </button>

          {shuffleOn && (
            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setSlideDirection(1);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Re-shuffle
            </button>
          )}
        </div>
      </div>

      {/* Main Flashcard Stage */}
      {!activeCard ? (
        <section
          data-flashcards-empty-state={subjectFilter}
          className="mx-auto max-w-2xl rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center shadow-[var(--shadow-card)]"
        >
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-accent)]">
            {subjectFilter === "Due Today" ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7.5" />
                <polyline points="6.8 10.2 9.1 12.5 13.5 7.8" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4.5" width="14" height="11" rx="2" />
                <line x1="6.5" y1="8.5" x2="13.5" y2="8.5" />
                <line x1="6.5" y1="11.5" x2="11" y2="11.5" />
              </svg>
            )}
          </div>
          <h2 className="mt-0 mb-1.5 text-lg font-bold text-[var(--color-text-primary)]">
            {subjectFilter === "Due Today"
              ? "All due cards completed for today"
              : subjectFilter === "Review Queue"
              ? "Review Queue is clear"
              : subjectFilter === "Custom"
              ? "No custom flashcards saved yet"
              : `No cards in ${subjectFilter}`}
          </h2>
          <p className="mx-auto mt-0 mb-5 max-w-md text-sm text-[var(--color-text-secondary)]">
            {subjectFilter === "Due Today"
              ? "Your scheduled Leitner cards are caught up for today. Browse all decks anytime for extra practice."
              : subjectFilter === "Review Queue"
              ? "Mark any card with “Review Again” during study to collect tricky formulas here."
              : subjectFilter === "Custom"
              ? "Use “+ Send to Flashcards” in PYQs, Stage 4 Review, or the Mistake Notebook to build custom cards."
              : "Switch back to all decks to continue studying formula cards."}
          </p>
          <button
            type="button"
            onClick={() => handleSelectFilter("All")}
            className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
          >
            Browse All Flashcards →
          </button>
        </section>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Card Status Meta */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                Card {safeIndex + 1} of {filteredDeck.length}
              </span>
              {isCurrentCustom && (
                <span
                  data-custom-flashcard-badge="true"
                  className="rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.66rem] font-bold tracking-wide text-[var(--color-accent)] uppercase"
                >
                  Custom
                </span>
              )}
              <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)]">
                Leitner: {currentIntervalLabel}
              </span>
              {currentMastery === "got_it" && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[0.68rem] font-semibold text-emerald-800">
                  Mastered
                </span>
              )}
              {currentMastery === "review_again" && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.68rem] font-semibold text-amber-800">
                  Marked for Review
                </span>
              )}
            </div>

            <span className="hidden text-[0.72rem] text-[var(--color-text-muted)] sm:inline">
              Shortcuts:{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                Space
              </kbd>{" "}
              flip ·{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                1–4
              </kbd>{" "}
              Leitner ·{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                ←
              </kbd>{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                →
              </kbd>{" "}
              nav
            </span>
          </div>

          {/* 3D Perspective Flashcard Stage with Directional Slide Transition */}
          <div style={{ perspective: 1200 }}>
            <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
              <motion.div
                key={activeCard.id}
                custom={slideDirection}
                variants={shouldReduce ? undefined : SLIDE_VARIANTS}
                initial={shouldReduce ? false : "enter"}
                animate={shouldReduce ? { opacity: 1 } : "center"}
                exit={shouldReduce ? { opacity: 0 } : "exit"}
              >
                <button
                  type="button"
                  onClick={toggleFlip}
                  aria-pressed={isFlipped}
                  aria-label={
                    isFlipped
                      ? `Flashcard answer: ${activeCard.topic}. Click or press Space to see prompt.`
                      : `Flashcard prompt: ${activeCard.topic}. Click or press Space to reveal formula.`
                  }
                  className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
                >
                  <motion.div
                    className="grid w-full grid-cols-1 grid-rows-1"
                    style={{ transformStyle: "preserve-3d" }}
                    animate={
                      shouldReduce
                        ? { rotateY: 0 }
                        : { rotateY: isFlipped ? 180 : 0 }
                    }
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                  >
                    {/* Front Face: Prompt / Concept */}
                    <div
                      aria-hidden={isFlipped}
                      style={{
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                      }}
                      className={`col-start-1 row-start-1 flex min-h-[290px] w-full flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--color-accent)]/60 sm:min-h-[330px] sm:p-8 ${
                        shouldReduce && isFlipped ? "hidden" : ""
                      }`}
                    >
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[var(--color-accent-light)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
                            {activeCard.subject}
                          </span>
                          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                            {activeCard.topic}
                          </span>
                        </div>
                        <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-0.5 text-[0.68rem] font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
                          Prompt / Concept
                        </span>
                      </div>

                      <div className="my-auto py-5">
                        <MathText
                          text={activeCard.concept}
                          className="text-base font-medium leading-relaxed text-[var(--color-text-primary)] sm:text-lg"
                        />
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
                        <span>Tap card or press Space to reveal formula</span>
                        <span className="font-semibold text-[var(--color-accent)]">
                          Flip Card ↻
                        </span>
                      </div>
                    </div>

                    {/* Back Face: Formula / Key Rule */}
                    <div
                      aria-hidden={!isFlipped}
                      style={
                        shouldReduce
                          ? undefined
                          : {
                              backfaceVisibility: "hidden",
                              WebkitBackfaceVisibility: "hidden",
                              transform: "rotateY(180deg)",
                            }
                      }
                      className={`col-start-1 row-start-1 flex min-h-[290px] w-full flex-col justify-between rounded-2xl border border-[var(--color-accent)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-card)] sm:min-h-[330px] sm:p-8 ${
                        shouldReduce && !isFlipped ? "hidden" : ""
                      }`}
                    >
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[var(--color-accent-light)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
                            {activeCard.subject}
                          </span>
                          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                            {activeCard.topic}
                          </span>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[0.68rem] font-bold tracking-wider text-emerald-800 uppercase">
                          Formula / Key Rule
                        </span>
                      </div>

                      <div className="my-auto space-y-3 py-5">
                        <MathText
                          text={activeCard.formulaRule}
                          className="text-sm font-medium leading-relaxed text-[var(--color-text-primary)] sm:text-base"
                        />
                        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                          <strong className="text-[var(--color-text-primary)]">
                            Key Note:
                          </strong>{" "}
                          <MathText text={activeCard.quickNote} inline />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
                        <span>Tap card or press Space to flip back</span>
                        <span className="font-semibold text-[var(--color-accent)]">
                          Show Concept ↺
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </button>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Controls: Prev / Mastery Buttons / Next */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={goToPrev}
                className="flex-1 cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] sm:flex-none"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="flex-1 cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] sm:flex-none"
              >
                Next →
              </button>
              <button
                type="button"
                onClick={() => handleCopyFormula(activeCard)}
                className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                {copiedCardId === activeCard.id
                  ? "Copied ✓"
                  : "Copy Formula"}
              </button>
              <PinToggleButton
                id={`pin-fc-${activeCard.id}`}
                sourceType="flashcard"
                subject={activeCard.subject}
                title={activeCard.topic}
                content={activeCard.formulaRule}
                note={activeCard.quickNote}
                href={`/flashcards?subject=${encodeURIComponent(activeCard.subject)}`}
              />
              {isCurrentCustom && (
                <button
                  type="button"
                  data-delete-custom-flashcard={activeCard.id}
                  onClick={() => handleDeleteCustomCard(activeCard.id)}
                  className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Delete Card
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="mr-1 hidden items-center gap-1 sm:flex" aria-label="Leitner box shortcuts 1 to 4">
                {(
                  [
                    { box: 1, label: "1·Today" },
                    { box: 2, label: "2·2d" },
                    { box: 3, label: "3·5d" },
                    { box: 4, label: "4·14d" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.box}
                    type="button"
                    onClick={() => handleSelectBoxRating(item.box)}
                    className={`cursor-pointer rounded border px-2 py-1.5 font-mono text-[0.68rem] font-semibold transition-colors ${
                      currentEntry?.box === item.box
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleMarkMastery("review_again")}
                className={`flex-1 cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-none ${
                  currentMastery === "review_again"
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                Review Again
              </button>
              <button
                type="button"
                onClick={() => handleMarkMastery("got_it")}
                className={`flex-1 cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-none ${
                  currentMastery === "got_it"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                ✓ Got It
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Printable 2-Column A4 Night-Before-Exam Flashcard Formula Sheet */}
      <section
        data-formula-sheet-print="true"
        aria-hidden="true"
        className="hidden"
      >
        <div className="mb-3 border-b border-slate-300 pb-2">
          <h2 className="m-0 text-base font-bold text-slate-900">
            EXCELL Flashcard Formula Sheet ({subjectFilter})
          </h2>
          <p className="m-0 text-[11px] text-slate-600">
            {filteredDeck.length} cards compiled in compact 2-column A4 layout
          </p>
        </div>
        <div className="formula-sheet-2col-grid">
          {filteredDeck.map((card) => (
            <div key={`print-${card.id}`} className="formula-sheet-card">
              <div className="font-semibold text-slate-900">
                {card.subject} · {card.topic}
              </div>
              <div className="mt-0.5 text-slate-900">
                <MathText text={card.formulaRule} />
              </div>
              <div className="mt-0.5 text-[10px] text-slate-600">
                <MathText text={card.quickNote} inline />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function resolveInitialSubject(raw: string | null): SubjectFilter {
  if (!raw) return "All";
  const normalized = raw.trim().toLowerCase();
  if (normalized === "due today" || normalized === "due") return "Due Today";
  if (normalized === "custom") return "Custom";
  if (normalized === "review queue" || normalized === "review") {
    return "Review Queue";
  }
  const matched = FLASHCARD_SUBJECTS.find(
    (s) => s.toLowerCase() === normalized
  );
  return matched ?? "All";
}

function FlashcardsWithParams() {
  const searchParams = useSearchParams();
  const initialSubject = resolveInitialSubject(searchParams.get("subject"));
  return <FlashcardsInner key={initialSubject} initialSubject={initialSubject} />;
}

export default function FlashcardsClient() {
  return (
    <Suspense fallback={<FlashcardsInner initialSubject="All" />}>
      <FlashcardsWithParams />
    </Suspense>
  );
}
