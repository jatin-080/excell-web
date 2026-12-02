import type { QuestionAttemptDetail } from "@/types/quiz";

const BOOKMARKS_STORAGE_KEY = "excell_practice_bookmarks_v1";
const MISTAKES_STORAGE_KEY = "excell_practice_mistakes_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function normalizeIdList(raw: unknown): string[] {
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

function readIdList(storageKey: string): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return normalizeIdList(parsed);
  } catch {
    return [];
  }
}

function writeIdList(storageKey: string, ids: ReadonlyArray<string>): string[] {
  const normalized = normalizeIdList(ids);
  if (!isBrowser()) return normalized;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or private browsing restrictions gracefully.
  }
  return normalized;
}

export function readBookmarkedIds(): string[] {
  return readIdList(BOOKMARKS_STORAGE_KEY);
}

export function writeBookmarkedIds(ids: ReadonlyArray<string>): string[] {
  return writeIdList(BOOKMARKS_STORAGE_KEY, ids);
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
  return writeIdList(MISTAKES_STORAGE_KEY, ids);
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
