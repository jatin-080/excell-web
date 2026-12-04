"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { SubjectRecord } from "@/data/subjects";
import {
  EMPTY_CUSTOM_FLASHCARDS,
  EMPTY_FLASHCARD_PROGRESS,
  readCustomFlashcards,
  readFlashcardProgress,
  subscribeCustomFlashcards,
  subscribeFlashcardMastery,
  type CustomFlashcardItem,
  type FlashcardProgressMap,
} from "@/lib/flashcardStorage";
import {
  EMPTY_ATTEMPT_TOPIC_SUMMARIES,
  readAttemptTopicSummariesSnapshot,
  subscribeAttemptTopicSummaries,
  type AttemptTopicSummary,
} from "@/lib/practiceStorage";
import {
  EMPTY_SUBJECT_MASTERY_STATE,
  computeSubjectReadiness,
  readSubjectMasteryState,
  subscribeSubjectMastery,
  type SubjectLastActivity,
  type SubjectMasteryState,
  type SubjectReadinessBreakdown,
} from "@/lib/subjectMasteryStorage";

const emptySubscribe = () => () => {};

export function useSubjectMasterySignals(): {
  isHydrated: boolean;
  masteryState: SubjectMasteryState;
  attemptSummaries: AttemptTopicSummary[];
  flashcardProgress: FlashcardProgressMap;
  customFlashcards: CustomFlashcardItem[];
} {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const masteryState = useSyncExternalStore<SubjectMasteryState>(
    subscribeSubjectMastery,
    readSubjectMasteryState,
    () => EMPTY_SUBJECT_MASTERY_STATE
  );

  const attemptSummaries = useSyncExternalStore<AttemptTopicSummary[]>(
    subscribeAttemptTopicSummaries,
    readAttemptTopicSummariesSnapshot,
    () => EMPTY_ATTEMPT_TOPIC_SUMMARIES
  );

  const flashcardProgress = useSyncExternalStore<FlashcardProgressMap>(
    subscribeFlashcardMastery,
    readFlashcardProgress,
    () => EMPTY_FLASHCARD_PROGRESS
  );

  const customFlashcards = useSyncExternalStore<CustomFlashcardItem[]>(
    subscribeCustomFlashcards,
    readCustomFlashcards,
    () => EMPTY_CUSTOM_FLASHCARDS
  );

  return {
    isHydrated,
    masteryState,
    attemptSummaries,
    flashcardProgress,
    customFlashcards,
  };
}

export function useSubjectReadiness(subject: SubjectRecord): {
  isHydrated: boolean;
  readiness: SubjectReadinessBreakdown;
  lastActivity: SubjectLastActivity | null;
  masteryState: SubjectMasteryState;
} {
  const {
    isHydrated,
    masteryState,
    attemptSummaries,
    flashcardProgress,
    customFlashcards,
  } = useSubjectMasterySignals();

  const readiness = useMemo(() => {
    if (!isHydrated) {
      return computeSubjectReadiness(subject, {
        masteryState: EMPTY_SUBJECT_MASTERY_STATE,
        attemptSummaries: EMPTY_ATTEMPT_TOPIC_SUMMARIES,
        flashcardProgress: EMPTY_FLASHCARD_PROGRESS,
        customFlashcards: EMPTY_CUSTOM_FLASHCARDS,
      });
    }
    return computeSubjectReadiness(subject, {
      masteryState,
      attemptSummaries,
      flashcardProgress,
      customFlashcards,
    });
  }, [
    isHydrated,
    subject,
    masteryState,
    attemptSummaries,
    flashcardProgress,
    customFlashcards,
  ]);

  const lastActivity = isHydrated
    ? masteryState[subject.slug]?.lastActivity ?? null
    : null;

  return {
    isHydrated,
    readiness,
    lastActivity,
    masteryState,
  };
}

