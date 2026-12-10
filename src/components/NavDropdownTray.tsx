"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import {
  useEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import { isNavRouteActive, type NavMenuCluster } from "@/data/navigation";

interface NavDropdownTrayProps {
  cluster: NavMenuCluster;
  pathname: string | null;
  isOpen: boolean;
  isActiveRoute: boolean;
  onHoverOpen: () => void;
  onScheduleClose: () => void;
  onCloseImmediate: () => void;
  onToggle: () => void;
  onNavigate: () => void;
}

const TOUCH_SUPPRESS_MS = 500;
const HOVER_CLICK_GUARD_MS = 350;

export default function NavDropdownTray({
  cluster,
  pathname,
  isOpen,
  isActiveRoute,
  onHoverOpen,
  onScheduleClose,
  onCloseImmediate,
  onToggle,
  onNavigate,
}: NavDropdownTrayProps) {
  const shouldReduce = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const lastTouchAtRef = useRef<number>(0);
  const hoverOpenedAtRef = useRef<number>(0);
  const suppressHoverRef = useRef<boolean>(false);
  const pointerDownInsideRef = useRef<boolean>(false);
  const pointerInsideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const pendingFocusTargetRef = useRef<"first" | "last" | null>(null);

  const triggerId = `nav-trigger-${cluster.key}`;
  const menuId = `nav-menu-${cluster.key}`;
  const positionClasses = cluster.align === "right" ? "right-0" : "left-0";

  useEffect(() => {
    return () => {
      if (pointerInsideTimerRef.current) {
        clearTimeout(pointerInsideTimerRef.current);
      }
    };
  }, []);

  function focusMenuItem(target: "first" | "last") {
    const items = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]'
    );
    if (!items || items.length === 0) return;
    const index = target === "first" ? 0 : items.length - 1;
    items[index]?.focus();
  }

  useEffect(() => {
    if (!isOpen || !pendingFocusTargetRef.current) return;
    const target = pendingFocusTargetRef.current;
    pendingFocusTargetRef.current = null;
    const rafId = window.requestAnimationFrame(() => {
      focusMenuItem(target);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      lastTouchAtRef.current = Date.now();
    }
    pointerDownInsideRef.current = true;
    if (pointerInsideTimerRef.current) {
      clearTimeout(pointerInsideTimerRef.current);
    }
    pointerInsideTimerRef.current = setTimeout(() => {
      pointerDownInsideRef.current = false;
      pointerInsideTimerRef.current = null;
    }, 0);
  }

  function handleTouchStart() {
    lastTouchAtRef.current = Date.now();
  }

  function handleMouseEnter() {
    if (Date.now() - lastTouchAtRef.current < TOUCH_SUPPRESS_MS) {
      return;
    }
    if (suppressHoverRef.current) {
      return;
    }
    if (!isOpen) {
      hoverOpenedAtRef.current = Date.now();
    }
    onHoverOpen();
  }

  function handleMouseLeave() {
    suppressHoverRef.current = false;
    hoverOpenedAtRef.current = 0;
    if (Date.now() - lastTouchAtRef.current < TOUCH_SUPPRESS_MS) {
      return;
    }
    onScheduleClose();
  }

  function handleTriggerClick() {
    const isTouchTap =
      Date.now() - lastTouchAtRef.current < TOUCH_SUPPRESS_MS;

    // If hover just opened this popover right before the mouse click landed,
    // treat the click as pinning it open rather than immediately collapsing it.
    if (
      !isTouchTap &&
      isOpen &&
      hoverOpenedAtRef.current > 0 &&
      Date.now() - hoverOpenedAtRef.current < HOVER_CLICK_GUARD_MS
    ) {
      hoverOpenedAtRef.current = 0;
      return;
    }

    hoverOpenedAtRef.current = 0;
    if (isOpen && !isTouchTap) {
      suppressHoverRef.current = true;
    }
    onToggle();
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (pointerDownInsideRef.current) {
      return;
    }
    const nextFocused = event.relatedTarget;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      pendingFocusTargetRef.current = null;
      onCloseImmediate();
    }
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (isOpen) {
        focusMenuItem("first");
      } else {
        pendingFocusTargetRef.current = "first";
        onHoverOpen();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (isOpen) {
        focusMenuItem("last");
      } else {
        pendingFocusTargetRef.current = "last";
        onHoverOpen();
      }
    }
  }

  function handleContainerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      pendingFocusTargetRef.current = null;
      suppressHoverRef.current = true;
      onCloseImmediate();
      triggerRef.current?.focus();
      return;
    }

    if (!isOpen || !menuRef.current) return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || !menuRef.current.contains(target)) {
      return;
    }

    const items = Array.from(
      menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]')
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(target);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % items.length : 0;
      items[nextIndex]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIndex =
        currentIndex >= 0
          ? (currentIndex - 1 + items.length) % items.length
          : items.length - 1;
      items[prevIndex]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  return (
    <div
      className={`relative ${isOpen ? "z-40" : "z-20"}`}
      onPointerDown={handlePointerDown}
      onTouchStart={handleTouchStart}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onBlur={handleBlur}
      onKeyDown={handleContainerKeyDown}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className={`relative inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-md)] border-0 px-3 py-1.5 text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-150 ${
          isActiveRoute
            ? "bg-transparent text-[var(--color-text-primary)]"
            : isOpen
            ? "bg-[var(--color-bg-muted)]/75 text-[var(--color-text-primary)]"
            : "bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
        }`}
      >
        {isActiveRoute && (
          <motion.span
            layoutId="nav-active-pill"
            transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
          >
            <span className="absolute inset-x-2.5 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
          </motion.span>
        )}
        <span className="relative z-10">{cluster.label}</span>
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
          className={`relative z-10 text-[var(--color-text-muted)] transition-transform duration-150 motion-reduce:transition-none ${
            isOpen
              ? "rotate-180 text-[var(--color-text-primary)]"
              : "rotate-0"
          }`}
        >
          <polyline points="4 6 8 10 12 6" />
        </svg>
      </button>

      {/* Invisible pt-2.5 hover bridge prevents any dead gap between trigger and menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key={menuId}
            initial={
              shouldReduce
                ? { opacity: 1 }
                : { opacity: 0, y: -4, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduce
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.985 }
            }
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.14, ease: EXEC_EASE }
            }
            className={`absolute top-full ${positionClasses} w-[336px] max-w-[calc(100vw-2rem)] pt-2.5`}
          >
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-labelledby={triggerId}
              className="flex flex-col gap-0.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 p-1.5 shadow-[var(--shadow-tray)] backdrop-blur-md"
            >
              {cluster.items.map((item) => {
                const isChildActive = isNavRouteActive(
                  pathname,
                  item.matchPrefixes,
                  item.exactMatch
                );

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    aria-current={isChildActive ? "page" : undefined}
                    onClick={onNavigate}
                    className={`group relative flex items-start gap-2.5 rounded-lg px-3 py-2 no-underline transition-colors duration-150 ${
                      isChildActive
                        ? "bg-[var(--color-accent-light)]/70 text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/85 hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-150 ${
                        isChildActive
                          ? "bg-[var(--color-accent)]"
                          : "bg-[var(--color-border)] group-hover:bg-[var(--color-accent)]/65"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-[0.84rem] leading-snug font-semibold transition-colors duration-150 ${
                          isChildActive
                            ? "text-[var(--color-accent)]"
                            : "text-[var(--color-text-primary)] group-hover:text-[var(--color-accent)]"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[var(--color-text-secondary)]">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
