"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Category } from "@/data/categories";
import type { SubjectLevel, SubjectRecord } from "@/data/subjects";

interface StreamDirectoryViewProps {
  category: Category;
  subjects: SubjectRecord[];
}

type LevelFilter = "All" | SubjectLevel;
const LEVELS: LevelFilter[] = ["All", "Foundation", "Intermediate", "Advanced"];

export default function StreamDirectoryView({
  category,
  subjects,
}: StreamDirectoryViewProps) {
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("All");
  const [query, setQuery] = useState("");

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subjects.filter((subject) => {
      const matchesLevel =
        levelFilter === "All" || subject.level === levelFilter;
      const matchesQuery =
        q === "" ||
        subject.name.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q) ||
        subject.topics.some((t) => t.toLowerCase().includes(q));
      return matchesLevel && matchesQuery;
    });
  }, [subjects, levelFilter, query]);

  const totalPyqs = useMemo(
    () => subjects.reduce((sum, s) => sum + s.pyqs.length, 0),
    [subjects]
  );
  const totalNotes = useMemo(
    () => subjects.reduce((sum, s) => sum + s.notes.length, 0),
    [subjects]
  );

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-text-muted)]"
      >
        <Link
          href="/"
          className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
        >
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href="/streams"
          className="text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-accent)]"
        >
          Streams
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[var(--color-text-primary)]">
          {category.name}
        </span>
      </nav>

      {/* Stream Header Card */}
      <section className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-[var(--radius-md)] bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-bold tracking-wider text-[var(--color-accent)]">
              {category.icon}
            </span>
            <h1 className="mt-3 mb-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              {category.name}
            </h1>
            <p className="m-0 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {category.description}
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center sm:w-64">
            <div>
              <div className="text-lg font-bold text-[var(--color-text-primary)]">
                {subjects.length}
              </div>
              <div className="text-[0.7rem] text-[var(--color-text-secondary)]">
                Subjects
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-[var(--color-accent)]">
                {totalPyqs}
              </div>
              <div className="text-[0.7rem] text-[var(--color-text-secondary)]">
                PYQ Sets
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-[var(--color-text-primary)]">
                {totalNotes}
              </div>
              <div className="text-[0.7rem] text-[var(--color-text-secondary)]">
                Unit Notes
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Bar */}
      <section
        aria-label="Filter stream subjects"
        className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
      >
        <div
          role="group"
          aria-label="Filter by subject level"
          className="flex flex-wrap gap-1.5"
        >
          {LEVELS.map((lvl) => {
            const active = levelFilter === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                    : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-72">
          <label htmlFor="stream-subject-search" className="sr-only">
            Search subjects or topics
          </label>
          <input
            id="stream-subject-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by subject, code, or topic..."
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
          />
        </div>
      </section>

      {/* Subjects Grid */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 text-center">
          <p className="m-0 text-base font-medium text-[var(--color-text-primary)]">
            No matching subjects found.
          </p>
          <p className="mt-1 mb-4 text-sm text-[var(--color-text-secondary)]">
            Try clearing your filter or searching another topic keyword.
          </p>
          <button
            type="button"
            onClick={() => {
              setLevelFilter("All");
              setQuery("");
            }}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredSubjects.map((subject) => (
            <article
              key={subject.slug}
              className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] transition-[border-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:border-[var(--color-accent)] hover:shadow-[var(--shadow-card-hover)]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                      {subject.code}
                    </span>
                    <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                      Sem {subject.semester} · {subject.level}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {subject.credits} Credits
                  </span>
                </div>

                <h2 className="mt-3 mb-1.5 text-lg font-semibold leading-snug text-[var(--color-text-primary)]">
                  <Link
                    href={`/streams/${category.slug}/${subject.slug}`}
                    className="text-inherit no-underline hover:text-[var(--color-accent)]"
                  >
                    {subject.name}
                  </Link>
                </h2>

                <p className="mt-0 mb-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {subject.overview}
                </p>

                <div className="mb-4 flex flex-wrap gap-1.5">
                  {subject.topics.slice(0, 3).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md bg-[var(--color-bg-base)] px-2 py-0.5 text-xs text-[var(--color-text-secondary)]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                  <span>{subject.pyqs.length} PYQs</span>
                  <span>·</span>
                  <span>{subject.notes.length} Notes</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/streams/${category.slug}/${subject.slug}?tab=pyqs`}
                    className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  >
                    PYQs
                  </Link>
                  <Link
                    href={`/streams/${category.slug}/${subject.slug}?tab=notes`}
                    className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  >
                    Notes
                  </Link>
                  <Link
                    href={`/streams/${category.slug}/${subject.slug}`}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--color-accent)] px-3 py-1 text-xs font-semibold text-white no-underline hover:bg-[var(--color-accent-hover)]"
                  >
                    Open
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
