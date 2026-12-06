"use client";
import { studyStorage } from "@/lib/studyStorage";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";

export type FeedbackType = "question-issue" | "request-subject" | "general-bug";

export interface FeedbackReportRecord {
  id: string;
  type: FeedbackType;
  questionId: string;
  subject: string;
  details: string;
  contactEmail: string;
  sourceContext: string;
  createdAt: string;
}

export interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: FeedbackType;
  initialQuestionId?: string;
  initialSubject?: string;
  sourceContext?: string;
}

const FEEDBACK_STORAGE_KEY = "excell_feedback_reports_v1";
const MAX_STORED_REPORTS = 50;

const FEEDBACK_TYPE_OPTIONS: Array<{
  id: FeedbackType;
  label: string;
  hint: string;
}> = [
  {
    id: "question-issue",
    label: "Report Question",
    hint: "Answer key, formula typo, or missing diagram",
  },
  {
    id: "request-subject",
    label: "Request Subject",
    hint: "Suggest an engineering course, PYQ set, or unit note",
  },
  {
    id: "general-bug",
    label: "Site Feedback",
    hint: "Layout glitch, calculator bug, or accessibility fix",
  },
];

function generateReportId(): string {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `FB-${stamp}-${rand}`;
}

function saveFeedbackReportLocally(
  record: FeedbackReportRecord,
): FeedbackReportRecord[] {
  if (typeof window === "undefined") return [record];
  try {
    const raw = studyStorage.getItem(FEEDBACK_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed)
      ? (parsed as FeedbackReportRecord[])
      : [];
    const next = [record, ...existing].slice(0, MAX_STORED_REPORTS);
    studyStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    throw new Error(
      "The draft could not be saved. Copy your message before closing this window.",
    );
  }
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}

function formatReportForClipboard(record: FeedbackReportRecord): string {
  const typeLabel =
    FEEDBACK_TYPE_OPTIONS.find((t) => t.id === record.type)?.label ??
    record.type;
  const lines = [
    `EXCELL Feedback Report (${record.id})`,
    `Category: ${typeLabel}`,
    ...(record.questionId ? [`Question ID: ${record.questionId}`] : []),
    ...(record.subject ? [`Subject / Topic: ${record.subject}`] : []),
    `Details: ${record.details}`,
    ...(record.contactEmail ? [`Contact Email: ${record.contactEmail}`] : []),
    `Source: ${record.sourceContext}`,
    `Submitted: ${new Date(record.createdAt).toLocaleString("en-IN")}`,
  ];
  return lines.join("\n");
}

