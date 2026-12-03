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
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  FLASHCARD_SUBJECTS,
  FLASHCARDS,
  type FlashcardItem,
  type FlashcardSubject,
} from "@/data/flashcards";
import {
  EMPTY_FLASHCARD_MASTERY,
  clearFlashcardMastery,
  readFlashcardMastery,
  subscribeFlashcardMastery,
  writeFlashcardMastery,
  type FlashcardMasteryMap,
  type FlashcardMasteryStatus,
} from "@/lib/flashcardStorage";

type SubjectFilter = "All" | FlashcardSubject | "Review Queue";

const emptySubscribe = () => () => {};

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

  const isLoaded = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const masteryMap = useSyncExternalStore(
    subscribeFlashcardMastery,
    readFlashcardMastery,
    () => EMPTY_FLASHCARD_MASTERY
  );

  const reviewAgainCount = useMemo(
    () =>
      FLASHCARDS.filter((c) => masteryMap[c.id] === "review_again").length,
    [masteryMap]
  );

  const gotItCount = useMemo(
    () => FLASHCARDS.filter((c) => masteryMap[c.id] === "got_it").length,
    [masteryMap]
  );

  const filteredDeck: FlashcardItem[] = useMemo(() => {
    const base = FLASHCARDS.filter((card) => {
      if (subjectFilter === "All") return true;
      if (subjectFilter === "Review Queue") {
        return masteryMap[card.id] === "review_again";
      }
      return card.subject === subjectFilter;
    });

    if (!shuffleOn || shuffleSeed === 0) {
      return base;
    }
    return shuffleArray(base);
  }, [subjectFilter, masteryMap, shuffleOn, shuffleSeed]);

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

  // Keyboard shortcuts: Space to flip, ArrowLeft/ArrowRight to navigate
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
  }, [toggleFlip, goToPrev, goToNext]);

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
    const nextMap: FlashcardMasteryMap = {
      ...masteryMap,
      [activeCard.id]: status,
    };
    writeFlashcardMastery(nextMap);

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
    if (subjectFilter === "Review Queue") {
      setSubjectFilter("All");
    }
    setSlideDirection(-1);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  const masteryPct = Math.round((gotItCount / FLASHCARDS.length) * 100);
  const currentMastery = activeCard ? masteryMap[activeCard.id] : undefined;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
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
            {FLASHCARDS.length} curated, original recall cards across core
            circuits, digital logic, signals, mathematics, and C programming.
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
                ? `${gotItCount}/${FLASHCARDS.length} (${masteryPct}%)`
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
              className="h-full w-full rounded-full bg-[var(--color-accent)]"
              style={{ transformOrigin: "left center" }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: isLoaded ? masteryPct / 100 : 0 }}
              transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[0.7rem] text-[var(--color-text-muted)]">
            <span>{isLoaded ? reviewAgainCount : 0} marked for review</span>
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
              <span className="relative z-10">All ({FLASHCARDS.length})</span>
            </button>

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

        <div className="flex items-center justify-between gap-2 lg:justify-end">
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
        <section className="mx-auto max-w-2xl rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <h2 className="mt-0 mb-2 text-lg font-bold text-[var(--color-text-primary)]">
            No cards in the Review Queue
          </h2>
          <p className="mt-0 mb-4 text-sm text-[var(--color-text-secondary)]">
            Mark any flashcard with &ldquo;Review Again&rdquo; while studying to
            collect tricky formulas here.
          </p>
          <button
            type="button"
            onClick={() => handleSelectFilter("All")}
            className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
          >
            Return to All Flashcards
          </button>
        </section>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Card Status Meta */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                Card {safeIndex + 1} of {filteredDeck.length}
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
              to flip ·{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                ←
              </kbd>{" "}
              <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono">
                →
              </kbd>{" "}
              to navigate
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

                      <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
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
            <div className="flex items-center gap-2">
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
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkMastery("review_again")}
                className={`flex-1 cursor-pointer rounded-lg border px-4 py-2 text-xs font-semibold transition-colors sm:flex-none ${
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
                className={`flex-1 cursor-pointer rounded-lg border px-4 py-2 text-xs font-semibold transition-colors sm:flex-none ${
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
  );
}

function resolveInitialSubject(raw: string | null): SubjectFilter {
  if (!raw) return "All";
  const matched = FLASHCARD_SUBJECTS.find(
    (s) => s.toLowerCase() === raw.trim().toLowerCase()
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
