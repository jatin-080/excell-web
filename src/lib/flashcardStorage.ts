const FLASHCARD_MASTERY_KEY = "excell_flashcards_mastery_v1";
const FLASHCARD_MASTERY_EVENT = "excell-flashcards-mastery-change";

export type FlashcardMasteryStatus = "got_it" | "review_again";
export type FlashcardMasteryMap = Record<string, FlashcardMasteryStatus>;

export const EMPTY_FLASHCARD_MASTERY: FlashcardMasteryMap = {};

let cachedRawMastery: string | null = null;
let cachedParsedMastery: FlashcardMasteryMap = EMPTY_FLASHCARD_MASTERY;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function subscribeFlashcardMastery(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(FLASHCARD_MASTERY_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(FLASHCARD_MASTERY_EVENT, handler);
  };
}

export function readFlashcardMastery(): FlashcardMasteryMap {
  if (!isBrowser()) return EMPTY_FLASHCARD_MASTERY;
  try {
    const raw = window.localStorage.getItem(FLASHCARD_MASTERY_KEY);
    if (raw === cachedRawMastery) {
      return cachedParsedMastery;
    }
    if (!raw) {
      cachedRawMastery = null;
      cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
      return EMPTY_FLASHCARD_MASTERY;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      cachedRawMastery = raw;
      cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
      return EMPTY_FLASHCARD_MASTERY;
    }

    const clean: FlashcardMasteryMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === "got_it" || v === "review_again") {
        clean[k] = v;
      }
    }
    cachedRawMastery = raw;
    cachedParsedMastery = clean;
    return clean;
  } catch {
    return EMPTY_FLASHCARD_MASTERY;
  }
}

export function writeFlashcardMastery(
  map: FlashcardMasteryMap
): FlashcardMasteryMap {
  if (!isBrowser()) return map;
  try {
    const serialized = JSON.stringify(map);
    window.localStorage.setItem(FLASHCARD_MASTERY_KEY, serialized);
    cachedRawMastery = serialized;
    cachedParsedMastery = map;
    window.dispatchEvent(new Event(FLASHCARD_MASTERY_EVENT));
  } catch {
    // Ignore storage quota or private mode restrictions gracefully.
  }
  return map;
}

export function clearFlashcardMastery(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(FLASHCARD_MASTERY_KEY);
    cachedRawMastery = null;
    cachedParsedMastery = EMPTY_FLASHCARD_MASTERY;
    window.dispatchEvent(new Event(FLASHCARD_MASTERY_EVENT));
  } catch {
    // Ignore storage errors safely.
  }
}