function FeedbackModalInner({
  onClose,
  initialType = "request-subject",
  initialQuestionId = "",
  initialSubject = "",
  sourceContext = "Website",
}: Omit<FeedbackModalProps, "isOpen">) {
  const shouldReduce = useReducedMotion();
  const [feedbackType, setFeedbackType] = useState<FeedbackType>(initialType);
  const [questionId, setQuestionId] = useState<string>(initialQuestionId);
  const [subject, setSubject] = useState<string>(initialSubject);
  const [details, setDetails] = useState<string>("");
  const [contactEmail, setContactEmail] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] =
    useState<FeedbackReportRecord | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const detailsInputRef = useRef<HTMLTextAreaElement | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const nodes = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]',
        ) ?? [],
      ).filter((node) => node.getClientRects().length > 0);
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (!first) return;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !panelRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !panelRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      if (initialQuestionId) {
        detailsInputRef.current?.focus();
      } else {
        subjectInputRef.current?.focus();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialQuestionId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedDetails = details.trim();
    const trimmedSubject = subject.trim();
    const trimmedQuestionId = questionId.trim();

    if (feedbackType === "request-subject" && !trimmedSubject) {
      setFormError(
        "Please enter the subject or topic name you would like added.",
      );
      return;
    }

    if (trimmedDetails.length < 6) {
      setFormError("Please describe the issue or request in a few words.");
      return;
    }

    const record: FeedbackReportRecord = {
      id: generateReportId(),
      type: feedbackType,
      questionId: trimmedQuestionId,
      subject: trimmedSubject,
      details: trimmedDetails,
      contactEmail: contactEmail.trim(),
      sourceContext,
      createdAt: new Date().toISOString(),
    };

    try {
      saveFeedbackReportLocally(record);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not save draft.",
      );
      return;
    }
    setFormError(null);
    setCopiedReport(false);
    setSubmittedRecord(record);
  }

  async function handleCopyDetails() {
    if (!submittedRecord) return;
    const text = formatReportForClipboard(submittedRecord);
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    }
  }

  function handleResetForAnother() {
    setSubmittedRecord(null);
    setDetails("");
    setFormError(null);
    setCopiedReport(false);
  }

  return (
    <motion.div
      key="feedback-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      data-feedback-dialog="true"
      data-print-hide="true"
      onClick={onClose}
      initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
      transition={
        shouldReduce ? { duration: 0 } : { duration: 0.16, ease: EXEC_EASE }
      }
      className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px] print:hidden"
    >
      <motion.div
        key="feedback-modal-panel"
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key !== "Escape") {
            e.stopPropagation();
          }
        }}
        initial={
          shouldReduce ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
        transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-tray)] sm:p-6"
      >
        {/* Modal Header */}
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div>
            <p className="mt-0 mb-0.5 text-[0.68rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
              Community Quality &amp; Requests
            </p>
            <h2
              id="feedback-modal-title"
              className="m-0 text-lg font-bold text-[var(--color-text-primary)]"
            >
              {submittedRecord
                ? "Draft saved on this device"
                : "Report Issue or Request Subject"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            ✕
          </button>
        </div>

        <AnimatePresence mode="wait">
          {submittedRecord ? (
            <motion.div
              key="feedback-confirmation"
              initial={
                shouldReduce ? { opacity: 1 } : { opacity: 0, scale: 0.97 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.22, ease: EXEC_EASE }
              }
              className="space-y-4"
            >
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 p-4">
                <motion.span
                  initial={shouldReduce ? false : { scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={EXEC_SPRING}
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                </motion.span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-bold text-emerald-950">
                    Your report draft is saved on this device.
                  </p>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-emerald-900">
                    Saved cleanly to local browser storage under reference{" "}
                    <strong className="font-mono">{submittedRecord.id}</strong>.
                    It has not been sent. Open your email app below, or copy the
                    details to share.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 text-xs">
                <pre className="m-0 overflow-x-auto font-mono leading-relaxed whitespace-pre-wrap text-[var(--color-text-secondary)]">
                  {formatReportForClipboard(submittedRecord)}
                </pre>
              </div>

              <a
                href={`mailto:editorial@excell.in?subject=${encodeURIComponent(`EXCELL report ${submittedRecord.id}`)}&body=${encodeURIComponent(formatReportForClipboard(submittedRecord))}`}
                className="inline-block rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm text-white no-underline"
              >
                Open email app to send
              </a>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetForAnother}
                  className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  Write another draft
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDetails}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      copiedReport
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-[var(--color-accent)] bg-white text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
                    }`}
                  >
                    <span>
                      {copiedReport
                        ? "✓ Copied Details"
                        : "Copy Report Details"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="feedback-form"
              onSubmit={handleSubmit}
              initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-4"
            >
              {/* Category Selector */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold tracking-wider text-[var(--color-text-secondary)] uppercase">
                  Report Category
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {FEEDBACK_TYPE_OPTIONS.map((opt) => {
                    const active = feedbackType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setFeedbackType(opt.id);
                          setFormError(null);
                        }}
                        className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                          active
                            ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/70 text-[var(--color-accent)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="mt-0.5 text-[0.68rem] leading-snug opacity-80">
                          {opt.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question ID & Subject */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {feedbackType === "question-issue" && (
                  <div>
                    <label
                      htmlFor="fb-question-id"
                      className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                    >
                      Question ID
                    </label>
                    <input
                      id="fb-question-id"
                      type="text"
                      value={questionId}
                      onChange={(e) => setQuestionId(e.target.value)}
                      placeholder="e.g. bc-001"
                      className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 font-mono text-xs font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
                    />
                  </div>
                )}

                <div
                  className={
                    feedbackType === "question-issue" ? "" : "sm:col-span-2"
                  }
                >
                  <label
                    htmlFor="fb-subject"
                    className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                  >
                    {feedbackType === "request-subject"
                      ? "Requested Subject / Topic *"
                      : "Subject / Module (Optional)"}
                  </label>
                  <input
                    ref={subjectInputRef}
                    id="fb-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={
                      feedbackType === "request-subject"
                        ? "e.g. Power Electronics, Microprocessors"
                        : "e.g. Basic Circuits — Nodal analysis"
                    }
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Details */}
              <div>
                <label
                  htmlFor="fb-details"
                  className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                >
                  Description / Details *
                </label>
                <textarea
                  ref={detailsInputRef}
                  id="fb-details"
                  rows={4}
                  value={details}
                  onChange={(e) => {
                    setDetails(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={
                    feedbackType === "question-issue"
                      ? "Describe the calculation, formula, or answer key correction..."
                      : feedbackType === "request-subject"
                        ? "List the units, PYQs, or calculator tools you would like to see..."
                        : "Describe what went wrong and what browser/device you are using..."
                  }
                  className="w-full resize-y rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 text-xs leading-relaxed text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
                />
              </div>

              {/* Optional Contact Email */}
              <div>
                <label
                  htmlFor="fb-email"
                  className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]"
                >
                  Contact Email (Optional, stored locally only)
                </label>
                <input
                  id="fb-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="optional@example.com"
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="m-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                <span className="text-[0.68rem] text-[var(--color-text-muted)]">
                  Saves a local draft; sending is a separate step
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                  >
                    Save report draft
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

export default function FeedbackModal({
  isOpen,
  onClose,
  initialType,
  initialQuestionId,
  initialSubject,
  sourceContext,
}: FeedbackModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <FeedbackModalInner
          key={`${initialType ?? "default"}-${initialQuestionId ?? ""}`}
          onClose={onClose}
          initialType={initialType}
          initialQuestionId={initialQuestionId}
          initialSubject={initialSubject}
          sourceContext={sourceContext}
        />
      )}
    </AnimatePresence>
  );
}
