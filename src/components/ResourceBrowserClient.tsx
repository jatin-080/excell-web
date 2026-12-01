"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CATEGORIES } from "@/data/categories";
import { SUBJECTS, StreamSlug } from "@/data/subjects";

type ResourceKindFilter = "all" | "pyqs" | "notes";
type StreamFilter = "all" | StreamSlug;

interface ResourceBrowserClientProps {
  mode: "pyqs" | "notes" | "search";
  title: string;
  subtitle: string;
}

function BrowserInner({
  mode,
  title,
  subtitle,
  initialQuery,
}: ResourceBrowserClientProps & { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [streamFilter, setStreamFilter] = useState<StreamFilter>("all");
  const [kindFilter, setKindFilter] = useState<ResourceKindFilter>(
    mode === "pyqs" ? "pyqs" : mode === "notes" ? "notes" : "all"
  );

  const normalizedQuery = query.trim().toLowerCase();

  const matchingSubjects = useMemo(() => {
    return SUBJECTS.filter((s) => {
      if (streamFilter !== "all" && s.streamSlug !== streamFilter) return false;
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
  }, [streamFilter, normalizedQuery]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-5 sm:py-10">
      <div className="mb-6">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {subtitle}
        </p>
      </div>

      {/* Filters */}
      <section className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStreamFilter("all")}
            className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
              streamFilter === "all"
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
            }`}
          >
            All Streams
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setStreamFilter(cat.slug as StreamSlug)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
                streamFilter === cat.slug
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
              }`}
            >
              {cat.icon}
            </button>
          ))}

          {mode === "search" && (
            <>
              {(["all", "pyqs", "notes"] as ResourceKindFilter[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium capitalize ${
                    kindFilter === k
                      ? "border-[var(--color-text-primary)] bg-[var(--color-text-primary)] text-white"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  {k === "all" ? "All Material" : k.toUpperCase()}
                </button>
              ))}
            </>
          )}
        </div>

        <input
          type="search"
          aria-label="Filter study materials"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subject, code, or topic..."
          className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none sm:w-72"
        />
      </section>

      {/* Results */}
      {matchingSubjects.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center">
          <p className="m-0 text-base font-medium text-[var(--color-text-primary)]">
            No matching subjects or materials found.
          </p>
          <p className="mt-1 mb-0 text-sm text-[var(--color-text-secondary)]">
            Try another keyword like &ldquo;Signals&rdquo;, &ldquo;Circuits&rdquo;, or &ldquo;Control&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {matchingSubjects.map((subject) => (
            <article
              key={subject.slug}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                    {subject.code}
                  </span>
                  <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                    <Link
                      href={`/streams/${subject.streamSlug}/${subject.slug}`}
                      className="text-inherit no-underline hover:text-[var(--color-accent)]"
                    >
                      {subject.name}
                    </Link>
                  </h2>
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">
                  Sem {subject.semester} · {subject.level}
                </span>
              </div>

              {kindFilter !== "notes" && subject.pyqs.length > 0 && (
                <div className="mt-3 space-y-2">
                  {subject.pyqs.map((pyq) => (
                    <Link
                      key={pyq.id}
                      href={`/streams/${subject.streamSlug}/${subject.slug}?tab=pyqs`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-sm no-underline hover:border-[var(--color-accent)]"
                    >
                      <span className="font-medium text-[var(--color-text-primary)]">
                        {pyq.title}
                      </span>
                      <span className="text-xs text-[var(--color-accent)]">
                        {pyq.year} · {pyq.examType} →
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {kindFilter !== "pyqs" && subject.notes.length > 0 && (
                <div className="mt-2 space-y-2">
                  {subject.notes.map((note) => (
                    <Link
                      key={note.id}
                      href={`/streams/${subject.streamSlug}/${subject.slug}?tab=notes`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 px-3.5 py-2.5 text-sm no-underline hover:border-[var(--color-accent)]"
                    >
                      <span className="font-medium text-[var(--color-text-primary)]">
                        {note.unit}: {note.title}
                      </span>
                      <span className="text-xs text-[var(--color-text-secondary)]">
                        {note.readTimeMinutes} min read →
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function BrowserWithQuery(props: ResourceBrowserClientProps) {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  return <BrowserInner key={q} {...props} initialQuery={q} />;
}

export default function ResourceBrowserClient(
  props: ResourceBrowserClientProps
) {
  return (
    <Suspense fallback={<BrowserInner {...props} initialQuery="" />}>
      <BrowserWithQuery {...props} />
    </Suspense>
  );
}
