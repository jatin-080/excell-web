"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import { triggerRouteProgress } from "@/components/RouteProgressBar";
import { FLASHCARD_SUBJECTS, FLASHCARDS } from "@/data/flashcards";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";
import { SUBJECTS } from "@/data/subjects";
import { copyTextWithFallback } from "@/lib/clipboard";
import {
  evaluateMathExpression,
  formatCalculatorResult,
} from "@/lib/mathEval";
import { readInProgressExamDraft } from "@/lib/practiceStorage";

export type CommandCategory =
  | "Quick Actions"
  | "Subjects"
  | "Question sets"
  | "Unit Notes"
  | "Flashcard Decks"
  | "Tools & Calculators";

export interface CommandItem {
  id: string;
  category: CommandCategory;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  keywords: string;
}

const CATEGORY_ORDER: readonly CommandCategory[] = [
  "Quick Actions",
  "Subjects",
  "Question sets",
  "Unit Notes",
  "Flashcard Decks",
  "Tools & Calculators",
];

const QUICK_ACTION_COMMANDS: readonly CommandItem[] = [
  {
    id: "cmd-drill",
    category: "Quick Actions",
    title: "> drill — Start 10-Min Practice Drill",
    subtitle: "Launch a 10-question timed drill across core subjects",
    badge: "Action",
    href: "/practice?mode=exam&count=10&timer=10&drill=1&title=Quick%2010-Min%20Drill",
    keywords: "> drill quick practice mock test start",
  },
  {
    id: "cmd-pinboard",
    category: "Quick Actions",
    title: "> pinboard — Open Exam-Eve Pinboard",
    subtitle: "View, reorder, and print your pinned 2-column A4 cheat sheet",
    badge: "Action",
    href: "/pinboard",
    keywords: "> pinboard cheat sheet formulas pinned print",
  },
  {
    id: "cmd-resume",
    category: "Quick Actions",
    title: "> resume — Resume In-Progress Session",
    subtitle: "Jump straight back into your saved Practice / Exam draft",
    badge: "Action",
    href: "/practice?resume=1",
    keywords: "> resume draft continue exam practice",
  },
  {
    id: "cmd-flashcards",
    category: "Quick Actions",
    title: "> flashcards — Review Due Leitner Cards",
    subtitle: "Open today's spaced-repetition formula flashcard queue",
    badge: "Action",
    href: "/flashcards?subject=Due+Today",
    keywords: "> flashcards due leitner review",
  },
  {
    id: "cmd-calculators",
    category: "Quick Actions",
    title: "> calculators — Engineering Toolkit",
    subtitle: "K-Map, Boolean Truth Table, 555 Timer, AC Phasor & 2nd-Order SVGs",
    badge: "Action",
    href: "/tools/calculators",
    keywords: "> calculators boolean kmap 555 ac phasor",
  },
  {
    id: "cmd-progress",
    category: "Quick Actions",
    title: "> progress — Topic Weakness Heatmap",
    subtitle: "Inspect topic accuracy, root causes, and JSON backup",
    badge: "Action",
    href: "/progress",
    keywords: "> progress heatmap analytics backup",
  },
];

