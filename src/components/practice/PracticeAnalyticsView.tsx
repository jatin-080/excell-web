"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import { type CSSProperties, useMemo, useState, useSyncExternalStore } from "react";
import AdSlot from "@/components/AdSlot";
import EmptyStateCard from "@/components/EmptyStateCard";
import FeedbackModal from "@/components/FeedbackModal";
import MathText from "@/components/MathText";
import {
  EXEC_EASE,
  EXEC_SPRING,
} from "@/components/MotionPrimitives";
import QuestionDiagram from "@/components/practice/QuestionDiagram";
import SendToFlashcardButton from "@/components/SendToFlashcardButton";
import {
  EMPTY_MISTAKE_CAUSES,
  MISTAKE_CAUSE_OPTIONS,
  aggregateMistakeCauses,
  readMistakeCauses,
  setQuestionMistakeCause,
  subscribeMistakeCauses,
  type MistakeCauseMap,
  type MistakeRootCause,
} from "@/lib/practiceStorage";
import {
  getQuestionFormulaCue,
  getQuestionHint,
} from "@/lib/questionHints";
import { exportResultCardPng } from "@/lib/resultCardCanvas";
import { SITE_URL } from "@/lib/siteConfig";
import {
  computeQuizAnalytics,
  formatCorrectAnswerDisplay,
  formatDuration,
  formatUserAnswerDisplay,
  isDetailUngraded,
} from "@/services/quizService";
import {
  OPTION_IDS,
  type PerformanceBand,
  type QuestionAttemptDetail,
  type QuizAttemptRecord,
  type QuizQuestion,
} from "@/types/quiz";

export interface PracticeAnalyticsViewProps {
  record: QuizAttemptRecord;
  questions: QuizQuestion[];
  attemptHistory: QuizAttemptRecord[];
  bookmarkedIds: string[];
  isPastAttemptReview?: boolean;
  onToggleBookmark: (questionId: string) => void;
  onStartNewTest: () => void;
  onRetakeIncorrectOnly: (incorrectQuestionIds: string[]) => void;
  onSelectPastAttempt: (attempt: QuizAttemptRecord) => void;
}

type ReviewFilter =
  | "all"
  | "incorrect"
  | "unattempted"
  | "marked"
  | "correct"
  | "ungraded";

type OutcomeSegmentKey = "correct" | "incorrect" | "unattempted";

function getBandClasses(band: PerformanceBand): string {
  switch (band) {
    case "Strong":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Moderate":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "Needs Revision":
    default:
      return "border-rose-200 bg-rose-50 text-rose-800";
  }
}

function getBarColorHex(band: PerformanceBand): string {
  switch (band) {
    case "Strong":
      return "#16a34a";
    case "Moderate":
      return "#d97706";
    case "Needs Revision":
    default:
      return "#e11d48";
  }
}

async function copyScorecardText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}

