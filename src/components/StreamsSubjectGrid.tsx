"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SubjectReadinessBadge } from "@/components/SubjectReadiness";
import { SUBJECTS, type StreamSlug } from "@/data/subjects";

type StreamFilter = "all" | StreamSlug;

export default function StreamsSubjectGrid() {
  const [streamFilter, setStreamFilter] = useState<StreamFilter>("all");

  const visibleSubjects = useMemo(() => {
    if (streamFilter === "all") return SUBJECTS;
    return SUBJECTS.filter((s) => s.streamSlug === streamFilter);
  }, [streamFilter]);

  return (
    <section
      aria-labelledby="streams-subjects-heading"
      className="mt-10 border-t border-[var(--color-border)] pt-8"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Subject Mastery Hubs
          </p>
          <h2
            id="streams-subjects-heading"
            className="m-0 text-xl font-bold tracking-tight text-[var(--color-text-primary)]"
          >
            All Subjects &amp; Study Progress
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--color-text-secondary)]">
            Jump directly into any subject hub to track syllabus unit checklists,
            notes, PYQs, and practiced question counts.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter subjects by stream"
          className="inline-flex self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 shadow-[var(--shadow-card)] sm:self-auto"
        >
          {(
            [
              { id: "all", label: `All (${SUBJECTS.length})` },
              { id: "electronics-engineering", label: "ECE" },
              { id: "electrical-engineering", label: "EEE" },
            ] as const
          ).map((tab) => {
            const active = streamFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStreamFilter(tab.id)}
                className={`cursor-pointer rounded-md border-0 px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--color-accent)] text-white"
                    : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleSubjects.map((subject) => {
          const streamBadge =
            subject.streamSlug === "electronics-engineering" ? "ECE" : "EEE";
          return (
            <article
              key={subject.slug}
              data-streams-subject-card={subject.slug}
              className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] transition-[border-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:border-[var(--color-accent)] hover:shadow-[var(--shadow-card-hover)]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
                      {subject.code}
                    </span>
                    <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                      {streamBadge} · Sem {subject.semester}
                    </span>
                  </div>
                  <SubjectReadinessBadge subject={subject} />
                </div>

                <h3 className="mt-3 mb-1.5 text-base font-semibold leading-snug text-[var(--color-text-primary)]">
                  <Link
                    href={`/streams/${subject.streamSlug}/${subject.slug}`}
                    className="text-inherit no-underline hover:text-[var(--color-accent)]"
                  >
                    {subject.name}
                  </Link>
                </h3>

                <p className="mt-0 mb-3 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  {subject.overview}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs">
                <span className="text-[var(--color-text-muted)]">
                  {subject.topics.length} Units · {subject.pyqs.length} PYQs ·{" "}
                  {subject.notes.length} Notes
                </span>
                <Link
                  href={`/streams/${subject.streamSlug}/${subject.slug}`}
                  className="font-semibold text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
                >
                  Open Hub →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
