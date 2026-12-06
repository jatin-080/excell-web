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
import ReaderStudyDeskShell from "@/components/readers/ReaderStudyDeskShell";
import UnitQuickCheck from "@/components/readers/UnitQuickCheck";
import type { SubjectNoteItem, SubjectRecord } from "@/data/subjects";
import { getUnitExamTraps } from "@/data/unitQuickChecks";
import { copyTextWithFallback, normalizeFormulaForCopy } from "@/lib/clipboard";
import { readReaderPosition, saveReaderPosition } from "@/lib/readerPosition";
import { recordSubjectLastActivity } from "@/lib/subjectMasteryStorage";

export interface NotesReaderViewProps {
  subject: SubjectRecord;
  activeNote: SubjectNoteItem;
}

type ReaderTab = "notes" | "formulas";

export default function NotesReaderView({
  subject,
  activeNote,
}: NotesReaderViewProps) {
  const shouldReduce = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ReaderTab>("notes");
  const [activeSectionId, setActiveSectionId] = useState<string>(
    activeNote.sections[0]?.id ?? "",
  );
  const [readProgress, setReadProgress] = useState<number>(0);
  const [copiedFormulaKey, setCopiedFormulaKey] = useState<string | null>(null);
  const [trapsExpanded, setTrapsExpanded] = useState<boolean>(false);

  const examTraps = getUnitExamTraps(activeNote);

  const articleRef = useRef<HTMLDivElement | null>(null);

  function handleCopyFormula(key: string, formulaText: string) {
    const cleaned = normalizeFormulaForCopy(formulaText);
    void copyTextWithFallback(cleaned).then((copied) => {
      if (!copied) return;
      setCopiedFormulaKey(key);
      window.setTimeout(() => {
        setCopiedFormulaKey((cur) => (cur === key ? null : cur));
      }, 1800);
    });
  }

  function handlePrintTwoColFormulaSheet() {
    if (typeof document === "undefined" || typeof window === "undefined")
      return;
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

  const streamLabel =
    subject.streamSlug === "electronics-engineering" ? "ECE" : "EEE";

  const practiceHref = `/practice?subject=${encodeURIComponent(
    subject.practiceSubject,
  )}&subjectSlug=${encodeURIComponent(subject.slug)}&mode=exam&title=${encodeURIComponent(`Related practice: ${subject.practiceSubject}`)}`;

  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const saved = hash || readReaderPosition(activeNote.id);
    const frame = window.requestAnimationFrame(() => {
      if (
        saved &&
        activeNote.sections.some((section) => section.id === saved)
      ) {
        document
          .getElementById(saved)
          ?.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeNote]);

  useEffect(() => {
    // Debounce scroll updates; preserve the current section in the return link.
    const timeout = window.setTimeout(() => {
      saveReaderPosition(activeNote.id, activeSectionId);
      recordSubjectLastActivity(subject.slug, {
        title: activeNote.title,
        type: "note",
        route: `/resources?note=${encodeURIComponent(activeNote.id)}#${encodeURIComponent(activeSectionId)}`,
      });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [subject.slug, activeNote.id, activeNote.title, activeSectionId]);

  // Reading progress bar tracking relative to the study article container
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = articleRef.current;
      if (!el) {
        setReadProgress(0);
        return;
      }

      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const totalScrollable = Math.max(1, el.offsetHeight - viewportH * 0.55);
      const scrolledPastTop = Math.max(0, 96 - rect.top);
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
  }, [activeNote.id, activeTab]);

  // Active-section Table of Contents highlight via IntersectionObserver + scroll fallback
  useEffect(() => {
    if (activeTab !== "notes" || activeNote.sections.length === 0) return;

    const sectionIds = activeNote.sections.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0 && visible[0].target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-90px 0px -60% 0px",
        threshold: [0.05, 0.25],
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    const handleScrollFallback = () => {
      let currentId = sectionIds[0];
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= 140) {
          currentId = el.id;
        }
      }
      setActiveSectionId(currentId);
    };

    window.addEventListener("scroll", handleScrollFallback, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScrollFallback);
    };
  }, [activeNote, activeTab]);

  function handleJumpToSection(sectionId: string) {
    setActiveSectionId(sectionId);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({
        behavior: shouldReduce ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  return (
    <ReaderStudyDeskShell readProgress={readProgress}>
      <div>
        <div data-print-hide-on-formula-sheet="true">
          {/* Top Navigation & Print Trigger */}
          <nav
            aria-label="Unit notes navigation"
            data-print-hide="true"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
              <Link
                href="/resources"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                ← All Subject Notes
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href={`/streams/${subject.streamSlug}/${subject.slug}?tab=notes`}
                className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
              >
                {subject.code} · {subject.name}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/pyqs?subject=${encodeURIComponent(subject.slug)}`}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
              >
                View Subject PYQs
              </Link>
              <button
                type="button"
                onClick={handlePrintTwoColFormulaSheet}
                className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent)] hover:text-white"
              >
                Print 2-Col Formula Sheet
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="4 6 4 2 12 2 12 6" />
                  <path d="M4 12H2.5A1.5 1.5 0 0 1 1 10.5v-3A1.5 1.5 0 0 1 2.5 6h11A1.5 1.5 0 0 1 15 7.5v3a1.5 1.5 0 0 1-1.5 1.5H12" />
                  <rect x="4" y="9.5" width="8" height="4.5" />
                </svg>
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </nav>

          {/* Unit Header Card */}
          <header className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[var(--color-accent-light)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
                    {subject.code}
                  </span>
                  <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)]">
                    {streamLabel} · Sem {subject.semester}
                  </span>
                  <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {activeNote.unit}
                  </span>
                  <span className="text-xs font-medium text-[var(--color-text-muted)]">
                    ~{activeNote.readTimeMinutes} min read
                  </span>
                </div>

                <h1 className="mt-3 mb-1.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
                  {activeNote.title}
                </h1>
                <p className="m-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {activeNote.summary}
                </p>
              </div>

              {/* Study Notes vs Quick Formula Sheet Tab Switcher */}
              <div className="shrink-0 print:hidden">
                <LayoutGroup id={`notes-tab-${activeNote.id}`}>
                  <div
                    role="tablist"
                    aria-label="Study view mode"
                    className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-1"
                  >
                    {(
                      [
                        { id: "notes", label: "Study Notes" },
                        { id: "formulas", label: "Quick Formula Sheet" },
                      ] as const
                    ).map((tab) => {
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative cursor-pointer rounded-lg border-0 px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            isActive
                              ? "text-white"
                              : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="notes-reader-tab-pill"
                              transition={EXEC_SPRING}
                              className="absolute inset-0 rounded-lg bg-[var(--color-accent)]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </LayoutGroup>
              </div>
            </div>

            {/* Multi-Unit Switcher when subject has multiple unit notes */}
            {subject.notes.length > 1 && (
              <div className="mt-5 border-t border-[var(--color-border)] pt-4 print:hidden">
                <LayoutGroup id={`notes-units-${subject.slug}`}>
                  <div
                    role="navigation"
                    aria-label="Switch unit notes"
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span className="mr-1 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                      Units:
                    </span>
                    {subject.notes.map((unitNote) => {
                      const isActive = unitNote.id === activeNote.id;
                      return (
                        <Link
                          key={unitNote.id}
                          href={`/resources?note=${encodeURIComponent(unitNote.id)}`}
                          className={`relative rounded-lg border px-3 py-1.5 text-xs font-semibold no-underline transition-colors ${
                            isActive
                              ? "border-[var(--color-accent)] text-white"
                              : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="notes-unit-switcher-pill"
                              transition={EXEC_SPRING}
                              className="absolute inset-0 rounded-[7px] bg-[var(--color-accent)]"
                            />
                          )}
                          <span className="relative z-10">
                            {unitNote.unit}: {unitNote.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </LayoutGroup>
              </div>
            )}
          </header>

          {/* Main Content Area */}
          {activeTab === "notes" ? (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Sticky Desktop Table of Contents */}
              <aside
                aria-label="Table of contents"
                data-print-hide="true"
                className="hidden lg:sticky lg:top-20 lg:col-span-3 lg:block print:hidden"
              >
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)]">
                  <div className="mb-2.5 flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                    <span className="text-xs font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                      On This Unit
                    </span>
                    <span className="font-mono text-[0.68rem] font-semibold text-[var(--color-accent)]">
                      {Math.round(readProgress * 100)}%
                    </span>
                  </div>

                  <nav aria-label="Section links">
                    <ul className="m-0 list-none space-y-1 p-0">
                      {activeNote.sections.map((section, idx) => {
                        const isActive = activeSectionId === section.id;
                        return (
                          <li key={section.id}>
                            <button
                              type="button"
                              onClick={() => handleJumpToSection(section.id)}
                              className={`flex w-full cursor-pointer items-start gap-2 rounded-lg border-0 px-2.5 py-2 text-left text-xs leading-snug transition-colors ${
                                isActive
                                  ? "bg-[var(--color-accent-light)] font-semibold text-[var(--color-accent)]"
                                  : "bg-transparent font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                              }`}
                            >
                              <span className="mt-0.5 font-mono text-[0.68rem] opacity-70">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span>{section.heading}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>

                  <div className="mt-4 border-t border-[var(--color-border)] pt-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("formulas")}
                      className="w-full cursor-pointer rounded-lg border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/50 px-3 py-2 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-light)]"
                    >
                      Open Quick Formula Sheet →
                    </button>
                    <Link
                      href={practiceHref}
                      className="block rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-center text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
                    >
                      Practice related fundamentals
                    </Link>
                  </div>
                </div>
              </aside>

              {/* Mobile Jump-to-Section Bar */}
              <div
                data-print-hide="true"
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3 shadow-[var(--shadow-card)] lg:hidden print:hidden"
              >
                <p className="mt-0 mb-2 text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Jump to Section
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeNote.sections.map((section, idx) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleJumpToSection(section.id)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium ${
                        activeSectionId === section.id
                          ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                          : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {idx + 1}. {section.heading}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Structured Study Notes Article */}
              <div
                ref={articleRef}
                className="space-y-5 lg:col-span-9 print:col-span-12"
              >
                {/* Highlighted Core Formulas Overview Box */}
                <section
                  aria-label="Key formulas summary"
                  className="rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:break-inside-avoid"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="m-0 text-sm font-bold tracking-wider text-[var(--color-accent)] uppercase">
                      Core Unit Formulas
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("formulas")}
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-[var(--color-accent)] hover:underline print:hidden"
                    >
                      Switch to Quick Formula Sheet →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {activeNote.keyFormulas.map((formula, idx) => {
                      const copyKey = `key-${activeNote.id}-${idx}`;
                      return (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg border border-[var(--color-border)] border-l-4 border-l-[var(--color-accent)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)]"
                        >
                          <div className="reader-prose min-w-0 flex-1">
                            <MathText text={formula} />
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 print:hidden">
                            <PinToggleButton
                              id={`pin-note-${activeNote.id}-kf-${idx}`}
                              sourceType="note"
                              subject={`${subject.code} · ${subject.name}`}
                              title={`${activeNote.unit} · Core Formula ${idx + 1}`}
                              content={formula}
                              href={`/resources?note=${encodeURIComponent(activeNote.id)}`}
                              compact
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyFormula(copyKey, formula)
                              }
                              className="shrink-0 cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                            >
                              {copiedFormulaKey === copyKey
                                ? "Copied ✓"
                                : "Copy"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Section-by-Section Deep Dive */}
                {activeNote.sections.map((section, idx) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:break-inside-avoid"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--color-text-muted)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h2 className="m-0 text-lg font-bold text-[var(--color-text-primary)]">
                        {section.heading}
                      </h2>
                    </div>

                    <div className="reader-prose text-[0.95rem] leading-relaxed text-[var(--color-text-secondary)]">
                      <MathText text={section.body} />
                    </div>

                    {section.formula && (
                      <div className="mt-4 rounded-xl border border-[var(--color-accent)]/35 bg-[var(--color-accent-light)]/30 p-4">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="text-[0.7rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
                            {section.formulaTitle ?? "Formula"}
                          </div>
                          <div className="flex items-center gap-1.5 print:hidden">
                            <PinToggleButton
                              id={`pin-note-${activeNote.id}-sec-${section.id}`}
                              sourceType="note"
                              subject={`${subject.code} · ${subject.name}`}
                              title={`${section.heading}: ${section.formulaTitle ?? "Formula"}`}
                              content={section.formula}
                              href={`/resources?note=${encodeURIComponent(activeNote.id)}#${section.id}`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyFormula(
                                  `sec-${section.id}`,
                                  section.formula ?? "",
                                )
                              }
                              className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                            >
                              {copiedFormulaKey === `sec-${section.id}`
                                ? "Copied ✓"
                                : "Copy Formula"}
                            </button>
                          </div>
                        </div>
                        <div className="reader-prose text-sm text-[var(--color-text-primary)] sm:text-base">
                          <MathText text={section.formula} />
                        </div>
                      </div>
                    )}

                    {section.callout && (
                      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                        <strong className="font-semibold">Exam Tip:</strong>{" "}
                        <MathText text={section.callout} inline />
                      </div>
                    )}
                  </section>
                ))}

                {/* Collapsible Common Exam Traps Callout */}
                {examTraps.length > 0 && (
                  <section
                    aria-label="Common exam traps"
                    data-exam-traps-callout="true"
                    className="rounded-xl border border-amber-300/80 bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:break-inside-avoid print:border-slate-300"
                  >
                    <button
                      type="button"
                      data-exam-traps-toggle="true"
                      aria-expanded={trapsExpanded}
                      onClick={() => setTrapsExpanded((v) => !v)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent p-0 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-amber-900 uppercase print:border print:border-slate-300 print:bg-white print:text-slate-900">
                          High-Frequency Pitfalls
                        </span>
                        <h2 className="m-0 text-base font-bold text-[var(--color-text-primary)]">
                          Common Exam Traps ({examTraps.length})
                        </h2>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] print:hidden">
                        <span>
                          {trapsExpanded ? "Collapse" : "Inspect Traps"}
                        </span>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className={`transition-transform duration-200 ${
                            trapsExpanded ? "rotate-180" : "rotate-0"
                          }`}
                        >
                          <polyline points="3.5 6 8 10.5 12.5 6" />
                        </svg>
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {trapsExpanded && (
                        <motion.div
                          key="exam-traps-body"
                          data-exam-traps-body="true"
                          initial={
                            shouldReduce
                              ? { opacity: 1 }
                              : { opacity: 0, y: -6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            shouldReduce
                              ? { opacity: 0 }
                              : { opacity: 0, y: -4 }
                          }
                          transition={
                            shouldReduce
                              ? { duration: 0 }
                              : { duration: 0.18, ease: EXEC_EASE }
                          }
                          className="mt-3.5 space-y-2.5 border-t border-[var(--color-border)] pt-3.5 will-change-transform"
                        >
                          {examTraps.map((trap, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-amber-200/80 bg-amber-50/55 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-text-primary)] print:border-slate-300 print:bg-white"
                            >
                              <div className="mb-0.5 font-bold text-amber-950 print:text-slate-900">
                                <MathText text={trap.title} inline />
                              </div>
                              <div className="text-[var(--color-text-secondary)] print:text-slate-700">
                                <MathText text={trap.detail} inline />
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Print-safe fallback so traps always appear on printed study notes */}
                    {!trapsExpanded && (
                      <div className="mt-3 hidden space-y-2 border-t border-slate-300 pt-3 print:block">
                        {examTraps.map((trap, idx) => (
                          <div
                            key={`print-trap-${idx}`}
                            className="text-xs text-slate-800"
                          >
                            <strong>
                              <MathText text={trap.title} inline />:
                            </strong>{" "}
                            <MathText text={trap.detail} inline />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* Common Pitfalls Section */}
                {activeNote.quickPitfalls.length > 0 && (
                  <section className="rounded-xl border border-rose-200/80 bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:break-inside-avoid">
                    <h2 className="mt-0 mb-3 text-base font-bold text-rose-900">
                      Common Pitfalls &amp; Checkpoints
                    </h2>
                    <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {activeNote.quickPitfalls.map((pitfall, idx) => (
                        <li key={idx}>
                          <MathText text={pitfall} inline />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* End-of-Unit Conceptual Quick Check Mini-Quiz */}
                <UnitQuickCheck
                  key={activeNote.id}
                  subject={subject}
                  note={activeNote}
                />
              </div>
            </div>
          ) : (
            /* Dedicated Quick Formula Sheet Tab (Last-Night Revision + Print Ready) */
            <div ref={articleRef} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-accent-light)]/35 p-4 print:border-slate-300 print:bg-white">
                <div>
                  <h2 className="m-0 text-base font-bold text-[var(--color-text-primary)]">
                    Quick Formula Sheet — {subject.code} ({activeNote.unit})
                  </h2>
                  <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                    Condensed equations, sign conventions, and high-yield exam
                    rules for rapid last-night revision.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)] print:hidden"
                >
                  Print Formula Sheet
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeNote.formulaSheet.map((item, idx) => {
                  const copyKey = `sheet-${activeNote.id}-${idx}`;
                  return (
                    <article
                      key={idx}
                      className="rounded-xl border border-[var(--color-border)] border-l-4 border-l-[var(--color-accent)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 print:break-inside-avoid"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                          {item.label}
                        </div>
                        <div className="flex items-center gap-1.5 print:hidden">
                          <PinToggleButton
                            id={`pin-note-${activeNote.id}-fs-${idx}`}
                            sourceType="note"
                            subject={`${subject.code} · ${subject.name}`}
                            title={`${activeNote.unit} · ${item.label}`}
                            content={item.expression}
                            note={item.tip}
                            href={`/resources?note=${encodeURIComponent(activeNote.id)}`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyFormula(copyKey, item.expression)
                            }
                            className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                          >
                            {copiedFormulaKey === copyKey
                              ? "Copied ✓"
                              : "Copy Formula"}
                          </button>
                        </div>
                      </div>
                      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm text-[var(--color-text-primary)]">
                        <MathText text={item.expression} />
                      </div>
                      {item.tip && (
                        <p className="mt-2.5 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                          <strong className="text-[var(--color-text-primary)]">
                            Note:
                          </strong>{" "}
                          <MathText text={item.tip} inline />
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              {activeNote.quickPitfalls.length > 0 && (
                <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] print:break-inside-avoid">
                  <h3 className="mt-0 mb-2.5 text-sm font-bold tracking-wider text-[var(--color-text-primary)] uppercase">
                    Rapid Revision Checklist
                  </h3>
                  <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm text-[var(--color-text-secondary)]">
                    {activeNote.quickPitfalls.map((pitfall, idx) => (
                      <li key={idx}>
                        <MathText text={pitfall} inline />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Dedicated 2-Column A4 Night-Before-Exam Printable Formula Sheet */}
        <section
          data-formula-sheet-print="true"
          aria-hidden="true"
          className="hidden"
        >
          <div className="mb-3 border-b border-slate-300 pb-2">
            <h2 className="m-0 text-base font-bold text-slate-900">
              {subject.code} — {subject.name} · Formula Sheet
            </h2>
            <p className="m-0 text-[11px] text-slate-600">
              {streamLabel} · Compiled 2-column A4 quick revision sheet across{" "}
              {subject.notes.length}{" "}
              {subject.notes.length === 1 ? "unit" : "units"}
            </p>
          </div>
          <div className="formula-sheet-2col-grid">
            {subject.notes.map((unitNote) => (
              <div key={unitNote.id} className="mb-3">
                <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-800 uppercase">
                  {unitNote.unit}: {unitNote.title}
                </div>
                {unitNote.formulaSheet.map((item, idx) => (
                  <div
                    key={`fs-${unitNote.id}-${idx}`}
                    className="formula-sheet-card"
                  >
                    <div className="font-semibold text-slate-900">
                      {item.label}
                    </div>
                    <div className="mt-0.5 text-slate-900">
                      <MathText text={item.expression} />
                    </div>
                    {item.tip && (
                      <div className="mt-0.5 text-[10px] text-slate-600">
                        <MathText text={item.tip} inline />
                      </div>
                    )}
                  </div>
                ))}
                {unitNote.keyFormulas.map((kf, idx) => (
                  <div
                    key={`kf-${unitNote.id}-${idx}`}
                    className="formula-sheet-card"
                  >
                    <MathText text={kf} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>
    </ReaderStudyDeskShell>
  );
}
