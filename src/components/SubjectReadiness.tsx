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

// A self-reported checklist is useful; a blended “readiness percentage” is not
// an exam prediction, especially when practice buckets cover several subjects.
export function SubjectReadinessRing({ readiness, isHydrated = true }: {
  readiness: SubjectReadinessBreakdown; isHydrated?: boolean;
}) {
  return <div className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
    <p className="m-0 font-medium">{isHydrated ? readiness.masteredUnits : 0} of {readiness.totalUnits} topics marked reviewed</p>
    <p className="mb-0 mt-1 text-[var(--color-text-secondary)]">Your own checklist. Use a practice session to check what you remember.</p>
  </div>;
}

export function SubjectReadinessBadge({ subject }: { subject: SubjectRecord }) {
  const { isHydrated, readiness } = useSubjectReadiness(subject);
  if (!isHydrated || !readiness.masteredUnits) return null;
  return <span className="text-xs text-[var(--color-text-secondary)]">{readiness.masteredUnits}/{readiness.totalUnits} topics reviewed</span>;
}
