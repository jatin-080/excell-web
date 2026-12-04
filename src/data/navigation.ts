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
  { href: "/", label: "Home", matchPrefixes: ["/"] },
  {
    href: "/streams",
    label: "Streams",
    matchPrefixes: ["/streams", "/electronics", "/electrical"],
  },
  { href: "/pyqs", label: "PYQs", matchPrefixes: ["/pyqs"] },
  { href: "/resources", label: "Notes", matchPrefixes: ["/resources"] },
  { href: "/flashcards", label: "Flashcards", matchPrefixes: ["/flashcards"] },
  { href: "/pinboard", label: "Pinboard", matchPrefixes: ["/pinboard"] },
  { href: "/practice", label: "Practice", matchPrefixes: ["/practice"] },
  { href: "/progress", label: "Progress", matchPrefixes: ["/progress"] },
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
    title: "PYQ Browser",
    description: "Original practice question sets organized by subject and term.",
    badge: "PYQs",
  },
  {
    href: "/resources",
    title: "Subject Notes",
    description: "Concise unit-wise notes, core derivations, and formula sheets.",
    badge: "Notes",
  },
];

export const STREAMS_TRAY_FOOTER: NavTrayFooterLink = {
  href: "/streams",
  label: "Browse all engineering streams",
};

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

export const TOOLS_TRAY_FOOTER: NavTrayFooterLink = {
  href: "/tools",
  label: "Open interactive toolkit",
};
