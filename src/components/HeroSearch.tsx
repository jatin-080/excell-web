"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const QUICK_SEARCH_TERMS = [
  "Circuit Theory",
  "Digital Systems",
  "Power Systems",
  "Signals & Systems",
];

export default function HeroSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 pt-14 pb-12 text-center sm:px-6 lg:px-10 xl:px-12"
    >
      <div className="mx-auto max-w-[680px]">
        {/* Eyebrow label */}
        <p className="mt-0 mb-3 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
          Engineering Study Resources · India
        </p>

        {/* Headline */}
        <h1
          id="hero-heading"
          className="mt-0 mb-3.5 text-[clamp(1.6rem,5vw,2.4rem)] leading-tight font-bold tracking-tight text-[var(--color-text-primary)]"
        >
          Find notes, PYQs, and tools
          <br />
          <span className="font-medium text-[var(--color-text-secondary)]">
            for your engineering exams.
          </span>
        </h1>

        {/* Subheading */}
        <p className="mx-auto mt-0 mb-8 max-w-[480px] text-base leading-relaxed text-[var(--color-text-secondary)]">
          Free, structured, and mobile-friendly study material for Electronics
          and Electrical Engineering students.
        </p>

        {/* Search form */}
        <form
          onSubmit={handleSearch}
          role="search"
          aria-label="Search resources"
          className="mx-auto flex max-w-[520px] gap-2"
        >
          <label htmlFor="hero-search-input" className="sr-only">
            Search subjects, topics, or papers
          </label>
          <input
            id="hero-search-input"
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Network Theory, Control Systems PYQ…"
            autoComplete="off"
            spellCheck={false}
            className="h-11 min-w-0 flex-1 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 text-[0.95rem] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:shadow-[0_0_0_3px_var(--color-accent-light)]"
          />
          <button
            id="hero-search-btn"
            type="submit"
            className="h-11 cursor-pointer rounded-[var(--radius-md)] border-0 bg-[var(--color-accent)] px-5 text-sm font-semibold whitespace-nowrap text-white hover:bg-[var(--color-accent-hover)]"
          >
            Search
          </button>
        </form>

        {/* Quick links */}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {QUICK_SEARCH_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                router.push(`/search?q=${encodeURIComponent(term)}`);
              }}
              className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-light)] hover:text-[var(--color-accent)]"
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