function buildCommandIndex(): CommandItem[] {
  const items: CommandItem[] = [];

  for (const subj of SUBJECTS) {
    const streamBadge =
      subj.streamSlug === "electronics-engineering" ? "ECE" : "EEE";
    items.push({
      id: `subj-${subj.slug}`,
      category: "Subjects",
      title: `${subj.code} · ${subj.name}`,
      subtitle: `${subj.level} · Semester ${subj.semester}`,
      badge: streamBadge,
      href: `/streams/${subj.streamSlug}/${subj.slug}`,
      keywords: [
        subj.code,
        subj.name,
        subj.overview,
        streamBadge,
        ...subj.topics,
      ]
        .join(" ")
        .toLowerCase(),
    });

    for (const pyq of subj.pyqs) {
      items.push({
        id: `pyq-${pyq.id}`,
        category: "Question sets",
        title: pyq.title,
        subtitle: `${subj.code} · ${subj.name} (${pyq.sampleQuestions.length} Qs)`,
        badge: "Original set",
        href: `/pyqs?paper=${encodeURIComponent(pyq.id)}`,
        keywords: [
          pyq.title,
          pyq.examType,
          String(pyq.year),
          subj.code,
          subj.name,
          ...pyq.topicsCovered,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }

    for (const note of subj.notes) {
      items.push({
        id: `note-${note.id}`,
        category: "Unit Notes",
        title: `${note.unit}: ${note.title}`,
        subtitle: `${subj.code} · ${subj.name} (~${note.readTimeMinutes} min read)`,
        badge: "Notes",
        href: `/resources?note=${encodeURIComponent(note.id)}`,
        keywords: [
          note.unit,
          note.title,
          note.summary,
          subj.code,
          subj.name,
          ...note.sections.map((sec) => sec.heading),
        ]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  for (const deck of FLASHCARD_SUBJECTS) {
    const cardsInDeck = FLASHCARDS.filter((c) => c.subject === deck);
    items.push({
      id: `fc-${deck}`,
      category: "Flashcard Decks",
      title: `${deck} Formula Deck`,
      subtitle: `${cardsInDeck.length} interactive recall cards`,
      badge: "Deck",
      href: `/flashcards?subject=${encodeURIComponent(deck)}`,
      keywords: [deck, "flashcards", "formulas", ...cardsInDeck.map((c) => c.topic)]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const tool of TOOLS_TRAY_ITEMS) {
    items.push({
      id: `tool-${tool.href}`,
      category: "Tools & Calculators",
      title: tool.title,
      subtitle: tool.description,
      badge: tool.badge,
      href: tool.href,
      keywords: `${tool.title} ${tool.description} ${tool.badge}`.toLowerCase(),
    });
  }

  const calculatorSubtools = [
    {
      id: "calc-number-system",
      title: "Number System & 2's Complement Converter",
      subtitle: "Binary, Octal, Decimal, Hex & 4/8/16-bit Signed",
      badge: "Radix",
      href: "/tools/calculators?tab=number-system",
      keywords: "binary hex octal decimal twos complement converter signed bit",
    },
    {
      id: "calc-kmap",
      title: "K-Map & Boolean SOP Simplifier",
      subtitle: "Interactive 2, 3 & 4-variable Karnaugh map minimizer",
      badge: "K-Map",
      href: "/tools/calculators?tab=kmap",
      keywords: "karnaugh map boolean sop minterms prime implicants logic",
    },
    {
      id: "calc-resistor",
      title: "Resistor Color Code & RC/RL Calculator",
      subtitle: "4/5-band resistor decoder & first-order time constant",
      badge: "Circuit",
      href: "/tools/calculators?tab=resistor-rc-rl",
      keywords: "resistor color band rc rl time constant cutoff frequency tau",
    },
    {
      id: "calc-opamp",
      title: "Op-Amp Gain Calculator",
      subtitle: "Inverting, Non-Inverting & Differential rail-clamped gain",
      badge: "Analog",
      href: "/tools/calculators?tab=opamp",
      keywords: "op amp operational amplifier inverting differential gain db rail",
    },
    {
      id: "calc-ac-phasor",
      title: "AC Phasor & Impedance Solver",
      subtitle: "Rectangular/Polar, Series/Parallel Z, RLC Q-Factor & PF Cap",
      badge: "AC Lab",
      href: "/tools/calculators?tab=ac-phasor",
      keywords: "ac phasor impedance polar rectangular rlc resonance q factor power factor",
    },
    {
      id: "calc-second-order",
      title: "2nd-Order Control / RLC Response",
      subtitle: "Damping ratio, % overshoot, peak time & settling time",
      badge: "Control",
      href: "/tools/calculators?tab=second-order",
      keywords: "second order control rlc overshoot damping ratio peak time settling time",
    },
    {
      id: "calc-timer-e12",
      title: "555 Timer & E12/E24 Resistor Finder",
      subtitle: "Astable duty cycle/frequency & closest E12/E24 stock pairs",
      badge: "Bench",
      href: "/tools/calculators?tab=timer-e12",
      keywords: "555 timer astable duty cycle e12 e24 resistor series parallel standard",
    },
    {
      id: "calc-boolean-truth",
      title: "Boolean Expression → Truth Table Solver",
      subtitle: "Parse logic expressions to Truth Table, Canonical SOP & POS",
      badge: "Logic",
      href: "/tools/calculators?tab=boolean-truth",
      keywords: "boolean expression truth table sop pos minterms maxterms and or not xor",
    },
    {
      id: "tool-pinboard",
      title: "Exam-Eve Pinboard (Cheat Sheet Builder)",
      subtitle: "Personal pinned formulas ready for 2-column A4 printing",
      badge: "Pinboard",
      href: "/pinboard",
      keywords: "pinboard cheat sheet pinned formulas print a4",
    },
    {
      id: "tool-practice-sim",
      title: "Practice questions",
      subtitle: "Timed exam mode, scientific calculator & analytics",
      badge: "Exam",
      href: "/practice",
      keywords: "practice mock test simulator cbt exam tcs ion",
    },
    {
      id: "tool-progress-heatmap",
      title: "Topic-Wise Weakness Heatmap",
      subtitle: "Track topic accuracy and drill weak areas directly",
      badge: "Progress",
      href: "/progress",
      keywords: "progress heatmap weak topics accuracy analytics diagnostics",
    },
  ];

  for (const sub of calculatorSubtools) {
    items.push({
      ...sub,
      category: "Tools & Calculators",
    });
  }

  return items;
}

const ALL_COMMAND_ITEMS = buildCommandIndex();

interface CommandSearchContextValue {
  isOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}

const CommandSearchContext = createContext<CommandSearchContextValue>({
  isOpen: false,
  openSearch: () => {},
  closeSearch: () => {},
});

export function useCommandSearch(): CommandSearchContextValue {
  return useContext(CommandSearchContext);
}

function isEditableElement(el: EventTarget | Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  ) {
    return true;
  }
  return Boolean(el.closest('[contenteditable="true"]'));
}

function isExamSessionActive(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(
      '[data-active-exam-session="true"], [data-active-timed-exam="true"]'
    )
  );
}

export function CommandSearchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedMath, setCopiedMath] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openSearch = useCallback(() => {
    if (isExamSessionActive()) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
    const prev = previousFocusRef.current;
    if (prev && typeof prev.focus === "function") {
      window.requestAnimationFrame(() => prev.focus());
    }
  }, []);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const isK = event.key.toLowerCase() === "k";
      if (!(event.ctrlKey || event.metaKey) || event.altKey || !isK) {
        return;
      }

      if (isExamSessionActive()) {
        event.preventDefault();
        return;
      }

      if (
        !isOpen &&
        (isEditableElement(event.target) ||
          isEditableElement(document.activeElement))
      ) {
        return;
      }

      event.preventDefault();
      if (isOpen) {
        closeSearch();
      } else {
        openSearch();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [isOpen, openSearch, closeSearch]);

  // Autofocus search input when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  const inlineMathResult = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed.startsWith("=")) return null;
    const expr = trimmed.slice(1).trim();
    if (!expr) {
      return {
        expr: "",
        ok: false as const,
        value: "",
        hint: "Type a math expression after = (e.g. = 220 * 4.7 / 12)",
      };
    }
    try {
      const val = evaluateMathExpression(expr, "DEG");
      return {
        expr,
        ok: true as const,
        value: formatCalculatorResult(val),
        hint: "Press Enter or click to copy result",
      };
    } catch (err) {
      return {
        expr,
        ok: false as const,
        value: "",
        hint: err instanceof Error ? err.message : "Invalid math expression",
      };
    }
  }, [query]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.startsWith("=")) {
      return [];
    }
    if (q.startsWith(">")) {
      const cmdTerm = q.slice(1).trim();
      if (!cmdTerm) return [...QUICK_ACTION_COMMANDS];
      const parts = cmdTerm.split(/\s+/).filter(Boolean);
      return QUICK_ACTION_COMMANDS.filter((cmd) => {
        const hay = `${cmd.title} ${cmd.subtitle} ${cmd.keywords}`.toLowerCase();
        return parts.every((p) => hay.includes(p));
      });
    }
    if (!q) {
      // Curated starter selection (up to 3 per category) when empty
      const starter: CommandItem[] = [];
      for (const cat of CATEGORY_ORDER) {
        if (cat === "Quick Actions") continue;
        starter.push(
          ...ALL_COMMAND_ITEMS.filter((i) => i.category === cat).slice(0, 3)
        );
      }
      return starter;
    }

    const terms = q.split(/\s+/).filter(Boolean);
    return ALL_COMMAND_ITEMS.filter((item) => {
      const haystack = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    }).slice(0, 24);
  }, [query]);

  const groupedResults = useMemo(() => {
    const groups: Array<{
      category: CommandCategory;
      items: Array<{ item: CommandItem; flatIndex: number }>;
    }> = [];

    let flatCounter = 0;
    for (const cat of CATEGORY_ORDER) {
      const catItems = filteredResults.filter((item) => item.category === cat);
      if (catItems.length === 0) continue;
      const mapped = catItems.map((item) => ({
        item,
        flatIndex: flatCounter++,
      }));
      groups.push({ category: cat, items: mapped });
    }
    return groups;
  }, [filteredResults]);

  const flatOrderedItems = useMemo(
    () => groupedResults.flatMap((g) => g.items.map((x) => x.item)),
    [groupedResults]
  );

  const safeActiveIndex =
    flatOrderedItems.length === 0
      ? -1
      : Math.min(activeIndex, flatOrderedItems.length - 1);

  const navigateToItem = useCallback(
    (item: CommandItem) => {
      setIsOpen(false);
      triggerRouteProgress();
      const navigate = (href: string) => { if (!navigator.onLine) window.location.assign(href); else router.push(href); };
      if (item.id === "cmd-resume") {
        const hasDraft = Boolean(readInProgressExamDraft());
        navigate(hasDraft ? "/practice?resume=1" : "/practice");
        return;
      }
      navigate(item.href);
    },
    [router]
  );

  const handleCopyInlineMath = useCallback((value: string) => {
    if (!value) return;
    void copyTextWithFallback(value).then((ok) => {
      if (!ok) return;
      setCopiedMath(true);
      window.setTimeout(() => setCopiedMath(false), 1600);
    });
  }, []);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) return;
    const activeItem = flatOrderedItems[safeActiveIndex];
    if (!activeItem || !listRef.current) return;
    const node = listRef.current.querySelector(
      `[data-command-id="${CSS.escape(activeItem.id)}"]`
    );
    if (node instanceof HTMLElement) {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen, safeActiveIndex, flatOrderedItems]);

  function handleModalKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
      return;
    }

    if (inlineMathResult?.ok && event.key === "Enter") {
      event.preventDefault();
      handleCopyInlineMath(inlineMathResult.value);
      return;
    }

    if (flatOrderedItems.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatOrderedItems.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + flatOrderedItems.length) % flatOrderedItems.length
      );
      return;
    }

    if (event.key === "Enter" && safeActiveIndex >= 0) {
      event.preventDefault();
      const target = flatOrderedItems[safeActiveIndex];
      if (target) {
        navigateToItem(target);
      }
    }
  }

  const contextValue = useMemo(
    () => ({ isOpen, openSearch, closeSearch }),
    [isOpen, openSearch, closeSearch]
  );

  const activeItemId =
    safeActiveIndex >= 0 && flatOrderedItems[safeActiveIndex]
      ? `cmd-option-${flatOrderedItems[safeActiveIndex].id}`
      : undefined;

  return (
    <CommandSearchContext.Provider value={contextValue}>
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="command-search-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Global instant search"
            data-print-hide="true"
            onClick={closeSearch}
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.16, ease: EXEC_EASE }
            }
            className="fixed inset-0 z-[110] flex items-start justify-center bg-slate-950/45 px-4 pt-[10vh] backdrop-blur-[2px] print:hidden"
          >
            <motion.div
              key="command-search-modal"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={handleModalKeyDown}
              initial={
                shouldReduce
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: -10 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: -6 }
              }
              transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
              className="flex max-h-[75dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-tray)]"
            >
              {/* Search Input Header */}
              <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-text-muted)]"
                >
                  <circle cx="9" cy="9" r="6" />
                  <line x1="13.5" y1="13.5" x2="17.5" y2="17.5" />
                </svg>

                <label htmlFor="global-command-search-input" className="sr-only">
                  Search subjects, notes, questions, flashcards, and tools
                </label>
                <input
                  ref={inputRef}
                  id="global-command-search-input"
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="global-command-search-results"
                  aria-activedescendant={activeItemId}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                    setCopiedMath(false);
                  }}
                  placeholder="Search subjects, notes, = math (e.g. = 220*4.7/12), or > commands..."
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none sm:text-[0.95rem]"
                />

                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="Close search"
                  className="shrink-0 cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                >
                  ESC
                </button>
              </div>

              {/* Results List */}
              <div
                ref={listRef}
                id="global-command-search-results"
                role="listbox"
                aria-label="Search results"
                className="flex-1 overflow-y-auto p-2.5 sm:p-3"
              >
                {inlineMathResult ? (
                  <div
                    data-command-math-card="true"
                    className="rounded-xl border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/35 p-4"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
                        Inline Math Evaluator
                      </span>
                      <span className="font-mono text-[0.68rem] text-[var(--color-text-muted)]">
                        DEG mode · sin, cos, sqrt, log, pi
                      </span>
                    </div>

                    {inlineMathResult.ok ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyInlineMath(inlineMathResult.value)
                        }
                        className="mt-1 flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 text-left transition-colors hover:border-[var(--color-accent)]"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-mono text-xs text-[var(--color-text-secondary)]">
                            {inlineMathResult.expr} =
                          </div>
                          <div
                            data-command-math-value="true"
                            className="mt-0.5 font-mono text-2xl font-bold text-[var(--color-text-primary)]"
                          >
                            {inlineMathResult.value}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
                          {copiedMath ? "Copied ✓" : "Copy (Enter)"}
                        </span>
                      </button>
                    ) : (
                      <div className="mt-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2.5 text-xs text-[var(--color-text-secondary)]">
                        {inlineMathResult.hint}
                      </div>
                    )}
                  </div>
                ) : groupedResults.length === 0 ? (
                  <div className="py-10 text-center">
                    <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-accent)]">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="9" cy="9" r="5.5" />
                        <line x1="13.2" y1="13.2" x2="17" y2="17" />
                      </svg>
                    </div>
                    <p className="m-0 text-sm font-semibold text-[var(--color-text-primary)]">
                      No matching study resources found for &ldquo;{query}&rdquo;
                    </p>
                    <p className="mt-1 mb-3 text-xs text-[var(--color-text-muted)]">
                      Try searching for &ldquo;Thevenin&rdquo;, &ldquo;K-Map&rdquo;, &ldquo;Signals&rdquo;, or prefix with = for math.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setActiveIndex(0);
                        inputRef.current?.focus();
                      }}
                      className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                    >
                      Clear Search
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {groupedResults.map((group) => (
                      <div key={group.category}>
                        <div className="px-2.5 pb-1 text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                          {group.category}
                        </div>

                        <div className="space-y-1">
                          {group.items.map(({ item, flatIndex }) => {
                            const isSelected = flatIndex === safeActiveIndex;
                            return (
                              <button
                                key={item.id}
                                id={`cmd-option-${item.id}`}
                                data-command-id={item.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActiveIndex(flatIndex)}
                                onClick={() => navigateToItem(item)}
                                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors duration-100 ${
                                  isSelected
                                    ? "border-[var(--color-accent)]/50 bg-[var(--color-accent-light)]/75 text-[var(--color-text-primary)]"
                                    : "border-transparent bg-transparent text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                                    {item.title}
                                  </div>
                                  <div className="truncate text-xs text-[var(--color-text-secondary)]">
                                    {item.subtitle}
                                  </div>
                                </div>

                                <span
                                  className={`shrink-0 rounded px-2 py-0.5 text-[0.68rem] font-semibold ${
                                    isSelected
                                      ? "bg-[var(--color-accent)] text-white"
                                      : "bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Keyboard Hints Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-[0.7rem] text-[var(--color-text-muted)]">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      ↑
                    </kbd>{" "}
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      ↓
                    </kbd>{" "}
                    Navigate
                  </span>
                  <span>
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      Enter
                    </kbd>{" "}
                    Open
                  </span>
                  <span>
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      =
                    </kbd>{" "}
                    Math
                  </span>
                  <span>
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      &gt;
                    </kbd>{" "}
                    Actions
                  </span>
                  <span>
                    <kbd className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 font-mono">
                      Esc
                    </kbd>{" "}
                    Close
                  </span>
                </div>

                <span>{flatOrderedItems.length} shown</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CommandSearchContext.Provider>
  );
}
