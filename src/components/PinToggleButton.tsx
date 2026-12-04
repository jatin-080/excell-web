"use client";

import { useSyncExternalStore } from "react";
import {
  readPinboardItems,
  subscribePinboard,
  togglePinboardItem,
  type PinnedFormulaItem,
  type PinboardSourceType,
} from "@/lib/pinboardStorage";

export interface PinToggleButtonProps {
  id: string;
  sourceType: PinboardSourceType;
  subject: string;
  title: string;
  content: string;
  note?: string;
  href: string;
  compact?: boolean;
}

const EMPTY_ITEMS: PinnedFormulaItem[] = [];

export default function PinToggleButton({
  id,
  sourceType,
  subject,
  title,
  content,
  note,
  href,
  compact = false,
}: PinToggleButtonProps) {
  const items = useSyncExternalStore<PinnedFormulaItem[]>(
    subscribePinboard,
    readPinboardItems,
    () => EMPTY_ITEMS
  );

  const isPinned = items.some((entry) => entry.id === id);

  function handleToggle() {
    togglePinboardItem({
      id,
      sourceType,
      subject,
      title,
      content,
      note,
      href,
    });
  }

  return (
    <button
      type="button"
      data-pin-btn={id}
      aria-pressed={isPinned}
      aria-label={isPinned ? `Unpin ${title}` : `Pin ${title} to Exam-Eve Pinboard`}
      title={isPinned ? "Pinned to Exam-Eve Pinboard" : "Pin to Exam-Eve Pinboard"}
      onClick={handleToggle}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[0.68rem] font-semibold transition-colors print:hidden ${
        isPinned
          ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
          : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      }`}
    >
      <svg
        width="11"
        height="11"
        viewBox="0 0 16 16"
        fill={isPinned ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9.8 2.2l4 4-1.4 1.4-.7-.7-2.6 2.6.5 2.4-1.2 1.2-2.6-2.6-3.1 3.1-.7-.7 3.1-3.1-2.6-2.6 1.2-1.2 2.4.5 2.6-2.6-.7-.7 1.4-1.4z" />
      </svg>
      {!compact && <span>{isPinned ? "Pinned" : "Pin"}</span>}
    </button>
  );
}
