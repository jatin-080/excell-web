"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "@/components/MotionPrimitives";
import { FLASHCARDS } from "@/data/flashcards";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";
import { SUBJECTS } from "@/data/subjects";
import importedQuestionsRaw from "@/data/importedQuestions.json";
import { mockQuestions } from "@/data/mockQuestions";

const QUICK_SEARCH_TERMS = [
  "Circuit Theory",
  "Digital Systems",
  "Power Systems",
  "Signals & Systems",
];

const TOTAL_SUBJECTS = SUBJECTS.length;
const TOTAL_STUDY_MODULES = SUBJECTS.reduce(
  (sum, s) => sum + s.pyqs.length + s.notes.length,
  0
);
const TOTAL_PRACTICE_QUESTIONS =
  mockQuestions.length +
  (Array.isArray(importedQuestionsRaw) ? importedQuestionsRaw.length : 0);
const TOTAL_FLASHCARDS = FLASHCARDS.length;
const TOTAL_TOOLS = TOOLS_TRAY_ITEMS.length;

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
      className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 pt-12 pb-11 text-center sm:px-6 sm:pt-14 sm:pb-12 lg:px-10 xl:px-12"
    >
      <StaggerContainer immediate staggerDelay={0.06} className="mx-auto max-w-[740px]">
        {/* Eyebrow label */}
        <StaggerItem>
          <p className="mt-0 mb-3 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Engineering Study Resources · India
          </p>
        </StaggerItem>

        {/* Headline */}
        <StaggerItem>
          <h1
            id="hero-heading"
            className="mt-0 mb-3.5 text-[clamp(1.6rem,5vw,2.45rem)] leading-tight font-bold tracking-tight text-[var(--color-text-primary)]"
          >
            Find notes, PYQs, and tools
            <br />
            <span className="font-medium text-[var(--color-text-secondary)]">
              for your engineering exams.
            </span>
          </h1>
        </StaggerItem>

        {/* Subheading */}
        <StaggerItem>
          <p className="mx-auto mt-0 mb-7 max-w-[500px] text-base leading-relaxed text-[var(--color-text-secondary)]">
            Free, structured, and mobile-friendly study material for Electronics
            and Electrical Engineering students.
          </p>
        </StaggerItem>

        {/* Search form */}
        <StaggerItem>
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Search resources"
            className="mx-auto flex max-w-[540px] gap-2"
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
        </StaggerItem>

        {/* Quick links */}
        <StaggerItem>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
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
        </StaggerItem>

        {/* Verifiable Catalog Metrics Row */}
        <StaggerItem>
          <div
            aria-label="Available catalog overview"
            className="mx-auto mt-8 grid max-w-[660px] grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5">
              <div className="text-lg font-bold text-[var(--color-text-primary)]">
                <AnimatedNumber value={TOTAL_SUBJECTS} />
              </div>
              <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                Core Subjects
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5">
              <div className="text-lg font-bold text-[var(--color-accent)]">
                <AnimatedNumber value={TOTAL_STUDY_MODULES} />
              </div>
              <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                PYQ &amp; Note Sets
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5">
              <div className="text-lg font-bold text-[var(--color-text-primary)]">
                <AnimatedNumber value={TOTAL_PRACTICE_QUESTIONS} />
              </div>
              <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                CBT Practice Qs
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5">
              <div className="text-lg font-bold text-[var(--color-accent)]">
                <AnimatedNumber value={TOTAL_FLASHCARDS + TOTAL_TOOLS} />
              </div>
              <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                Cards &amp; Tools
              </div>
            </div>
          </div>
        </StaggerItem>
      </StaggerContainer>
    </section>
  );
}
