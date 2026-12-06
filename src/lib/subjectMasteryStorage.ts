import { studyStorage } from "@/lib/studyStorage";
import { FLASHCARDS, type FlashcardSubject } from "@/data/flashcards";
import type { SubjectRecord } from "@/data/subjects";
import {
  readCustomFlashcards,
  readFlashcardProgress,
  type CustomFlashcardItem,
  type FlashcardProgressMap,
} from "@/lib/flashcardStorage";
import {
  readAttemptTopicSummariesSnapshot,
  type AttemptTopicSummary,
} from "@/lib/practiceStorage";

export type SyllabusUnitStatus = "not_started" | "revising" | "mastered";

export type SubjectActivityType = "note" | "pyq" | "mock";

export interface SubjectLastActivity {
  title: string;
  type: SubjectActivityType;
  route: string;
  timestamp: string;
}

export interface SubjectMasteryRecord {
  unitStatuses: Record<string, SyllabusUnitStatus>;
  lastActivity?: SubjectLastActivity;
}

export type SubjectMasteryState = Record<string, SubjectMasteryRecord>;

export interface SubjectReadinessBreakdown {
  score: number;
  unitsPct: number;
  masteredUnits: number;
  revisingUnits: number;
  totalUnits: number;
  mockAccuracyPct: number | null;
  mockAttemptedCount: number;
  flashcardsPct: number;
  flashcardsGotItCount: number;
  flashcardsTotalCount: number;
  hasAnyActivity: boolean;
}

export const SUBJECT_MASTERY_STORAGE_KEY = "excell_subject_mastery_v1";
export const SUBJECT_MASTERY_CHANGE_EVENT = "excell-subject-mastery-change";
export const EMPTY_SUBJECT_MASTERY_STATE: SubjectMasteryState = {};

let cachedRawMastery: string | null | undefined = undefined;
let cachedParsedMastery: SubjectMasteryState = EMPTY_SUBJECT_MASTERY_STATE;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isValidUnitStatus(val: unknown): val is SyllabusUnitStatus {
  return val === "not_started" || val === "revising" || val === "mastered";
}

function isValidActivityType(val: unknown): val is SubjectActivityType {
  return val === "note" || val === "pyq" || val === "mock";
}

function isValidLastActivity(raw: unknown): raw is SubjectLastActivity {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const obj = raw as Partial<SubjectLastActivity>;
  return (
    typeof obj.title === "string" &&
    obj.title.trim().length > 0 &&
    isValidActivityType(obj.type) &&
    typeof obj.route === "string" &&
    obj.route.trim().length > 0 &&
    typeof obj.timestamp === "string"
  );
}

function normalizeSubjectMasteryState(raw: unknown): SubjectMasteryState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_SUBJECT_MASTERY_STATE;
  }

  const clean: SubjectMasteryState = {};
  for (const [slug, recordRaw] of Object.entries(raw)) {
    if (!slug.trim() || !recordRaw || typeof recordRaw !== "object" || Array.isArray(recordRaw)) {
      continue;
    }
    const rec = recordRaw as Partial<SubjectMasteryRecord>;
    const unitStatuses: Record<string, SyllabusUnitStatus> = {};
    if (
      rec.unitStatuses &&
      typeof rec.unitStatuses === "object" &&
      !Array.isArray(rec.unitStatuses)
    ) {
      for (const [topicKey, status] of Object.entries(rec.unitStatuses)) {
        if (topicKey.trim() && isValidUnitStatus(status)) {
          unitStatuses[topicKey] = status;
        }
      }
    }

    const normalizedRec: SubjectMasteryRecord = { unitStatuses };
    if (isValidLastActivity(rec.lastActivity)) {
      normalizedRec.lastActivity = {
        title: rec.lastActivity.title.trim(),
        type: rec.lastActivity.type,
        route: rec.lastActivity.route.trim(),
        timestamp: rec.lastActivity.timestamp,
      };
    }

    if (
      Object.keys(normalizedRec.unitStatuses).length > 0 ||
      normalizedRec.lastActivity
    ) {
      clean[slug] = normalizedRec;
    }
  }

  return clean;
}

