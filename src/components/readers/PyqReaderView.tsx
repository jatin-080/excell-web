"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import type { PyqPaperItem, SubjectRecord } from "@/data/subjects";

export interface PyqReaderViewProps {
  subject: SubjectRecord;
  activePaper: PyqPaperItem;
}

export default function PyqReaderView({
  subject,
  activePaper,
}: PyqReaderViewProps) {
  const shouldReduce = useReducedMotion();
  const [expandedQuestions, setExpandedQuestions] = useState<
    Record<string, boolean>
  >({});
  const [printWithAllSolutions, setPrintWithAllSolutions] =
    useState<boolean>(true);

  const streamLabel =
    subject.streamSlug === "electronics-engineering" ? "ECE" : "EEE";

  const practiceHref = `/practice?subject=${encodeURIComponent(
    subject.practiceSubject
  )}&mode=exam&title=${encodeURIComponent(`Timed Test: ${subject.name}`)}`;

  const allExpanded =
    activePaper.sampleQuestions.length > 0 &&
    activePaper.sampleQuestions.every(
      (q) => expandedQuestions[`${activePaper.id}-${q.number}`]
    );

  function toggleQuestion(qNum: number) {
    const key = `${activePaper.id}-${qNum}`;
    setExpandedQuestions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function handleToggleAll() {
    const nextVal = !allExpanded;
    const nextState: Record<string, boolean> = {};
    for (const q of activePaper.sampleQuestions) {
      nextState[`${activePaper.id}-${q.number}`] = nextVal;
    }
    setExpandedQuestions(nextState);
  }

  function handlePrintWithAllSolutions() {
    setPrintWithAllSolutions(true);
    window.requestAnimationFrame(() => {
      window.print();
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Breadcrumb & Back Link */}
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
              Take as Timed Test →
            </Link>
            <span className="text-[0.72rem] text-[var(--color-text-muted)]">
              Pre-configured for {subject.practiceSubject} (Exam Mode)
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

        <button
          type="button"
          onClick={handleToggleAll}
          className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)] print:hidden"
        >
          {allExpanded ? "Collapse All Solutions" : "Show All Solutions"}
        </button>
      </div>

      {/* Question Cards */}
      <div className="space-y-4">
        {activePaper.sampleQuestions.map((q) => {
          const qKey = `${activePaper.id}-${q.number}`;
          const isExpanded = Boolean(expandedQuestions[qKey]);
          const solutionId = `pyq-solution-${qKey}`;

          return (
            <article
              key={qKey}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:break-inside-avoid"
            >
              {/* Question Badges */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--color-accent-light)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-accent)]">
                    Question {q.number}
                  </span>
                  <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                    {q.topic}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[0.68rem] font-bold tracking-wide text-slate-700 uppercase">
                    {q.questionType}
                  </span>
                </div>

                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                  {q.marks} {q.marks === 1 ? "Mark" : "Marks"}
                </span>
              </div>

              {/* Prompt rendered via MathText */}
              <div className="text-[0.95rem] leading-relaxed text-[var(--color-text-primary)] sm:text-base">
                <MathText text={q.prompt} />
              </div>

              {/* Approach Hint Strip */}
              <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  Approach Hint:
                </strong>{" "}
                <MathText text={q.approachHint} inline />
              </div>

              {/* Collapsible Solution Toggle */}
              <div className="mt-4 print:hidden">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={solutionId}
                  onClick={() => toggleQuestion(q.number)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isExpanded
                      ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  }`}
                >
                  <span>
                    {isExpanded
                      ? "Hide Step-by-Step Solution"
                      : "Show Step-by-Step Solution"}
                  </span>
                  <motion.svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={
                      shouldReduce
                        ? { duration: 0 }
                        : { duration: 0.2, ease: EXEC_EASE }
                    }
                  >
                    <polyline points="4 6 8 10 12 6" />
                  </motion.svg>
                </button>
              </div>

              {/* Smooth Height-Animated Step-by-Step Solution */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    id={solutionId}
                    initial={
                      shouldReduce
                        ? { opacity: 1, height: "auto" }
                        : { opacity: 0, height: 0 }
                    }
                    animate={{ opacity: 1, height: "auto" }}
                    exit={
                      shouldReduce
                        ? { opacity: 0, height: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    transition={
                      shouldReduce
                        ? { duration: 0 }
                        : { duration: 0.28, ease: EXEC_EASE }
                    }
                    className="overflow-hidden"
                  >
                    <div className="mt-4 rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-bg-base)] p-4 sm:p-5">
                      <p className="mt-0 mb-3 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                        Step-by-Step Derivation
                      </p>

                      <ol className="m-0 list-none space-y-3 p-0">
                        {q.solutionSteps.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3 text-sm leading-relaxed text-[var(--color-text-primary)]"
                          >
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-light)] font-mono text-[0.7rem] font-bold text-[var(--color-accent)]">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <MathText text={step} />
                            </div>
                          </li>
                        ))}
                      </ol>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-sm text-emerald-950">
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
              {printWithAllSolutions && !isExpanded && (
                <div className="mt-4 hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4 print:block">
                  <p className="mt-0 mb-2 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                    Step-by-Step Derivation
                  </p>
                  <ol className="m-0 list-none space-y-2 p-0">
                    {q.solutionSteps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--color-text-primary)]"
                      >
                        <span className="font-mono text-xs font-bold text-[var(--color-accent)]">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0 flex-1">
                          <MathText text={step} />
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
            Ready to test your speed under exam conditions?
          </h2>
          <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
            Launch the CBT Exam Simulator pre-configured for{" "}
            <strong>{subject.practiceSubject}</strong> with timer, scientific
            calculator, and full attempt analytics.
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
            Take as Timed Test →
          </Link>
        </div>
      </section>
    </div>
  );
}
