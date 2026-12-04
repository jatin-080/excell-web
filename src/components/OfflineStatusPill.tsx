"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useNavbarHost } from "@/components/AppShellProviders";
import { EXEC_EASE } from "@/components/MotionPrimitives";

export default function OfflineStatusPill() {
  const shouldReduce = useReducedMotion();
  const { isExamHidden } = useNavbarHost();
  const [status, setStatus] = useState<"hidden" | "offline" | "reconnected">(
    "hidden"
  );
  const wasOfflineRef = useRef<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const clearReconnectTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const syncInitial = () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        wasOfflineRef.current = true;
        setStatus("offline");
      }
    };

    const handleOffline = () => {
      clearReconnectTimer();
      wasOfflineRef.current = true;
      setStatus("offline");
    };

    const handleOnline = () => {
      clearReconnectTimer();
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setStatus("reconnected");
        timerRef.current = setTimeout(() => {
          setStatus("hidden");
          timerRef.current = null;
        }, 3000);
      } else {
        setStatus("hidden");
      }
    };

    syncInitial();
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      clearReconnectTimer();
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  const positionClasses = isExamHidden
    ? "top-14 left-3 sm:left-4"
    : "bottom-4 left-4";

  return (
    <AnimatePresence>
      {status !== "hidden" && (
        <motion.div
          key={status}
          role="status"
          aria-live="polite"
          data-offline-status-pill={status}
          data-print-hide="true"
          initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          transition={
            shouldReduce ? { duration: 0 } : { duration: 0.18, ease: EXEC_EASE }
          }
          className={`pointer-events-none fixed z-40 max-w-[calc(100vw-2rem)] print:hidden ${positionClasses}`}
        >
          <div
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-[var(--shadow-card)] backdrop-blur-md ${
              status === "offline"
                ? "border-amber-300/80 bg-[var(--color-bg-surface)]/95 text-[var(--color-text-primary)]"
                : "border-emerald-300/80 bg-[var(--color-bg-surface)]/95 text-emerald-900"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${
                status === "offline" ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            <span className="truncate">
              {status === "offline"
                ? "Offline Mode — local progress saved"
                : "Back online"}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
