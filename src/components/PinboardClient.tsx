"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import MathText from "@/components/MathText";
import {
  copyTextWithFallback,
  normalizeFormulaForCopy,
} from "@/lib/clipboard";
import {
  clearPinboard,
  movePinboardItem,
  readPinboardItems,
  removePinboardItem,
  subscribePinboard,
  type PinboardSourceType,
  type PinnedFormulaItem,
} from "@/lib/pinboardStorage";

const EMPTY_PINBOARD: PinnedFormulaItem[] = [];
const emptySubscribe = () => () => {};

type SourceFilter = "all" | PinboardSourceType;

const SOURCE_LABELS: Record<PinboardSourceType, string> = {
  note: "Unit Note",
  flashcard: "Flashcard",
  pyq: "PYQ",
};

export default function PinboardClient() {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("All Subjects");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const items = useSyncExternalStore<PinnedFormulaItem[]>(
    subscribePinboard,
    readPinboardItems,
    () => EMPTY_PINBOARD
  );

  const subjectOptions = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.subject)));
    return ["All Subjects", ...unique.sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== "all" && item.sourceType !== sourceFilter) {
        return false;
      }
      if (
        subjectFilter !== "All Subjects" &&
        item.subject !== subjectFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        (item.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, sourceFilter, subjectFilter, searchQuery]);

  function handleCopy(item: PinnedFormulaItem) {
    const cleaned = normalizeFormulaForCopy(item.content);
    void copyTextWithFallback(cleaned).then((ok) => {
      if (!ok) return;
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 1800);
    });
  }

  function handlePrintTwoColCheatSheet() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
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

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      <div data-print-hide-on-formula-sheet="true">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
              Personal Cheat Sheet Builder
            </p>
            <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              Exam-Eve Pinboard
            </h1>
            <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
              Pin high-yield formulas from unit notes, flashcards, and PYQ
              items into one ordered sheet and print as a dense 2-column A4
              reference.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              href="/resources"
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              Browse Notes
            </Link>
            <Link
              href="/flashcards"
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              Flashcards
            </Link>
            <button
              type="button"
              id="pinboard-print-btn"
              disabled={!isClient || filteredItems.length === 0}
              onClick={handlePrintTwoColCheatSheet}
              className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--shadow-card)] hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Print 2-Col A4 Cheat Sheet
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All (${items.length})` },
                { id: "note", label: "Notes" },
                { id: "flashcard", label: "Flashcards" },
                { id: "pyq", label: "PYQs" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  sourceFilter === tab.id
                    ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {subjectOptions.length > 1 && (
              <select
                aria-label="Filter pinned items by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="Search pinned formulas"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter pinned formulas..."
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none sm:w-64"
            />
            {isClient && items.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearPinboard();
                      setConfirmClear(false);
                    }}
                    className="cursor-pointer rounded-lg border-0 bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-rose-300 hover:text-rose-700"
                >
                  Clear All
                </button>
              )
            )}
          </div>
        </div>

        {/* Empty State or Pinboard Grid */}
        {!isClient ? (
          <div className="h-36 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6" />
        ) : items.length === 0 ? (
          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center shadow-[var(--shadow-card)] sm:p-12">
            <h2 className="mt-0 mb-2 text-lg font-bold text-[var(--color-text-primary)]">
              Your Exam-Eve Pinboard is empty
            </h2>
            <p className="mx-auto mt-0 mb-5 max-w-lg text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Click the <strong>Pin</strong> icon on any unit-note formula box,
              flashcard, or PYQ item to collect your most critical equations
              here for last-night revision and 2-column A4 printing.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/resources?note=ee1101-note-1"
                className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
              >
                Open Sample Unit Notes →
              </Link>
              <Link
                href="/flashcards"
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
              >
                Explore Flashcards
              </Link>
            </div>
          </section>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
            No pinned formulas match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredItems.map((item, idx) => (
              <article
                key={item.id}
                data-pinboard-card={item.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] border-l-4 border-l-[var(--color-accent)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.68rem] font-bold text-[var(--color-accent)] uppercase">
                        {SOURCE_LABELS[item.sourceType]}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        {item.subject}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${item.title} up`}
                        disabled={idx === 0 || sourceFilter !== "all" || subjectFilter !== "All Subjects" || searchQuery.trim().length > 0}
                        onClick={() => movePinboardItem(item.id, "up")}
                        className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-1.5 py-0.5 text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${item.title} down`}
                        disabled={idx === filteredItems.length - 1 || sourceFilter !== "all" || subjectFilter !== "All Subjects" || searchQuery.trim().length > 0}
                        onClick={() => movePinboardItem(item.id, "down")}
                        className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-1.5 py-0.5 text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                      >
                        {copiedId === item.id ? "Copied ✓" : "Copy"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removePinboardItem(item.id)}
                        className="cursor-pointer rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[0.68rem] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-1 mb-2 text-sm font-bold text-[var(--color-text-primary)]">
                    {item.title}
                  </h2>

                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm text-[var(--color-text-primary)]">
                    <MathText text={item.content} />
                  </div>

                  {item.note && (
                    <p className="mt-2 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                      <MathText text={item.note} inline />
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border)]/70 pt-2.5 text-xs">
                  <span className="text-[0.68rem] text-[var(--color-text-muted)]">
                    Saved locally · Included in JSON backup
                  </span>
                  <Link
                    href={item.href}
                    className="font-semibold text-[var(--color-accent)] no-underline hover:underline"
                  >
                    Open Source →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Dense Ink-Saving 2-Column A4 Print Sheet */}
      <section
        data-formula-sheet-print="true"
        aria-hidden="true"
        className="hidden"
      >
        <div className="mb-3 border-b border-slate-300 pb-2">
          <h2 className="m-0 text-base font-bold text-slate-900">
            EXCELL Exam-Eve Pinboard · Custom Cheat Sheet
          </h2>
          <p className="m-0 text-[11px] text-slate-600">
            {filteredItems.length} pinned{" "}
            {filteredItems.length === 1 ? "item" : "items"} · Compiled in dense
            2-column A4 layout
          </p>
        </div>
        <div className="formula-sheet-2col-grid">
          {filteredItems.map((item) => (
            <div key={`print-pin-${item.id}`} className="formula-sheet-card">
              <div className="font-semibold text-slate-900">
                [{SOURCE_LABELS[item.sourceType]}] {item.subject} · {item.title}
              </div>
              <div className="mt-0.5 text-slate-900">
                <MathText text={item.content} />
              </div>
              {item.note && (
                <div className="mt-0.5 text-[10px] text-slate-600">
                  <MathText text={item.note} inline />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
