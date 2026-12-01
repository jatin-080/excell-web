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
  /** Number of subjects available — update manually until Phase 2 DB integration */
  subjectCount: number;
  /** Whether this stream is live (false = "coming soon") */
  active: boolean;
}

export const CATEGORIES: Category[] = [
  {
    slug: "electronics-engineering",
    name: "Electronics Engineering",
    description:
      "Circuit theory, analog & digital electronics, signals & systems, VLSI, communication systems, and more.",
    icon: "ECE",
    subjectCount: 24,
    active: true,
  },
  {
    slug: "electrical-engineering",
    name: "Electrical Engineering",
    description:
      "Electric machines, power systems, control systems, electromagnetics, power electronics, and more.",
    icon: "EEE",
    subjectCount: 20,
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
