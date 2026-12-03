"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";
import { EXEC_EASE } from "@/components/MotionPrimitives";
import type { QuizUiTheme } from "@/types/quiz";

export interface ExamScratchpadProps {
  isOpen: boolean;
  notes: string;
  theme?: QuizUiTheme;
  onChangeNotes: (nextNotes: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export default function ExamScratchpad({
  isOpen,
  notes,
  theme = "excell",
  onChangeNotes,
  onClear,
  onClose,
}: ExamScratchpadProps) {
  const shouldReduce = useReducedMotion();
  const [offset, setOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
  });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isTcs = theme === "tcs";
  const shellClasses = isTcs
    ? "border-2 border-[#2c5b8c] bg-[#f8fafc] text-[#0f172a] rounded shadow-2xl"
    : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] rounded-xl shadow-[var(--shadow-tray)]";
  const headerClasses = isTcs
    ? "bg-[#2c5b8c] text-white"
    : "bg-[var(--color-accent)] text-white";

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStateRef.current = {
      active: true,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: offset.x,
      origY: offset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    const dx = event.clientX - dragStateRef.current.startClientX;
    const dy = event.clientY - dragStateRef.current.startClientY;
    const maxOffset =
      typeof window !== "undefined"
        ? Math.max(240, window.innerWidth - 220)
        : 600;
    const maxY =
      typeof window !== "undefined"
        ? Math.max(180, window.innerHeight - 160)
        : 450;

    setOffset({
      x: Math.max(-maxOffset, Math.min(80, dragStateRef.current.origX + dx)),
      y: Math.max(-maxY, Math.min(80, dragStateRef.current.origY + dy)),
    });
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture already released.
    }
  }

  function handleClearNotes() {
    onClear();
    textareaRef.current?.focus();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="exam-scratchpad-dialog"
          role="dialog"
          aria-label="Digital Scratchpad"
          aria-modal="false"
          data-scratchpad-dialog="true"
          initial={
            shouldReduce ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }
          }
          transition={
            shouldReduce
              ? { duration: 0 }
              : { duration: 0.18, ease: EXEC_EASE }
          }
          style={
            offset.x !== 0 || offset.y !== 0
              ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }
              : undefined
          }
          className={`fixed inset-x-2 bottom-3 z-[78] mx-auto w-auto max-w-[380px] sm:inset-x-auto sm:right-5 sm:bottom-16 sm:w-[370px] ${shellClasses}`}
        >
          {/* Draggable Header */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`flex cursor-move items-center justify-between gap-2 px-3 py-2 select-none ${headerClasses} ${
              isTcs ? "rounded-t-[2px]" : "rounded-t-[11px]"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wide">
                Rough Sheet / Scratchpad
              </span>
              {notes.length > 0 && (
                <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[0.65rem]">
                  {notes.length} chars
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClearNotes}
                disabled={notes.length === 0}
                className="cursor-pointer rounded border-0 bg-white/15 px-2 py-0.5 text-[0.7rem] font-semibold text-white hover:bg-white/25 disabled:cursor-default disabled:opacity-45"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close scratchpad"
                className="cursor-pointer rounded border-0 bg-white/15 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-2.5">
            <textarea
              ref={textareaRef}
              aria-label="Rough calculation scratchpad notes"
              value={notes}
              onChange={(e) => onChangeNotes(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") {
                  e.stopPropagation();
                }
              }}
              rows={8}
              placeholder="Type rough steps, KCL/KVL equations, binary masks, or intermediate values..."
              className={`w-full resize-y rounded-lg border p-2.5 font-mono text-xs leading-relaxed focus:outline-none ${
                isTcs
                  ? "border-[#94a3b8] bg-white text-[#0f172a] focus:border-[#2c5b8c]"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)]"
              }`}
            />
            <p className="mt-1.5 mb-0 flex items-center justify-between gap-2 text-[0.68rem] text-[var(--color-text-muted)]">
              <span className="truncate">Session-saved · Drag header</span>
              <span className="shrink-0">Shortcuts paused</span>
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
