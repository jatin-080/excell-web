"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import AdSlot from "@/components/AdSlot";
import { useHideGlobalNavbar } from "@/components/AppShellProviders";
import FeedbackModal from "@/components/FeedbackModal";
import MathText from "@/components/MathText";
import { EXEC_EASE } from "@/components/MotionPrimitives";
import ExamScratchpad from "@/components/practice/ExamScratchpad";
import QuestionDiagram from "@/components/practice/QuestionDiagram";
import ScientificCalculator from "@/components/ScientificCalculator";
import {
  clearInProgressExamDraft,
  type InProgressExamDraft,
  writeInProgressExamDraft,
} from "@/lib/practiceStorage";
import { getQuestionFormulaCue, getQuestionHint } from "@/lib/questionHints";
import {
  formatCorrectAnswerDisplay,
  formatDuration,
  hasAnswerValue,
  parseNatInput,
  scoreQuestionAttempt,
} from "@/services/quizService";
import {
  OPTION_IDS,
  type OptionId,
  type QuestionStatus,
  type QuizQuestion,
  type QuizSessionConfig,
  type QuizUiTheme,
  type UserAnswer,
} from "@/types/quiz";

export interface PracticeExamViewProps {
  config: QuizSessionConfig;
  questions: QuizQuestion[];
  uiTheme: QuizUiTheme;
  bookmarkedIds: string[];
  attemptId?: string | null;
  initialDraft?: InProgressExamDraft | null;
  isSubmitting?: boolean;
  onChangeUiTheme: (theme: QuizUiTheme) => void;
  onToggleBookmark: (questionId: string) => void;
  onExit: () => void;
  onSubmit: (payload: {
    answers: Record<string, UserAnswer>;
    timeSpentMap: Record<string, number>;
    statusMap: Record<string, QuestionStatus>;
    totalTimeSec: number;
  }) => Promise<boolean | void> | boolean | void;
}

const emptySubscribe = () => () => {};

function subscribeFullscreenChange(callback: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
}

const NAT_KEYPAD_KEYS = [
  "7",
  "8",
  "9",
  "4",
  "5",
  "6",
  "1",
  "2",
  "3",
  "0",
  ".",
  "-",
];

function createInitialStatusMap(
  questions: QuizQuestion[],
): Record<string, QuestionStatus> {
  const map: Record<string, QuestionStatus> = {};
  questions.forEach((q, idx) => {
    map[q.id] = idx === 0 ? "not_answered" : "not_visited";
  });
  return map;
}

function createInitialTimeMap(
  questions: QuizQuestion[],
): Record<string, number> {
  const map: Record<string, number> = {};
  questions.forEach((q) => {
    map[q.id] = 0;
  });
  return map;
}

function getPaletteBadgeClasses(
  status: QuestionStatus,
  isCurrent: boolean,
  isTcs: boolean,
): string {
  const ring = isCurrent
    ? isTcs
      ? "ring-2 ring-[#0f172a] ring-offset-1"
      : "ring-2 ring-[var(--color-accent)] ring-offset-2"
    : "";

  if (isTcs) {
    switch (status) {
      case "answered":
        return `border border-[#2e7d32] bg-[#43a047] text-white rounded-b-lg rounded-t-none ${ring}`;
      case "not_answered":
        return `border border-[#c62828] bg-[#e53935] text-white rounded-t-lg rounded-b-none ${ring}`;
      case "marked_review":
      case "answered_marked":
        return `relative border border-[#4a148c] bg-[#6a1b9a] text-white rounded-full ${ring}`;
      case "not_visited":
      default:
        return `border border-[#bdbdbd] bg-[#eeeeee] text-[#333333] rounded-sm ${ring}`;
    }
  }

  switch (status) {
    case "answered":
      return `border border-emerald-600 bg-emerald-600 text-white rounded-lg ${ring}`;
    case "not_answered":
      return `border border-rose-500 bg-rose-500 text-white rounded-lg ${ring}`;
    case "marked_review":
    case "answered_marked":
      return `relative border border-violet-600 bg-violet-600 text-white rounded-full ${ring}`;
    case "not_visited":
    default:
      return `border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] rounded-lg ${ring}`;
  }
}

