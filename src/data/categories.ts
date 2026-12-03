import { SUBJECTS } from "@/data/subjects";

/**
 * Category configuration.
 * Currently static — will be migrated to a Supabase database query in Phase 2.
 * Each entry maps to a stream card on the homepage.
 */

export interface Category {
  /** URL-safe slug used for routing */
  slug: string;
  /** Display name shown in the UI */
  name: string;
  /** Short description shown on the card */
  description: string;
  /** Short icon label (emoji or abbreviation) */
  icon: string;
  /** Number of subjects dynamically derived from subjects.ts */
  subjectCount: number;
  /** Whether this stream is live (false = "coming soon") */
  active: boolean;
}

const eceSubjectCount = SUBJECTS.filter(
  (s) => s.streamSlug === "electronics-engineering"
).length;
const eeeSubjectCount = SUBJECTS.filter(
  (s) => s.streamSlug === "electrical-engineering"
).length;

export const CATEGORIES: Category[] = [
  {
    slug: "electronics-engineering",
    name: "Electronics Engineering",
    description:
      "Circuit theory, analog & digital electronics, signals & systems, VLSI, communication systems, and C programming.",
    icon: "ECE",
    subjectCount: eceSubjectCount,
    active: true,
  },
  {
    slug: "electrical-engineering",
    name: "Electrical Engineering",
    description:
      "Electric machines, power systems, control systems, electromagnetics, power electronics, and more.",
    icon: "EEE",
    subjectCount: eeeSubjectCount,
    active: true,
  },
];

const STREAM_SLUG_ALIASES: Record<string, string> = {
  electronics: "electronics-engineering",
  ece: "electronics-engineering",
  electrical: "electrical-engineering",
  eee: "electrical-engineering",
};

export function resolveCategoryBySlug(slug: string): Category | undefined {
  const normalized = slug.trim().toLowerCase();
  const canonicalSlug = STREAM_SLUG_ALIASES[normalized] ?? normalized;
  return CATEGORIES.find((c) => c.slug === canonicalSlug);
}
