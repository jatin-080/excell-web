"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EXEC_EASE } from "@/components/MotionPrimitives";

export const ROUTE_PROGRESS_START_EVENT = "excell-route-progress-start";

type ProgressPhase = "idle" | "loading" | "complete" | "fading";

export function triggerRouteProgress(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ROUTE_PROGRESS_START_EVENT));
}

function RouteProgressBarInner() {
  const shouldReduce = useReducedMotion();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname ?? ""}?${searchParams?.toString() ?? ""}`;

  const [phase, setPhase] = useState<ProgressPhase>("idle");
  const lastRouteRef = useRef<string>(routeKey);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAllTimers = useCallback(() => {
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const startProgress = useCallback(() => {
    clearAllTimers();
    setPhase("loading");
    safetyTimerRef.current = setTimeout(() => {
      setPhase("complete");
      fadeTimerRef.current = setTimeout(() => {
        setPhase("fading");
        fadeTimerRef.current = setTimeout(() => {
          setPhase("idle");
        }, 190);
      }, 150);
    }, 2000);
  }, [clearAllTimers]);

  useEffect(() => {
    const handleCustomStart = () => {
      startProgress();
    };

    const handlePopState = () => {
      startProgress();
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const currentPathAndQuery = `${window.location.pathname}${window.location.search}`;
        const nextPathAndQuery = `${nextUrl.pathname}${nextUrl.search}`;
        if (nextPathAndQuery !== currentPathAndQuery) {
          startProgress();
        }
      } catch {
        // Ignore malformed URLs cleanly.
      }
    };

    window.addEventListener(ROUTE_PROGRESS_START_EVENT, handleCustomStart);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener(ROUTE_PROGRESS_START_EVENT, handleCustomStart);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocumentClick, true);
      clearAllTimers();
    };
  }, [startProgress, clearAllTimers]);

  useEffect(() => {
    if (lastRouteRef.current === routeKey) return;
    lastRouteRef.current = routeKey;

    clearAllTimers();
    finishTimerRef.current = setTimeout(() => {
      setPhase("complete");
      fadeTimerRef.current = setTimeout(() => {
        setPhase("fading");
        fadeTimerRef.current = setTimeout(() => {
          setPhase("idle");
        }, 190);
      }, 170);
    }, 0);
  }, [routeKey, clearAllTimers]);

  const targetScaleX =
    phase === "idle" ? 0 : phase === "loading" ? 0.72 : 1;
  const targetOpacity = phase === "idle" || phase === "fading" ? 0 : 1;
  const durationSec =
    shouldReduce || phase === "idle"
      ? 0
      : phase === "loading"
      ? 0.75
      : phase === "complete"
      ? 0.16
      : 0.18;

  return (
    <div
      aria-hidden="true"
      data-route-progress="true"
      data-state={phase}
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] overflow-hidden print:hidden"
    >
      <motion.div
        initial={false}
        animate={{
          scaleX: targetScaleX,
          opacity: targetOpacity,
        }}
        transition={{
          scaleX: { duration: durationSec, ease: EXEC_EASE },
          opacity: {
            duration: shouldReduce ? 0 : phase === "loading" ? 0.1 : 0.18,
            ease: EXEC_EASE,
          },
        }}
        className="h-full w-full origin-left bg-gradient-to-r from-slate-500 via-[var(--color-accent)] to-indigo-500 will-change-transform"
      />
    </div>
  );
}

export default function RouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <RouteProgressBarInner />
    </Suspense>
  );
}
