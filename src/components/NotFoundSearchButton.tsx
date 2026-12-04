"use client";

import { useCommandSearch } from "@/components/CommandSearch";

export default function NotFoundSearchButton() {
  const { openSearch } = useCommandSearch();

  return (
    <button
      type="button"
      onClick={openSearch}
      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="6" />
        <line x1="13.5" y1="13.5" x2="17.5" y2="17.5" />
      </svg>
      <span>Search</span>
      <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.7rem] text-[var(--color-text-muted)]">
        Ctrl + K
      </kbd>
    </button>
  );
}
