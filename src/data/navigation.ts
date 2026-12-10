export interface NavTrayItem {
  href: string;
  title: string;
  description: string;
  badge: string;
}

export type NavClusterKey = "study" | "practice" | "tools";

export interface NavClusterItem {
  href: string;
  label: string;
  description: string;
  matchPrefixes: readonly string[];
  exactMatch?: boolean;
}

export interface NavMenuCluster {
  kind: "menu";
  key: NavClusterKey;
  label: string;
  align: "left" | "right";
  matchPrefixes: readonly string[];
  items: readonly NavClusterItem[];
}

export interface NavLinkCluster {
  kind: "link";
  key: "pinboard";
  label: string;
  href: string;
  matchPrefixes: readonly string[];
}

export type NavCluster = NavMenuCluster | NavLinkCluster;

/**
 * Primary 4-cluster header navigation model used by both desktop popovers
 * and flat grouped mobile drawer sections.
 */
export const NAV_CLUSTERS: readonly NavCluster[] = [
  {
    kind: "menu",
    key: "study",
    label: "Study",
    align: "left",
    matchPrefixes: [
      "/resources",
      "/pyqs",
      "/streams",
      "/stream",
      "/electronics",
      "/electrical",
      "/subjects",
    ],
    items: [
      {
        href: "/resources",
        label: "Notes",
        description: "Unit-wise notes and formula sheets.",
        matchPrefixes: ["/resources"],
      },
      {
        href: "/pyqs",
        label: "PYQs",
        description: "Worked previous-year papers by subject.",
        matchPrefixes: ["/pyqs"],
      },
      {
        href: "/streams",
        label: "Streams",
        description: "Electronics and Electrical subject hubs.",
        matchPrefixes: [
          "/streams",
          "/stream",
          "/electronics",
          "/electrical",
          "/subjects",
        ],
      },
    ],
  },
  {
    kind: "menu",
    key: "practice",
    label: "Practice",
    align: "left",
    matchPrefixes: ["/practice", "/flashcards", "/progress"],
    items: [
      {
        href: "/practice",
        label: "Practice Simulator",
        description: "Timed CBT mocks with step-by-step review.",
        matchPrefixes: ["/practice"],
      },
      {
        href: "/flashcards",
        label: "Flashcards",
        description: "Spaced-repetition formula and concept decks.",
        matchPrefixes: ["/flashcards"],
      },
      {
        href: "/progress",
        label: "Progress",
        description: "Session history, topic accuracy, and backup.",
        matchPrefixes: ["/progress"],
      },
    ],
  },
  {
    kind: "link",
    key: "pinboard",
    label: "Pinboard",
    href: "/pinboard",
    matchPrefixes: ["/pinboard"],
  },
  {
    kind: "menu",
    key: "tools",
    label: "Tools",
    align: "right",
    matchPrefixes: ["/tools"],
    items: [
      {
        href: "/tools",
        label: "Grade Calculator",
        description: "Grade calculation and score eligibility.",
        matchPrefixes: ["/tools"],
        exactMatch: true,
      },
      {
        href: "/tools/predictor",
        label: "Grade Predictor",
        description: "Target score estimates for final exams.",
        matchPrefixes: ["/tools/predictor"],
      },
      {
        href: "/tools/cgpa",
        label: "CGPA Planner",
        description: "Credit-weighted GPA across semesters.",
        matchPrefixes: ["/tools/cgpa"],
      },
      {
        href: "/tools/quiz-evaluator",
        label: "Quiz Evaluator",
        description: "Evaluate and score quiz responses.",
        matchPrefixes: ["/tools/quiz-evaluator"],
      },
      {
        href: "/tools/calculators",
        label: "Engg. Calculators",
        description: "K-Map, resistor, RC/RL, 555 timer, and op-amp tools.",
        matchPrefixes: ["/tools/calculators"],
      },
    ],
  },
];

/** Returns whether the given pathname matches any configured route prefix. */
export function isNavRouteActive(
  pathname: string | null,
  prefixes: readonly string[],
  exactMatch = false
): boolean {
  if (!pathname) return false;
  return prefixes.some((prefix) => {
    if (prefix === "/" || exactMatch) {
      return pathname === prefix;
    }
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
}

/**
 * Canonical tools metadata consumed by homepage tools cards, ToolsNav sub-tabs,
 * HeroSearch metrics, and CommandSearch.
 */
export const TOOLS_TRAY_ITEMS: NavTrayItem[] = [
  {
    href: "/tools",
    title: "Grade Calculator",
    description: "Compute final scores, letter grades, and eligibility checks.",
    badge: "Calc",
  },
  {
    href: "/tools/predictor",
    title: "Grade Predictor",
    description: "Project required End Term and remaining assessment scores.",
    badge: "Target",
  },
  {
    href: "/tools/cgpa",
    title: "CGPA Planner",
    description: "Credit-weighted S–U simulator across semesters and courses.",
    badge: "GPA",
  },
  {
    href: "/tools/quiz-evaluator",
    title: "Quiz Evaluator",
    description: "Upload or paste a transcript for upcoming automated checks.",
    badge: "Beta",
  },
  {
    href: "/tools/calculators",
    title: "Engg. Calculators",
    description: "Number base, K-Map SOP, resistor color code, RC/RL, and op-amp tools.",
    badge: "ECE/EE",
  },
];
