"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { FocusEvent, KeyboardEvent } from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import type { NavTrayFooterLink, NavTrayItem } from "@/data/navigation";

interface NavDropdownTrayProps {
  id: string;
  label: string;
  href: string;
  isOpen: boolean;
  isActiveRoute: boolean;
  align?: "left" | "right";
  items: NavTrayItem[];
  footerLink?: NavTrayFooterLink;
  onOpen: () => void;
  onClose: () => void;
  onNavigate: () => void;
}

export default function NavDropdownTray({
  id,
  label,
  href,
  isOpen,
  isActiveRoute,
  align = "left",
  items,
  footerLink,
  onOpen,
  onClose,
  onNavigate,
}: NavDropdownTrayProps) {
  const shouldReduce = useReducedMotion();

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    const nextFocused = e.relatedTarget;
    if (!nextFocused || !e.currentTarget.contains(nextFocused)) {
      onClose();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      onClose();
    }
  }

  const positionClasses = align === "right" ? "right-0" : "left-0";

  return (
    <div
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      onFocus={onOpen}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <Link
        href={href}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onNavigate}
        className={`relative inline-flex items-center gap-1 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
          isActiveRoute || isOpen
            ? "text-[var(--color-text-primary)]"
            : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
        }`}
      >
        {isActiveRoute && (
          <motion.span
            layoutId="nav-active-pill"
            transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
          >
            <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
          </motion.span>
        )}
        <span className="relative z-10">{label}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`relative z-10 transition-transform duration-150 motion-reduce:transition-none ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
        >
          <polyline points="4 6 8 10 12 6" />
        </svg>
      </Link>

      {/* Hover bridge + smooth AnimatePresence dropdown tray */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key={id}
            id={id}
            role="region"
            aria-label={`${label} quick links`}
            initial={
              shouldReduce
                ? { opacity: 1 }
                : { opacity: 0, y: -6, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduce
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.985 }
            }
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.16, ease: EXEC_EASE }
            }
            className={`absolute top-full ${positionClasses} z-30 w-[440px] max-w-[calc(100vw-2rem)] pt-2.5`}
          >
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 p-2.5 shadow-[var(--shadow-tray)] backdrop-blur-md">
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {items.map((item) => (
                  <Link
                    key={item.href + item.title}
                    href={item.href}
                    onClick={onNavigate}
                    className="group flex flex-col gap-1 rounded-lg border border-transparent p-2.5 no-underline transition-colors duration-150 hover:border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent)]">
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 text-[0.68rem] font-semibold tracking-wide text-[var(--color-accent)]">
                        {item.badge}
                      </span>
                    </div>
                    <p className="m-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                      {item.description}
                    </p>
                  </Link>
                ))}
              </div>

              {footerLink && (
                <div className="mt-2 flex items-center justify-between border-t border-[var(--color-border)] px-2 pt-2">
                  <Link
                    href={footerLink.href}
                    onClick={onNavigate}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
                  >
                    <span>{footerLink.label}</span>
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 14 14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="2" y1="7" x2="12" y2="7" />
                      <polyline points="8,3 12,7 8,11" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
