"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import FocusAudioControl from "@/components/FocusAudioControl";
import { EXEC_EASE } from "@/components/MotionPrimitives";
import {
  evaluateMathExpression,
  formatCalculatorResult,
  type AngleUnit,
} from "@/lib/mathEval";
import {
  readPinboardItems,
  subscribePinboard,
  type PinnedFormulaItem,
} from "@/lib/pinboardStorage";
import {
  DEFAULT_READER_SETTINGS,
  readReaderSettings,
  readStudyDeskScratchpad,
  setReaderPaperTint,
  stepReaderFontSize,
  subscribeReaderSettings,
  subscribeStudyDeskScratchpad,
  writeStudyDeskScratchpad,
  type ReaderFontSize,
  type ReaderPaperTint,
  type ReaderSettings,
} from "@/lib/readerSettingsStorage";

export interface ReaderStudyDeskShellProps {
  readProgress: number;
  shortcutHints?: string;
  children: ReactNode;
}

const EMPTY_PINBOARD: PinnedFormulaItem[] = [];

const FONT_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: "[&_.reader-prose]:text-[0.88rem]",
  base: "[&_.reader-prose]:text-[0.96rem]",
  lg: "[&_.reader-prose]:text-[1.06rem]",
  xl: "[&_.reader-prose]:text-[1.16rem]",
};

const PAPER_TINT_WRAPPERS: Record<ReaderPaperTint, string> = {
  white: "",
  sepia: "reader-paper-sepia bg-[#f7f1e3] text-[#2b2419]",
  night: "reader-paper-night bg-[#141821] text-[#e6e9ef]",
};

const POMODORO_PRESETS = [
  { id: "focus", label: "25m Focus", sec: 25 * 60 },
  { id: "short", label: "5m Break", sec: 5 * 60 },
  { id: "long", label: "15m Break", sec: 15 * 60 },
] as const;

function formatTimerMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ReaderStudyDeskShell({
  readProgress,
  shortcutHints,
  children,
}: ReaderStudyDeskShellProps) {
  const shouldReduce = useReducedMotion();
  const [studyDeskOpen, setStudyDeskOpen] = useState(false);

  // Pomodoro state
  const [pomoPresetSec, setPomoPresetSec] = useState<number>(25 * 60);
  const [pomoRemainingSec, setPomoRemainingSec] = useState<number>(25 * 60);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);

  // Quick Calculator state
  const [calcInput, setCalcInput] = useState("220 * 4.7 / 12");
  const [calcAngleUnit, setCalcAngleUnit] = useState<AngleUnit>("DEG");

  const readerSettings = useSyncExternalStore<ReaderSettings>(
    subscribeReaderSettings,
    readReaderSettings,
    () => DEFAULT_READER_SETTINGS
  );

  const scratchpad = useSyncExternalStore(
    subscribeStudyDeskScratchpad,
    readStudyDeskScratchpad,
    () => ""
  );

  const pinnedItems = useSyncExternalStore<PinnedFormulaItem[]>(
    subscribePinboard,
    readPinboardItems,
    () => EMPTY_PINBOARD
  );

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoRemainingSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning]);

  const quickCalcEval = useMemo(() => {
    const trimmed = calcInput.trim();
    if (!trimmed) return { ok: true as const, display: "0" };
    try {
      const value = evaluateMathExpression(trimmed, calcAngleUnit);
      return { ok: true as const, display: formatCalculatorResult(value) };
    } catch (err) {
      return {
        ok: false as const,
        display: err instanceof Error ? err.message : "Invalid expression",
      };
    }
  }, [calcInput, calcAngleUnit]);

  const safeProgress = Math.max(0, Math.min(1, readProgress));

  function handleSelectPomodoro(seconds: number) {
    setPomoRunning(false);
    setPomoPresetSec(seconds);
    setPomoRemainingSec(seconds);
  }

  return (
    <div
      data-paper-tint={readerSettings.paperTint}
      data-reader-font-size={readerSettings.fontSize}
      className={`min-h-full transition-colors duration-200 ${PAPER_TINT_WRAPPERS[readerSettings.paperTint]} ${FONT_SIZE_CLASSES[readerSettings.fontSize]}`}
    >
      {/* Top Sticky Reading Progress Bar */}
      <div
        aria-hidden="true"
        data-print-hide="true"
        className="sticky top-14 z-30 h-[3px] w-full overflow-hidden bg-[var(--color-border)]/60 print:hidden"
      >
        <div
          className="h-full w-full bg-[var(--color-accent)] transition-transform duration-100 ease-out will-change-transform motion-reduce:transition-none"
          style={{
            transformOrigin: "left center",
            transform: `scaleX(${safeProgress})`,
          }}
        />
      </div>

      {/* Main Container */}
      <div className="mx-auto w-full max-w-[1800px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-12">
        {/* Quiet Reader Comfort Bar + Study Desk Toggle */}
        <div
          data-print-hide="true"
          className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--color-border)]/80 bg-[var(--color-bg-surface)]/80 px-3 py-2 print:hidden"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Font Size A- / A+ */}
            <div
              role="group"
              aria-label="Reader font size"
              className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
            >
              <button
                type="button"
                id="reader-font-decrease"
                aria-label="Decrease font size"
                disabled={readerSettings.fontSize === "sm"}
                onClick={() => stepReaderFontSize(-1)}
                className="cursor-pointer rounded-md border-0 bg-transparent px-2 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                A-
              </button>
              <span className="px-1 font-mono text-[0.65rem] font-medium text-[var(--color-text-muted)] uppercase">
                {readerSettings.fontSize}
              </span>
              <button
                type="button"
                id="reader-font-increase"
                aria-label="Increase font size"
                disabled={readerSettings.fontSize === "xl"}
                onClick={() => stepReaderFontSize(1)}
                className="cursor-pointer rounded-md border-0 bg-transparent px-2 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                A+
              </button>
            </div>

            {/* Paper Tint Switcher */}
            <div
              role="group"
              aria-label="Paper tint"
              className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
            >
              {(
                [
                  { id: "white", label: "White", swatch: "bg-white border-zinc-300" },
                  { id: "sepia", label: "Warm Sepia", swatch: "bg-[#f4ead5] border-amber-300" },
                  { id: "night", label: "Dim Night", swatch: "bg-[#1b212e] border-slate-600" },
                ] as const
              ).map((tint) => {
                const active = readerSettings.paperTint === tint.id;
                return (
                  <button
                    key={tint.id}
                    type="button"
                    data-paper-tint-btn={tint.id}
                    aria-pressed={active}
                    onClick={() => setReaderPaperTint(tint.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--color-accent)] text-white"
                        : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full border ${tint.swatch}`}
                    />
                    <span className="hidden sm:inline">{tint.label}</span>
                  </button>
                );
              })}
            </div>

            {shortcutHints && (
              <span className="hidden text-[0.7rem] text-[var(--color-text-muted)] xl:inline">
                {shortcutHints}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/pinboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] no-underline hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
            >
              <span>Pinboard</span>
              <span className="rounded bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold text-[var(--color-accent)]">
                {pinnedItems.length}
              </span>
            </Link>

            <button
              type="button"
              id="study-desk-toggle-btn"
              aria-expanded={studyDeskOpen}
              onClick={() => setStudyDeskOpen((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                studyDeskOpen
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-accent)]"
              }`}
            >
              <span>{studyDeskOpen ? "Close Study Desk" : "Study Desk"}</span>
            </button>
          </div>
        </div>

        {/* Split-Screen Reader + 35% Docked Study Desk */}
        <div
          className={
            studyDeskOpen
              ? "flex flex-col gap-6 lg:flex-row lg:items-start"
              : "block"
          }
        >
          {/* Main Reader Pane (100% or 65% on desktop split) */}
          <div
            className={
              studyDeskOpen ? "min-w-0 w-full lg:w-[65%]" : "min-w-0 w-full"
            }
          >
            {children}
          </div>

          {/* 35% Docked Study Desk Panel */}
          <AnimatePresence initial={false}>
            {studyDeskOpen && (
              <motion.aside
                key="study-desk-panel"
                aria-label="Study Desk"
                data-study-desk="true"
                data-print-hide="true"
                initial={
                  shouldReduce
                    ? { opacity: 1 }
                    : { opacity: 0, x: 14 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  shouldReduce
                    ? { opacity: 0 }
                    : { opacity: 0, x: 14 }
                }
                transition={
                  shouldReduce
                    ? { duration: 0 }
                    : { duration: 0.2, ease: EXEC_EASE }
                }
                className="w-full shrink-0 space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-tray)] lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:w-[35%] lg:overflow-y-auto print:hidden"
              >
                <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2.5">
                  <div>
                    <h2 className="m-0 text-sm font-bold text-[var(--color-text-primary)]">
                      Study Desk
                    </h2>
                    <p className="m-0 text-[0.7rem] text-[var(--color-text-muted)]">
                      Scratchpad · Pomodoro · Focus Audio · Quick Calc
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudyDeskOpen(false)}
                    className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  >
                    Hide
                  </button>
                </div>

                {/* 1. Pomodoro Timer */}
                <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                      Pomodoro Timer
                    </span>
                    <span className="font-mono text-lg font-bold tabular-nums text-[var(--color-accent)]">
                      {formatTimerMmSs(pomoRemainingSec)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {POMODORO_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPomodoro(preset.sec)}
                        className={`cursor-pointer rounded border px-2 py-0.5 text-[0.68rem] font-semibold ${
                          pomoPresetSec === preset.sec
                            ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPomoRunning((v) => !v)}
                      className="flex-1 cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                    >
                      {pomoRunning ? "Pause" : "Start Timer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPomoRunning(false);
                        setPomoRemainingSec(pomoPresetSec);
                      }}
                      className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]"
                    >
                      Reset
                    </button>
                  </div>
                </section>

                {/* 2. Zero-MB Web Audio Synthesizer */}
                <FocusAudioControl compact />

                {/* 3. Persistent Scratchpad */}
                <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="study-desk-scratchpad"
                      className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase"
                    >
                      Scratchpad
                    </label>
                    <button
                      type="button"
                      disabled={scratchpad.length === 0}
                      onClick={() => writeStudyDeskScratchpad("")}
                      className="cursor-pointer border-0 bg-transparent p-0 text-[0.68rem] font-semibold text-rose-700 hover:underline disabled:opacity-40"
                    >
                      Clear
                    </button>
                  </div>
                  <textarea
                    id="study-desk-scratchpad"
                    rows={5}
                    value={scratchpad}
                    onChange={(e) => writeStudyDeskScratchpad(e.target.value)}
                    placeholder="Jot KCL equations, Laplace pairs, or step notes..."
                    className="w-full resize-y rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-2.5 font-mono text-xs leading-relaxed text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                </section>

                {/* 4. Quick Calculator */}
                <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="study-desk-calc"
                      className="text-[0.68rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase"
                    >
                      Quick Calculator
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCalcAngleUnit((u) => (u === "DEG" ? "RAD" : "DEG"))
                      }
                      className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.65rem] font-bold text-[var(--color-accent)]"
                    >
                      {calcAngleUnit}
                    </button>
                  </div>
                  <input
                    id="study-desk-calc"
                    type="text"
                    value={calcInput}
                    onChange={(e) => setCalcInput(e.target.value)}
                    placeholder="e.g. 1 / (2 * pi * 1e3 * 1e-6)"
                    spellCheck={false}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1.5">
                    <span className="text-[0.68rem] font-medium text-[var(--color-text-muted)]">
                      Result
                    </span>
                    <span
                      className={`font-mono text-xs font-bold ${
                        quickCalcEval.ok
                          ? "text-[var(--color-accent)]"
                          : "text-rose-700"
                      }`}
                    >
                      {quickCalcEval.display}
                    </span>
                  </div>
                </section>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
