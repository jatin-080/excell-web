"use client";

import { useState } from "react";
import FeedbackModal, { type FeedbackType } from "@/components/FeedbackModal";

export default function ContactFeedbackActions() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<FeedbackType>("request-subject");

  function openWithType(type: FeedbackType) {
    setModalType(type);
    setModalOpen(true);
  }

  return (
    <>
      <section className="rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <h2 className="mt-0 mb-1.5 text-base font-semibold text-[var(--color-text-primary)]">
          Submit Feedback, Correction, or Subject Request
        </h2>
        <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Use the structured local submission tool below to log a question
          correction, request a new engineering module, or report a technical
          issue. Reports are saved locally in your browser with a copyable
          formatted summary.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => openWithType("request-subject")}
            className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)] sm:text-sm"
          >
            Request New Subject
          </button>
          <button
            type="button"
            onClick={() => openWithType("question-issue")}
            className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-white px-4 py-2 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)] sm:text-sm"
          >
            Report Question / Formula Issue
          </button>
          <button
            type="button"
            onClick={() => openWithType("general-bug")}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] sm:text-sm"
          >
            Report Site Bug
          </button>
        </div>
      </section>

      <FeedbackModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialType={modalType}
        sourceContext="Contact Page"
      />
    </>
  );
}
