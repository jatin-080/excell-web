"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_SPRING } from "@/components/MotionPrimitives";
import type { Category } from "@/data/categories";
import type { SubjectRecord } from "@/data/subjects";

type ResourceTab = "pyqs" | "notes";

interface SubjectDetailViewProps {
  category: Category;
  subject: SubjectRecord;
}

function SubjectTabsAndContent({
  subject,
  initialTab,
}: {
  subject: SubjectRecord;
  initialTab: ResourceTab;
}) {
  const shouldReduce = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ResourceTab>(initialTab);
  const [expandedPyqId, setExpandedPyqId] = useState<string | null>(
    subject.pyqs[0]?.id ?? null
  );
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(
    subject.notes[0]?.id ?? null
  );

  return (
    <div>
      {/* Tab Controls */}
      <LayoutGroup id={`subject-detail-tabs-${subject.slug}`}>
        <div
          role="tablist"
          aria-label="Subject study materials"
          className="mb-6 flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3"
        >
          <button
            id="tab-pyqs"
            role="tab"
            type="button"
            aria-selected={activeTab === "pyqs"}
            aria-controls="panel-pyqs"
            onClick={() => setActiveTab("pyqs")}
            className={`relative cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
              activeTab === "pyqs"
                ? "border-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            {activeTab === "pyqs" && (
              <motion.span
                layoutId="subject-detail-tab-pill"
                transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
              />
            )}
            <span className="relative z-10">PYQs ({subject.pyqs.length})</span>
          </button>

          <button
            id="tab-notes"
            role="tab"
            type="button"
            aria-selected={activeTab === "notes"}
            aria-controls="panel-notes"
            onClick={() => setActiveTab("notes")}
            className={`relative cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
              activeTab === "notes"
                ? "border-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            {activeTab === "notes" && (
              <motion.span
                layoutId="subject-detail-tab-pill"
                transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
              />
            )}
            <span className="relative z-10">Notes ({subject.notes.length})</span>
          </button>
        </div>
      </LayoutGroup>

      {/* PYQs Tab Panel */}
      {activeTab === "pyqs" && (
        <section
          id="panel-pyqs"
          role="tabpanel"
          aria-labelledby="tab-pyqs"
          className="space-y-4"
        >
          {subject.pyqs.map((paper) => {
            const isExpanded = expandedPyqId === paper.id;
            return (
              <article
                key={paper.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                        {paper.year} · {paper.term}
                      </span>
                      <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                        {paper.examType}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {paper.marks} marks · {paper.durationMinutes} min
                      </span>
                    </div>

                    <h2 className="mt-2.5 mb-1 text-lg font-semibold text-[var(--color-text-primary)]">
                      {paper.title}
                    </h2>
                    <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                      {paper.originalityNote}
                    </p>
                  </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        href={`/pyqs?paper=${encodeURIComponent(paper.id)}`}
                        className="rounded-lg bg-[var(--color-accent)] px-3.5 py-2 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
                      >
                        Open PYQ Reader →
                      </Link>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedPyqId(isExpanded ? null : paper.id)
                        }
                        className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                      >
                        {isExpanded ? "Hide Questions" : "Preview Questions"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {paper.topicsCovered.map((topic) => (
                      <span
                        key={topic}
                        className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs text-[var(--color-text-secondary)]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-[var(--color-border)] pt-4">
                      {paper.sampleQuestions.map((q) => (
                        <div
                          key={q.number}
                          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4"
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--color-accent)]">
                              Question {q.number} · {q.topic}
                            </span>
                            <span className="text-xs text-[var(--color-text-muted)]">
                              {q.marks} marks
                            </span>
                          </div>
                          <div className="mt-0 mb-2.5 text-sm leading-relaxed text-[var(--color-text-primary)]">
                            <MathText text={q.prompt} />
                          </div>
                          <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                            <strong className="font-semibold text-[var(--color-text-primary)]">
                              Solution Approach:
                            </strong>{" "}
                            <MathText text={q.approachHint} inline />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </article>
            );
          })}
        </section>
      )}

      {/* Notes Tab Panel */}
      {activeTab === "notes" && (
        <section
          id="panel-notes"
          role="tabpanel"
          aria-labelledby="tab-notes"
          className="space-y-4"
        >
          {subject.notes.map((note) => {
            const isExpanded = expandedNoteId === note.id;
            return (
              <article
                key={note.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                        {note.unit}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        ~{note.readTimeMinutes} min read
                      </span>
                    </div>

                    <h2 className="mt-2.5 mb-1 text-lg font-semibold text-[var(--color-text-primary)]">
                      {note.title}
                    </h2>
                    <p className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {note.summary}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/resources?note=${encodeURIComponent(note.id)}`}
                      className="rounded-lg bg-[var(--color-accent)] px-3.5 py-2 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
                    >
                      Open Notes Reader →
                    </Link>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedNoteId(isExpanded ? null : note.id)
                      }
                      className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                    >
                      {isExpanded ? "Collapse Notes" : "Quick Preview"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-4 border-t border-[var(--color-border)] pt-4">
                    {/* Key Formulas */}
                    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3.5">
                      <p className="mt-0 mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                        Key Formulas &amp; Rules
                      </p>
                      <ul className="m-0 list-disc space-y-1.5 pl-4 text-xs text-[var(--color-text-primary)]">
                        {note.keyFormulas.map((formula, idx) => (
                          <li key={idx}>
                            <MathText text={formula} inline />
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Note Sections */}
                    <div className="space-y-3">
                      {note.sections.map((section) => (
                        <div key={section.id}>
                          <h3 className="mt-0 mb-1 text-sm font-semibold text-[var(--color-text-primary)]">
                            {section.heading}
                          </h3>
                          <div className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                            <MathText text={section.body} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

function SubjectTabsWithQuery({ subject }: { subject: SubjectRecord }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab: ResourceTab = tabParam === "notes" ? "notes" : "pyqs";

  return <SubjectTabsAndContent key={initialTab} subject={subject} initialTab={initialTab} />;
}

export default function SubjectDetailView({
  category,
  subject,
}: SubjectDetailViewProps) {
  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-text-muted)]"
      >
        <Link
          href="/"
          className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
        >
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/streams/${category.slug}`}
          className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
        >
          {category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[var(--color-text-primary)]">
          {subject.code}
        </span>
      </nav>

      {/* Subject Overview Card */}
      <section className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[var(--color-accent-light)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                {subject.code}
              </span>
              <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                {category.icon} · Semester {subject.semester}
              </span>
              <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                {subject.level} · {subject.credits} Credits
              </span>
            </div>

            <h1 className="mt-3 mb-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              {subject.name}
            </h1>
            <p className="mt-0 mb-4 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {subject.overview}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {subject.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)]"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
            <Link
              href={`/practice?subject=${encodeURIComponent(subject.practiceSubject)}&count=10&timer=15&mode=exam&drill=1`}
              className="rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent)] px-4 py-2 text-center text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
            >
              10-Min Practice Drill →
            </Link>
            {subject.calculatorCourseCode && (
              <Link
                href={`/tools?course=${encodeURIComponent(subject.calculatorCourseCode)}`}
                className="rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-4 py-2 text-center text-xs font-semibold text-[var(--color-accent)] no-underline hover:bg-[var(--color-accent)] hover:text-white"
              >
                Open Grade Calculator
              </Link>
            )}
            <Link
              href={`/streams/${category.slug}`}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-4 py-2 text-center text-xs font-medium text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-text-primary)]"
            >
              ← Back to {category.icon} Subjects
            </Link>
          </div>
        </div>
      </section>

      {/* PYQs & Notes Tabs */}
      <Suspense fallback={<SubjectTabsAndContent subject={subject} initialTab="pyqs" />}>
        <SubjectTabsWithQuery subject={subject} />
      </Suspense>
    </div>
  );
}
