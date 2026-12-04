"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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

interface KeyboardShortcutsContextValue {
  isOpen: boolean;
  openShortcuts: () => void;
  closeShortcuts: () => void;
  toggleShortcuts: () => void;
}

const KeyboardShortcutsContext = createContext<KeyboardShortcutsContextValue>({
  isOpen: false,
  openShortcuts: () => {},
  closeShortcuts: () => {},
  toggleShortcuts: () => {},
});

export function useKeyboardShortcuts(): KeyboardShortcutsContextValue {
  return useContext(KeyboardShortcutsContext);
}

interface ShortcutEntry {
  keys: string[];
  description: string;
}

interface ShortcutCategory {
  title: string;
  badge: string;
  items: ShortcutEntry[];
}

const SHORTCUT_CATEGORIES: readonly ShortcutCategory[] = [
  {
    title: "Global",
    badge: "Everywhere",
    items: [
      {
        keys: ["Ctrl / ⌘", "K"],
        description: "Command Palette & Inline Math (= expr)",
      },
      {
        keys: ["?"],
        description: "Open or close Keyboard Shortcuts",
      },
      {
        keys: ["Esc"],
        description: "Close active modal or collapse orbital constellation",
      },
    ],
  },
  {
    title: "Practice Simulator",
    badge: "/practice",
    items: [
      {
        keys: ["1 – 4", "A – D"],
        description: "Select option on MCQ / MSQ questions",
      },
      {
        keys: ["←", "→"],
        description: "Previous / Next question",
      },
      {
        keys: ["M"],
        description: "Mark for Review & Next",
      },
      {
        keys: ["Enter"],
        description: "Save response & advance to next question",
      },
    ],
  },
  {
    title: "PYQ Reader",
    badge: "/pyqs",
    items: [
      {
        keys: ["J", "K"],
        description: "Jump to Next / Previous PYQ question",
      },
      {
        keys: ["S"],
        description: "3-step progressive reveal (Hint → Formula → Solution)",
      },
    ],
  },
  {
    title: "Flashcards",
    badge: "/flashcards",
    items: [
      {
        keys: ["Space"],
        description: "Flip card (Concept ↔ Formula)",
      },
      {
        keys: ["1 – 4"],
        description: "Leitner confidence rating (Today, 2d, 5d, 14d)",
      },
      {
        keys: ["←", "→"],
        description: "Previous / Next card",
      },
    ],
  },
];

function isEditableTarget(el: EventTarget | Element | null): boolean {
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

export function KeyboardShortcutsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const shouldReduce = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openShortcuts = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setIsOpen(true);
  }, []);

  const closeShortcuts = useCallback(() => {
    setIsOpen(false);
    const prev = previousFocusRef.current;
    if (prev && typeof prev.focus === "function") {
      window.requestAnimationFrame(() => prev.focus());
    }
  }, []);

  const toggleShortcuts = useCallback(() => {
    setIsOpen((prev) => {
      if (prev) {
        const prevEl = previousFocusRef.current;
        if (prevEl && typeof prevEl.focus === "function") {
          window.requestAnimationFrame(() => prevEl.focus());
        }
        return false;
      }
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      return true;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isOpen && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeShortcuts();
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const isQuestionMark =
        event.key === "?" || (event.key === "/" && event.shiftKey);
      if (!isQuestionMark) return;

      if (
        isEditableTarget(event.target) ||
        isEditableTarget(document.activeElement)
      ) {
        return;
      }

      event.preventDefault();
      toggleShortcuts();
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isOpen, closeShortcuts, toggleShortcuts]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  const contextValue = useMemo(
    () => ({ isOpen, openShortcuts, closeShortcuts, toggleShortcuts }),
    [isOpen, openShortcuts, closeShortcuts, toggleShortcuts]
  );

  return (
    <KeyboardShortcutsContext.Provider value={contextValue}>
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="shortcuts-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="keyboard-shortcuts-title"
            data-shortcuts-modal="true"
            data-print-hide="true"
            onClick={closeShortcuts}
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.16, ease: EXEC_EASE }
            }
            className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px] print:hidden"
          >
            <motion.div
              key="shortcuts-card"
              onClick={(e) => e.stopPropagation()}
              initial={
                shouldReduce
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: 6 }
              }
              transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
              className="flex max-h-[84dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-tray)]"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4">
                <div>
                  <div className="text-[0.66rem] font-bold tracking-widest text-[var(--color-accent)] uppercase">
                    Keyboard Navigation
                  </div>
                  <h2
                    id="keyboard-shortcuts-title"
                    className="mt-0.5 mb-0 text-lg font-bold tracking-tight text-[var(--color-text-primary)]"
                  >
                    Keyboard Shortcuts
                  </h2>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  data-shortcuts-close-btn="true"
                  onClick={closeShortcuts}
                  aria-label="Close keyboard shortcuts"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                >
                  <span>ESC</span>
                </button>
              </div>

              {/* Shortcut Categories Grid */}
              <div className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                {SHORTCUT_CATEGORIES.map((category) => (
                  <section
                    key={category.title}
                    aria-label={category.title}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[var(--color-border)]/80 pb-2">
                      <h3 className="m-0 text-xs font-bold tracking-wider text-[var(--color-text-primary)] uppercase">
                        {category.title}
                      </h3>
                      <span className="rounded bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.65rem] font-medium text-[var(--color-text-muted)]">
                        {category.badge}
                      </span>
                    </div>

                    <ul className="m-0 list-none space-y-2 p-0">
                      {category.items.map((item) => (
                        <li
                          key={`${category.title}-${item.description}`}
                          className="flex items-start justify-between gap-3 text-xs"
                        >
                          <span className="leading-snug text-[var(--color-text-secondary)]">
                            {item.description}
                          </span>
                          <span className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                            {item.keys.map((k) => (
                              <kbd
                                key={k}
                                className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.66rem] font-semibold whitespace-nowrap text-[var(--color-text-primary)] shadow-2xs"
                              >
                                {k}
                              </kbd>
                            ))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              {/* Footer tip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] px-5 py-2.5 text-[0.72rem] text-[var(--color-text-muted)]">
                <span>
                  Shortcuts automatically pause when typing in inputs or the
                  Scientific Calculator.
                </span>
                <span>
                  Press{" "}
                  <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono font-semibold text-[var(--color-text-primary)]">
                    ?
                  </kbd>{" "}
                  anytime
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </KeyboardShortcutsContext.Provider>
  );
}
