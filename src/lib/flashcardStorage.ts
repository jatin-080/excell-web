const FLASHCARD_MASTERY_KEY = "excell_flashcards_mastery_v1";
const FLASHCARD_MASTERY_EVENT = "excell-flashcards-mastery-change";
const FLASHCARD_DAILY_KEY = "excell_flashcards_daily_goal_v1";
const FLASHCARD_DAILY_EVENT = "excell-flashcards-daily-change";

export const FLASHCARD_DAILY_GOAL_TARGET = 10;

export type FlashcardMasteryStatus = "got_it" | "review_again";
export type FlashcardMasteryMap = Record<string, FlashcardMasteryStatus>;

export type LeitnerBox = 1 | 2 | 3 | 4;
export type LeitnerIntervalDays = 0 | 2 | 5 | 14;

export interface FlashcardProgressEntry {
  status: FlashcardMasteryStatus;
  box: LeitnerBox;
  intervalDays: LeitnerIntervalDays;
  nextDueAt: string; // YYYY-MM-DD
  updatedAt: string; // ISO string
}

export type FlashcardProgressMap = Record<string, FlashcardProgressEntry>;

export interface FlashcardDailyReview {
  date: string; // YYYY-MM-DD
  reviewedCount: number;
}

export const EMPTY_FLASHCARD_MASTERY: FlashcardMasteryMap = {};
export const EMPTY_FLASHCARD_PROGRESS: FlashcardProgressMap = {};
const EMPTY_DAILY_REVIEW: FlashcardDailyReview = { date: "", reviewedCount: 0 };

