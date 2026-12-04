"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import HeroOrbitalConstellation from "@/components/HeroOrbitalConstellation";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "@/components/MotionPrimitives";
import { FLASHCARDS } from "@/data/flashcards";
import importedQuestionsRaw from "@/data/importedQuestions.json";
import { mockQuestions } from "@/data/mockQuestions";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";
import { SUBJECTS } from "@/data/subjects";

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
      className="relative overflow-x-clip border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] py-8 sm:py-10 lg:py-12"
    >
      {/* Subtle understated radial atmosphere blending orbital canvas with hero surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 58% 72% at 68% 50%, rgba(59, 95, 148, 0.045), rgba(42, 122, 120, 0.02) 48%, transparent 75%)",
        }}
      />
      <div className="relative mx-auto grid w-full max-w-[1800px] grid-cols-1 items-center gap-6 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10 xl:px-12">
        {/* Left: Core Copy, Search & Verifiable Metrics */}
        <StaggerContainer
          immediate
          staggerDelay={0.055}
          className="relative z-10 text-center lg:col-span-5 lg:text-left"
        >
          <StaggerItem>
            <p className="mt-0 mb-2.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
              Engineering Study Platform · India
            </p>
          </StaggerItem>

          <StaggerItem>
            <h1
              id="hero-heading"
              className="mt-0 mb-3 text-[clamp(1.65rem,4.2vw,2.55rem)] leading-[1.15] font-bold tracking-tight text-[var(--color-text-primary)]"
            >
              Structured clarity for{" "}
              <span className="font-medium text-[var(--color-text-secondary)]">
                core engineering exams.
              </span>
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="mx-auto mt-0 mb-6 max-w-[520px] text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base lg:mx-0">
              Original practice sets, unit-wise KaTeX notes, timed CBT
              diagnostics, and interactive circuit solvers for Electronics and
              Electrical Engineering.
            </p>
          </StaggerItem>

          <StaggerItem>
            <form
              onSubmit={handleSearch}
              role="search"
              aria-label="Search resources"
              className="mx-auto flex max-w-[540px] gap-2 lg:mx-0"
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
                placeholder="Search subjects, PYQs, or notes…"
                autoComplete="off"
                spellCheck={false}
                className="h-11 min-w-0 flex-1 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 text-[0.95rem] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:shadow-[0_0_0_3px_var(--color-accent-light)]"
              />
              <button
                id="hero-search-btn"
                type="submit"
                className="h-11 shrink-0 cursor-pointer rounded-[var(--radius-md)] border-0 bg-[var(--color-accent)] px-5 text-sm font-semibold whitespace-nowrap text-white hover:bg-[var(--color-accent-hover)]"
              >
                Search
              </button>
            </form>
          </StaggerItem>

          <StaggerItem>
            <div className="mt-3.5 flex flex-wrap justify-center gap-2 lg:justify-start">
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    router.push(`/search?q=${encodeURIComponent(term)}`);
                  }}
                  className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-light)] hover:text-[var(--color-accent)]"
                >
                  {term}
                </button>
              ))}
            </div>
          </StaggerItem>

          <StaggerItem>
            <div
              aria-label="Available catalog overview"
              className="mx-auto mt-6 grid max-w-[540px] grid-cols-2 gap-2.5 sm:grid-cols-4 lg:mx-0"
            >
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5 text-center lg:text-left">
                <div className="text-lg font-bold text-[var(--color-text-primary)]">
                  <AnimatedNumber value={TOTAL_SUBJECTS} />
                </div>
                <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                  Core Subjects
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5 text-center lg:text-left">
                <div className="text-lg font-bold text-[var(--color-accent)]">
                  <AnimatedNumber value={TOTAL_STUDY_MODULES} />
                </div>
                <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                  PYQ &amp; Note Sets
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5 text-center lg:text-left">
                <div className="text-lg font-bold text-[var(--color-text-primary)]">
                  <AnimatedNumber value={TOTAL_PRACTICE_QUESTIONS} />
                </div>
                <div className="text-[0.7rem] font-medium text-[var(--color-text-muted)]">
                  CBT Practice Qs
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2.5 text-center lg:text-left">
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

        {/* Right: Seamless 120fps Interactive 3D Orbital Electronics Constellation */}
        <div className="relative min-w-0 lg:col-span-7 lg:-my-4">
          <HeroOrbitalConstellation />
        </div>
      </div>
    </section>
  );
}