export function SubjectReadinessRing({
  readiness,
  isHydrated = true,
}: {
  readiness: SubjectReadinessBreakdown;
  isHydrated?: boolean;
}) {
  const size = 92;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, readiness.score));
  const dashOffset = circumference * (1 - clampedScore / 100);

  const ringStroke =
    clampedScore >= 75
      ? "#15803d"
      : clampedScore >= 40
      ? "#3b5f94"
      : clampedScore > 0
      ? "#b45309"
      : "#94a3b8";

  const mockDisplay =
    readiness.mockAccuracyPct !== null ? `${readiness.mockAccuracyPct}%` : "—";

  const tooltipSummary = `Units ${readiness.unitsPct}% · Mock Accuracy ${mockDisplay} · Flashcards ${readiness.flashcardsPct}%`;

  return (
    <div
      data-subject-readiness-ring="true"
      title={tooltipSummary}
      className="flex flex-col items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 sm:flex-row sm:items-center"
    >
      <div className="relative h-[92px] w-[92px] shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Subject readiness score ${clampedScore}% (${tooltipSummary})`}
          className="block -rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-[var(--color-border)]"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringStroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-300 ease-out motion-reduce:transition-none"
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            data-readiness-score-value="true"
            className="font-mono text-lg leading-none font-bold tabular-nums text-[var(--color-text-primary)]"
          >
            {isHydrated ? `${clampedScore}%` : "0%"}
          </span>
          <span className="mt-1 text-[0.6rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Ready
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="text-xs font-bold tracking-wider text-[var(--color-text-primary)] uppercase">
          Subject Readiness
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-secondary)]">
          <span>
            Units{" "}
            <strong className="font-mono text-[var(--color-text-primary)]">
              {readiness.unitsPct}%
            </strong>
          </span>
          <span aria-hidden="true" className="text-[var(--color-text-muted)]">
            ·
          </span>
          <span>
            Mock Accuracy{" "}
            <strong className="font-mono text-[var(--color-text-primary)]">
              {mockDisplay}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[var(--color-text-muted)]">
            ·
          </span>
          <span>
            Flashcards{" "}
            <strong className="font-mono text-[var(--color-text-primary)]">
              {readiness.flashcardsPct}%
            </strong>
          </span>
        </div>

        <p className="m-0 text-[0.72rem] leading-snug text-[var(--color-text-muted)]">
          {!readiness.hasAnyActivity && clampedScore === 0
            ? "Starter cue: check off a syllabus unit below, review flashcards, or run a 10-min drill."
            : `${readiness.masteredUnits}/${readiness.totalUnits} units mastered · ${readiness.flashcardsGotItCount}/${readiness.flashcardsTotalCount} cards mastered`}
        </p>
      </div>
    </div>
  );
}

export function SubjectReadinessBadge({
  subject,
}: {
  subject: SubjectRecord;
}) {
  const { isHydrated, readiness } = useSubjectReadiness(subject);
  const score = isHydrated ? readiness.score : 0;
  const mockLabel =
    readiness.mockAccuracyPct !== null ? `${readiness.mockAccuracyPct}%` : "—";
  const ringStroke =
    score >= 75
      ? "#15803d"
      : score >= 40
      ? "#3b5f94"
      : score > 0
      ? "#b45309"
      : "#94a3b8";

  const radius = 8;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - score / 100);

  return (
    <span
      data-subject-readiness-badge={subject.slug}
      title={`Readiness ${score}% · Units ${readiness.unitsPct}% · Mock Acc ${mockLabel} · Flashcards ${readiness.flashcardsPct}%`}
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle
          cx="10"
          cy="10"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          className="text-[var(--color-border)]"
        />
        <circle
          cx="10"
          cy="10"
          r={radius}
          fill="none"
          stroke={ringStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="font-mono tabular-nums text-[var(--color-text-primary)]">
        {score}%
      </span>
      <span className="hidden text-[0.64rem] font-medium text-[var(--color-text-muted)] sm:inline">
        Ready
      </span>
    </span>
  );
}