let cachedRawProgress: string | null | undefined = undefined;
let cachedParsedProgress: FlashcardProgressMap = EMPTY_FLASHCARD_PROGRESS;
let cachedParsedMastery: FlashcardMasteryMap = EMPTY_FLASHCARD_MASTERY;
let cachedRawDaily: string | null | undefined = undefined;
let cachedParsedDaily: FlashcardDailyReview = EMPTY_DAILY_REVIEW;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, "0");
  const rd = String(dt.getDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

function intervalForBox(box: LeitnerBox): LeitnerIntervalDays {
  switch (box) {
    case 4:
      return 14;
    case 3:
      return 5;
    case 2:
      return 2;
    case 1:
    default:
      return 0;
  }
}

export function getLeitnerIntervalLabel(
  entry: FlashcardProgressEntry | undefined
): string {
  if (!entry || entry.intervalDays === 0) return "Today";
  return `${entry.intervalDays}d`;
}

export function isCardDueToday(
  entry: FlashcardProgressEntry | undefined,
  todayYmd = getTodayDateString()
): boolean {
  if (!entry) return true;
  if (entry.status === "review_again" || entry.box === 1) return true;
  return entry.nextDueAt.slice(0, 10) <= todayYmd;
}

function normalizeEntry(raw: unknown): FlashcardProgressEntry | null {
  const today = getTodayDateString();
  if (raw === "got_it") {
    return {
      status: "got_it",
      box: 2,
      intervalDays: 2,
      nextDueAt: addDaysToYmd(today, 2),
      updatedAt: `${today}T00:00:00.000Z`,
    };
  }
  if (raw === "review_again") {
    return {
      status: "review_again",
      box: 1,
      intervalDays: 0,
      nextDueAt: today,
      updatedAt: `${today}T00:00:00.000Z`,
    };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Partial<FlashcardProgressEntry>;
  const status: FlashcardMasteryStatus =
    obj.status === "got_it" ? "got_it" : "review_again";
  const box: LeitnerBox =
    obj.box === 4 || obj.box === 3 || obj.box === 2 || obj.box === 1
      ? obj.box
      : status === "got_it"
      ? 2
      : 1;
  const intervalDays = intervalForBox(box);
  const nextDueAt =
    typeof obj.nextDueAt === "string" && obj.nextDueAt.length >= 10
      ? obj.nextDueAt.slice(0, 10)
      : addDaysToYmd(today, intervalDays);
  const updatedAt =
    typeof obj.updatedAt === "string" ? obj.updatedAt : `${today}T00:00:00.000Z`;
  return { status, box, intervalDays, nextDueAt, updatedAt };
}

function parseStoredProgress(): {
  progress: FlashcardProgressMap;
  mastery: FlashcardMasteryMap;
} {
  if (!isBrowser()) {
    return {
      progress: EMPTY_FLASHCARD_PROGRESS,
      mastery: EMPTY_FLASHCARD_MASTERY,
    };
  }
  try {
    const raw = window.localStorage.getItem(FLASHCARD_MASTERY_KEY);
    if (raw === cachedRawProgress) {
      return {
        progress: cachedParsedProgress,
        mastery: cachedParsedMastery,
      };
    }
    cachedRawProgress = raw;
    if (!raw) {
      cachedParsedProgress = EMPTY_FLASHCARD_PROGRESS;
      cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
      return {
        progress: EMPTY_FLASHCARD_PROGRESS,
        mastery: EMPTY_FLASHCARD_MASTERY,
      };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      cachedParsedProgress = EMPTY_FLASHCARD_PROGRESS;
      cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
      return {
        progress: EMPTY_FLASHCARD_PROGRESS,
        mastery: EMPTY_FLASHCARD_MASTERY,
      };
    }

    const cleanProgress: FlashcardProgressMap = {};
    const cleanMastery: FlashcardMasteryMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      const normalized = normalizeEntry(v);
      if (normalized) {
        cleanProgress[k] = normalized;
        cleanMastery[k] = normalized.status;
      }
    }
    cachedParsedProgress = cleanProgress;
    cachedParsedMastery = cleanMastery;
    return { progress: cleanProgress, mastery: cleanMastery };
  } catch {
    cachedRawProgress = undefined;
    cachedParsedProgress = EMPTY_FLASHCARD_PROGRESS;
    cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
    return {
      progress: EMPTY_FLASHCARD_PROGRESS,
      mastery: EMPTY_FLASHCARD_MASTERY,
    };
  }
}

export function subscribeFlashcardMastery(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === FLASHCARD_MASTERY_KEY) {
      cachedRawProgress = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedRawProgress = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(FLASHCARD_MASTERY_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(FLASHCARD_MASTERY_EVENT, handleCustom);
  };
}

export function readFlashcardProgress(): FlashcardProgressMap {
  return parseStoredProgress().progress;
}

export function readFlashcardMastery(): FlashcardMasteryMap {
  return parseStoredProgress().mastery;
}

export function writeFlashcardProgress(
  map: FlashcardProgressMap
): FlashcardProgressMap {
  if (!isBrowser()) return map;
  try {
    const serialized = JSON.stringify(map);
    window.localStorage.setItem(FLASHCARD_MASTERY_KEY, serialized);
    const mastery: FlashcardMasteryMap = {};
    for (const [k, v] of Object.entries(map)) {
      mastery[k] = v.status;
    }
    cachedRawProgress = serialized;
    cachedParsedProgress = map;
    cachedParsedMastery = mastery;
    window.dispatchEvent(new Event(FLASHCARD_MASTERY_EVENT));
  } catch {
    // Ignore storage quota restrictions safely.
  }
  return map;
}

export function writeFlashcardMastery(
  map: FlashcardMasteryMap
): FlashcardMasteryMap {
  const nextProgress: FlashcardProgressMap = {};
  for (const [k, v] of Object.entries(map)) {
    const entry = normalizeEntry(v);
    if (entry) nextProgress[k] = entry;
  }
  writeFlashcardProgress(nextProgress);
  return map;
}

export function recordCardRating(
  cardId: string,
  status: FlashcardMasteryStatus
): FlashcardProgressMap {
  const current = readFlashcardProgress();
  const prevEntry = current[cardId];
  const today = getTodayDateString();

  let nextBox: LeitnerBox;
  if (status === "review_again") {
    nextBox = 1;
  } else {
    const baseBox = prevEntry?.status === "got_it" ? prevEntry.box : 1;
    nextBox = Math.min(4, baseBox + 1) as LeitnerBox;
  }

  const intervalDays = intervalForBox(nextBox);
  const nextMap: FlashcardProgressMap = {
    ...current,
    [cardId]: {
      status,
      box: nextBox,
      intervalDays,
      nextDueAt: addDaysToYmd(today, intervalDays),
      updatedAt: new Date().toISOString(),
    },
  };

  writeFlashcardProgress(nextMap);
  incrementDailyReviewCount();
  return nextMap;
}

export function recordLeitnerBoxRating(
  cardId: string,
  box: LeitnerBox
): FlashcardProgressMap {
  const current = readFlashcardProgress();
  const today = getTodayDateString();
  const status: FlashcardMasteryStatus =
    box === 1 ? "review_again" : "got_it";
  const intervalDays = intervalForBox(box);
  const nextMap: FlashcardProgressMap = {
    ...current,
    [cardId]: {
      status,
      box,
      intervalDays,
      nextDueAt: addDaysToYmd(today, intervalDays),
      updatedAt: new Date().toISOString(),
    },
  };

  writeFlashcardProgress(nextMap);
  incrementDailyReviewCount();
  return nextMap;
}

export function clearFlashcardMastery(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(FLASHCARD_MASTERY_KEY);
    cachedRawProgress = null;
    cachedParsedProgress = EMPTY_FLASHCARD_PROGRESS;
    cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
    window.dispatchEvent(new Event(FLASHCARD_MASTERY_EVENT));
  } catch {
    // Ignore storage errors safely.
  }
}

