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
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12"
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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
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

      <div className="mb-8 max-w-2xl">
        <h1 className="mb-2 text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-[var(--color-text-secondary)]">{subtitle}</p>
      </div>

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
              {cat.name.replace(" Engineering", "")}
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
                  {k === "all" ? "All Material" : (k === "pyqs" ? "Question sets" : "Notes")}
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
            const subjectHref = `/streams/${subject.streamSlug}/${subject.slug}?tab=${mode === "pyqs" ? "pyqs" : "notes"}`;
            const matchingNotes = normalizedQuery ? subject.notes.filter((note) => note.title.toLowerCase().includes(normalizedQuery)) : [];
            return <article key={subject.slug} className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6">
              <p className="mt-0 mb-2 text-xs text-[var(--color-text-muted)]">{subject.streamSlug === "electronics-engineering" ? "Electronics" : "Electrical"}</p>
              <h2 className="mt-0 mb-3 text-lg font-semibold"><Link href={subjectHref} className="text-inherit no-underline hover:underline">{subject.name}</Link></h2>
              <p className="mt-0 mb-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">{subject.topics.slice(0, 3).join(" · ")}</p>
              {matchingNotes.length > 0 && kindFilter !== "pyqs" && <ul className="mb-5 space-y-2 pl-4 text-sm">{matchingNotes.map((note) => <li key={note.id}><Link href={`/resources?note=${encodeURIComponent(note.id)}`}>{note.title} · {note.readTimeMinutes} min</Link></li>)}</ul>}
              <div className="mt-auto flex items-center justify-between gap-4 text-sm">
                <span className="text-xs text-[var(--color-text-muted)]">{mode === "pyqs" ? `${subject.pyqs.length} original sets` : `${subject.notes.length} short notes`}</span>
                <Link href={subjectHref} className="font-medium">{mode === "pyqs" ? "Choose a set" : "Choose a topic"} →</Link>
              </div>
            </article>;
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