export default function PracticeAnalyticsView({
  record,
  questions,
  attemptHistory,
  bookmarkedIds,
  isPastAttemptReview = false,
  onToggleBookmark,
  onStartNewTest,
  onRetakeIncorrectOnly,
  onSelectPastAttempt,
}: PracticeAnalyticsViewProps) {
  const shouldReduce = useReducedMotion();
  const [activeOutcome, setActiveOutcome] = useState<OutcomeSegmentKey | null>(
    null
  );
  const [breakdownView, setBreakdownView] = useState<"subject" | "topic">(
    "subject"
  );
  const [trendMetric, setTrendMetric] = useState<"both" | "score" | "accuracy">(
    "both"
  );
  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(record.id);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [downloadedPng, setDownloadedPng] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [analyticsExpanded, setAnalyticsExpanded] = useState<boolean>(false);
  const [expandAllSolutions, setExpandAllSolutions] = useState<boolean>(false);
  const [reportedQuestion, setReportedQuestion] = useState<{
    id: string;
    subject: string;
    topic: string;
  } | null>(null);

  const mistakeCauses = useSyncExternalStore<MistakeCauseMap>(
    subscribeMistakeCauses,
    readMistakeCauses,
    () => EMPTY_MISTAKE_CAUSES
  );

  const analytics = useMemo(
    () => computeQuizAnalytics(record, questions),
    [record, questions]
  );

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const incorrectQuestionIds = useMemo(
    () =>
      record.details
        .filter((d) => d.isAttempted && !d.isCorrect && !isDetailUngraded(d))
        .map((d) => d.questionId),
    [record.details]
  );

  const missedQuestionIds = useMemo(
    () =>
      record.details
        .filter((d) => !d.isCorrect && !isDetailUngraded(d))
        .map((d) => d.questionId),
    [record.details]
  );

  const trapThresholdSec = Math.max(
    45,
    Math.round(analytics.avgTimePerQuestionSec * 1.25)
  );
  const fastWinThresholdSec = Math.max(
    15,
    Math.min(40, Math.round(analytics.avgTimePerQuestionSec * 0.85))
  );

  const diagnosticTiming = useMemo(() => {
    const timeTrapIds = new Set<string>();
    const fastWinIds = new Set<string>();
    for (const d of record.details) {
      if (
        !d.isCorrect &&
        !isDetailUngraded(d) &&
        d.timeSpentSec >= trapThresholdSec
      ) {
        timeTrapIds.add(d.questionId);
      } else if (
        d.isAttempted &&
        d.isCorrect &&
        d.timeSpentSec > 0 &&
        d.timeSpentSec <= fastWinThresholdSec
      ) {
        fastWinIds.add(d.questionId);
      }
    }
    return { timeTrapIds, fastWinIds };
  }, [record.details, trapThresholdSec, fastWinThresholdSec]);

  const attemptCauseSummary = useMemo(
    () => aggregateMistakeCauses(mistakeCauses, missedQuestionIds),
    [mistakeCauses, missedQuestionIds]
  );
  const totalTaggedInAttempt = attemptCauseSummary.reduce(
    (sum, item) => sum + item.count,
    0
  );

  // Donut Geometry
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const totalQ = Math.max(1, analytics.totalQuestions);

  const donutSegments = useMemo(() => {
    const raw: Array<{
      key: OutcomeSegmentKey;
      label: string;
      count: number;
      pct: number;
      color: string;
      dotClass: string;
    }> = [
      {
        key: "correct",
        label: "Correct",
        count: analytics.correctCount,
        pct: Math.round((analytics.correctCount / totalQ) * 100),
        color: "#16a34a",
        dotClass: "bg-emerald-600",
      },
      {
        key: "incorrect",
        label: "Incorrect",
        count: analytics.incorrectCount,
        pct: Math.round((analytics.incorrectCount / totalQ) * 100),
        color: "#e11d48",
        dotClass: "bg-rose-600",
      },
      {
        key: "unattempted",
        label: "Unattempted",
        count: analytics.unattemptedCount,
        pct: Math.round((analytics.unattemptedCount / totalQ) * 100),
        color: "#94a3b8",
        dotClass: "bg-slate-400",
      },
    ];

    let offsetAccumulator = 0;
    return raw.map((seg) => {
      const fraction = seg.count / totalQ;
      const dashLength = fraction * donutCircumference;
      const dashOffset = -offsetAccumulator;
      offsetAccumulator += dashLength;
      return {
        ...seg,
        dashLength,
        dashOffset,
      };
    });
  }, [
    analytics.correctCount,
    analytics.incorrectCount,
    analytics.unattemptedCount,
    donutCircumference,
    totalQ,
  ]);

  const activeDonutSegment = activeOutcome
    ? donutSegments.find((s) => s.key === activeOutcome) ?? null
    : null;


  // Pacing breakdown metrics
  const pacingTotalSec = Math.max(
    1,
    analytics.timeOnCorrectSec +
      analytics.timeOnIncorrectSec +
      analytics.timeOnUnattemptedSec
  );
  const pacingBuckets = [
    {
      key: "correct",
      label: "On Correct",
      seconds: analytics.timeOnCorrectSec,
      count: analytics.correctCount,
      pct: Math.round((analytics.timeOnCorrectSec / pacingTotalSec) * 100),
      colorHex: "#16a34a",
      textClass: "text-emerald-700",
      bgClass: "bg-emerald-50 border-emerald-200",
    },
    {
      key: "incorrect",
      label: "On Incorrect",
      seconds: analytics.timeOnIncorrectSec,
      count: analytics.incorrectCount,
      pct: Math.round((analytics.timeOnIncorrectSec / pacingTotalSec) * 100),
      colorHex: "#e11d48",
      textClass: "text-rose-700",
      bgClass: "bg-rose-50 border-rose-200",
    },
    {
      key: "unattempted",
      label: "On Unattempted",
      seconds: analytics.timeOnUnattemptedSec,
      count: analytics.unattemptedCount,
      pct: Math.round((analytics.timeOnUnattemptedSec / pacingTotalSec) * 100),
      colorHex: "#64748b",
      textClass: "text-slate-700",
      bgClass: "bg-slate-50 border-slate-200",
    },
  ];
  const wastedSeconds =
    analytics.timeOnIncorrectSec + analytics.timeOnUnattemptedSec;
  const wastedPct = Math.round((wastedSeconds / pacingTotalSec) * 100);

  // Subject & Topic strong/weak summary
  const activeBreakdownItems =
    breakdownView === "subject"
      ? analytics.subjectBreakdown.map((item) => ({
          key: `subj-${item.subject}`,
          title: item.subject,
          subtitle: null as string | null,
          ...item,
        }))
      : analytics.topicBreakdown.map((item) => ({
          key: `topic-${item.subject}-${item.topic}`,
          title: item.topic,
          subtitle: item.subject,
          ...item,
        }));
  const strongAreas = analytics.topicBreakdown.filter((t) => t.band === "Strong");
  const revisionAreas = analytics.topicBreakdown.filter(
    (t) => t.band === "Needs Revision"
  );

  // Chronological Trend (oldest -> newest, max 10)
  const chronologicalHistory = useMemo(() => {
    const slice = [...attemptHistory].slice(0, 10).reverse();
    if (slice.length === 0) return [record];
    return slice;
  }, [attemptHistory, record]);

  const chartWidth = 560;
  const chartHeight = 190;
  const padX = 42;
  const padTop = 18;
  const padBottom = 34;
  const plotW = chartWidth - padX * 2;
  const plotH = chartHeight - padTop - padBottom;

  const trendPoints = useMemo(() => {
    const n = chronologicalHistory.length;
    return chronologicalHistory.map((item, idx) => {
      const x = n === 1 ? padX + plotW / 2 : padX + (idx / (n - 1)) * plotW;
      const scorePct =
        item.maxScore > 0
          ? Math.min(100, Math.max(0, (item.score / item.maxScore) * 100))
          : 0;
      const accPct = Math.min(100, Math.max(0, item.accuracy));
      const yScore = padTop + (1 - scorePct / 100) * plotH;
      const yAcc = padTop + (1 - accPct / 100) * plotH;
      return {
        attempt: item,
        idx,
        x,
        yScore,
        yAcc,
        scorePct: Math.round(scorePct * 10) / 10,
        accPct: Math.round(accPct * 10) / 10,
      };
    });
  }, [chronologicalHistory, plotH, plotW]);

  const scorePolyline = trendPoints
    .map((p) => `${p.x.toFixed(1)},${p.yScore.toFixed(1)}`)
    .join(" ");
  const accPolyline = trendPoints
    .map((p) => `${p.x.toFixed(1)},${p.yAcc.toFixed(1)}`)
    .join(" ");

  const highlightedPoint =
    trendPoints.find((p) => p.attempt.id === selectedAttemptId) ??
    trendPoints[trendPoints.length - 1];

  // Filtered Question Review
  const filteredDetails = useMemo(() => {
    return record.details
      .map((detail, idx) => ({ detail, index: idx }))
      .filter(({ detail }) => {
        switch (reviewFilter) {
          case "correct":
            return detail.isAttempted && detail.isCorrect;
          case "incorrect":
            return (
              detail.isAttempted &&
              !detail.isCorrect &&
              !isDetailUngraded(detail)
            );
          case "unattempted":
            return !detail.isAttempted;
          case "marked":
            return Boolean(detail.isMarkedForReview);
          case "ungraded":
            return detail.isAttempted && isDetailUngraded(detail);
          case "all":
          default:
            return true;
        }
      });
  }, [record.details, reviewFilter]);

  const filterPills: Array<{ key: ReviewFilter; label: string; count: number }> =
    [
      { key: "all", label: "All", count: analytics.totalQuestions },
      { key: "incorrect", label: "Incorrect", count: analytics.incorrectCount },
      {
        key: "unattempted",
        label: "Skipped",
        count: analytics.unattemptedCount,
      },
      {
        key: "marked",
        label: "Flagged",
        count: analytics.markedForReviewCount,
      },
      { key: "correct", label: "Correct", count: analytics.correctCount },
      ...(analytics.ungradedCount > 0
        ? [
            {
              key: "ungraded" as const,
              label: "Ungraded",
              count: analytics.ungradedCount,
            },
          ]
        : []),
    ];

  async function handleCopyResultSummary() {
    const title =
      record.config.title ||
      `${record.config.examType} — ${record.config.level}`;
    const modeLabel = record.config.mode === "exam" ? "Exam" : "Practice";
    const attemptedTotal = analytics.correctCount + analytics.incorrectCount;
    const subjectLines =
      analytics.subjectBreakdown.length > 0
        ? analytics.subjectBreakdown.map(
            (s) =>
              `- ${s.subject}: ${s.score}/${s.maxScore} marks (${s.accuracyPct}% acc, ${s.correctCount}/${s.totalQuestions} correct)`
          )
        : ["- No subject breakdown available"];

    const summaryText = [
      "EXCELL — Performance Scorecard",
      `Test: ${title} (${modeLabel} Mode)`,
      `Score: ${analytics.score}/${analytics.maxScore} (${analytics.percentage}%)`,
      `Accuracy: ${analytics.accuracy}% (${analytics.correctCount}/${attemptedTotal} attempted)`,
      `Time Spent: ${formatDuration(analytics.totalTimeSec)}`,
      "",
      "Subject Breakdown:",
      ...subjectLines,
      "",
      `Practice & Review: ${SITE_URL}/practice`,
    ].join("\n");

    const ok = await copyScorecardText(summaryText);
    if (ok) {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    }
  }

  async function handleDownloadResultCardPng() {
    if (isExportingPng) return;
    setIsExportingPng(true);
    try {
      await exportResultCardPng(record, analytics);
      setDownloadedPng(true);
      window.setTimeout(() => setDownloadedPng(false), 2200);
    } finally {
      setIsExportingPng(false);
    }
  }

  const gradedAttemptedCount = analytics.correctCount + analytics.incorrectCount;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header & Top Action Bar */}
      <div className="mb-5 flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--color-accent)]">
              {record.config.mode === "exam"
                ? "Exam Review"
                : "Practice Review"}
            </span>
            {isPastAttemptReview && (
              <>
                <span aria-hidden="true" className="text-[var(--color-text-muted)]">
                  ·
                </span>
                <span className="text-[var(--color-text-secondary)]">
                  Saved Attempt
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-[var(--color-text-muted)]">
              ·
            </span>
            <span className="text-[var(--color-text-muted)]">
              {new Date(record.timestamp).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            {record.config.title ||
              `${record.config.examType} — ${record.config.level}`}
          </h1>
        </div>

        <div className="flex flex-col items-start gap-2 lg:items-end print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={incorrectQuestionIds.length === 0}
              onClick={() => onRetakeIncorrectOnly(incorrectQuestionIds)}
              className="cursor-pointer rounded-lg border border-[var(--color-accent)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)] disabled:cursor-not-allowed disabled:border-[var(--color-border)] disabled:text-[var(--color-text-muted)] disabled:hover:bg-white sm:text-sm"
            >
              {incorrectQuestionIds.length > 0
                ? `Retry Incorrect (${incorrectQuestionIds.length})`
                : "0 Incorrect to Retry"}
            </button>

            <button
              type="button"
              onClick={onStartNewTest}
              className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)] sm:text-sm"
            >
              Back to Practice
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              id="analytics-copy-summary-btn"
              onClick={handleCopyResultSummary}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[0.72rem] font-medium transition-colors ${
                copiedSummary
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {copiedSummary ? (
                  <motion.span
                    key="copied-icon"
                    initial={
                      shouldReduce ? { opacity: 1 } : { scale: 0.6, opacity: 0 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                    className="inline-flex items-center gap-1"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="3 8.5 6.5 12 13 4.5" />
                    </svg>
                    <span>Copied</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy-icon"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                    className="inline-flex items-center gap-1"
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
                      <rect x="5" y="5" width="9" height="9" rx="1.5" />
                      <path d="M11 3.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6.5A1.5 1.5 0 0 0 3 11h.5" />
                    </svg>
                    <span>Copy Summary</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              id="analytics-download-png-btn"
              disabled={isExportingPng}
              onClick={() => {
                void handleDownloadResultCardPng();
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[0.72rem] font-medium transition-colors ${
                downloadedPng
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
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
                <path d="M8 2.5v7.5" />
                <polyline points="5 7.5 8 10.5 11 7.5" />
                <path d="M2.5 12v1.5h11V12" />
              </svg>
              <span>
                {isExportingPng
                  ? "Rendering..."
                  : downloadedPng
                  ? "Saved PNG ✓"
                  : "Result PNG"}
              </span>
            </button>

            <button
              type="button"
              id="analytics-print-report-btn"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-[0.72rem] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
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
                <polyline points="4 6 4 2 12 2 12 6" />
                <path d="M4 12H2.5A1.5 1.5 0 0 1 1 10.5v-3A1.5 1.5 0 0 1 2.5 6h11A1.5 1.5 0 0 1 15 7.5v3a1.5 1.5 0 0 1-1.5 1.5H12" />
                <rect x="4" y="9.5" width="8" height="4.5" />
              </svg>
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Scannable Performance Summary Strip */}
      <section
        aria-label="Performance summary"
        className={`mb-5 grid divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)] sm:divide-x sm:divide-y-0 print:break-inside-avoid ${
          analytics.ungradedCount > 0
            ? "grid-cols-2 sm:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-3"
        }`}
      >
        <div className="px-4 py-3.5 sm:px-5">
          <div className="text-xs font-medium text-[var(--color-text-muted)]">
            Score
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-bold tabular-nums text-[var(--color-text-primary)] sm:text-2xl">
              {analytics.score}{" "}
              <span className="text-sm font-medium text-[var(--color-text-muted)]">
                / {analytics.maxScore}
              </span>
            </span>
            <span className="text-xs font-semibold text-[var(--color-accent)]">
              {analytics.percentage}%
            </span>
          </div>
          {analytics.negativeMarksLost > 0 && (
            <div className="mt-0.5 text-[0.7rem] text-[var(--color-text-muted)]">
              +{analytics.marksGained} gained · -{analytics.negativeMarksLost}{" "}
              penalty
            </div>
          )}
        </div>

        <div className="px-4 py-3.5 sm:px-5">
          <div className="text-xs font-medium text-[var(--color-text-muted)]">
            Accuracy
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-bold tabular-nums text-emerald-700 sm:text-2xl">
              {analytics.accuracy}%
            </span>
            <span className="text-xs text-[var(--color-text-secondary)]">
              {analytics.correctCount} / {gradedAttemptedCount} graded
            </span>
          </div>
        </div>

        {analytics.ungradedCount > 0 && (
          <div className="px-4 py-3.5 sm:px-5">
            <div className="text-xs font-medium text-[var(--color-text-muted)]">
              Ungraded
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-bold tabular-nums text-amber-800 sm:text-2xl">
                {analytics.ungradedCount}
              </span>
              <span className="text-xs text-amber-700">
                Waiting for key
              </span>
            </div>
          </div>
        )}

        <div className="px-4 py-3.5 sm:px-5">
          <div className="text-xs font-medium text-[var(--color-text-muted)]">
            Time Spent
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
              {formatDuration(analytics.totalTimeSec)}
            </span>
            <span className="text-xs text-[var(--color-text-secondary)]">
              {analytics.avgTimePerQuestionSec}s / Q
            </span>
          </div>
        </div>
      </section>

      {/* Progressive Disclosure: Detailed Breakdown, Pacing & Attempt History */}
      <div className="mb-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-card)] print:hidden">
        <button
          type="button"
          id="analytics-details-toggle"
          aria-expanded={analyticsExpanded}
          aria-controls="analytics-details-panel"
          onClick={() => setAnalyticsExpanded((v) => !v)}
          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 border-0 bg-transparent px-4 py-3 text-left transition-colors hover:bg-[var(--color-bg-base)]/70 sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--color-text-primary)]">
              Topic Breakdown, Pacing &amp; Attempt History
            </span>
            <span className="text-[var(--color-text-muted)]">
              {analytics.subjectBreakdown.length}{" "}
              {analytics.subjectBreakdown.length === 1
                ? "subject"
                : "subjects"}{" "}
              · {chronologicalHistory.length}{" "}
              {chronologicalHistory.length === 1 ? "attempt" : "attempts"}
              {diagnosticTiming.timeTrapIds.size > 0
                ? ` · ${diagnosticTiming.timeTrapIds.size} time ${
                    diagnosticTiming.timeTrapIds.size === 1 ? "trap" : "traps"
                  }`
                : ""}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)]">
            <span>{analyticsExpanded ? "Hide details" : "Show details"}</span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`transition-transform duration-150 ${
                analyticsExpanded ? "rotate-180" : "rotate-0"
              }`}
            >
              <polyline points="4 6 8 10 12 6" />
            </svg>
          </span>
        </button>

        {analyticsExpanded && (
          <div
            id="analytics-details-panel"
            className="border-t border-[var(--color-border)] p-4 sm:p-5"
          >
            {/* Row 2: Outcome Donut + Subject/Topic Bars */}
            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 2. Outcome Breakdown Donut Chart */}
        <section
          aria-label="Outcome breakdown donut chart"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                Outcome Breakdown
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                Hover or tap a slice to inspect counts
              </p>
            </div>
            {activeOutcome && (
              <button
                type="button"
                onClick={() => setActiveOutcome(null)}
                className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-1 text-[0.7rem] font-medium text-[var(--color-text-secondary)]"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative shrink-0">
              <svg
                width="176"
                height="176"
                viewBox="0 0 176 176"
                role="img"
                aria-label={`Outcome distribution: ${analytics.correctCount} correct, ${analytics.incorrectCount} incorrect, ${analytics.unattemptedCount} unattempted`}
              >
                <circle
                  cx="88"
                  cy="88"
                  r={donutRadius}
                  fill="none"
                  stroke="#e4e4e7"
                  strokeWidth="18"
                />
                {donutSegments.map((seg) => {
                  if (seg.count <= 0) return null;
                  const isActive = activeOutcome === seg.key;
                  const isDimmed = activeOutcome !== null && !isActive;
                  return (
                    <circle
                      key={seg.key}
                      cx="88"
                      cy="88"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? 23 : 18}
                      strokeDasharray={`${seg.dashLength} ${donutCircumference}`}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 88 88)"
                      opacity={isDimmed ? 0.32 : 1}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setActiveOutcome(seg.key)}
                      onMouseLeave={() => setActiveOutcome(null)}
                      onClick={() =>
                        setActiveOutcome((prev) =>
                          prev === seg.key ? null : seg.key
                        )
                      }
                    />
                  );
                })}

                <text
                  x="88"
                  y="83"
                  textAnchor="middle"
                  className="fill-[var(--color-text-primary)] text-2xl font-bold"
                >
                  {activeDonutSegment
                    ? `${activeDonutSegment.pct}%`
                    : `${analytics.accuracy}%`}
                </text>
                <text
                  x="88"
                  y="102"
                  textAnchor="middle"
                  className="fill-[var(--color-text-muted)] text-[11px] font-medium"
                >
                  {activeDonutSegment
                    ? `${activeDonutSegment.count} ${activeDonutSegment.label}`
                    : "Accuracy"}
                </text>
              </svg>
            </div>

            <div className="w-full space-y-2">
              {donutSegments.map((seg) => {
                const isActive = activeOutcome === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onMouseEnter={() => setActiveOutcome(seg.key)}
                    onMouseLeave={() => setActiveOutcome(null)}
                    onClick={() =>
                      setActiveOutcome((prev) =>
                        prev === seg.key ? null : seg.key
                      )
                    }
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/50"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] hover:bg-[var(--color-bg-muted)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-[var(--color-text-primary)]">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`}
                      />
                      {seg.label}
                    </span>
                    <span className="font-mono font-bold text-[var(--color-text-primary)]">
                      {seg.count}{" "}
                      <span className="font-normal text-[var(--color-text-muted)]">
                        ({seg.pct}%)
                      </span>
                    </span>
                  </button>
                );
              })}

              <div className="flex items-center justify-between px-1 pt-1 text-[0.72rem] text-[var(--color-text-muted)]">
                <span>Marked for Review</span>
                <span className="font-semibold text-violet-700">
                  {analytics.markedForReviewCount} Qs
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Subject & Topic Performance Bar Chart */}
        <section
          aria-label="Subject and topic performance breakdown"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-7"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                Subject &amp; Topic Performance
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                Accuracy bars highlighting Strong Areas vs. Needs Revision
              </p>
            </div>

            <LayoutGroup id="analytics-breakdown-toggle">
              <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5 print:hidden">
                {(
                  [
                    { id: "subject", label: "By Subject" },
                    { id: "topic", label: "By Topic" },
                  ] as const
                ).map((tab) => {
                  const active = breakdownView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBreakdownView(tab.id)}
                      className={`relative cursor-pointer rounded-md border-0 px-2.5 py-1 text-xs font-semibold ${
                        active
                          ? "text-white"
                          : "bg-transparent text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="analytics-breakdown-pill"
                          transition={
                            shouldReduce ? { duration: 0 } : EXEC_SPRING
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>

          {/* Strong vs Needs Revision summary pills */}
          <div className="mb-4 flex flex-wrap gap-2 text-xs">
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-900">
              <strong>Strong Areas:</strong>{" "}
              {strongAreas.length > 0
                ? strongAreas.map((t) => t.topic).join(", ")
                : "None ≥ 75% yet"}
            </div>
            <div className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-900">
              <strong>Needs Revision:</strong>{" "}
              {revisionAreas.length > 0
                ? revisionAreas.map((t) => t.topic).join(", ")
                : "No critical weak topics"}
            </div>
          </div>

          <div className="max-h-[250px] space-y-3 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
            {activeBreakdownItems.map((item) => {
              const title = item.title;
              const subtitle = item.subtitle;
              return (
                <div
                  key={item.key}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {title}
                      </span>
                      {subtitle && (
                        <span className="ml-2 text-xs text-[var(--color-text-muted)]">
                          ({subtitle})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold ${getBandClasses(
                          item.band
                        )}`}
                      >
                        {item.band}
                      </span>
                      <span className="font-mono text-xs font-bold text-[var(--color-text-primary)]">
                        {item.accuracyPct}% acc
                      </span>
                    </div>
                  </div>

                  <div
                    role="img"
                    aria-label={`${title} accuracy ${item.accuracyPct}%`}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
                  >
                    <motion.div
                      data-print-bar="true"
                      className="h-full rounded-full"
                      style={
                        {
                          backgroundColor: getBarColorHex(item.band),
                          "--print-width": `${item.accuracyPct > 0 ? Math.max(2, item.accuracyPct) : 0}%`,
                        } as CSSProperties
                      }
                      initial={
                        shouldReduce
                          ? {
                              width: `${item.accuracyPct > 0 ? Math.max(2, item.accuracyPct) : 0}%`,
                            }
                          : { width: "0%" }
                      }
                      animate={{
                        width: `${item.accuracyPct > 0 ? Math.max(2, item.accuracyPct) : 0}%`,
                      }}
                      transition={
                        shouldReduce
                          ? { duration: 0 }
                          : { duration: 0.45, ease: EXEC_EASE }
                      }
                    />
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-[var(--color-text-secondary)]">
                    <span>
                      {item.correctCount}/{item.totalQuestions} correct ·{" "}
                      {item.score}/{item.maxScore} marks
                    </span>
                    <span className="font-mono">
                      Time: {formatDuration(item.timeSpentSec)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 3: Time Management / Pacing + Progress Over Time Trend */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 4. Time Management / Pacing Breakdown */}
        <section
          aria-label="Time management and pacing breakdown"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-5"
        >
          <h2 className="mt-0 mb-1 text-base font-semibold text-[var(--color-text-primary)]">
            Time Management &amp; Pacing
          </h2>
          <p className="mt-0 mb-4 text-xs text-[var(--color-text-secondary)]">
            Distribution of time spent on Correct vs. Incorrect vs. Unattempted
            questions
          </p>

          {/* Stacked SVG Time Bar */}
          <svg
            viewBox="0 0 100 12"
            preserveAspectRatio="none"
            className="mb-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label="Stacked pacing time distribution bar"
          >
            {(() => {
              let xCursor = 0;
              return pacingBuckets.map((bucket) => {
                const w = (bucket.seconds / pacingTotalSec) * 100;
                const el = (
                  <rect
                    key={bucket.key}
                    x={xCursor}
                    y="0"
                    width={w}
                    height="12"
                    fill={bucket.colorHex}
                  />
                );
                xCursor += w;
                return el;
              });
            })()}
          </svg>

          <div className="space-y-2.5">
            {pacingBuckets.map((bucket) => {
              const avgSec =
                bucket.count > 0
                  ? Math.round(bucket.seconds / bucket.count)
                  : 0;
              return (
                <div
                  key={bucket.key}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs ${bucket.bgClass}`}
                >
                  <div>
                    <div className={`font-semibold ${bucket.textClass}`}>
                      {bucket.label} ({bucket.count} Qs)
                    </div>
                    <div className="mt-0.5 text-[0.7rem] text-slate-600">
                      Avg {avgSec}s per question
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-slate-900">
                      {formatDuration(bucket.seconds)}
                    </div>
                    <div className="text-[0.7rem] text-slate-600">
                      {bucket.pct}% of time
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className={`mt-4 rounded-lg border p-3 text-xs leading-relaxed ${
              wastedPct >= 45
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            {wastedPct >= 45 ? (
              <>
                <strong>Pacing Insight:</strong> {wastedPct}% of your test time (
                {formatDuration(wastedSeconds)}) went into incorrect or
                unattempted questions. Try flagging tough problems for review
                within 45 seconds.
              </>
            ) : (
              <>
                <strong>Pacing Insight:</strong> Solid time discipline —{" "}
                {100 - wastedPct}% of your time directly produced correct
                answers.
              </>
            )}
          </div>
        </section>

        {/* 5. Progress Over Time Trend */}
        <section
          aria-label="Progress over time trend"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-7"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                Progress Over Time
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                Trend across saved attempts ({chronologicalHistory.length}{" "}
                {chronologicalHistory.length === 1 ? "attempt" : "attempts"})
              </p>
            </div>

            <LayoutGroup id="analytics-trend-toggle">
              <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5 print:hidden">
                {(["both", "score", "accuracy"] as const).map((m) => {
                  const active = trendMetric === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTrendMetric(m)}
                      className={`relative cursor-pointer rounded-md border-0 px-2.5 py-1 text-xs font-semibold capitalize ${
                        active
                          ? "text-white"
                          : "bg-transparent text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="analytics-trend-pill"
                          transition={
                            shouldReduce ? { duration: 0 } : EXEC_SPRING
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                        />
                      )}
                      <span className="relative z-10">{m}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>

          {/* SVG Line Trend Chart */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-2">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-44 w-full"
              role="img"
              aria-label="Score and accuracy trend across saved attempts"
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padTop + (1 - tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartWidth - padX}
                      y2={y}
                      stroke="#e4e4e7"
                      strokeDasharray={tick === 0 ? undefined : "3 3"}
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[var(--color-text-muted)] text-[10px]"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* Accuracy line (emerald dashed) */}
              {(trendMetric === "both" || trendMetric === "accuracy") &&
                trendPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    points={accPolyline}
                  />
                )}

              {/* Score line (accent solid) */}
              {(trendMetric === "both" || trendMetric === "score") &&
                trendPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#4a6fa5"
                    strokeWidth="2.5"
                    points={scorePolyline}
                  />
                )}

              {/* Interactive points */}
              {trendPoints.map((pt) => {
                const isSelected = pt.attempt.id === highlightedPoint?.attempt.id;
                const isViewing = pt.attempt.id === record.id;
                return (
                  <g
                    key={pt.attempt.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedAttemptId(pt.attempt.id)}
                  >
                    {(trendMetric === "both" || trendMetric === "accuracy") && (
                      <circle
                        cx={pt.x}
                        cy={pt.yAcc}
                        r={isSelected ? 5 : 4}
                        fill="#16a34a"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    )}
                    {(trendMetric === "both" || trendMetric === "score") && (
                      <circle
                        cx={pt.x}
                        cy={pt.yScore}
                        r={isSelected ? 6.5 : 5}
                        fill={isViewing ? "#1e1e1e" : "#4a6fa5"}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                    )}
                    <text
                      x={pt.x}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      className="fill-[var(--color-text-muted)] text-[10px]"
                    >
                      #{pt.idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] px-2 pt-2 text-[0.72rem] text-[var(--color-text-secondary)]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded bg-[#4a6fa5]" />
                  Score %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-600" />
                  Accuracy %
                </span>
              </div>

              {highlightedPoint && (
                <div className="flex items-center gap-2">
                  <span>
                    Attempt #{highlightedPoint.idx + 1}:{" "}
                    <strong>{highlightedPoint.scorePct}% score</strong> ·{" "}
                    {highlightedPoint.accPct}% acc
                  </span>
                  {highlightedPoint.attempt.id !== record.id && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectPastAttempt(highlightedPoint.attempt)
                      }
                      className="cursor-pointer rounded border border-[var(--color-accent)] bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
                    >
                      Review
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Saved Attempts Selector List */}
          {chronologicalHistory.length > 0 && (
            <div className="mt-3 max-h-[120px] space-y-1.5 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
              {[...chronologicalHistory].reverse().map((att) => {
                const isCurrent = att.id === record.id;
                const pct =
                  att.maxScore > 0
                    ? Math.round((att.score / att.maxScore) * 100)
                    : 0;
                return (
                  <div
                    key={att.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      isCurrent
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-light)]/55"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {att.config.title || att.config.examType}
                      </span>
                      <span className="ml-2 text-[var(--color-text-muted)]">
                        {att.score}/{att.maxScore} ({pct}%) · {att.accuracy}%
                        acc
                      </span>
                    </div>
                    {isCurrent ? (
                      <span className="shrink-0 rounded bg-[var(--color-accent)] px-2 py-0.5 text-[0.65rem] font-semibold text-white">
                        Viewing
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectPastAttempt(att)}
                        className="shrink-0 cursor-pointer rounded border border-[var(--color-border)] bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-[var(--color-accent)] hover:border-[var(--color-accent)]"
                      >
                        Review
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Diagnostic Intelligence Strip: Time Traps, Fast Wins & Root Causes */}
      <section
        aria-label="Diagnostic intelligence summary"
        className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] lg:grid-cols-12"
      >
        <div className="space-y-2 lg:col-span-5">
          <div className="text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
            Diagnostic Intelligence
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-amber-200 bg-amber-50/75 px-3 py-2.5">
              <div className="text-[0.68rem] font-bold tracking-wide text-amber-900 uppercase">
                Time Traps (≥ {trapThresholdSec}s + Missed)
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-amber-950">
                {diagnosticTiming.timeTrapIds.size}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/75 px-3 py-2.5">
              <div className="text-[0.68rem] font-bold tracking-wide text-emerald-900 uppercase">
                Fast Wins (≤ {fastWinThresholdSec}s + Correct)
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-emerald-950">
                {diagnosticTiming.fastWinIds.size}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
              Mistake Root-Cause Breakdown
            </span>
            <span className="text-xs text-[var(--color-text-muted)]">
              {totalTaggedInAttempt} of {missedQuestionIds.length} missed tagged
            </span>
          </div>

          {totalTaggedInAttempt > 0 ? (
            <>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
                {attemptCauseSummary.map((item) =>
                  item.count > 0 ? (
                    <div
                      key={item.id}
                      style={{
                        width: `${(item.count / totalTaggedInAttempt) * 100}%`,
                        backgroundColor: item.barHex,
                      }}
                      title={`${item.label}: ${item.count}`}
                    />
                  ) : null
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {attemptCauseSummary.map((item) => (
                  <span
                    key={item.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${item.pillClasses}`}
                  >
                    <span>{item.label}:</span>
                    <span className="font-mono font-bold">{item.count}</span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 text-xs text-[var(--color-text-secondary)]">
              {missedQuestionIds.length > 0
                ? "Tag missed questions below (Concept Gap, Formula Forgot, Silly Mistake, Time Pressure) to track your root causes."
                : "Zero missed questions in this attempt — no mistake causes to log."}
            </div>
          )}
        </div>
      </section>
          </div>
        )}
      </div>

      {/* 6. Filterable Question-by-Question Review */}
      <section
        aria-label="Question-by-question review"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Question Review
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Incorrect and skipped questions expand automatically; correct items
              stay compact until opened.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setExpandAllSolutions((v) => !v)}
              className="cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              {expandAllSolutions ? "Collapse Correct" : "Expand All"}
            </button>

            <LayoutGroup id="analytics-review-filters">
              <div className="flex flex-wrap gap-1.5">
                {filterPills.map((pill) => {
                  const active = reviewFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setReviewFilter(pill.key)}
                      className={`relative cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--color-accent)] text-white"
                          : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="analytics-review-pill"
                          transition={
                            shouldReduce ? { duration: 0 } : EXEC_SPRING
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-[var(--color-accent)]"
                        />
                      )}
                      <span className="relative z-10">
                        {pill.label} ({pill.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>
        </div>

        {filteredDetails.length === 0 ? (
          <EmptyStateCard
            icon="check"
            compact
            dataTestAttr="analytics-filter-empty"
            title={`No ${
              filterPills.find((p) => p.key === reviewFilter)?.label.toLowerCase() ??
              reviewFilter
            } questions in this attempt`}
            description="Switch back to All to inspect the full review."
            primaryAction={{
              label: "Show All Questions",
              onClick: () => setReviewFilter("all"),
            }}
          />
        ) : (
          <div className="space-y-3">
            {filteredDetails.map(({ detail, index }) => {
              const question = questionMap.get(detail.questionId);
              if (!question) return null;
              const ungradedItem =
                isDetailUngraded(detail) ||
                (detail.isAttempted &&
                  !detail.isCorrect &&
                  question.correctAnswer === undefined &&
                  detail.correctAnswer === undefined &&
                  detail.marksAwarded === 0);
              const isIncorrectItem =
                detail.isAttempted && !detail.isCorrect && !ungradedItem;
              const defaultCardExpanded =
                expandAllSolutions || !detail.isCorrect;
              const initialRevealStep: 0 | 1 | 2 | 3 =
                expandAllSolutions || isIncorrectItem ? 3 : 0;

              return (
                <ReviewQuestionCard
                  key={`${detail.questionId}-${expandAllSolutions ? "all" : "smart"}`}
                  question={question}
                  detail={detail}
                  questionNumber={index + 1}
                  isBookmarked={bookmarkedIds.includes(detail.questionId)}
                  isTimeTrap={diagnosticTiming.timeTrapIds.has(detail.questionId)}
                  isFastWin={diagnosticTiming.fastWinIds.has(detail.questionId)}
                  activeRootCause={mistakeCauses[detail.questionId] ?? null}
                  defaultCardExpanded={defaultCardExpanded}
                  initialRevealStep={initialRevealStep}
                  onSelectRootCause={(cause) =>
                    setQuestionMistakeCause(detail.questionId, cause)
                  }
                  onToggleBookmark={onToggleBookmark}
                  onReportQuestion={(q) =>
                    setReportedQuestion({
                      id: q.id,
                      subject: q.subject,
                      topic: q.topic,
                    })
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Analytics Result Card Ad Slot */}
      <AdSlot
        variant="result-card"
        slotId="practice-analytics-result-card"
        className="mt-6 print:hidden"
      />

      <FeedbackModal
        isOpen={reportedQuestion !== null}
        onClose={() => setReportedQuestion(null)}
        initialType="question-issue"
        initialQuestionId={reportedQuestion?.id ?? ""}
        initialSubject={
          reportedQuestion
            ? `${reportedQuestion.subject} — ${reportedQuestion.topic}`
            : ""
        }
        sourceContext="Practice Analytics Review"
      />
    </div>
  );
}

function ReviewQuestionCard({
  question,
  detail,
  questionNumber,
  isBookmarked,
  isTimeTrap,
  isFastWin,
  activeRootCause,
  defaultCardExpanded,
  initialRevealStep,
  onSelectRootCause,
  onToggleBookmark,
  onReportQuestion,
}: {
  question: QuizQuestion;
  detail: QuestionAttemptDetail;
  questionNumber: number;
  isBookmarked: boolean;
  isTimeTrap: boolean;
  isFastWin: boolean;
  activeRootCause: MistakeRootCause | null;
  defaultCardExpanded: boolean;
  initialRevealStep: 0 | 1 | 2 | 3;
  onSelectRootCause: (cause: MistakeRootCause) => void;
  onToggleBookmark: (questionId: string) => void;
  onReportQuestion: (question: QuizQuestion) => void;
}) {
  const [cardExpanded, setCardExpanded] = useState<boolean>(defaultCardExpanded);
  const [revealStep, setRevealStep] = useState<0 | 1 | 2 | 3>(initialRevealStep);
  const ungraded =
    isDetailUngraded(detail) ||
    (detail.isAttempted &&
      !detail.isCorrect &&
      question.correctAnswer === undefined &&
      detail.correctAnswer === undefined &&
      detail.marksAwarded === 0);
  const outcomeLabel = !detail.isAttempted
    ? "Skipped"
    : ungraded
    ? "Saved — waiting to grade"
    : detail.isCorrect
    ? "Correct"
    : "Incorrect";
  const outcomeBadgeClasses = !detail.isAttempted
    ? "border-slate-300 bg-slate-100 text-slate-700"
    : ungraded
    ? "border-amber-200 bg-amber-50 text-amber-800"
    : detail.isCorrect
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : "border-rose-200 bg-rose-50 text-rose-800";

  const resolvedQuestion = (
    question.correctAnswer !== undefined || detail.correctAnswer === undefined
      ? question
      : { ...question, correctAnswer: detail.correctAnswer }
  ) as QuizQuestion;
  const resolvedExplanation = resolvedQuestion.explanation ?? detail.explanation;

  if (!cardExpanded) {
    return (
      <article
        data-review-question-card={resolvedQuestion.id}
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-3 print:break-inside-avoid"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[var(--color-text-primary)]">
              Q{questionNumber}
            </span>
            <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
              {resolvedQuestion.subject}
            </span>
            <span className="truncate text-xs text-[var(--color-text-secondary)]">
              {resolvedQuestion.topic}
            </span>
            {detail.isMarkedForReview && (
              <span className="rounded border border-violet-200 bg-violet-50 px-2 py-0.5 text-[0.68rem] font-semibold text-violet-700">
                Flagged
              </span>
            )}
            {isFastWin && (
              <span
                data-diagnostic-badge="fast-win"
                className="rounded border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-bold text-emerald-900"
              >
                Fast Win
              </span>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked
                  ? `Remove bookmark for question ${questionNumber}`
                  : `Bookmark question ${questionNumber}`
              }
              onClick={() => onToggleBookmark(resolvedQuestion.id)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-semibold transition-colors print:hidden ${
                isBookmarked
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                  : "border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
              }`}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill={isBookmarked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 2.5h8a.5.5 0 0 1 .5.5v10.5l-4.5-3-4.5 3V3a.5.5 0 0 1 .5-.5z" />
              </svg>
              <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
            </button>

            <span className="font-mono text-[var(--color-text-muted)]">
              {formatDuration(detail.timeSpentSec)}
            </span>
            <span className="font-mono font-semibold text-[var(--color-text-primary)]">
              {detail.marksAwarded > 0
                ? `+${detail.marksAwarded}`
                : detail.marksAwarded}{" "}
              / {detail.maxMarks}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${outcomeBadgeClasses}`}
            >
              {outcomeLabel}
            </span>
            <button
              type="button"
              aria-expanded={false}
              onClick={() => setCardExpanded(true)}
              className="cursor-pointer rounded-md border border-[var(--color-border)] bg-white px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] print:hidden"
            >
              Details ▾
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-review-question-card={resolvedQuestion.id}
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4 sm:p-5 print:break-inside-avoid"
    >
      {/* Meta header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[var(--color-text-primary)]">
            Q{questionNumber}
          </span>
          <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
            {resolvedQuestion.subject}
          </span>
          <span className="rounded border border-[var(--color-border)] bg-white px-2 py-0.5 text-[0.7rem] font-medium text-[var(--color-text-secondary)]">
            {resolvedQuestion.topic}
          </span>
          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[0.65rem] font-bold text-slate-700">
            {resolvedQuestion.type}
          </span>
          {detail.isMarkedForReview && (
            <span className="rounded border border-violet-200 bg-violet-50 px-2 py-0.5 text-[0.68rem] font-semibold text-violet-700">
              Flagged
            </span>
          )}
          {isTimeTrap && (
            <span
              data-diagnostic-badge="time-trap"
              className="rounded border border-amber-300 bg-amber-100 px-2 py-0.5 text-[0.68rem] font-bold text-amber-950"
            >
              Time Trap
            </span>
          )}
          {isFastWin && (
            <span
              data-diagnostic-badge="fast-win"
              className="rounded border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-bold text-emerald-900"
            >
              Fast Win
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!detail.isCorrect && !ungraded && (
            <SendToFlashcardButton
              sourceId={`q:${resolvedQuestion.id}`}
              subject={resolvedQuestion.subject}
              topic={resolvedQuestion.topic}
              concept={resolvedQuestion.prompt}
              formulaRule={`${getQuestionFormulaCue(resolvedQuestion)}\n\nCorrect Answer: ${formatCorrectAnswerDisplay(resolvedQuestion)}`}
              quickNote={resolvedExplanation || getQuestionHint(resolvedQuestion)}
              compact
            />
          )}
          <button
            type="button"
            aria-pressed={isBookmarked}
            aria-label={
              isBookmarked
                ? `Remove bookmark for question ${questionNumber}`
                : `Bookmark question ${questionNumber}`
            }
            onClick={() => onToggleBookmark(resolvedQuestion.id)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-semibold transition-colors print:hidden ${
              isBookmarked
                ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                : "border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
            }`}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 2.5h8a.5.5 0 0 1 .5.5v10.5l-4.5-3-4.5 3V3a.5.5 0 0 1 .5-.5z" />
            </svg>
            <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
          </button>

          <button
            type="button"
            aria-label={`Report issue for question ${resolvedQuestion.id}`}
            title="Report Question"
            onClick={() => onReportQuestion(resolvedQuestion)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--color-border)] bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)] print:hidden"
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
            <span>Report</span>
          </button>
          <span className="font-mono text-[var(--color-text-secondary)]">
            {formatDuration(detail.timeSpentSec)}
          </span>
          <span className="font-mono font-semibold text-[var(--color-text-primary)]">
            {detail.marksAwarded > 0
              ? `+${detail.marksAwarded}`
              : detail.marksAwarded}{" "}
            / {detail.maxMarks}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold ${outcomeBadgeClasses}`}
          >
            {outcomeLabel}
          </span>
          <button
            type="button"
            aria-expanded={true}
            onClick={() => setCardExpanded(false)}
            className="cursor-pointer rounded-md border border-[var(--color-border)] bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] print:hidden"
          >
            Compact ▴
          </button>
        </div>
      </div>

      {/* Prompt */}
      <MathText
        text={resolvedQuestion.prompt}
        className="mb-3 text-sm font-medium text-[var(--color-text-primary)] sm:text-[0.95rem]"
      />

      <QuestionDiagram
        key={resolvedQuestion.id}
        imageUrl={resolvedQuestion.imageUrl}
        imageAlt={resolvedQuestion.imageAlt}
        fallbackLabel={`Diagram for Q${questionNumber}`}
        className="mb-3"
      />

      {/* Options list for MCQ / MSQ */}
      {resolvedQuestion.options.length > 0 && (
        <div className="mb-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {resolvedQuestion.options.map((optText, idx) => {
            const optId = OPTION_IDS[idx];
            const isExpected = Array.isArray(resolvedQuestion.correctAnswer)
              ? resolvedQuestion.correctAnswer.includes(optId)
              : resolvedQuestion.correctAnswer === optId;
            const isChosen = Array.isArray(detail.selectedAnswer)
              ? detail.selectedAnswer.includes(optId)
              : detail.selectedAnswer === optId;

            let optClass =
              "border-[var(--color-border)] bg-white text-[var(--color-text-secondary)]";
            if (isExpected) {
              optClass =
                "border-emerald-300 bg-emerald-50 font-medium text-emerald-950";
            } else if (isChosen && ungraded) {
              optClass =
                "border-amber-300 bg-amber-50 font-medium text-amber-950";
            } else if (isChosen && !isExpected) {
              optClass =
                "border-rose-300 bg-rose-50 font-medium text-rose-950";
            }

            return (
              <div
                key={optId}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${optClass}`}
              >
                <span className="font-bold">{optId}.</span>
                <MathText
                  text={optText}
                  inline
                  className="min-w-0 flex-1 leading-relaxed"
                />
                {isExpected && (
                  <span className="shrink-0 text-[0.68rem] font-bold text-emerald-700">
                    ✓ Correct
                  </span>
                )}
                {isChosen && !isExpected && (
                  <span
                    className={`shrink-0 text-[0.68rem] font-bold ${
                      ungraded ? "text-amber-700" : "text-rose-700"
                    }`}
                  >
                    Your Pick
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Your Answer vs Correct Answer Summary */}
      <div className="mb-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--color-border)] bg-white px-3 py-2">
          <span className="font-semibold text-[var(--color-text-muted)]">
            Your Answer:{" "}
          </span>
          <span className="font-semibold text-[var(--color-text-primary)]">
            <MathText
              text={formatUserAnswerDisplay(resolvedQuestion, detail.selectedAnswer)}
              inline
            />
          </span>
        </div>
        <div
          className={`rounded-lg border px-3 py-2 ${
            ungraded
              ? "border-amber-200 bg-amber-50/70"
              : "border-emerald-200 bg-emerald-50/70"
          }`}
        >
          <span
            className={`font-semibold ${
              ungraded ? "text-amber-900" : "text-emerald-800"
            }`}
          >
            {ungraded ? "Grading Status: " : "Correct Answer: "}
          </span>
          <span
            className={`font-bold ${
              ungraded ? "text-amber-950" : "text-emerald-950"
            }`}
          >
            {ungraded ? (
              "Saved — waiting to grade"
            ) : (
              <MathText
                text={formatCorrectAnswerDisplay(resolvedQuestion)}
                inline
              />
            )}
          </span>
        </div>
      </div>

      {/* 1-Click Mistake Root-Cause Tagging on missed questions */}
      {!detail.isCorrect && !ungraded && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 print:hidden">
          <span className="mr-1 text-[0.7rem] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
            Tag Root Cause:
          </span>
          {MISTAKE_CAUSE_OPTIONS.map((opt) => {
            const active = activeRootCause === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-root-cause-btn={`${resolvedQuestion.id}:${opt.id}`}
                aria-pressed={active}
                onClick={() => onSelectRootCause(opt.id)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold transition-colors ${
                  active
                    ? opt.pillClasses
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Progressive 3-Step Reveal: Hint -> Formula -> Full Solution */}
      <div className="space-y-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          {revealStep === 0 ? (
            <>
              <button
                type="button"
                onClick={() => setRevealStep(1)}
                className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                Show Hint
              </button>
              <button
                type="button"
                onClick={() => setRevealStep(resolvedExplanation ? 3 : 2)}
                className="cursor-pointer rounded-lg border border-[var(--color-accent)]/50 bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
              >
                Show Solution
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setRevealStep(0)}
                className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]"
              >
                Hide Explanation
              </button>
              {revealStep === 1 && (
                <button
                  type="button"
                  onClick={() => setRevealStep(2)}
                  className="cursor-pointer rounded-lg border border-[var(--color-accent)]/50 bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                >
                  Reveal Key Formula →
                </button>
              )}
              {revealStep === 2 && resolvedExplanation && (
                <button
                  type="button"
                  onClick={() => setRevealStep(3)}
                  className="cursor-pointer rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white"
                >
                  Full Solution →
                </button>
              )}
            </>
          )}
        </div>

        {revealStep >= 1 && (
          <div className="rounded-lg border border-[var(--color-border)] bg-white/80 px-3 py-2 text-xs text-[var(--color-text-secondary)]">
            <strong className="font-semibold text-[var(--color-text-primary)]">
              Hint:
            </strong>{" "}
            <MathText text={getQuestionHint(resolvedQuestion)} inline />
          </div>
        )}

        {revealStep >= 2 && (
          <div className="rounded-lg border border-[var(--color-border)] border-l-3 border-l-[var(--color-accent)] bg-white px-3 py-2 text-xs text-[var(--color-text-primary)]">
            <div className="mb-1 text-[0.68rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
              Key Formula
            </div>
            <MathText text={getQuestionFormulaCue(resolvedQuestion)} />
          </div>
        )}

        {revealStep >= 3 && resolvedExplanation && (
          <div className="rounded-lg border border-[var(--color-border)] bg-white p-3 text-xs leading-relaxed text-[var(--color-text-secondary)] sm:text-[0.83rem]">
            <div className="mb-1 font-semibold text-[var(--color-text-primary)]">
              Solution
            </div>
            <MathText text={resolvedExplanation} />
          </div>
        )}
      </div>

      {/* Print-only static explanation fallback */}
      {resolvedExplanation && (
        <div className="mt-2.5 hidden rounded-lg border border-[var(--color-border)] bg-white p-3 text-xs leading-relaxed text-[var(--color-text-secondary)] print:block">
          <div className="mb-1 font-semibold text-[var(--color-text-primary)]">
            Explanation
          </div>
          <MathText text={resolvedExplanation} />
        </div>
      )}
    </article>
  );
}
