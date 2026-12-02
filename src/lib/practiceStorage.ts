import type { QuestionAttemptDetail } from "@/types/quiz";

const BOOKMARKS_STORAGE_KEY = "excell_practice_bookmarks_v1";
const MISTAKES_STORAGE_KEY = "excell_practice_mistakes_v1";
const STUDY_SYNC_USER_KEY = "excell_practice_study_sync_user_v1";
const STUDY_GUEST_DIRTY_KEY = "excell_practice_study_guest_dirty_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function normalizeStudyIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

export function mergeUniqueStudyIds(
  primary: ReadonlyArray<string>,
  secondary: ReadonlyArray<string>
): string[] {
  return normalizeStudyIdList([...primary, ...secondary]);
}

export function haveSameStudyIds(
  a: ReadonlyArray<string>,
  b: ReadonlyArray<string>
): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

function readIdList(storageKey: string): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return normalizeStudyIdList(parsed);
  } catch {
    return [];
  }
}

function writeIdList(
  storageKey: string,
  ids: ReadonlyArray<string>,
  markDirty = true
): string[] {
  const normalized = normalizeStudyIdList(ids);
  if (!isBrowser()) return normalized;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalized));
    if (markDirty) {
      window.localStorage.setItem(STUDY_GUEST_DIRTY_KEY, "1");
    }
  } catch {
    // Ignore storage quota or private browsing restrictions gracefully.
  }
  return normalized;
}

export function markStudySyncedUser(userId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STUDY_SYNC_USER_KEY, userId);
    window.localStorage.removeItem(STUDY_GUEST_DIRTY_KEY);
  } catch {
    // Ignore storage quota or private browsing restrictions gracefully.
  }
}

export function shouldMergeGuestStudyState(userId: string): boolean {
  if (!isBrowser()) return false;
  try {
    const lastSyncedUser = window.localStorage.getItem(STUDY_SYNC_USER_KEY);
    const isGuestDirty =
      window.localStorage.getItem(STUDY_GUEST_DIRTY_KEY) === "1";
    return lastSyncedUser !== userId || isGuestDirty;
  } catch {
    return false;
  }
}

export function writeSyncedStudyCache(
  bookmarkedIds: ReadonlyArray<string>,
  mistakeIds: ReadonlyArray<string>,
  userId?: string
): { bookmarkedIds: string[]; mistakeIds: string[] } {
  const normalizedBookmarks = writeIdList(
    BOOKMARKS_STORAGE_KEY,
    bookmarkedIds,
    false
  );
  const normalizedMistakes = writeIdList(
    MISTAKES_STORAGE_KEY,
    mistakeIds,
    false
  );
  if (userId) {
    markStudySyncedUser(userId);
  }
  return {
    bookmarkedIds: normalizedBookmarks,
    mistakeIds: normalizedMistakes,
  };
}

export function readBookmarkedIds(): string[] {
  return readIdList(BOOKMARKS_STORAGE_KEY);
}

export function writeBookmarkedIds(ids: ReadonlyArray<string>): string[] {
  return writeIdList(BOOKMARKS_STORAGE_KEY, ids, true);
}

export function toggleBookmarkedId(questionId: string): string[] {
  const trimmed = questionId.trim();
  if (!trimmed) return readBookmarkedIds();

  const current = readBookmarkedIds();
  const exists = current.includes(trimmed);
  const next = exists
    ? current.filter((id) => id !== trimmed)
    : [trimmed, ...current];

  return writeBookmarkedIds(next);
}

export function readMistakeIds(): string[] {
  return readIdList(MISTAKES_STORAGE_KEY);
}

export function writeMistakeIds(ids: ReadonlyArray<string>): string[] {
  return writeIdList(MISTAKES_STORAGE_KEY, ids, true);
}

/**
 * Reconciles the persisted Mistake Notebook after an exam submission:
 * - Adds any question answered incorrectly (`isAttempted && !isCorrect`)
 * - Removes any question subsequently answered correctly (`isAttempted && isCorrect`)
 * - Leaves unattempted questions unchanged
 */
export function reconcileMistakesFromAttempt(
  details: ReadonlyArray<
    Pick<QuestionAttemptDetail, "questionId" | "isAttempted" | "isCorrect">
  >
): string[] {
  const currentSet = new Set(readMistakeIds());

  for (const detail of details) {
    if (!detail.isAttempted) continue;
    const qId = detail.questionId.trim();
    if (!qId) continue;

    if (detail.isCorrect) {
      currentSet.delete(qId);
    } else {
      currentSet.add(qId);
    }
  }

  return writeMistakeIds(Array.from(currentSet));
}