export function subscribeSubjectMastery(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key == null || event.key === studyStorage.key(SUBJECT_MASTERY_STORAGE_KEY)) {
      cachedRawMastery = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedRawMastery = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(SUBJECT_MASTERY_CHANGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SUBJECT_MASTERY_CHANGE_EVENT, handleCustom);
  };
}

export function readSubjectMasteryState(): SubjectMasteryState {
  if (!isBrowser()) return EMPTY_SUBJECT_MASTERY_STATE;
  try {
    const raw = studyStorage.getItem(SUBJECT_MASTERY_STORAGE_KEY);
    if (raw === cachedRawMastery) {
      return cachedParsedMastery;
    }
    cachedRawMastery = raw;
    if (!raw) {
      cachedParsedMastery = EMPTY_SUBJECT_MASTERY_STATE;
      return EMPTY_SUBJECT_MASTERY_STATE;
    }
    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeSubjectMasteryState(parsed);
    cachedParsedMastery = normalized;
    return normalized;
  } catch {
    cachedRawMastery = undefined;
    cachedParsedMastery = EMPTY_SUBJECT_MASTERY_STATE;
    return EMPTY_SUBJECT_MASTERY_STATE;
  }
}

export function writeSubjectMasteryState(
  nextState: SubjectMasteryState
): SubjectMasteryState {
  const clean = normalizeSubjectMasteryState(nextState);
  if (!isBrowser()) return clean;
  try {
    const serialized = JSON.stringify(clean);
    studyStorage.setItem(SUBJECT_MASTERY_STORAGE_KEY, serialized);
    cachedRawMastery = serialized;
    cachedParsedMastery = clean;
    window.dispatchEvent(new Event(SUBJECT_MASTERY_CHANGE_EVENT));
  } catch {
    // Ignore storage quota restrictions cleanly.
  }
  return clean;
}

export function getSubjectUnitStatus(
  state: SubjectMasteryState,
  subjectSlug: string,
  topic: string
): SyllabusUnitStatus {
  const status = state[subjectSlug]?.unitStatuses?.[topic];
  return isValidUnitStatus(status) ? status : "not_started";
}

export function getNextUnitStatus(
  current: SyllabusUnitStatus
): SyllabusUnitStatus {
  switch (current) {
    case "not_started":
      return "revising";
    case "revising":
      return "mastered";
    case "mastered":
    default:
      return "not_started";
  }
}

export function cycleSubjectUnitStatus(
  subjectSlug: string,
  topic: string
): SyllabusUnitStatus {
  const state = readSubjectMasteryState();
  const currentRecord = state[subjectSlug] ?? { unitStatuses: {} };
  const currentStatus = getSubjectUnitStatus(state, subjectSlug, topic);
  const nextStatus = getNextUnitStatus(currentStatus);

  const nextUnitStatuses = { ...currentRecord.unitStatuses };
  if (nextStatus === "not_started") {
    delete nextUnitStatuses[topic];
  } else {
    nextUnitStatuses[topic] = nextStatus;
  }

  const nextState: SubjectMasteryState = {
    ...state,
    [subjectSlug]: {
      ...currentRecord,
      unitStatuses: nextUnitStatuses,
    },
  };

  writeSubjectMasteryState(nextState);
  return nextStatus;
}

export function recordSubjectLastActivity(
  subjectSlug: string,
  activity: Omit<SubjectLastActivity, "timestamp"> & { timestamp?: string }
): void {
  if (!isBrowser() || !subjectSlug.trim()) return;
  const state = readSubjectMasteryState();
  const currentRecord = state[subjectSlug] ?? { unitStatuses: {} };

  const nextActivity: SubjectLastActivity = {
    title: activity.title.trim(),
    type: activity.type,
    route: activity.route.trim(),
    timestamp: activity.timestamp ?? new Date().toISOString(),
  };

  // Avoid unnecessary churn if identical activity was just recorded within 10s
  const prev = currentRecord.lastActivity;
  if (
    prev &&
    prev.type === nextActivity.type &&
    prev.route === nextActivity.route &&
    prev.title === nextActivity.title
  ) {
    const prevMs = Date.parse(prev.timestamp);
    const nextMs = Date.parse(nextActivity.timestamp);
    if (Number.isFinite(prevMs) && Number.isFinite(nextMs) && Math.abs(nextMs - prevMs) < 10_000) {
      return;
    }
  }

  writeSubjectMasteryState({
    ...state,
    [subjectSlug]: {
      ...currentRecord,
      lastActivity: nextActivity,
    },
  });
}

