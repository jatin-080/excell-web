export interface NavTrayItem {
  href: string;
  title: string;
  description: string;
  badge: string;
}

export interface NavTrayFooterLink {
  href: string;
  label: string;
}

export interface PrimaryNavLink {
  href: string;
  label: string;
  matchPrefixes: string[];
}

export const PRIMARY_NAV_LINKS: PrimaryNavLink[] = [
  {
    href: "/streams",
    label: "Study",
    matchPrefixes: [
      "/streams",
      "/subjects",
      "/resources",
      "/pyqs",
      "/search",
      "/electronics",
      "/electrical",
    ],
  },
  {
    href: "/practice",
    label: "Practice",
    matchPrefixes: ["/practice", "/flashcards", "/progress"],
  },
  { href: "/pinboard", label: "Saved", matchPrefixes: ["/pinboard"] },
  { href: "/tools", label: "Tools", matchPrefixes: ["/tools"] },
];

export const STREAMS_TRAY_ITEMS: NavTrayItem[] = [
  {
    href: "/streams/electronics-engineering",
    title: "Electronics Engineering",
    description: "Circuits, analog & digital systems, signals, DSP, and VLSI.",
    badge: "ECE",
  },
  {
    href: "/streams/electrical-engineering",
    title: "Electrical Engineering",
    description: "Machines, power systems, control engineering, and fields.",
    badge: "EEE",
  },
  {
    href: "/pyqs",
    title: "Question sets",
    description:
      "Original practice question sets organized by subject and term.",
    badge: "Practice",
  },
  {
    href: "/resources",
    title: "Subject Notes",
    description:
      "Concise unit-wise notes, core derivations, and formula sheets.",
    badge: "Notes",
  },
];

export const STREAMS_TRAY_FOOTER: NavTrayFooterLink = {
  href: "/streams",
  label: "Browse all engineering streams",
};

export const TOOLS_TRAY_ITEMS: NavTrayItem[] = [
  {
    href: "/tools/focus",
    title: "Focus",
    description: "A study timer and optional background sound.",
    badge: "Focus",
  },
  {
    href: "/tools/grades",
    title: "Grades & targets",
    description: "Compute final scores, letter grades, and eligibility checks.",
    badge: "Calc",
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
    description: "Paste your responses and answer key to check a quiz.",
    badge: "Beta",
  },
  {
    href: "/tools/calculators",
    title: "Engg. Calculators",
    description:
      "Number base, K-Map SOP, resistor color code, RC/RL, and op-amp tools.",
    badge: "ECE/EE",
  },
];

export const TOOLS_TRAY_FOOTER: NavTrayFooterLink = {
  href: "/tools",
  label: "Open interactive toolkit",
};
