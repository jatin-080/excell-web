"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import EmptyStateCard from "@/components/EmptyStateCard";
import NotesReaderView from "@/components/readers/NotesReaderView";
import PyqReaderView from "@/components/readers/PyqReaderView";
import { CATEGORIES } from "@/data/categories";
import {
  SUBJECTS,
  findPyqPaperById,
  findSubjectNoteById,
  type StreamSlug,
} from "@/data/subjects";

type ResourceKindFilter = "all" | "pyqs" | "notes";
type StreamFilter = "all" | StreamSlug;

interface ResourceBrowserClientProps {
  mode: "pyqs" | "notes" | "search";
  title: string;
  subtitle: string;
}

function ResourceBrowserSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading study resources"
      className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12"
    >
      <div className="mb-6 space-y-2.5">
        <div className="h-8 w-64 rounded-lg bg-[var(--color-bg-muted)]" />
        <div className="h-4 w-full max-w-xl rounded bg-[var(--color-bg-muted)]" />
      </div>
      <div className="mb-6 h-16 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-56 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5"
          />
        ))}
      </div>
    </div>
  );
}

function BrowserInner({
  mode,
  title,
  subtitle,
  initialQuery,
  notFoundNotice,
}: ResourceBrowserClientProps & {
  initialQuery: string;
  notFoundNotice?: string | null;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [streamFilter, setStreamFilter] = useState<StreamFilter>("all");
  const [kindFilter, setKindFilter] = useState<ResourceKindFilter>(
    mode === "pyqs" ? "pyqs" : mode === "notes" ? "notes" : "all"
  );
  const [dismissedNotFound, setDismissedNotFound] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const matchingSubjects = useMemo(() => {
    return SUBJECTS.filter((s) => {
      if (streamFilter !== "all" && s.streamSlug !== streamFilter) return false;
      if (kindFilter === "pyqs" && s.pyqs.length === 0) return false;
      if (kindFilter === "notes" && s.notes.length === 0) return false;
      if (!normalizedQuery) return true;
      return (
        s.name.toLowerCase().includes(normalizedQuery) ||
        s.code.toLowerCase().includes(normalizedQuery) ||
        s.overview.toLowerCase().includes(normalizedQuery) ||
        s.topics.some((t) => t.toLowerCase().includes(normalizedQuery)) ||
        s.pyqs.some((p) => p.title.toLowerCase().includes(normalizedQuery)) ||
        s.notes.some((n) => n.title.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [streamFilter, kindFilter, normalizedQuery]);

  const totalPyqs = useMemo(
    () => matchingSubjects.reduce((sum, s) => sum + s.pyqs.length, 0),
    [matchingSubjects]
  );

  const totalNotes = useMemo(
    () => matchingSubjects.reduce((sum, s) => sum + s.notes.length, 0),
    [matchingSubjects]
  );

  const hasActiveFilter =
    streamFilter !== "all" ||
    normalizedQuery.length > 0 ||
    (mode === "search" && kindFilter !== "all");

  function handleResetFilters() {
    setQuery("");
    setStreamFilter("all");
    setKindFilter(mode === "pyqs" ? "pyqs" : mode === "notes" ? "notes" : "all");
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {notFoundNotice && !dismissedNotFound && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span>{notFoundNotice}</span>
          <button
            type="button"
            onClick={() => setDismissedNotFound(true)}
            aria-label="Dismiss notification"
            className="shrink-0 cursor-pointer rounded border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Page Header + Quiet Availability Summary */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
            {subtitle}
          </p>
        </div>

        {mode === "notes" ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <span className="text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
              {matchingSubjects.length}{" "}
              {matchingSubjects.length === 1 ? "subject" : "subjects"} ·{" "}
              {totalNotes} {totalNotes === 1 ? "unit note" : "unit notes"}
            </span>
            <button
              type="button"
              id="notes-study-tips-toggle"
              aria-expanded={tipsOpen}
              aria-controls="notes-study-tips-panel"
              onClick={() => setTipsOpen((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)]/50 hover:text-[var(--color-text-primary)]"
            >
              <span>Study &amp; print tips</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`transition-transform duration-150 ${
                  tipsOpen ? "rotate-180" : "rotate-0"
                }`}
              >
                <polyline points="4 6 8 10 12 6" />
              </svg>
            </button>
          </div>
        ) : (
          <div
            aria-label="Available material summary"
            className="flex shrink-0 items-center self-start divide-x divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)] sm:self-auto"
          >
            <div className="px-4 py-2 text-center">
              <div className="text-base font-bold tabular-nums text-[var(--color-text-primary)]">
                {matchingSubjects.length}
              </div>
              <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                {matchingSubjects.length === 1 ? "Subject" : "Subjects"}
              </div>
            </div>

            {kindFilter !== "notes" && (
              <div className="px-4 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-[var(--color-accent)]">
                  {totalPyqs}
                </div>
                <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                  {totalPyqs === 1 ? "Practice Set" : "Practice Sets"}
                </div>
              </div>
            )}

            {kindFilter !== "pyqs" && (
              <div className="px-4 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-[var(--color-accent)]">
                  {totalNotes}
                </div>
                <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                  {totalNotes === 1 ? "Unit Note" : "Unit Notes"}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {mode === "notes" && tipsOpen && (
        <div
          id="notes-study-tips-panel"
          className="mb-5 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 text-xs text-[var(--color-text-secondary)] sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="m-0 leading-relaxed">
            Pin formulas while reading to compile a 2-column A4 cheat sheet,
            or switch any unit to its Quick Formula Sheet before printing.
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/pinboard"
              className="inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              Pinboard →
            </Link>
            <Link
              href="/flashcards"
              className="inline-flex items-center rounded-md border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)] no-underline hover:bg-[var(--color-accent)] hover:text-white"
            >
              Flashcards →
            </Link>
          </div>
        </div>
      )}

      {/* Filters */}
      <section
        aria-label="Filter study materials"
        className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={streamFilter === "all"}
            onClick={() => setStreamFilter("all")}
            className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
              streamFilter === "all"
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
            }`}
          >
            All Streams
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              aria-pressed={streamFilter === cat.slug}
              onClick={() => setStreamFilter(cat.slug as StreamSlug)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                streamFilter === cat.slug
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
              }`}
            >
              {cat.icon}
            </button>
          ))}

          {mode === "search" && (
            <>
              <span
                aria-hidden="true"
                className="mx-1 hidden h-4 w-px bg-[var(--color-border)] sm:inline-block"
              />
              {(["all", "pyqs", "notes"] as ResourceKindFilter[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kindFilter === k}
                  onClick={() => setKindFilter(k)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium capitalize transition-colors duration-150 ${
                    kindFilter === k
                      ? "border-[var(--color-text-primary)] bg-[var(--color-text-primary)] text-white"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {k === "all" ? "All Material" : k.toUpperCase()}
                </button>
              ))}
            </>
          )}
        </div>

        <div className="w-full sm:w-72 lg:w-80">
          <label htmlFor="resource-browser-search" className="sr-only">
            Filter study materials
          </label>
          <input
            id="resource-browser-search"
            type="search"
            aria-label="Filter study materials"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subject, code, or topic..."
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
          />
        </div>
      </section>

      {/* Results */}
      {matchingSubjects.length === 0 ? (
        <EmptyStateCard
          icon="search"
          dataTestAttr="resources-filter-empty"
          title="No matching subjects or materials found"
          description="Try another keyword like “Signals”, “Circuits”, or “Control”, or reset filters."
          primaryAction={
            hasActiveFilter
              ? { label: "Reset filters", onClick: handleResetFilters }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {matchingSubjects.map((subject) => {
            const streamBadge =
              subject.streamSlug === "electronics-engineering" ? "ECE" : "EEE";
            const showPyqs = kindFilter !== "notes" && subject.pyqs.length > 0;
            const showNotes = kindFilter !== "pyqs" && subject.notes.length > 0;

            const primaryHref =
              mode === "pyqs" && subject.pyqs[0]
                ? `/pyqs?paper=${encodeURIComponent(subject.pyqs[0].id)}`
                : mode === "notes" && subject.notes[0]
                ? `/resources?note=${encodeURIComponent(subject.notes[0].id)}`
                : `/streams/${subject.streamSlug}/${subject.slug}`;

            const primaryCtaLabel =
              mode === "pyqs"
                ? "Open PYQ Reader →"
                : mode === "notes"
                ? "Open Unit Notes →"
                : "Open subject →";

            return (
              <article
                key={subject.slug}
                className="relative flex h-full flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] transition-[border-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:border-[var(--color-accent)]/60 hover:shadow-[var(--shadow-card-hover)] sm:p-6"
              >
                <div>
                  {/* Card Meta Header */}
                  {mode === "notes" ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[var(--color-accent)]">
                        {subject.code}{" "}
                        <span className="font-sans font-medium text-[var(--color-text-muted)]">
                          · {streamBadge}
                        </span>
                      </span>
                      <span className="font-medium text-[var(--color-text-muted)]">
                        {subject.notes.length}{" "}
                        {subject.notes.length === 1 ? "unit" : "units"}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-md bg-[var(--color-accent-light)] px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wide text-[var(--color-accent)]">
                          {subject.code}
                        </span>
                        <span className="inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)]">
                          {streamBadge}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        Sem {subject.semester} · {subject.level}
                      </span>
                    </div>
                  )}

                  {/* Subject Title & Overview */}
                  <h2 className="mt-2.5 mb-1.5 text-[1.0625rem] leading-snug font-semibold text-[var(--color-text-primary)]">
                    <Link
                      href={primaryHref}
                      className="text-inherit no-underline transition-colors duration-150 hover:text-[var(--color-accent)]"
                    >
                      {subject.name}
                    </Link>
                  </h2>

                  <p className="mt-0 mb-4 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    {mode === "notes"
                      ? subject.topics.slice(0, 3).join(" · ")
                      : subject.overview}
                  </p>

                  {/* Practice Question Sets */}
                  {showPyqs && (
                    <div className="space-y-2.5">
                      {mode === "search" && (
                        <p className="mt-0 mb-1.5 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                          Practice Question Sets
                        </p>
                      )}
                      {subject.pyqs.map((pyq) => (
                        <Link
                          key={pyq.id}
                          href={`/pyqs?paper=${encodeURIComponent(pyq.id)}`}
                          className="group flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-sm no-underline transition-colors duration-150 hover:border-[var(--color-accent)] hover:bg-[var(--color-bg-surface)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <span className="min-w-0 font-medium leading-snug break-words text-[var(--color-text-primary)] group-hover:text-[var(--color-accent)]">
                            {pyq.title}
                          </span>
                          <span className="shrink-0 text-xs font-medium whitespace-nowrap text-[var(--color-accent)]">
                            {pyq.year} · {pyq.sampleQuestions.length} Qs →
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Unit Notes */}
                  {showNotes && (
                    <div className={`${showPyqs ? "mt-4" : ""} space-y-2.5`}>
                      {mode === "search" && (
                        <p className="mt-0 mb-1.5 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                          Unit Notes &amp; Summaries
                        </p>
                      )}
                      {subject.notes.map((note) => (
                        <Link
                          key={note.id}
                          href={`/resources?note=${encodeURIComponent(note.id)}`}
                          className="group flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/55 px-3.5 py-2.5 text-sm no-underline transition-colors duration-150 hover:border-[var(--color-accent)] hover:bg-[var(--color-bg-surface)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <span className="min-w-0 font-medium leading-snug break-words text-[var(--color-text-primary)] group-hover:text-[var(--color-accent)]">
                            <span className="font-semibold text-[var(--color-accent)]">
                              {note.unit}
                            </span>
                            <span className="mx-1.5 text-[var(--color-text-muted)]">
                              ·
                            </span>
                            {note.title}
                          </span>
                          <span className="shrink-0 text-xs font-medium whitespace-nowrap text-[var(--color-text-secondary)] group-hover:text-[var(--color-accent)]">
                            {note.readTimeMinutes} min read →
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                {mode === "notes" ? (
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border)]/75 pt-3 text-xs">
                    <Link
                      href={`/streams/${subject.streamSlug}/${subject.slug}?tab=notes`}
                      className="text-[var(--color-text-muted)] no-underline hover:text-[var(--color-accent)]"
                    >
                      Subject hub
                    </Link>
                    <Link
                      href={primaryHref}
                      className="font-semibold text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
                    >
                      {primaryCtaLabel}
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)]/75 pt-3 text-xs">
                    <span className="text-[var(--color-text-muted)]">
                      {subject.credits} Credits · {subject.pyqs.length}{" "}
                      {subject.pyqs.length === 1 ? "PYQ" : "PYQs"} ·{" "}
                      {subject.notes.length}{" "}
                      {subject.notes.length === 1 ? "Note" : "Notes"}
                    </span>
                    <Link
                      href={primaryHref}
                      className="font-semibold text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
                    >
                      {primaryCtaLabel}
                    </Link>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BrowserWithQuery(props: ResourceBrowserClientProps) {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const paperParam = searchParams.get("paper") ?? "";
  const noteParam = searchParams.get("note") ?? "";
  const subjectParam = searchParams.get("subject") ?? "";

  let notFoundNotice: string | null = null;

  if (props.mode === "pyqs") {
    const paperMatch = paperParam
      ? findPyqPaperById(paperParam)
      : subjectParam
      ? (() => {
          const s = SUBJECTS.find(
            (item) =>
              item.slug === subjectParam ||
              item.code.toLowerCase() === subjectParam.toLowerCase()
          );
          return s && s.pyqs[0] ? { subject: s, paper: s.pyqs[0] } : undefined;
        })()
      : undefined;

    if (paperMatch) {
      return (
        <PyqReaderView
          key={paperMatch.paper.id}
          subject={paperMatch.subject}
          activePaper={paperMatch.paper}
        />
      );
    }

    if (paperParam || subjectParam) {
      const requested = paperParam || subjectParam;
      notFoundNotice = `PYQ paper "${requested}" was not found. Browse all available question sets below.`;
    }
  }

  if (props.mode === "notes") {
    const noteMatch = noteParam
      ? findSubjectNoteById(noteParam)
      : subjectParam
      ? (() => {
          const s = SUBJECTS.find(
            (item) =>
              item.slug === subjectParam ||
              item.code.toLowerCase() === subjectParam.toLowerCase()
          );
          return s && s.notes[0]
            ? { subject: s, note: s.notes[0] }
            : undefined;
        })()
      : undefined;

    if (noteMatch) {
      return (
        <NotesReaderView
          key={noteMatch.note.id}
          subject={noteMatch.subject}
          activeNote={noteMatch.note}
        />
      );
    }

    if (noteParam || subjectParam) {
      const requested = noteParam || subjectParam;
      notFoundNotice = `Unit note "${requested}" was not found. Browse all available subject notes below.`;
    }
  }

  return (
    <BrowserInner
      key={`${q}|${notFoundNotice ?? ""}`}
      {...props}
      initialQuery={q}
      notFoundNotice={notFoundNotice}
    />
  );
}

export default function ResourceBrowserClient(
  props: ResourceBrowserClientProps
) {
  return (
    <Suspense fallback={<ResourceBrowserSkeleton />}>
      <BrowserWithQuery {...props} />
    </Suspense>
  );
}
