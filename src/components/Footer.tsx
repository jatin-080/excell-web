"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import FeedbackModal from "@/components/FeedbackModal";
import { useKeyboardShortcuts } from "@/components/KeyboardShortcutsModal";
import {
  clearAllLocalStudyData,
  downloadStudyBackupJson,
} from "@/lib/studyBackup";

const STUDY_LINKS = [
  { href: "/streams", label: "Streams" },
  { href: "/pyqs", label: "PYQs" },
  { href: "/resources", label: "Notes" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/pinboard", label: "Pinboard" },
] as const;

const PRACTICE_TOOLS_LINKS = [
  { href: "/practice", label: "Practice" },
  { href: "/progress", label: "Progress" },
  { href: "/tools/calculators", label: "Calculators" },
  { href: "/tools", label: "Grade Calculator" },
  { href: "/tools/cgpa", label: "CGPA Planner" },
] as const;

const LEGAL_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
] as const;

const emptySubscribe = () => () => {};

export default function Footer() {
  const { openShortcuts } = useKeyboardShortcuts();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  function handleQuickExport() {
    const { keyCount } = downloadStudyBackupJson();
    setExportStatus(
      keyCount > 0 ? `Exported ${keyCount} datasets ✓` : "Exported empty backup ✓"
    );
    window.setTimeout(() => setExportStatus(null), 2600);
  }

  function handleConfirmResetData() {
    clearAllLocalStudyData();
    setConfirmReset(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 3000);
  }

  return (
    <>
      <footer
        role="contentinfo"
        data-print-hide="true"
        className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)] py-10 print:hidden"
      >
        <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            {/* Column 1: Brand & Architecture */}
            <div className="lg:col-span-4">
              <Link
                href="/"
                className="inline-block text-lg font-bold tracking-tight text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
              >
                EXCELL
              </Link>
              <p className="mt-2 mb-3 max-w-sm text-xs leading-relaxed text-[var(--color-text-secondary)]">
                Fast, distraction-free exam prep, worked notes, and circuit
                tools for engineering students. Original unit notes, curated
                practice sets, spaced-repetition flashcards, and diagnostic
                solvers built for calm focus.
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[0.7rem] text-[var(--color-text-muted)]">
                <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 font-medium">
                  100% Client-Side Storage
                </span>
                <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 font-medium">
                  Paper &amp; Slate UI
                </span>
              </div>
            </div>

            {/* Column 2: Study Modules */}
            <nav aria-label="Study modules" className="lg:col-span-2">
              <h2 className="mt-0 mb-3 text-[0.7rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                Study Modules
              </h2>
              <ul className="m-0 list-none space-y-2 p-0">
                {STUDY_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Column 3: Practice & Tools */}
            <nav aria-label="Practice and tools" className="lg:col-span-3">
              <h2 className="mt-0 mb-3 text-[0.7rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                Practice &amp; Toolkit
              </h2>
              <ul className="m-0 list-none space-y-2 p-0">
                {PRACTICE_TOOLS_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Column 4: Workspace Utilities & Data */}
            <div className="lg:col-span-3">
              <h2 className="mt-0 mb-3 text-[0.7rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                Workspace &amp; Data
              </h2>
              <div className="flex flex-col items-start gap-2.5">
                <button
                  type="button"
                  id="footer-shortcuts-trigger"
                  data-shortcuts-trigger="footer"
                  onClick={openShortcuts}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  <span>Keyboard Shortcuts</span>
                  <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.65rem] font-bold">
                    ?
                  </kbd>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    id="footer-backup-export-btn"
                    onClick={handleQuickExport}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  >
                    {exportStatus ?? "Backup / Export Data"}
                  </button>
                  <Link
                    href="/progress"
                    className="text-xs font-medium text-[var(--color-accent)] no-underline hover:underline"
                  >
                    Import JSON →
                  </Link>
                </div>

                <button
                  type="button"
                  id="footer-feedback-trigger"
                  onClick={() => setFeedbackOpen(true)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] hover:underline"
                >
                  Request Subject / Report Issue
                </button>

                {/* Safe Reset Local Data with confirmation step */}
                <div className="pt-0.5">
                  {confirmReset ? (
                    <div
                      data-footer-reset-confirm="true"
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium text-rose-900">
                        Clear all saved progress?
                      </span>
                      <button
                        type="button"
                        data-footer-reset-confirm-btn="true"
                        onClick={handleConfirmResetData}
                        className="cursor-pointer rounded border-0 bg-rose-600 px-2 py-0.5 text-[0.7rem] font-semibold text-white hover:bg-rose-700"
                      >
                        Yes, Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="cursor-pointer rounded border border-rose-200 bg-white px-2 py-0.5 text-[0.7rem] font-medium text-rose-800"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      id="footer-reset-local-data-btn"
                      data-footer-reset-trigger="true"
                      onClick={() => setConfirmReset(true)}
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-[var(--color-text-muted)] hover:text-rose-700 hover:underline"
                    >
                      {resetDone ? "Local data reset ✓" : "Reset Local Data"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Architectural Bar */}
          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[var(--color-border)] pt-6 text-center sm:flex-row sm:text-left">
            <p className="m-0 text-xs text-[var(--color-text-muted)]">
              © {year} EXCELL. For educational use only.
            </p>

            <nav aria-label="Legal and info navigation">
              <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-5 gap-y-1 p-0">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-xs text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-text-primary)] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </footer>

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        initialType="request-subject"
        sourceContext="Footer Link"
      />
    </>
  );
}
