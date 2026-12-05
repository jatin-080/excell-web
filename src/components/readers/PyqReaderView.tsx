"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import PinToggleButton from "@/components/PinToggleButton";
import SendToFlashcardButton from "@/components/SendToFlashcardButton";
import ReaderStudyDeskShell from "@/components/readers/ReaderStudyDeskShell";
import {
  buildSubjectPracticeHref,
  hasDedicatedPracticeBank,
  type PyqPaperItem,
  type SubjectRecord,
} from "@/data/subjects";
import { getPyqProgressiveCues } from "@/lib/questionHints";
import {
  recordSubjectLastActivity,
  resolveFlashcardDeckForSubject,
} from "@/lib/subjectMasteryStorage";

export interface PyqReaderViewProps {
  subject: SubjectRecord;
  activePaper: PyqPaperItem;
}

type RevealStep = 0 | 1 | 2 | 3;

export default function PyqReaderView({
  subject,
  activePaper,
}: PyqReaderViewProps) {
  const shouldReduce = useReducedMotion();
  const [revealSteps, setRevealSteps] = useState<Record<string, RevealStep>>(
    {}
  );
  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [printWithAllSolutions, setPrintWithAllSolutions] =
    useState<boolean>(true);
  const [readProgress, setReadProgress] = useState<number>(0);

  const listRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

  const streamLabel =
    subject.streamSlug === "electronics-engineering" ? "ECE" : "EEE";

  const hasDedicatedBank = hasDedicatedPracticeBank(subject);
  const practiceHref = buildSubjectPracticeHref(subject);

  useEffect(() => {
    recordSubjectLastActivity(subject.slug, {
      title: activePaper.title,
      type: "pyq",
      route: `/pyqs?paper=${encodeURIComponent(activePaper.id)}`,
    });
  }, [subject.slug, activePaper.id, activePaper.title]);

  const allExpanded =
    activePaper.sampleQuestions.length > 0 &&
    activePaper.sampleQuestions.every(
      (q) => (revealSteps[`${activePaper.id}-${q.number}`] ?? 0) === 3
    );

  function setQuestionStep(qNum: number, step: RevealStep) {
    const key = `${activePaper.id}-${qNum}`;
    setRevealSteps((prev) => ({ ...prev, [key]: step }));
  }

  function handleToggleAll() {
    const nextVal: RevealStep = allExpanded ? 0 : 3;
    const nextState: Record<string, RevealStep> = {};
    for (const q of activePaper.sampleQuestions) {
      nextState[`${activePaper.id}-${q.number}`] = nextVal;
    }
    setRevealSteps(nextState);
  }

  function handlePrintWithAllSolutions() {
    setPrintWithAllSolutions(true);
    window.requestAnimationFrame(() => {
      window.print();
    });
  }

  // Reading progress bar tracking relative to the question cards list
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = listRef.current;
      if (!el) {
        setReadProgress(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const totalScrollable = Math.max(1, el.offsetHeight - viewportH * 0.55);
      const scrolledPastTop = Math.max(0, 120 - rect.top);
      const next = Math.min(1, Math.max(0, scrolledPastTop / totalScrollable));
      setReadProgress(next);
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [activePaper.id]);

  // Keyboard navigation: J (next), K (prev), S (advance 3-step reveal)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el.isContentEditable
      );
    };

    const scrollToCard = (idx: number) => {
      const card = cardRefs.current[idx];
      if (card) {
        card.scrollIntoView({
          behavior: shouldReduce ? "auto" : "smooth",
          block: "center",
        });
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        isTypingTarget(event.target) ||
        isTypingTarget(document.activeElement)
      ) {
        return;
      }

      const total = activePaper.sampleQuestions.length;
      if (total === 0) return;

      const lower = event.key.toLowerCase();
      if (lower === "j") {
        event.preventDefault();
        setFocusedIdx((prev) => {
          const next = Math.min(total - 1, prev + 1);
          scrollToCard(next);
          return next;
        });
        return;
      }

      if (lower === "k") {
        event.preventDefault();
        setFocusedIdx((prev) => {
          const next = Math.max(0, prev - 1);
          scrollToCard(next);
          return next;
        });
        return;
      }

      if (lower === "s") {
        event.preventDefault();
        const targetQ =
          activePaper.sampleQuestions[
            Math.max(0, Math.min(focusedIdx, total - 1))
          ];
        if (!targetQ) return;
        const key = `${activePaper.id}-${targetQ.number}`;
        setRevealSteps((prev) => {
          const cur = prev[key] ?? 0;
          const next: RevealStep = cur >= 3 ? 0 : ((cur + 1) as RevealStep);
          return { ...prev, [key]: next };
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePaper.id, activePaper.sampleQuestions, focusedIdx, shouldReduce]);

  return (
    <ReaderStudyDeskShell
      readProgress={readProgress}
      shortcutHints="J/K: Next/Prev Q · S: Reveal step"
    >
      {/* Breadcrumb & Print Controls */}
      <nav
        aria-label="PYQ reader navigation"
        className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
          <Link
            href="/pyqs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            ← All PYQ Sets
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/streams/${subject.streamSlug}/${subject.slug}?tab=pyqs`}
            className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
          >
            {subject.code} · {subject.name}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={printWithAllSolutions}
              onChange={(e) => setPrintWithAllSolutions(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--color-accent)]"
            />
            <span>Include solutions in PDF</span>
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
          >
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handlePrintWithAllSolutions}
            className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent)] hover:text-white"
          >
            Print with All Solutions
          </button>
        </div>
      </nav>

      {/* Paper Header Card */}
      <section className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[var(--color-accent-light)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
                {subject.code}
              </span>
              <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)]">
                {streamLabel} · Sem {subject.semester}
              </span>
              <span className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-primary)]">
                {activePaper.year} · {activePaper.term} · {activePaper.examType}
              </span>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                {activePaper.marks} Marks · {activePaper.durationMinutes} min
              </span>
            </div>

            <h1 className="mt-3 mb-1.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              {activePaper.title}
            </h1>
            <p className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {subject.name} — {activePaper.originalityNote}
            </p>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {activePaper.topicsCovered.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-col lg:items-end print:hidden">
            <Link
              href={practiceHref}
              className="inline-flex items-center justify-center rounded-lg bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              {hasDedicatedBank
                ? "Take as Timed Test →"
                : "Practice related fundamentals →"}
            </Link>
            <span className="text-[0.72rem] text-[var(--color-text-muted)]">
              {hasDedicatedBank
                ? `Pre-configured for ${subject.practiceSubject} (Exam Mode)`
                : `Related fundamentals: ${subject.practiceSubject} (no dedicated ${subject.code} bank yet)`}
            </span>
          </div>
        </div>

        {/* Multi-paper switcher if subject has >1 paper */}
        {subject.pyqs.length > 1 && (
          <div className="mt-5 border-t border-[var(--color-border)] pt-4 print:hidden">
            <LayoutGroup id={`pyq-papers-${subject.slug}`}>
              <div
                role="navigation"
                aria-label="Switch paper set for this subject"
                className="flex flex-wrap items-center gap-2"
              >
                <span className="mr-1 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Papers:
                </span>
                {subject.pyqs.map((paper) => {
                  const isActive = paper.id === activePaper.id;
                  return (
                    <Link
                      key={paper.id}
                      href={`/pyqs?paper=${encodeURIComponent(paper.id)}`}
                      className={`relative rounded-lg border px-3 py-1.5 text-xs font-semibold no-underline transition-colors ${
                        isActive
                          ? "border-[var(--color-accent)] text-white"
                          : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="pyq-paper-tab-pill"
                          transition={EXEC_SPRING}
                          className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                        />
                      )}
                      <span className="relative z-10">
                        {paper.year} · {paper.examType}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>
        )}
      </section>

      {/* Questions Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm font-medium text-[var(--color-text-secondary)]">
          Showing{" "}
          <strong className="text-[var(--color-text-primary)]">
            {activePaper.sampleQuestions.length}
          </strong>{" "}
          curated sample{" "}
          {activePaper.sampleQuestions.length === 1 ? "question" : "questions"}
        </p>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <span className="hidden rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-[0.7rem] text-[var(--color-text-muted)] md:inline-block">
            <kbd className="font-mono font-semibold">J</kbd>/
            <kbd className="font-mono font-semibold">K</kbd> nav ·{" "}
            <kbd className="font-mono font-semibold">S</kbd> step-reveal
          </span>
          <button
            type="button"
            onClick={handleToggleAll}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
          >
            {allExpanded ? "Collapse All Solutions" : "Show All Solutions"}
          </button>
        </div>
      </div>

      {/* Question Cards */}
      <div ref={listRef} className="space-y-4">
        {activePaper.sampleQuestions.map((q, qIdx) => {
          const qKey = `${activePaper.id}-${q.number}`;
          const step: RevealStep = revealSteps[qKey] ?? 0;
          const isFocused = focusedIdx === qIdx;
          const solutionId = `pyq-solution-${qKey}`;
          const cues = getPyqProgressiveCues(q, subject.name);

          return (
            <article
              key={qKey}
              ref={(el) => {
                cardRefs.current[qIdx] = el;
              }}
              onClick={() => setFocusedIdx(qIdx)}
              data-pyq-card={qKey}
              className={`rounded-xl border bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] transition-colors sm:p-6 print:break-inside-avoid ${
                isFocused
                  ? "border-[var(--color-accent)]/70 ring-1 ring-[var(--color-accent)]/25"
                  : "border-[var(--color-border)]"
              }`}
            >
              {/* Question Badges + Pin Toggle */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--color-accent-light)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-accent)]">
                    Question {q.number}
                  </span>
                  <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                    {q.topic}
                  </span>
                  <span className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 text-[0.68rem] font-bold tracking-wide text-[var(--color-text-secondary)] uppercase">
                    {q.questionType}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SendToFlashcardButton
                    sourceId={`pyq:${activePaper.id}:q${q.number}`}
                    subject={resolveFlashcardDeckForSubject(subject)}
                    topic={`${subject.code} · ${q.topic}`}
                    concept={q.prompt}
                    formulaRule={`${cues.formula}\n\nFinal Answer: ${q.finalAnswer}`}
                    quickNote={cues.hint}
                  />
                  <PinToggleButton
                    id={`pin-pyq-${activePaper.id}-q${q.number}`}
                    sourceType="pyq"
                    subject={`${subject.code} · ${subject.name}`}
                    title={`Q${q.number}: ${q.topic}`}
                    content={cues.formula}
                    note={`Answer: ${q.finalAnswer}`}
                    href={`/pyqs?paper=${encodeURIComponent(activePaper.id)}`}
                  />
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                    {q.marks} {q.marks === 1 ? "Mark" : "Marks"}
                  </span>
                </div>
              </div>

              {/* Prompt rendered via MathText */}
              <div className="reader-prose text-[0.95rem] leading-relaxed text-[var(--color-text-primary)] sm:text-base">
                <MathText text={q.prompt} />
              </div>

              {/* Progressive 3-Step Reveal Controls */}
              <div className="mt-4 flex flex-wrap items-center gap-2 print:hidden">
                {step === 0 ? (
                  <button
                    type="button"
                    data-pyq-step-btn="1"
                    onClick={() => setQuestionStep(q.number, 1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  >
                    Step 1: Show Hint →
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setQuestionStep(q.number, 0)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                    >
                      Hide Cues
                    </button>

                    {step === 1 && (
                      <button
                        type="button"
                        data-pyq-step-btn="2"
                        onClick={() => setQuestionStep(q.number, 2)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-accent)]/50 bg-[var(--color-accent-light)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent)] hover:text-white"
                      >
                        Step 2: Reveal Key Formula →
                      </button>
                    )}

                    {step === 2 && (
                      <button
                        type="button"
                        data-pyq-step-btn="3"
                        aria-expanded={false}
                        aria-controls={solutionId}
                        onClick={() => setQuestionStep(q.number, 3)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-600 hover:text-white"
                      >
                        Step 3: Full Solution →
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Step 1: Conceptual Hint */}
              {step >= 1 && (
                <div className="mt-3.5 rounded-lg border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 print:hidden">
                  <strong className="font-bold uppercase">
                    Step 1 · Hint:
                  </strong>{" "}
                  <MathText text={cues.hint} inline />
                </div>
              )}

              {/* Step 2: Key Formula */}
              {step >= 2 && (
                <div className="mt-3 rounded-lg border border-[var(--color-accent)]/35 bg-[var(--color-accent-light)]/35 px-3.5 py-2.5 text-xs text-[var(--color-text-primary)] print:hidden">
                  <div className="mb-1 text-[0.68rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
                    Step 2 · Key Formula
                  </div>
                  <MathText text={cues.formula} />
                </div>
              )}

              {/* Step 3: Full Step-by-Step Solution */}
              <AnimatePresence initial={false}>
                {step === 3 && (
                  <motion.div
                    id={solutionId}
                    initial={
                      shouldReduce
                        ? { opacity: 1, height: "auto" }
                        : { opacity: 0, height: 0 }
                    }
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={
                      shouldReduce
                        ? { duration: 0 }
                        : { duration: 0.25, ease: EXEC_EASE }
                    }
                    className="overflow-hidden"
                  >
                    <div className="mt-3.5 rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-bg-base)] p-4 sm:p-5">
                      <p className="mt-0 mb-3 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                        Step 3 · Step-by-Step Derivation
                      </p>

                      <ol className="reader-prose m-0 list-none space-y-3 p-0">
                        {q.solutionSteps.map((s, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3 text-sm leading-relaxed text-[var(--color-text-primary)]"
                          >
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-light)] font-mono text-[0.7rem] font-bold text-[var(--color-accent)]">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <MathText text={s} />
                            </div>
                          </li>
                        ))}
                      </ol>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/85 px-3.5 py-2.5 text-sm text-emerald-950">
                        <span className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                          Final Answer:
                        </span>
                        <span className="font-semibold">
                          <MathText text={q.finalAnswer} inline />
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Print-only static fallback when solutions are collapsed */}
              {printWithAllSolutions && step < 3 && (
                <div className="mt-4 hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4 print:block">
                  <p className="mt-0 mb-2 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                    Step-by-Step Derivation
                  </p>
                  <ol className="m-0 list-none space-y-2 p-0">
                    {q.solutionSteps.map((s, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--color-text-primary)]"
                      >
                        <span className="font-mono text-xs font-bold text-[var(--color-accent)]">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0 flex-1">
                          <MathText text={s} />
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-2.5 text-sm font-semibold text-emerald-900">
                    Final Answer: <MathText text={q.finalAnswer} inline />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Timed Practice CTA */}
      <section className="mt-8 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
            {hasDedicatedBank
              ? "Ready to test your speed under exam conditions?"
              : "Practice related foundational concepts?"}
          </h2>
          <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
            {hasDedicatedBank ? (
              <>
                Launch the CBT Exam Simulator pre-configured for{" "}
                <strong>{subject.practiceSubject}</strong> with timer,
                scientific calculator, and full attempt analytics.
              </>
            ) : (
              <>
                No dedicated {subject.code} question bank yet — launch the
                simulator for related{" "}
                <strong>{subject.practiceSubject}</strong> fundamentals.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/resources?subject=${encodeURIComponent(subject.slug)}`}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
          >
            Read Unit Notes
          </Link>
          <Link
            href={practiceHref}
            className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
          >
            {hasDedicatedBank
              ? "Take as Timed Test →"
              : "Practice related fundamentals →"}
          </Link>
        </div>
      </section>
    </ReaderStudyDeskShell>
  );
}