export default function PracticeExamView({
  config,
  questions,
  uiTheme,
  bookmarkedIds,
  attemptId = null,
  initialDraft = null,
  isSubmitting = false,
  onChangeUiTheme,
  onToggleBookmark,
  onExit,
  onSubmit,
}: PracticeExamViewProps) {
  useHideGlobalNavbar(true);
  const shouldReduce = useReducedMotion();
  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    if (!initialDraft) return 0;
    return Math.max(
      0,
      Math.min(initialDraft.currentIdx, Math.max(0, questions.length - 1)),
    );
  });
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>(
    () => initialDraft?.answers ?? {},
  );
  const [natDraftMap, setNatDraftMap] = useState<Record<string, string>>(
    () => initialDraft?.natDraftMap ?? {},
  );
  const [statusMap, setStatusMap] = useState<Record<string, QuestionStatus>>(
    () => {
      const base = createInitialStatusMap(questions);
      if (!initialDraft?.statusMap) return base;
      const merged: Record<string, QuestionStatus> = { ...base };
      for (const q of questions) {
        const savedStatus = initialDraft.statusMap[q.id];
        if (savedStatus) merged[q.id] = savedStatus;
      }
      return merged;
    },
  );
  const [timeSpentMap, setTimeSpentMap] = useState<Record<string, number>>(
    () => {
      const base = createInitialTimeMap(questions);
      if (!initialDraft?.timeSpentMap) return base;
      const merged: Record<string, number> = { ...base };
      for (const q of questions) {
        const savedTime = initialDraft.timeSpentMap[q.id];
        if (
          typeof savedTime === "number" &&
          Number.isFinite(savedTime) &&
          savedTime >= 0
        ) {
          merged[q.id] = savedTime;
        }
      }
      return merged;
    },
  );
  const [elapsedSec, setElapsedSec] = useState<number>(() =>
    initialDraft ? Math.max(0, Math.round(initialDraft.elapsedSec)) : 0,
  );
  const [revealStepMap, setRevealStepMap] = useState<
    Record<string, 0 | 1 | 2 | 3>
  >({});
  const [calculatorOpen, setCalculatorOpen] = useState<boolean>(false);
  const [scratchpadOpen, setScratchpadOpen] = useState<boolean>(false);
  const [scratchpadNotes, setScratchpadNotes] = useState<string>(
    () => initialDraft?.scratchpadNotes ?? "",
  );
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [exitModalOpen, setExitModalOpen] = useState<boolean>(false);
  const [submitModalOpen, setSubmitModalOpen] = useState<boolean>(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fullscreenSupported = useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof document !== "undefined" &&
      Boolean(document.fullscreenEnabled) &&
      typeof document.documentElement?.requestFullscreen === "function",
    () => false,
  );

  const isFullscreen = useSyncExternalStore(
    subscribeFullscreenChange,
    () =>
      typeof document !== "undefined" && Boolean(document.fullscreenElement),
    () => false,
  );

  const shortcutsContainerRef = useRef<HTMLDivElement | null>(null);

  // Refs mirror latest mutable values so timer auto-submit and auto-save never drop seconds or answers.
  const activeQuestionIdRef = useRef<string>(
    questions[currentIdx]?.id ?? questions[0]?.id ?? "",
  );
  const currentIdxRef = useRef<number>(currentIdx);
  const answersRef = useRef<Record<string, UserAnswer>>(answers);
  const natDraftMapRef = useRef<Record<string, string>>(natDraftMap);
  const statusMapRef = useRef<Record<string, QuestionStatus>>(statusMap);
  const timeSpentRef = useRef<Record<string, number>>(timeSpentMap);
  const elapsedSecRef = useRef<number>(elapsedSec);
  const scratchpadNotesRef = useRef<string>(scratchpadNotes);
  const uiThemeRef = useRef<QuizUiTheme>(uiTheme);
  const configRef = useRef<QuizSessionConfig>(config);
  const attemptIdRef = useRef<string | null>(attemptId);
  const questionIdsRef = useRef<string[]>(questions.map((q) => q.id));
  const submittedRef = useRef<boolean>(false);
  const onSubmitRef = useRef(onSubmit);

  function persistDraftSnapshot() {
    if (submittedRef.current || questionIdsRef.current.length === 0) return;
    writeInProgressExamDraft({
      version: 1,
      savedAt: new Date().toISOString(),
      attemptId: attemptIdRef.current,
      config: configRef.current,
      questionIds: questionIdsRef.current,
      uiTheme: uiThemeRef.current,
      currentIdx: currentIdxRef.current,
      answers: answersRef.current,
      natDraftMap: natDraftMapRef.current,
      statusMap: statusMapRef.current,
      timeSpentMap: timeSpentRef.current,
      elapsedSec: elapsedSecRef.current,
      scratchpadNotes: scratchpadNotesRef.current,
    });
  }

  useEffect(() => {
    activeQuestionIdRef.current = questions[currentIdx]?.id ?? "";
    currentIdxRef.current = currentIdx;
    answersRef.current = answers;
    natDraftMapRef.current = natDraftMap;
    statusMapRef.current = statusMap;
    scratchpadNotesRef.current = scratchpadNotes;
    uiThemeRef.current = uiTheme;
    configRef.current = config;
    attemptIdRef.current = attemptId;
    questionIdsRef.current = questions.map((q) => q.id);
    if (submittedRef.current || questionIdsRef.current.length === 0) return;
    writeInProgressExamDraft({
      version: 1,
      savedAt: new Date().toISOString(),
      attemptId,
      config,
      questionIds: questionIdsRef.current,
      uiTheme,
      currentIdx,
      answers,
      natDraftMap,
      statusMap,
      timeSpentMap: timeSpentRef.current,
      elapsedSec: elapsedSecRef.current,
      scratchpadNotes,
    });
  }, [
    answers,
    attemptId,
    config,
    currentIdx,
    natDraftMap,
    questions,
    scratchpadNotes,
    statusMap,
    uiTheme,
  ]);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  // Accidental exit guard + final checkpoint on tab eviction/pagehide while an exam session runs.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      persistDraftSnapshot();
      event.preventDefault();
      event.returnValue = "";
    };
    const handleVisibilityOrHide = () => {
      if (submittedRef.current) return;
      if (document.visibilityState === "hidden") {
        persistDraftSnapshot();
      }
    };
    const handlePageHide = () => {
      if (submittedRef.current) return;
      persistDraftSnapshot();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
    };
  }, []);

  // Close desktop shortcuts popover on outside click.
  useEffect(() => {
    if (!shortcutsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        shortcutsContainerRef.current &&
        event.target instanceof Node &&
        !shortcutsContainerRef.current.contains(event.target)
      ) {
        setShortcutsOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [shortcutsOpen]);

  async function executeSubmit(totalTime: number) {
    setSubmitError(null);
    try {
      const saved = writeInProgressExamDraft({
        version: 1,
        savedAt: new Date().toISOString(),
        attemptId: attemptIdRef.current,
        config: configRef.current,
        questionIds: questionIdsRef.current,
        uiTheme: uiThemeRef.current,
        currentIdx: currentIdxRef.current,
        answers: answersRef.current,
        natDraftMap: natDraftMapRef.current,
        statusMap: statusMapRef.current,
        timeSpentMap: timeSpentRef.current,
        elapsedSec: totalTime,
        scratchpadNotes: scratchpadNotesRef.current,
      });
      if (!saved)
        throw new Error(
          "Your answers could not be saved on this device. Keep this test open, free some browser storage, and retry.",
        );
      const ok = await onSubmitRef.current({
        answers: answersRef.current,
        timeSpentMap: timeSpentRef.current,
        statusMap: statusMapRef.current,
        totalTimeSec: totalTime,
      });
      if (ok === false) {
        submittedRef.current = false;
        setSubmitError(
          "Could not submit your test right now. Keep this test open and click Retry Submit.",
        );
      }
    } catch (error) {
      submittedRef.current = false;
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Could not submit. Keep this test open and retry.",
      );
    }
  }

  const executeSubmitRef = useRef(executeSubmit);
  useEffect(() => {
    executeSubmitRef.current = executeSubmit;
  });

  // Unified 1-second live clock + per-question time tracker + continuous draft checkpoint.
  useEffect(() => {
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(0, Math.floor((now - lastTick) / 1000));
      lastTick += delta * 1000;
      if (submittedRef.current || delta === 0) return;

      const nextElapsed = elapsedSecRef.current + delta;
      elapsedSecRef.current = nextElapsed;
      setElapsedSec(nextElapsed);

      const qId = activeQuestionIdRef.current;
      if (qId) {
        const nextQTime = (timeSpentRef.current[qId] ?? 0) + delta;
        timeSpentRef.current = {
          ...timeSpentRef.current,
          [qId]: nextQTime,
        };
        setTimeSpentMap((prev) => ({
          ...prev,
          [qId]: (prev[qId] ?? 0) + delta,
        }));
      }

      if (questionIdsRef.current.length > 0) {
        writeInProgressExamDraft({
          version: 1,
          savedAt: new Date().toISOString(),
          attemptId: attemptIdRef.current,
          config: configRef.current,
          questionIds: questionIdsRef.current,
          uiTheme: uiThemeRef.current,
          currentIdx: currentIdxRef.current,
          answers: answersRef.current,
          natDraftMap: natDraftMapRef.current,
          statusMap: statusMapRef.current,
          timeSpentMap: timeSpentRef.current,
          elapsedSec: nextElapsed,
          scratchpadNotes: scratchpadNotesRef.current,
        });
      }

      if (config.mode === "exam" && nextElapsed >= config.durationSec) {
        submittedRef.current = true;
        window.clearInterval(interval);
        void executeSubmitRef.current(nextElapsed);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [config.mode, config.durationSec]);

  const activeQuestion = questions[currentIdx];

  const statusCounts = useMemo(() => {
    const counts: Record<QuestionStatus, number> = {
      not_visited: 0,
      not_answered: 0,
      answered: 0,
      marked_review: 0,
      answered_marked: 0,
    };
    for (const q of questions) {
      const st = statusMap[q.id] ?? "not_visited";
      counts[st] += 1;
    }
    return counts;
  }, [questions, statusMap]);

  const subjectsInExam = useMemo(
    () => Array.from(new Set(questions.map((q) => q.subject))),
    [questions],
  );

  const shortcutActionsRef = useRef<{
    selectOptionIndex: (index: number) => void;
    saveAndNext: () => void;
    toggleMarkForReview: () => void;
    goPrev: () => void;
    goNext: () => void;
    closeTopmostOverlay: () => void;
  }>({
    selectOptionIndex: () => {},
    saveAndNext: () => {},
    toggleMarkForReview: () => {},
    goPrev: () => {},
    goNext: () => {},
    closeTopmostOverlay: () => {},
  });

  useEffect(() => {
    shortcutActionsRef.current = {
      selectOptionIndex: (index: number) => {
        const q = questions[currentIdx];
        if (!q) return;
        const optId = OPTION_IDS[index];
        if (!optId) return;
        if (q.type === "MCQ") {
          setAnswers((prev) => ({ ...prev, [q.id]: optId }));
          setStatusMap((prev) => ({
            ...prev,
            [q.id]:
              prev[q.id] === "marked_review" || prev[q.id] === "answered_marked"
                ? "answered_marked"
                : "answered",
          }));
        } else if (q.type === "MSQ") {
          const currentAns = answers[q.id];
          const existing: OptionId[] = Array.isArray(currentAns)
            ? currentAns
            : [];
          const nextList = existing.includes(optId)
            ? existing.filter((id) => id !== optId)
            : Array.from(new Set([...existing, optId])).sort();
          setAnswers((prev) => ({
            ...prev,
            [q.id]: nextList.length > 0 ? nextList : null,
          }));
          const hasSelection = nextList.length > 0;
          setStatusMap((prev) => {
            const wasMarked =
              prev[q.id] === "marked_review" ||
              prev[q.id] === "answered_marked";
            if (hasSelection) {
              return {
                ...prev,
                [q.id]: wasMarked ? "answered_marked" : "answered",
              };
            }
            return {
              ...prev,
              [q.id]: wasMarked ? "marked_review" : "not_answered",
            };
          });
        }
      },
      saveAndNext: () => {
        const q = questions[currentIdx];
        if (!q) return;
        const hasAns = hasAnswerValue(q, answers[q.id] ?? null);
        setStatusMap((prev) => ({
          ...prev,
          [q.id]: hasAns ? "answered" : "not_answered",
        }));
        if (currentIdx < questions.length - 1) {
          const targetQ = questions[currentIdx + 1];
          setStatusMap((prev) =>
            prev[targetQ.id] === "not_visited"
              ? { ...prev, [targetQ.id]: "not_answered" }
              : prev,
          );
          setCurrentIdx(currentIdx + 1);
          setMobilePaletteOpen(false);
        }
      },
      toggleMarkForReview: () => {
        const q = questions[currentIdx];
        if (!q) return;
        const hasAns = hasAnswerValue(q, answers[q.id] ?? null);
        setStatusMap((prev) => {
          const currentSt = prev[q.id] ?? "not_answered";
          const isMarked =
            currentSt === "marked_review" || currentSt === "answered_marked";
          if (isMarked) {
            return { ...prev, [q.id]: hasAns ? "answered" : "not_answered" };
          }
          return {
            ...prev,
            [q.id]: hasAns ? "answered_marked" : "marked_review",
          };
        });
      },
      goPrev: () => {
        if (currentIdx <= 0) return;
        const targetQ = questions[currentIdx - 1];
        if (targetQ) {
          setStatusMap((prev) =>
            prev[targetQ.id] === "not_visited"
              ? { ...prev, [targetQ.id]: "not_answered" }
              : prev,
          );
        }
        setCurrentIdx(currentIdx - 1);
        setMobilePaletteOpen(false);
      },
      goNext: () => {
        if (currentIdx >= questions.length - 1) return;
        const targetQ = questions[currentIdx + 1];
        if (targetQ) {
          setStatusMap((prev) =>
            prev[targetQ.id] === "not_visited"
              ? { ...prev, [targetQ.id]: "not_answered" }
              : prev,
          );
        }
        setCurrentIdx(currentIdx + 1);
        setMobilePaletteOpen(false);
      },
      closeTopmostOverlay: () => {
        if (feedbackModalOpen) {
          setFeedbackModalOpen(false);
          return;
        }
        if (submitModalOpen) {
          setSubmitModalOpen(false);
          return;
        }
        if (exitModalOpen) {
          setExitModalOpen(false);
          return;
        }
        if (calculatorOpen) {
          setCalculatorOpen(false);
          return;
        }
        if (scratchpadOpen) {
          setScratchpadOpen(false);
          return;
        }
        if (mobilePaletteOpen) {
          setMobilePaletteOpen(false);
          return;
        }
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        }
      },
    };
  });

  // Desktop keyboard shortcuts (strictly disabled inside text/number inputs, textareas, and Sci Calc,
  // while keeping radio/checkbox MCQ/MSQ controls free for 1-4, Enter, M, and ArrowLeft/ArrowRight).
  useEffect(() => {
    const isProtectedElement = (el: HTMLElement | null): boolean => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable) {
        return true;
      }
      if (tag === "INPUT") {
        const inputType = (el as HTMLInputElement).type.toLowerCase();
        if (
          inputType !== "radio" &&
          inputType !== "checkbox" &&
          inputType !== "button" &&
          inputType !== "submit" &&
          inputType !== "reset"
        ) {
          return true;
        }
      }
      return (
        Boolean(el.closest('[data-calculator-dialog="true"]')) ||
        Boolean(el.closest('[data-scratchpad-dialog="true"]'))
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-diagram-lightbox="true"]')) return;

      if (e.key === "Escape") {
        e.preventDefault();
        shortcutActionsRef.current.closeTopmostOverlay();
        return;
      }

      if (
        calculatorOpen ||
        exitModalOpen ||
        submitModalOpen ||
        feedbackModalOpen
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const targetEl = e.target instanceof HTMLElement ? e.target : null;
      const activeEl =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (isProtectedElement(targetEl) || isProtectedElement(activeEl)) {
        return;
      }

      if (e.key >= "1" && e.key <= "4") {
        e.preventDefault();
        shortcutActionsRef.current.selectOptionIndex(Number(e.key) - 1);
        return;
      }

      const lowerKey = e.key.toLowerCase();
      if (
        lowerKey === "a" ||
        lowerKey === "b" ||
        lowerKey === "c" ||
        lowerKey === "d"
      ) {
        e.preventDefault();
        shortcutActionsRef.current.selectOptionIndex(
          lowerKey.charCodeAt(0) - 97,
        );
        return;
      }

      if (e.key === "Enter") {
        if (targetEl?.closest("button, a") || activeEl?.closest("button, a")) {
          return;
        }
        e.preventDefault();
        shortcutActionsRef.current.saveAndNext();
        return;
      }

      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        shortcutActionsRef.current.toggleMarkForReview();
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        shortcutActionsRef.current.goPrev();
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        shortcutActionsRef.current.goNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [calculatorOpen, exitModalOpen, submitModalOpen, feedbackModalOpen]);

  if (!activeQuestion) {
    return null;
  }

  const isTcs = uiTheme === "tcs";
  const remainingSec = Math.max(0, config.durationSec - elapsedSec);
  const isTimeCritical = config.mode === "exam" && remainingSec <= 60;
  const isTimeWarning =
    config.mode === "exam" && remainingSec > 60 && remainingSec < 300;

  const currentAnswer = answers[activeQuestion.id] ?? null;
  const currentNatDraft =
    natDraftMap[activeQuestion.id] ??
    (typeof currentAnswer === "number" ? String(currentAnswer) : "");
  const isNatDraftIncomplete =
    activeQuestion.type === "NAT" &&
    currentNatDraft.trim().length > 0 &&
    parseNatInput(currentNatDraft) === null;
  const currentQTimeSec = timeSpentMap[activeQuestion.id] ?? 0;
  const canRevealInline =
    config.mode === "practice" && activeQuestion.correctAnswer !== undefined;
  const currentRevealStep: 0 | 1 | 2 | 3 =
    config.mode === "practice" ? (revealStepMap[activeQuestion.id] ?? 0) : 0;
  const isAnswerRevealed = canRevealInline && currentRevealStep === 3;

  const livePreviewScore = isAnswerRevealed
    ? scoreQuestionAttempt(
        activeQuestion,
        currentAnswer,
        currentQTimeSec,
        statusMap[activeQuestion.id],
      )
    : null;

  function navigateToQuestion(targetIndex: number) {
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const targetQ = questions[targetIndex];
    setStatusMap((prev) => {
      if (prev[targetQ.id] === "not_visited") {
        return { ...prev, [targetQ.id]: "not_answered" };
      }
      return prev;
    });
    setCurrentIdx(targetIndex);
    setMobilePaletteOpen(false);
  }

  function handleSelectMcqOption(optionId: OptionId) {
    const qId = activeQuestion.id;
    setAnswers((prev) => ({ ...prev, [qId]: optionId }));
    setStatusMap((prev) => ({
      ...prev,
      [qId]:
        prev[qId] === "marked_review" || prev[qId] === "answered_marked"
          ? "answered_marked"
          : "answered",
    }));
  }

  function handleToggleMsqOption(optionId: OptionId) {
    const qId = activeQuestion.id;
    const existing = Array.isArray(answers[qId]) ? answers[qId] : [];
    const nextList = existing.includes(optionId)
      ? existing.filter((id) => id !== optionId)
      : Array.from(new Set([...existing, optionId])).sort();

    setAnswers((prev) => ({
      ...prev,
      [qId]: nextList.length > 0 ? nextList : null,
    }));
    const hasSelection = nextList.length > 0;
    setStatusMap((prev) => {
      const wasMarked =
        prev[qId] === "marked_review" || prev[qId] === "answered_marked";
      if (hasSelection) {
        return { ...prev, [qId]: wasMarked ? "answered_marked" : "answered" };
      }
      return { ...prev, [qId]: wasMarked ? "marked_review" : "not_answered" };
    });
  }

  function handleNatInputChange(rawValue: string) {
    const qId = activeQuestion.id;
    setNatDraftMap((prev) => ({ ...prev, [qId]: rawValue }));
    const parsedNumeric = parseNatInput(rawValue);
    setAnswers((prev) => ({ ...prev, [qId]: parsedNumeric }));
    const hasVal = parsedNumeric !== null;
    setStatusMap((prev) => {
      const wasMarked =
        prev[qId] === "marked_review" || prev[qId] === "answered_marked";
      if (hasVal) {
        return { ...prev, [qId]: wasMarked ? "answered_marked" : "answered" };
      }
      return { ...prev, [qId]: wasMarked ? "marked_review" : "not_answered" };
    });
  }

  function handleNatKeypadPress(key: string) {
    const current = currentNatDraft;
    if (key === "BACKSPACE") {
      handleNatInputChange(current.slice(0, -1));
      return;
    }
    if (key === "CLEAR") {
      handleNatInputChange("");
      return;
    }
    if (key === "." && current.includes(".")) return;
    if (key === "-") {
      if (current.startsWith("-")) {
        handleNatInputChange(current.slice(1));
      } else {
        handleNatInputChange(`-${current}`);
      }
      return;
    }
    handleNatInputChange(`${current}${key}`);
  }

  function handleSaveAndNext() {
    const q = activeQuestion;
    const hasAns = hasAnswerValue(q, answers[q.id] ?? null);
    setStatusMap((prev) => ({
      ...prev,
      [q.id]: hasAns ? "answered" : "not_answered",
    }));

    if (currentIdx < questions.length - 1) {
      navigateToQuestion(currentIdx + 1);
    }
  }

  function handlePrevQuestion() {
    if (currentIdx <= 0) return;
    navigateToQuestion(currentIdx - 1);
  }

  function handleMarkForReviewAndNext() {
    const q = activeQuestion;
    const hasAns = hasAnswerValue(q, answers[q.id] ?? null);
    setStatusMap((prev) => ({
      ...prev,
      [q.id]: hasAns ? "answered_marked" : "marked_review",
    }));

    if (currentIdx < questions.length - 1) {
      navigateToQuestion(currentIdx + 1);
    }
  }

  async function handleToggleFullscreen() {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser permission or gesture rejections gracefully.
    }
  }

  function handleClearResponse() {
    const qId = activeQuestion.id;
    setAnswers((prev) => ({ ...prev, [qId]: null }));
    setNatDraftMap((prev) => ({ ...prev, [qId]: "" }));
    setStatusMap((prev) => ({ ...prev, [qId]: "not_answered" }));
  }

  function handleAdvanceRevealStep() {
    if (config.mode !== "practice") return;
    const qId = activeQuestion.id;
    setRevealStepMap((prev) => {
      const cur = prev[qId] ?? 0;
      const maxStep: 0 | 1 | 2 | 3 = canRevealInline ? 3 : 2;
      const next: 0 | 1 | 2 | 3 =
        cur >= maxStep ? 0 : ((cur + 1) as 0 | 1 | 2 | 3);
      return { ...prev, [qId]: next };
    });
  }

  function handleSetRevealStep(step: 0 | 1 | 2 | 3) {
    if (config.mode !== "practice") return;
    const qId = activeQuestion.id;
    setRevealStepMap((prev) => ({ ...prev, [qId]: step }));
  }

  async function handleConfirmSubmit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitModalOpen(false);
    await executeSubmit(elapsedSecRef.current);
  }

  function jumpToSubject(subject: string) {
    const idx = questions.findIndex((q) => q.subject === subject);
    if (idx !== -1) navigateToQuestion(idx);
  }

  const paletteContent = (
    <div
      className={
        isTcs
          ? "border border-[#b6cce2] bg-[#e8f2fc]"
          : "rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)]"
      }
    >
      {/* Sticky Header + 5-State Legend inside scrollable aside */}
      <div
        className={`lg:sticky lg:top-0 lg:z-10 ${
          isTcs ? "bg-[#e8f2fc]" : "rounded-t-xl bg-[var(--color-bg-surface)]"
        }`}
      >
        {/* Palette Header */}
        <div
          className={
            isTcs
              ? "border-b border-[#b6cce2] bg-[#337ab7] px-3 py-1.5 text-xs font-bold tracking-wide text-white uppercase"
              : "border-b border-[var(--color-border)] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)]"
          }
        >
          Question Palette
        </div>

        {/* Live 5-state counters */}
        <div
          className={`grid grid-cols-2 gap-1.5 p-2.5 text-xs lg:gap-1 lg:p-2 ${
            isTcs
              ? "border-b border-[#b6cce2] bg-white"
              : "border-b border-[var(--color-border)] bg-[var(--color-bg-surface)]"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[0.68rem] font-bold ${getPaletteBadgeClasses(
                "answered",
                false,
                isTcs,
              )}`}
            >
              {statusCounts.answered}
            </span>
            <span className="truncate text-[0.7rem]">Answered</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[0.68rem] font-bold ${getPaletteBadgeClasses(
                "not_answered",
                false,
                isTcs,
              )}`}
            >
              {statusCounts.not_answered}
            </span>
            <span className="truncate text-[0.7rem]">Not Answered</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[0.68rem] font-bold ${getPaletteBadgeClasses(
                "not_visited",
                false,
                isTcs,
              )}`}
            >
              {statusCounts.not_visited}
            </span>
            <span className="truncate text-[0.7rem]">Not Visited</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[0.68rem] font-bold ${getPaletteBadgeClasses(
                "marked_review",
                false,
                isTcs,
              )}`}
            >
              {statusCounts.marked_review}
            </span>
            <span className="truncate text-[0.7rem]">Marked Review</span>
          </div>

          <div className="col-span-2 flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[0.68rem] font-bold ${getPaletteBadgeClasses(
                "answered_marked",
                false,
                isTcs,
              )}`}
            >
              {statusCounts.answered_marked}
              <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500" />
            </span>
            <span className="text-[0.7rem]">
              Answered &amp; Marked (Considered for evaluation)
            </span>
          </div>
        </div>
      </div>

      {/* Numbered Palette Grid */}
      <div className="p-2.5 lg:p-2">
        <p
          className={`mt-0 mb-1.5 text-[0.68rem] font-semibold uppercase ${
            isTcs ? "text-[#1e3a8a]" : "text-[var(--color-text-muted)]"
          }`}
        >
          Choose a Question
        </p>
        <div className="grid grid-cols-5 gap-1.5 lg:gap-1">
          {questions.map((q, idx) => {
            const st = statusMap[q.id] ?? "not_visited";
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => navigateToQuestion(idx)}
                aria-label={`Question ${idx + 1}, status ${st.replace("_", " ")}`}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-8 cursor-pointer items-center justify-center text-xs font-bold transition-transform hover:scale-105 lg:h-7 ${getPaletteBadgeClasses(
                  st,
                  isCurrent,
                  isTcs,
                )}`}
              >
                {idx + 1}
                {st === "answered_marked" && (
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const isBookmarked = bookmarkedIds.includes(activeQuestion.id);
  const totalAnswered = statusCounts.answered + statusCounts.answered_marked;
  const totalMarked = statusCounts.marked_review + statusCounts.answered_marked;
  const progressPct =
    questions.length > 0
      ? Math.round((totalAnswered / questions.length) * 100)
      : 0;

  return (
    <div
      data-active-exam-session="true"
      data-active-timed-exam={config.mode === "exam" ? "true" : undefined}
      className={`flex min-h-dvh flex-col overflow-x-hidden lg:h-dvh lg:overflow-hidden ${
        isTcs
          ? "bg-[#f1f5f9] text-[#111827]"
          : "bg-[var(--color-bg-base)] text-[var(--color-text-primary)]"
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-40 shrink-0 lg:static ${
          isTcs
            ? "border-b-2 border-[#1e4064] bg-[#2c5b8c] text-white"
            : "border-b border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8 lg:py-1.5 xl:px-10">
          {/* Left: Brand & Exam Name */}
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`shrink-0 text-sm font-bold tracking-tight sm:text-base ${
                isTcs ? "text-white" : "text-[var(--color-accent)]"
              }`}
            >
              EXCELL CBT
            </span>
            <span
              className={`truncate text-xs font-medium sm:text-sm ${
                isTcs ? "text-blue-100" : "text-[var(--color-text-secondary)]"
              }`}
            >
              {config.title || `${config.examType} (${config.level})`}
            </span>
            <span
              className={`hidden rounded px-2 py-0.5 text-[0.68rem] font-semibold uppercase sm:inline-block ${
                isTcs
                  ? "bg-white/15 text-white"
                  : config.mode === "exam"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {config.mode === "exam" ? "Exam Mode" : "Practice Mode"}
            </span>
          </div>

          {/* Right: Dual UI Toggle + Sci Calc + Fullscreen + Shortcuts + Timer + Exit */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Dual UI Mode Toggle */}
            <div
              role="group"
              aria-label="Toggle UI mode"
              className={`inline-flex rounded p-0.5 ${
                isTcs
                  ? "border border-white/25 bg-[#1e4064]"
                  : "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onChangeUiTheme("excell")}
                className={`cursor-pointer rounded border-0 px-2 py-1 text-[0.68rem] font-semibold sm:px-2.5 sm:text-xs ${
                  uiTheme === "excell"
                    ? isTcs
                      ? "bg-white text-[#1e4064]"
                      : "bg-[var(--color-bg-surface)] text-[var(--color-accent)] shadow-xs"
                    : isTcs
                      ? "bg-transparent text-blue-100 hover:text-white"
                      : "bg-transparent text-[var(--color-text-secondary)]"
                }`}
              >
                EXCELL UI
              </button>
              <button
                type="button"
                onClick={() => onChangeUiTheme("tcs")}
                className={`cursor-pointer rounded border-0 px-2 py-1 text-[0.68rem] font-semibold sm:px-2.5 sm:text-xs ${
                  uiTheme === "tcs"
                    ? "bg-white text-[#1e4064]"
                    : isTcs
                      ? "bg-transparent text-blue-100 hover:text-white"
                      : "bg-transparent text-[var(--color-text-secondary)]"
                }`}
              >
                TCS iON Classic
              </button>
            </div>

            {/* Scientific Calculator Toggle */}
            <button
              type="button"
              onClick={() => setCalculatorOpen((v) => !v)}
              aria-expanded={calculatorOpen}
              className={`cursor-pointer rounded px-2.5 py-1.5 text-xs font-semibold ${
                isTcs
                  ? calculatorOpen
                    ? "border border-white bg-white text-[#1e4064]"
                    : "border border-white/30 bg-white/15 text-white hover:bg-white/25"
                  : calculatorOpen
                    ? "border border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                    : "border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
              }`}
            >
              Sci Calc
            </button>

            {/* Digital Scratchpad Toggle */}
            <button
              type="button"
              onClick={() => setScratchpadOpen((v) => !v)}
              aria-expanded={scratchpadOpen}
              className={`cursor-pointer rounded px-2.5 py-1.5 text-xs font-semibold ${
                isTcs
                  ? scratchpadOpen
                    ? "border border-white bg-white text-[#1e4064]"
                    : "border border-white/30 bg-white/15 text-white hover:bg-white/25"
                  : scratchpadOpen
                    ? "border border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                    : "border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
              }`}
            >
              Scratchpad
            </button>

            {/* Fullscreen Toggle (gracefully hidden if unsupported) */}
            {fullscreenSupported && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-pressed={isFullscreen}
                aria-label={
                  isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                }
                title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1.5 text-xs font-semibold ${
                  isTcs
                    ? "border border-white/30 bg-white/10 text-white hover:bg-white/20"
                    : isFullscreen
                      ? "border border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                      : "border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {isFullscreen ? (
                    <>
                      <polyline points="6 2.5 6 6 2.5 6" />
                      <polyline points="10 13.5 10 10 13.5 10" />
                      <polyline points="10 2.5 10 6 13.5 6" />
                      <polyline points="6 13.5 6 10 2.5 10" />
                    </>
                  ) : (
                    <>
                      <polyline points="2.5 6 2.5 2.5 6 2.5" />
                      <polyline points="13.5 10 13.5 13.5 10 13.5" />
                      <polyline points="10 2.5 13.5 2.5 13.5 6" />
                      <polyline points="6 13.5 2.5 13.5 2.5 10" />
                    </>
                  )}
                </svg>
                <span className="hidden xl:inline">
                  {isFullscreen ? "Exit Full" : "Fullscreen"}
                </span>
              </button>
            )}

            {/* Desktop Keyboard Shortcuts Popover (?) */}
            <div
              ref={shortcutsContainerRef}
              className="relative hidden lg:block"
            >
              <button
                type="button"
                aria-label="Keyboard shortcuts"
                aria-expanded={shortcutsOpen}
                aria-controls="exam-shortcuts-popover"
                title="Keyboard shortcuts"
                onClick={() => setShortcutsOpen((v) => !v)}
                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-xs font-bold ${
                  isTcs
                    ? "border border-white/35 bg-white/10 text-white hover:bg-white/25"
                    : shortcutsOpen
                      ? "border border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                      : "border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                ?
              </button>

              {shortcutsOpen && (
                <div
                  id="exam-shortcuts-popover"
                  role="dialog"
                  aria-label="Desktop keyboard shortcuts"
                  className="absolute top-full right-0 z-50 mt-2 w-72 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-3.5 text-left text-xs text-[var(--color-text-primary)] shadow-[var(--shadow-tray)]"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                    <span className="font-semibold text-[var(--color-text-primary)]">
                      Keyboard Shortcuts
                    </span>
                    <button
                      type="button"
                      aria-label="Close keyboard shortcuts"
                      onClick={() => setShortcutsOpen(false)}
                      className="cursor-pointer rounded border-0 bg-transparent px-1.5 py-0.5 text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                    >
                      ✕
                    </button>
                  </div>
                  <dl className="m-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--color-text-secondary)]">
                        Options A–D
                      </dt>
                      <dd className="m-0 rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold">
                        1 – 4
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--color-text-secondary)]">
                        Save &amp; Next
                      </dt>
                      <dd className="m-0 rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold">
                        Enter
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--color-text-secondary)]">
                        Toggle Mark for Review
                      </dt>
                      <dd className="m-0 rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold">
                        M
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--color-text-secondary)]">
                        Prev / Next Question
                      </dt>
                      <dd className="m-0 rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold">
                        ← / →
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-2.5 mb-0 border-t border-[var(--color-border)] pt-2 text-[0.68rem] leading-snug text-[var(--color-text-muted)]">
                    Paused automatically while typing in NAT fields, Scratchpad,
                    or using Sci Calc.
                  </p>
                </div>
              )}
            </div>

            {/* Timer Badge */}
            <div
              aria-live="off"
              title={
                isTimeCritical
                  ? "Less than 1 minute remaining"
                  : isTimeWarning
                    ? "Less than 5 minutes remaining"
                    : undefined
              }
              className={`rounded px-2.5 py-1 font-mono text-xs font-bold sm:text-sm ${
                isTimeCritical
                  ? "bg-rose-700 text-white"
                  : isTimeWarning
                    ? "border border-amber-500 bg-amber-200 text-amber-950"
                    : isTcs
                      ? "bg-[#1e4064] text-white"
                      : "border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
              }`}
            >
              {config.mode === "exam"
                ? `Time Left: ${formatDuration(remainingSec)}`
                : `Elapsed: ${formatDuration(elapsedSec)}`}
            </div>

            {/* Top Exit Button */}
            <button
              type="button"
              onClick={() => setExitModalOpen(true)}
              className={`hidden cursor-pointer rounded px-2.5 py-1.5 text-xs font-semibold sm:inline-block ${
                isTcs
                  ? "border border-white/30 bg-transparent text-white hover:bg-white/15"
                  : "border border-[var(--color-border)] bg-transparent text-[var(--color-text-secondary)] hover:border-rose-300 hover:text-rose-600"
              }`}
            >
              Exit
            </button>
          </div>
        </div>

        {/* Subject Tabs Strip */}
        <div
          className={
            isTcs
              ? "border-t border-[#1e4064] bg-[#e2e8f0] text-[#0f172a]"
              : "border-t border-[var(--color-border)] bg-[var(--color-bg-base)]"
          }
        >
          <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8 lg:py-1 xl:px-10">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[0.7rem] font-semibold tracking-wider text-slate-500 uppercase">
                Sections:
              </span>
              {subjectsInExam.map((subj) => {
                const isActiveSubj = activeQuestion.subject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => jumpToSubject(subj)}
                    className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold lg:py-0.5 ${
                      isActiveSubj
                        ? isTcs
                          ? "border border-[#2c5b8c] bg-[#2c5b8c] text-white"
                          : "border border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : isTcs
                          ? "border border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]"
                          : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-medium text-slate-600">
              Q {currentIdx + 1} of {questions.length}
            </div>
          </div>
        </div>

        {/* Compact Mobile Sticky Progress Bar + Palette Trigger (< lg) */}
        <div
          className={`border-t lg:hidden ${
            isTcs
              ? "border-[#cbd5e1] bg-white text-[#0f172a]"
              : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
          }`}
        >
          <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200 sm:w-24"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-150 ${
                    isTcs ? "bg-[#2c5b8c]" : "bg-[var(--color-accent)]"
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="truncate text-xs font-medium text-[var(--color-text-secondary)]">
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  {totalAnswered}/{questions.length}
                </strong>{" "}
                answered
                {totalMarked > 0 ? ` · ${totalMarked} marked` : ""}
              </span>
            </div>

            <button
              id="mobile-palette-toggle"
              type="button"
              aria-expanded={mobilePaletteOpen}
              aria-controls="mobile-palette-drawer"
              onClick={() => setMobilePaletteOpen(true)}
              className={`shrink-0 cursor-pointer px-3 py-1 text-xs font-semibold ${
                isTcs
                  ? "rounded border border-[#2c5b8c] bg-[#e8f2fc] text-[#1e3a8a]"
                  : "rounded-md border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] text-[var(--color-accent)]"
              }`}
            >
              Palette ({totalAnswered}/{questions.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main CBT Workspace */}
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-[1800px] flex-1 grid-cols-1 gap-4 px-4 py-3 sm:px-6 sm:py-4 lg:min-h-0 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-4 lg:overflow-hidden lg:px-8 lg:py-3 xl:px-10"
      >
        {/* Left: Question Display + Controls */}
        <section
          aria-label="Active question"
          className="flex flex-col lg:col-span-8 lg:h-full lg:min-h-0"
        >
          {submitError && (
            <div
              role="alert"
              className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs text-rose-900"
            >
              <span>{submitError}</span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  if (submittedRef.current) return;
                  submittedRef.current = true;
                  void executeSubmit(elapsedSecRef.current);
                }}
                className="cursor-pointer rounded border border-rose-700 bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {isSubmitting ? "Retrying..." : "Retry Submit"}
              </button>
            </div>
          )}
          <div
            className={`flex flex-1 flex-col lg:min-h-0 ${
              isTcs
                ? "border border-[#cbd5e1] bg-white"
                : "rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)]"
            }`}
          >
            {/* Question Header Strip */}
            <div
              className={`flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5 lg:py-2 ${
                isTcs
                  ? "border-b border-[#cbd5e1] bg-[#f8fafc]"
                  : "border-b border-[var(--color-border)]"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold sm:text-base">
                  Question No. {currentIdx + 1}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[0.68rem] font-bold uppercase ${
                    isTcs
                      ? "bg-[#dbeafe] text-[#1e3a8a]"
                      : "bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                  }`}
                >
                  {activeQuestion.type}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[0.7rem] font-medium text-slate-700">
                  {activeQuestion.topic}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  aria-pressed={isBookmarked}
                  aria-label={
                    isBookmarked
                      ? `Remove bookmark for question ${currentIdx + 1}`
                      : `Bookmark question ${currentIdx + 1}`
                  }
                  onClick={() => onToggleBookmark(activeQuestion.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[0.7rem] font-semibold transition-colors ${
                    isTcs ? "rounded border" : "rounded-md border"
                  } ${
                    isBookmarked
                      ? isTcs
                        ? "border-[#2c5b8c] bg-[#dbeafe] text-[#1e3a8a]"
                        : "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                      : isTcs
                        ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  <motion.svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill={isBookmarked ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    animate={
                      shouldReduce
                        ? undefined
                        : { scale: isBookmarked ? [1, 1.24, 1] : 1 }
                    }
                    transition={{ duration: 0.18, ease: EXEC_EASE }}
                  >
                    <path d="M4 2.5h8a.5.5 0 0 1 .5.5v10.5l-4.5-3-4.5 3V3a.5.5 0 0 1 .5-.5z" />
                  </motion.svg>
                  <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Report issue for question ${activeQuestion.id}`}
                  title="Report Question"
                  onClick={() => setFeedbackModalOpen(true)}
                  className={`inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[0.7rem] font-semibold transition-colors ${
                    isTcs ? "rounded border" : "rounded-md border"
                  } ${
                    isTcs
                      ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 2v12" />
                    <path d="M3 3h8l-1.5 3L11 9H3" />
                  </svg>
                  <span className="hidden sm:inline">Report</span>
                </button>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                  +{activeQuestion.marks}
                </span>
                <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-800">
                  {activeQuestion.negativeMarks > 0
                    ? `-${activeQuestion.negativeMarks}`
                    : "No Neg."}
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono font-semibold ${
                    isTcs
                      ? "border border-slate-300 bg-white text-slate-800"
                      : "border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  Q Time: {formatDuration(currentQTimeSec)}
                </span>
              </div>
            </div>

            {/* Question Body */}
            <div className="flex-1 p-4 sm:p-5 lg:min-h-0 lg:overflow-y-auto lg:p-4">
              <MathText
                text={activeQuestion.prompt}
                className="mb-3.5 text-[0.98rem] font-medium text-inherit sm:text-[1.02rem] lg:mb-3"
              />

              <QuestionDiagram
                key={activeQuestion.id}
                imageUrl={activeQuestion.imageUrl}
                imageAlt={activeQuestion.imageAlt}
                fallbackLabel={`Diagram for Question ${currentIdx + 1}`}
                theme={uiTheme}
                className="mb-3.5 lg:mb-3"
              />

              {/* MCQ Input */}
              {activeQuestion.type === "MCQ" && (
                <fieldset className="m-0 border-0 p-0">
                  <legend className="sr-only">
                    Select one option for Question {currentIdx + 1}
                  </legend>
                  <div className="space-y-2">
                    {activeQuestion.options.map((optText, idx) => {
                      const optId = OPTION_IDS[idx];
                      const selected = currentAnswer === optId;
                      return (
                        <label
                          key={optId}
                          className={`flex cursor-pointer items-start gap-2.5 border p-3 text-sm leading-snug transition-colors duration-[120ms] lg:px-3.5 lg:py-2.5 ${
                            isTcs ? "rounded" : "rounded-lg"
                          } ${
                            selected
                              ? isTcs
                                ? "border-[#2c5b8c] bg-[#e8f2fc] font-medium"
                                : "border-[var(--color-accent)] bg-[var(--color-accent-light)]/75 font-medium"
                              : isTcs
                                ? "border-[#cbd5e1] bg-white hover:bg-[#f8fafc]"
                                : "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:border-[var(--color-accent)]/50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${activeQuestion.id}`}
                            checked={selected}
                            onChange={() => handleSelectMcqOption(optId)}
                            onKeyDown={(e) => {
                              if (
                                e.key === "ArrowLeft" ||
                                e.key === "ArrowRight"
                              ) {
                                e.preventDefault();
                              }
                            }}
                            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#2c5b8c]"
                          />
                          <span className="font-bold">{optId}.</span>
                          <MathText
                            text={optText}
                            inline
                            className="min-w-0 flex-1 leading-snug"
                          />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* MSQ Input */}
              {activeQuestion.type === "MSQ" && (
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-2 text-xs font-semibold text-slate-500">
                    Select ALL applicable options:
                  </legend>
                  <div className="space-y-2">
                    {activeQuestion.options.map((optText, idx) => {
                      const optId = OPTION_IDS[idx];
                      const selected =
                        Array.isArray(currentAnswer) &&
                        currentAnswer.includes(optId);
                      return (
                        <label
                          key={optId}
                          className={`flex cursor-pointer items-start gap-2.5 border p-3 text-sm leading-snug transition-colors duration-[120ms] lg:px-3.5 lg:py-2.5 ${
                            isTcs ? "rounded" : "rounded-lg"
                          } ${
                            selected
                              ? isTcs
                                ? "border-[#2c5b8c] bg-[#e8f2fc] font-medium"
                                : "border-[var(--color-accent)] bg-[var(--color-accent-light)]/75 font-medium"
                              : isTcs
                                ? "border-[#cbd5e1] bg-white hover:bg-[#f8fafc]"
                                : "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:border-[var(--color-accent)]/50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => handleToggleMsqOption(optId)}
                            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#2c5b8c]"
                          />
                          <span className="font-bold">{optId}.</span>
                          <MathText
                            text={optText}
                            inline
                            className="min-w-0 flex-1 leading-snug"
                          />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* NAT Input + Virtual Keypad */}
              {activeQuestion.type === "NAT" && (
                <div className="max-w-sm">
                  <label
                    htmlFor={`nat-input-${activeQuestion.id}`}
                    className="mb-1 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
                  >
                    Enter Numerical Answer
                  </label>
                  <input
                    id={`nat-input-${activeQuestion.id}`}
                    type="text"
                    inputMode="decimal"
                    value={currentNatDraft}
                    onChange={(e) => handleNatInputChange(e.target.value)}
                    placeholder="Type number (e.g. 6 or 53.625)"
                    className={`w-full border px-3 py-2 font-mono text-base font-semibold focus:outline-none ${
                      isTcs
                        ? "rounded border-[#64748b] bg-white focus:border-[#2c5b8c]"
                        : "rounded-lg border-[var(--color-border)] bg-[var(--color-bg-base)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)]"
                    }`}
                  />
                  {isNatDraftIncomplete && (
                    <p className="mt-1 mb-0 text-xs text-amber-700">
                      Enter a complete finite number (e.g. 6 or 0.25) to record
                      this response.
                    </p>
                  )}

                  {/* CBT On-screen Numeric Keypad */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    {NAT_KEYPAD_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleNatKeypadPress(key)}
                        className="cursor-pointer rounded border border-slate-300 bg-white py-1.5 font-mono text-sm font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        {key}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleNatKeypadPress("BACKSPACE")}
                      className="col-span-2 cursor-pointer rounded border border-slate-300 bg-slate-200 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-300"
                    >
                      ⌫ Backspace
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNatKeypadPress("CLEAR")}
                      className="cursor-pointer rounded border border-rose-200 bg-rose-50 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Practice Mode Progressive 3-Step Reveal: Hint -> Formula -> Solution */}
              {config.mode === "practice" && (
                <div className="mt-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-reveal-step-btn="true"
                      onClick={() =>
                        handleSetRevealStep(currentRevealStep >= 1 ? 0 : 1)
                      }
                      className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isTcs
                          ? "rounded border border-[#cbd5e1] bg-[#f8fafc] text-[#1e3a8a] hover:bg-[#e2e8f0]"
                          : currentRevealStep >= 1
                            ? "rounded-lg border border-amber-300 bg-amber-50 text-amber-900"
                            : "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-accent)]"
                      }`}
                    >
                      <span>
                        {currentRevealStep >= 1
                          ? "Hide Study Cues"
                          : "Step 1: Show Hint"}
                      </span>
                    </button>

                    {currentRevealStep === 1 && (
                      <button
                        type="button"
                        onClick={() => handleSetRevealStep(2)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isTcs
                            ? "rounded border border-[#0284c7] bg-[#e0f2fe] text-[#0369a1]"
                            : "rounded-lg border border-[var(--color-accent)]/50 bg-[var(--color-accent-light)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                        }`}
                      >
                        Step 2: Reveal Key Formula →
                      </button>
                    )}

                    {currentRevealStep === 2 && canRevealInline && (
                      <button
                        type="button"
                        onClick={() => handleSetRevealStep(3)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isTcs
                            ? "rounded border border-[#198754] bg-[#dcfce7] text-[#166534]"
                            : "rounded-lg border border-emerald-400 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                        }`}
                      >
                        Step 3: Full Solution →
                      </button>
                    )}
                  </div>

                  {currentRevealStep >= 1 && (
                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                        isTcs
                          ? "border-[#bfdbfe] bg-[#eff6ff] text-[#1e3a8a]"
                          : "border-amber-200 bg-amber-50/75 text-amber-950"
                      }`}
                    >
                      <span className="mr-1.5 font-bold uppercase">
                        Step 1 · Conceptual Hint:
                      </span>
                      <MathText
                        text={getQuestionHint(activeQuestion)}
                        inline
                        className="leading-relaxed"
                      />
                    </div>
                  )}

                  {currentRevealStep >= 2 && (
                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                        isTcs
                          ? "border-[#93c5fd] bg-white text-[#0f172a]"
                          : "border-[var(--color-accent)]/35 bg-[var(--color-accent-light)]/40 text-[var(--color-text-primary)]"
                      }`}
                    >
                      <div className="mb-1 text-[0.68rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
                        Step 2 · Key Formula
                      </div>
                      <MathText text={getQuestionFormulaCue(activeQuestion)} />
                    </div>
                  )}
                </div>
              )}

              {/* Practice Mode Step 3: Full Answer & Explanation */}
              {isAnswerRevealed && livePreviewScore && (
                <div
                  className={`mt-3 rounded-lg border p-3.5 ${
                    !livePreviewScore.isAttempted
                      ? "border-slate-300 bg-slate-50"
                      : livePreviewScore.isCorrect
                        ? "border-emerald-300 bg-emerald-50"
                        : "border-rose-300 bg-rose-50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold uppercase ${
                        !livePreviewScore.isAttempted
                          ? "text-slate-700"
                          : livePreviewScore.isCorrect
                            ? "text-emerald-800"
                            : "text-rose-800"
                      }`}
                    >
                      {!livePreviewScore.isAttempted
                        ? "Step 3 · Full Solution (No response selected)"
                        : livePreviewScore.isCorrect
                          ? "✓ Step 3 · Correct Response"
                          : "✕ Step 3 · Incorrect Response"}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      Correct Answer:{" "}
                      <span className="font-bold">
                        <MathText
                          text={formatCorrectAnswerDisplay(activeQuestion)}
                          inline
                        />
                      </span>
                    </span>
                  </div>
                  {activeQuestion.explanation && (
                    <MathText
                      text={activeQuestion.explanation}
                      className="mt-2 text-sm text-slate-800"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div
            className={`mt-2.5 flex shrink-0 flex-col gap-2 p-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:px-2.5 lg:py-2 xl:px-3 ${
              isTcs
                ? "border border-[#cbd5e1] bg-[#f8fafc]"
                : "rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)]"
            }`}
          >
            {/* Left action group */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={handlePrevQuestion}
                className={`cursor-pointer px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 lg:px-2 lg:text-[0.72rem] xl:px-2.5 xl:text-xs ${
                  isTcs
                    ? "rounded border border-[#94a3b8] bg-white text-[#334155] hover:bg-slate-100"
                    : "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                Previous
              </button>

              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.1 }}
                onClick={handleMarkForReviewAndNext}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap lg:px-2 lg:text-[0.72rem] xl:px-2.5 xl:text-xs ${
                  isTcs
                    ? "rounded border border-[#6a1b9a] bg-white text-[#6a1b9a] hover:bg-purple-50"
                    : "rounded-lg border border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100"
                }`}
              >
                <motion.svg
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill={
                    statusMap[activeQuestion.id] === "marked_review" ||
                    statusMap[activeQuestion.id] === "answered_marked"
                      ? "currentColor"
                      : "none"
                  }
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  animate={
                    shouldReduce
                      ? undefined
                      : {
                          scale:
                            statusMap[activeQuestion.id] === "marked_review" ||
                            statusMap[activeQuestion.id] === "answered_marked"
                              ? [1, 1.22, 1]
                              : 1,
                        }
                  }
                  transition={{ duration: 0.16, ease: EXEC_EASE }}
                >
                  <circle cx="8" cy="8" r="5.5" />
                  <circle cx="8" cy="8" r="1.5" fill="currentColor" />
                </motion.svg>
                <span>Mark for Review &amp; Next</span>
              </motion.button>

              <button
                type="button"
                onClick={handleClearResponse}
                className={`cursor-pointer px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap lg:px-2 lg:text-[0.72rem] xl:px-2.5 xl:text-xs ${
                  isTcs
                    ? "rounded border border-[#94a3b8] bg-white text-[#334155] hover:bg-slate-100"
                    : "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                Clear Response
              </button>

              {canRevealInline ? (
                <button
                  type="button"
                  onClick={handleAdvanceRevealStep}
                  className={`cursor-pointer px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap lg:px-2 lg:text-[0.72rem] xl:px-2.5 xl:text-xs ${
                    isTcs
                      ? "rounded border border-[#0284c7] bg-[#e0f2fe] text-[#0369a1] hover:bg-[#bae6fd]"
                      : "rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                  }`}
                >
                  {currentRevealStep === 0
                    ? "Step 1: Hint"
                    : currentRevealStep === 1
                      ? "Step 2: Formula"
                      : currentRevealStep === 2
                        ? "Step 3: Solution"
                        : "Hide Solution"}
                </button>
              ) : (
                config.mode === "practice" && (
                  <span
                    className={`rounded px-2 py-1 text-[0.7rem] font-medium whitespace-nowrap ${
                      isTcs
                        ? "border border-[#cbd5e1] bg-white text-[#475569]"
                        : "border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-muted)]"
                    }`}
                  >
                    Keys unlock on Submit
                  </span>
                )
              )}
            </div>

            {/* Right action group */}
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={handleSaveAndNext}
                className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-white lg:px-3 lg:text-[0.72rem] xl:px-3.5 xl:text-xs ${
                  isTcs
                    ? "rounded bg-[#2c5b8c] hover:bg-[#1e4064]"
                    : "rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)]"
                }`}
              >
                {currentIdx === questions.length - 1
                  ? "Save Response"
                  : "Save & Next"}
              </button>

              <button
                type="button"
                onClick={() => setExitModalOpen(true)}
                className={`cursor-pointer px-2.5 py-1.5 text-xs font-semibold sm:hidden ${
                  isTcs
                    ? "rounded border border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
                    : "rounded-lg border border-[var(--color-border)] bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                }`}
              >
                Exit
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setSubmitModalOpen(true)}
                className={`cursor-pointer border-0 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-50 lg:px-3 lg:text-[0.72rem] xl:px-3.5 xl:text-xs ${
                  isTcs
                    ? "rounded bg-[#198754] hover:bg-[#157347]"
                    : "rounded-lg bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </section>

        {/* Right: Question Palette + Sidebar AdSlot cleanly below */}
        <aside className="flex flex-col lg:col-span-4 lg:h-full lg:min-h-0 lg:overflow-y-auto">
          <div className="hidden lg:block">{paletteContent}</div>
          {/* Ad slot positioned cleanly beneath Question Palette (never overlapping buttons) */}
          <AdSlot
            variant="sidebar"
            slotId="practice-exam-palette-sidebar"
            theme={uiTheme}
            className="mt-3"
          />
        </aside>
      </main>

      {/* GPU-Accelerated Mobile Slide-Over Question Palette Drawer (< lg) */}
      <AnimatePresence>
        {mobilePaletteOpen && (
          <motion.div
            id="mobile-palette-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Question palette drawer"
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.18, ease: EXEC_EASE }
            }
            className="fixed inset-0 z-[70] lg:hidden"
          >
            <div
              onClick={() => setMobilePaletteOpen(false)}
              className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            />

            <motion.div
              initial={shouldReduce ? { x: 0 } : { x: "100%" }}
              animate={{ x: 0 }}
              exit={shouldReduce ? { x: 0 } : { x: "100%" }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.2, ease: EXEC_EASE }
              }
              className={`absolute top-0 right-0 flex h-dvh w-[min(88vw,360px)] max-w-full flex-col overflow-y-auto shadow-2xl ${
                isTcs
                  ? "border-l border-[#94a3b8] bg-[#f1f5f9]"
                  : "border-l border-[var(--color-border)] bg-[var(--color-bg-base)]"
              }`}
            >
              <div
                className={`flex items-center justify-between px-4 py-3 ${
                  isTcs
                    ? "border-b border-[#1e4064] bg-[#2c5b8c] text-white"
                    : "border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
                }`}
              >
                <div>
                  <p className="m-0 text-sm font-bold">Exam Question Palette</p>
                  <p
                    className={`m-0 text-[0.7rem] ${
                      isTcs ? "text-blue-100" : "text-[var(--color-text-muted)]"
                    }`}
                  >
                    Tap any question to jump directly
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close question palette"
                  onClick={() => setMobilePaletteOpen(false)}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold ${
                    isTcs
                      ? "border border-white/30 bg-white/15 text-white hover:bg-white/25"
                      : "border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
                  }`}
                >
                  ✕ Close
                </button>
              </div>

              <div className="p-3">{paletteContent}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scientific Calculator Popup */}
      <ScientificCalculator
        isOpen={calculatorOpen}
        onClose={() => setCalculatorOpen(false)}
        closeOnEscape={false}
        theme={uiTheme}
        canInsertNat={activeQuestion.type === "NAT"}
        onInsertValue={(val) => {
          handleNatInputChange(val);
        }}
      />

      {/* Digital Scratchpad Panel */}
      <ExamScratchpad
        isOpen={scratchpadOpen}
        notes={scratchpadNotes}
        theme={uiTheme}
        onChangeNotes={setScratchpadNotes}
        onClear={() => setScratchpadNotes("")}
        onClose={() => setScratchpadOpen(false)}
      />

      {/* Exit Confirmation Modal */}
      {exitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-2xl">
            <h2
              id="exit-modal-title"
              className="mt-0 mb-2 text-lg font-bold text-slate-900"
            >
              Exit Test Session?
            </h2>
            <p className="mt-0 mb-4 text-sm leading-relaxed text-slate-600">
              If you exit now, your in-progress answers will be discarded and
              will not be saved to attempt history. Click Submit if you want to
              score and analyze your work instead.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Resume Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitModalOpen(false);
                  clearInProgressExamDraft();
                  onExit();
                }}
                className="cursor-pointer rounded-lg border-0 bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Exit to Setup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Summary Modal */}
      {submitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-2xl">
            <h2
              id="submit-modal-title"
              className="mt-0 mb-2 text-lg font-bold text-slate-900"
            >
              Confirm Final Submission
            </h2>
            <p className="mt-0 mb-4 text-sm text-slate-600">
              Review your question status summary before submitting your
              attempt:
            </p>

            <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <div className="text-slate-500">Total Questions</div>
                <div className="mt-0.5 text-base font-bold text-slate-900">
                  {questions.length}
                </div>
              </div>
              <div>
                <div className="text-emerald-700">Answered</div>
                <div className="mt-0.5 text-base font-bold text-emerald-700">
                  {statusCounts.answered}
                </div>
              </div>
              <div>
                <div className="text-rose-700">Not Answered</div>
                <div className="mt-0.5 text-base font-bold text-rose-700">
                  {statusCounts.not_answered}
                </div>
              </div>
              <div>
                <div className="text-slate-600">Not Visited</div>
                <div className="mt-0.5 text-base font-bold text-slate-800">
                  {statusCounts.not_visited}
                </div>
              </div>
              <div>
                <div className="text-violet-700">Marked Only</div>
                <div className="mt-0.5 text-base font-bold text-violet-700">
                  {statusCounts.marked_review}
                </div>
              </div>
              <div>
                <div className="text-violet-700">Ans &amp; Marked</div>
                <div className="mt-0.5 text-base font-bold text-violet-700">
                  {statusCounts.answered_marked}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Return to Test
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSubmit}
                className="cursor-pointer rounded-lg border-0 bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Confirm & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Question Modal */}
      <FeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        initialType="question-issue"
        initialQuestionId={activeQuestion.id}
        initialSubject={`${activeQuestion.subject} — ${activeQuestion.topic}`}
        sourceContext={`Practice Simulator (${config.mode} mode)`}
      />
    </div>
  );
}
