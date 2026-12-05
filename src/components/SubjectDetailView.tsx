"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  SubjectReadinessRing,
  useSubjectReadiness,
} from "@/components/SubjectReadiness";
import type { Category } from "@/data/categories";
import {
  buildSubjectPracticeHref,
  hasDedicatedPracticeBank,
  type SubjectRecord,
} from "@/data/subjects";
import {
  cycleSubjectUnitStatus,
  getSubjectUnitStatus,
  type SubjectActivityType,
  type SyllabusUnitStatus,
} from "@/lib/subjectMasteryStorage";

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

const ACTIVITY_TYPE_LABEL: Record<SubjectActivityType, string> = {
  note: "Note",
  pyq: "PYQ",
  mock: "Mock",
};

const UNIT_STATUS_META: Record<
  SyllabusUnitStatus,
  {
    label: string;
    shortHint: string;
    rowClasses: string;
    badgeClasses: string;
    dotClasses: string;
  }
> = {
  not_started: {
    label: "Not Started",
    shortHint: "Click to mark Revising",
    rowClasses:
      "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:border-[var(--color-accent)]/60",
    badgeClasses:
      "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-muted)]",
    dotClasses: "border-[var(--color-border)] bg-white text-transparent",
  },
  revising: {
    label: "Revising",
    shortHint: "Click to mark Mastered",
    rowClasses:
      "border-amber-300/80 bg-amber-50/45 hover:border-amber-400",
    badgeClasses: "border-amber-300 bg-amber-100/80 text-amber-900",
    dotClasses: "border-amber-600 bg-amber-500 text-white",
  },
  mastered: {
    label: "Mastered",
    shortHint: "Click to reset",
    rowClasses:
      "border-emerald-300/80 bg-emerald-50/45 hover:border-emerald-400",
    badgeClasses: "border-emerald-300 bg-emerald-100/85 text-emerald-900",
    dotClasses: "border-emerald-600 bg-emerald-600 text-white",
  },
};

function formatActivityTime(isoString: string): string {
  const parsed = Date.parse(isoString);
  if (!Number.isFinite(parsed)) return "Recently";
  const diffMin = Math.round((Date.now() - parsed) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(parsed).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export default function SubjectDetailView({
  category,
  subject,
}: SubjectDetailViewProps) {
  const shouldReduce = useReducedMotion();
  const { isHydrated, readiness, lastActivity, masteryState } =
    useSubjectReadiness(subject);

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

      {/* Smart "Continue Where You Left Off" Banner */}
      <AnimatePresence initial={false}>
        {isHydrated && lastActivity && (
          <motion.section
            key="continue-where-left-off"
            data-continue-activity-banner="true"
            aria-label="Continue where you left off"
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
            className="mb-5 flex flex-col gap-3 rounded-xl border border-[var(--color-accent)]/35 bg-[var(--color-accent-light)]/60 px-4 py-3.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[var(--color-accent)] px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-white uppercase">
                  Continue Where You Left Off
                </span>
                <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)]">
                  {ACTIVITY_TYPE_LABEL[lastActivity.type]}
                </span>
                <span className="text-[0.7rem] text-[var(--color-text-muted)]">
                  {formatActivityTime(lastActivity.timestamp)}
                </span>
              </div>
              <p className="mt-1 mb-0 truncate text-sm font-semibold text-[var(--color-text-primary)]">
                {lastActivity.title}
              </p>
            </div>

            <Link
              href={lastActivity.route}
              data-resume-activity-btn="true"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white no-underline shadow-xs hover:bg-[var(--color-accent-hover)]"
            >
              Resume {ACTIVITY_TYPE_LABEL[lastActivity.type]} →
            </Link>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Subject Overview Card + Readiness Ring */}
      <section className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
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
            <p className="mt-0 mb-4 max-w-3xl text-base leading-relaxed text-[var(--color-text-secondary)]">
              {subject.overview}
            </p>

            <div className="max-w-xl">
              <SubjectReadinessRing
                readiness={readiness}
                isHydrated={isHydrated}
              />
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex shrink-0 flex-wrap gap-2 lg:w-56 lg:flex-col">
            <Link
              href={buildSubjectPracticeHref(subject, { isQuickDrill: true })}
              className="rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent)] px-4 py-2 text-center text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
            >
              {hasDedicatedPracticeBank(subject)
                ? "10-Min Practice Drill →"
                : "Practice related fundamentals →"}
            </Link>
            {!hasDedicatedPracticeBank(subject) && (
              <p className="m-0 text-center text-[0.68rem] leading-snug text-[var(--color-text-muted)]">
                Uses {subject.practiceSubject} fundamentals (no dedicated{" "}
                {subject.code} bank yet)
              </p>
            )}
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

      {/* Interactive Visual Syllabus Checklist */}
      <section
        aria-label="Interactive syllabus unit checklist"
        data-syllabus-checklist="true"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="m-0 text-base font-bold text-[var(--color-text-primary)]">
              Syllabus Unit Checklist
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Click any unit to cycle{" "}
              <span className="font-semibold">Not Started</span> →{" "}
              <span className="font-semibold text-amber-800">Revising</span> →{" "}
              <span className="font-semibold text-emerald-800">Mastered</span>{" "}
              and update your study progress summary above.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs">
            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 font-mono font-semibold text-[var(--color-text-primary)]">
              {readiness.masteredUnits}/{readiness.totalUnits} Mastered
            </span>
            {readiness.revisingUnits > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono font-semibold text-amber-900">
                {readiness.revisingUnits} Revising
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {subject.topics.map((topic, idx) => {
            const status: SyllabusUnitStatus = isHydrated
              ? getSubjectUnitStatus(masteryState, subject.slug, topic)
              : "not_started";
            const meta = UNIT_STATUS_META[status];

            return (
              <motion.button
                key={topic}
                type="button"
                data-syllabus-unit-btn={topic}
                data-unit-status={status}
                title={meta.shortHint}
                aria-label={`${topic}: ${meta.label}. ${meta.shortHint}`}
                whileTap={shouldReduce ? undefined : { scale: 0.99 }}
                transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                onClick={() => cycleSubjectUnitStatus(subject.slug, topic)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${meta.rowClasses}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors ${meta.dotClasses}`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={status}
                        initial={
                          shouldReduce
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.7 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduce
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.7 }
                        }
                        transition={
                          shouldReduce ? { duration: 0 } : { duration: 0.14 }
                        }
                      >
                        {status === "mastered"
                          ? "✓"
                          : status === "revising"
                          ? "◔"
                          : ""}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <div className="min-w-0">
                    <div className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                      Unit {String(idx + 1).padStart(2, "0")}
                    </div>
                    <div className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                      {topic}
                    </div>
                  </div>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={status}
                    initial={
                      shouldReduce ? { opacity: 1 } : { opacity: 0, y: 3 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -3 }}
                    transition={
                      shouldReduce ? { duration: 0 } : { duration: 0.14 }
                    }
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${meta.badgeClasses}`}
                  >
                    {meta.label}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* PYQs & Notes Tabs */}
      <Suspense fallback={<SubjectTabsAndContent subject={subject} initialTab="pyqs" />}>
        <SubjectTabsWithQuery subject={subject} />
      </Suspense>
    </div>
  );
}