export function resolveFlashcardDeckForSubject(
  subject: Pick<SubjectRecord, "slug" | "practiceSubject">
): FlashcardSubject {
  if (
    subject.slug === "signals-and-systems" ||
    subject.slug === "digital-signal-processing"
  ) {
    return "Signals & Systems";
  }
  return subject.practiceSubject;
}

export function computeSubjectReadiness(
  subject: SubjectRecord,
  options?: {
    masteryState?: SubjectMasteryState;
    attemptSummaries?: ReadonlyArray<AttemptTopicSummary>;
    flashcardProgress?: FlashcardProgressMap;
    customFlashcards?: ReadonlyArray<CustomFlashcardItem>;
  }
): SubjectReadinessBreakdown {
  const masteryState = options?.masteryState ?? readSubjectMasteryState();
  const attemptSummaries =
    options?.attemptSummaries ?? readAttemptTopicSummariesSnapshot();
  const flashcardProgress =
    options?.flashcardProgress ?? readFlashcardProgress();
  const customFlashcards = options?.customFlashcards ?? readCustomFlashcards();

  // 1. Syllabus units progress (40% weight)
  const totalUnits = subject.topics.length;
  let unitPoints = 0;
  let masteredUnits = 0;
  let revisingUnits = 0;

  for (const topic of subject.topics) {
    const st = getSubjectUnitStatus(masteryState, subject.slug, topic);
    if (st === "mastered") {
      unitPoints += 1;
      masteredUnits += 1;
    } else if (st === "revising") {
      unitPoints += 0.5;
      revisingUnits += 1;
    }
  }

  const unitsPct =
    totalUnits > 0 ? Math.round((unitPoints / totalUnits) * 100) : 0;

  // 2. Practice mock accuracy for subject.practiceSubject (35% weight)
  let mockAttemptedCount = 0;
  let mockCorrectCount = 0;
  for (const summary of attemptSummaries) {
    for (const stat of summary.topics) {
      if (stat.subject === subject.practiceSubject) {
        mockAttemptedCount += stat.attemptedCount;
        mockCorrectCount += stat.correctCount;
      }
    }
  }

  const mockAccuracyPct =
    mockAttemptedCount > 0
      ? Math.round((mockCorrectCount / mockAttemptedCount) * 100)
      : null;

  // 3. Flashcard mastery for subject deck (25% weight)
  const deckSubject = resolveFlashcardDeckForSubject(subject);
  const deckCards = [
    ...customFlashcards.filter((c) => c.subject === deckSubject),
    ...FLASHCARDS.filter((c) => c.subject === deckSubject),
  ];

  let flashcardsGotItCount = 0;
  for (const card of deckCards) {
    if (flashcardProgress[card.id]?.status === "got_it") {
      flashcardsGotItCount += 1;
    }
  }
  const flashcardsTotalCount = deckCards.length;
  const flashcardsPct =
    flashcardsTotalCount > 0
      ? Math.round((flashcardsGotItCount / flashcardsTotalCount) * 100)
      : 0;

  const score = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        unitsPct * 0.4 + (mockAccuracyPct ?? 0) * 0.35 + flashcardsPct * 0.25
      )
    )
  );

  const hasAnyActivity =
    masteredUnits > 0 ||
    revisingUnits > 0 ||
    mockAttemptedCount > 0 ||
    flashcardsGotItCount > 0 ||
    Boolean(masteryState[subject.slug]?.lastActivity);

  return {
    score,
    unitsPct,
    masteredUnits,
    revisingUnits,
    totalUnits,
    mockAccuracyPct,
    mockAttemptedCount,
    flashcardsPct,
    flashcardsGotItCount,
    flashcardsTotalCount,
    hasAnyActivity,
  };
}
