"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { SubjectRecord } from "@/data/subjects";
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

  return {
    isHydrated,
    masteryState,
    attemptSummaries,
  };
}

export function useSubjectReadiness(subject: SubjectRecord): {
  isHydrated: boolean;
  readiness: SubjectReadinessBreakdown;
  lastActivity: SubjectLastActivity | null;
  masteryState: SubjectMasteryState;
} {
  const { isHydrated, masteryState, attemptSummaries } =
    useSubjectMasterySignals();

  const readiness = useMemo(() => {
    if (!isHydrated) {
      return computeSubjectReadiness(subject, {
        masteryState: EMPTY_SUBJECT_MASTERY_STATE,
        attemptSummaries: EMPTY_ATTEMPT_TOPIC_SUMMARIES,
      });
    }
    return computeSubjectReadiness(subject, {
      masteryState,
      attemptSummaries,
    });
  }, [isHydrated, subject, masteryState, attemptSummaries]);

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
  const masteredUnits = isHydrated ? readiness.masteredUnits : 0;
  const revisingUnits = isHydrated ? readiness.revisingUnits : 0;
  const practicedCount = isHydrated ? readiness.mockAttemptedCount : 0;
  const correctCount = isHydrated ? readiness.mockCorrectCount : 0;

  const unitLabel = `${masteredUnits} of ${readiness.totalUnits} ${
    readiness.totalUnits === 1 ? "unit" : "units"
  } mastered`;

  const practiceLabel = readiness.hasDedicatedPracticeBank
    ? `${practicedCount} ${practicedCount === 1 ? "question" : "questions"} practiced`
    : "No dedicated practice bank yet";

  return (
    <div
      data-subject-readiness-ring="true"
      className="flex flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="text-xs font-bold tracking-wider text-[var(--color-text-primary)] uppercase">
          Study Progress
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--color-text-secondary)]">
          <span>
            <strong
              data-readiness-units-value="true"
              className="font-mono text-[var(--color-text-primary)]"
            >
              {unitLabel}
            </strong>
            {revisingUnits > 0 ? ` (${revisingUnits} revising)` : ""}
          </span>
          <span aria-hidden="true" className="text-[var(--color-text-muted)]">
            ·
          </span>
          <span data-readiness-practice-value="true">
            {readiness.hasDedicatedPracticeBank ? (
              <>
                <strong className="font-mono text-[var(--color-text-primary)]">
                  {practiceLabel}
                </strong>
                {practicedCount > 0 ? ` (${correctCount} correct)` : ""}
              </>
            ) : (
              <span className="text-[var(--color-text-muted)]">
                {practiceLabel}
              </span>
            )}
          </span>
        </div>

        <p className="m-0 text-[0.72rem] leading-snug text-[var(--color-text-muted)]">
          {readiness.notesCount}{" "}
          {readiness.notesCount === 1 ? "unit note" : "unit notes"} ·{" "}
          {readiness.pyqsCount}{" "}
          {readiness.pyqsCount === 1 ? "PYQ set" : "PYQ sets"}
          {!readiness.hasDedicatedPracticeBank
            ? " · Drills link to related fundamentals"
            : !readiness.hasAnyActivity
            ? " · Check off units below or run a practice drill"
            : ""}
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
  const mastered = isHydrated ? readiness.masteredUnits : 0;
  const practiced = isHydrated ? readiness.mockAttemptedCount : 0;

  const badgeTitle = readiness.hasDedicatedPracticeBank
    ? `${mastered} of ${readiness.totalUnits} units mastered · ${practiced} questions practiced`
    : `${mastered} of ${readiness.totalUnits} units mastered · No dedicated practice bank yet`;

  return (
    <span
      data-subject-readiness-badge={subject.slug}
      title={badgeTitle}
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-secondary)]"
    >
      <span className="font-mono tabular-nums text-[var(--color-text-primary)]">
        {mastered}/{readiness.totalUnits}
      </span>
      <span className="text-[0.65rem] font-medium text-[var(--color-text-muted)]">
        units
      </span>
      {readiness.hasDedicatedPracticeBank && practiced > 0 && (
        <>
          <span aria-hidden="true" className="text-[var(--color-text-muted)]">
            ·
          </span>
          <span className="font-mono tabular-nums text-[var(--color-text-primary)]">
            {practiced} Qs
          </span>
        </>
      )}
    </span>
  );
}