export function subscribeFlashcardDailyReview(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === FLASHCARD_DAILY_KEY) {
      cachedRawDaily = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedRawDaily = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(FLASHCARD_DAILY_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(FLASHCARD_DAILY_EVENT, handleCustom);
  };
}

export function readFlashcardDailyReview(): FlashcardDailyReview {
  if (!isBrowser()) return EMPTY_DAILY_REVIEW;
  const today = getTodayDateString();
  try {
    const raw = window.localStorage.getItem(FLASHCARD_DAILY_KEY);
    if (raw === cachedRawDaily) {
      return cachedParsedDaily.date === today
        ? cachedParsedDaily
        : EMPTY_DAILY_REVIEW;
    }
    cachedRawDaily = raw;
    if (!raw) {
      cachedParsedDaily = EMPTY_DAILY_REVIEW;
      return EMPTY_DAILY_REVIEW;
    }
    const parsed = JSON.parse(raw) as Partial<FlashcardDailyReview>;
    if (
      parsed &&
      parsed.date === today &&
      typeof parsed.reviewedCount === "number" &&
      Number.isFinite(parsed.reviewedCount)
    ) {
      cachedParsedDaily = {
        date: today,
        reviewedCount: Math.max(0, Math.round(parsed.reviewedCount)),
      };
      return cachedParsedDaily;
    }
    cachedParsedDaily = EMPTY_DAILY_REVIEW;
    return EMPTY_DAILY_REVIEW;
  } catch {
    cachedRawDaily = undefined;
    cachedParsedDaily = EMPTY_DAILY_REVIEW;
    return EMPTY_DAILY_REVIEW;
  }
}

function incrementDailyReviewCount(): void {
  if (!isBrowser()) return;
  try {
    const today = getTodayDateString();
    const cur = readFlashcardDailyReview();
    const next: FlashcardDailyReview = {
      date: today,
      reviewedCount: (cur.date === today ? cur.reviewedCount : 0) + 1,
    };
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(FLASHCARD_DAILY_KEY, serialized);
    cachedRawDaily = serialized;
    cachedParsedDaily = next;
    window.dispatchEvent(new Event(FLASHCARD_DAILY_EVENT));
  } catch {
    // Ignore storage errors cleanly.
  }
}
