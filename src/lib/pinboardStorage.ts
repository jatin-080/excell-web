import { studyStorage } from "@/lib/studyStorage";
export type PinboardSourceType = "note" | "flashcard" | "pyq";

export interface PinnedFormulaItem {
  id: string;
  sourceType: PinboardSourceType;
  subject: string;
  title: string;
  content: string;
  note?: string;
  href: string;
  pinnedAt: string;
}

export const PINBOARD_STORAGE_KEY = "excell_exam_pinboard_v1";
export const PINBOARD_CHANGE_EVENT = "excell-exam-pinboard-change";

const EMPTY_PINBOARD: PinnedFormulaItem[] = [];

let cachedRaw: string | null | undefined = undefined;
let cachedParsed: PinnedFormulaItem[] = EMPTY_PINBOARD;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isValidPinItem(raw: unknown): raw is PinnedFormulaItem {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const obj = raw as Partial<PinnedFormulaItem>;
  return (
    typeof obj.id === "string" &&
    obj.id.trim().length > 0 &&
    (obj.sourceType === "note" ||
      obj.sourceType === "flashcard" ||
      obj.sourceType === "pyq") &&
    typeof obj.subject === "string" &&
    typeof obj.title === "string" &&
    typeof obj.content === "string" &&
    typeof obj.href === "string"
  );
}

export function subscribePinboard(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key == null || event.key === studyStorage.key(PINBOARD_STORAGE_KEY)) {
      cachedRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(PINBOARD_CHANGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PINBOARD_CHANGE_EVENT, handleCustom);
  };
}

export function readPinboardItems(): PinnedFormulaItem[] {
  if (!isBrowser()) return EMPTY_PINBOARD;
  try {
    const raw = studyStorage.getItem(PINBOARD_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_PINBOARD;
      return EMPTY_PINBOARD;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_PINBOARD;
      return EMPTY_PINBOARD;
    }
    const clean = parsed.filter(isValidPinItem);
    cachedParsed = clean;
    return clean;
  } catch {
    cachedRaw = undefined;
    cachedParsed = EMPTY_PINBOARD;
    return EMPTY_PINBOARD;
  }
}

export function writePinboardItems(
  items: ReadonlyArray<PinnedFormulaItem>
): PinnedFormulaItem[] {
  const clean = items.filter(isValidPinItem);
  if (!isBrowser()) return clean;
  try {
    const serialized = JSON.stringify(clean);
    studyStorage.setItem(PINBOARD_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = clean;
    window.dispatchEvent(new Event(PINBOARD_CHANGE_EVENT));
  } catch {
    // Ignore storage quota restrictions gracefully.
  }
  return clean;
}

export function togglePinboardItem(
  item: Omit<PinnedFormulaItem, "pinnedAt">
): { pinned: boolean; items: PinnedFormulaItem[] } {
  const current = readPinboardItems();
  const exists = current.some((entry) => entry.id === item.id);
  if (exists) {
    const next = writePinboardItems(
      current.filter((entry) => entry.id !== item.id)
    );
    return { pinned: false, items: next };
  }
  const nextItem: PinnedFormulaItem = {
    ...item,
    pinnedAt: new Date().toISOString(),
  };
  const next = writePinboardItems([nextItem, ...current]);
  return { pinned: true, items: next };
}

export function movePinboardItem(
  id: string,
  direction: "up" | "down"
): PinnedFormulaItem[] {
  const current = [...readPinboardItems()];
  const index = current.findIndex((entry) => entry.id === id);
  if (index === -1) return current;
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= current.length) return current;
  const tmp = current[index];
  current[index] = current[targetIndex];
  current[targetIndex] = tmp;
  return writePinboardItems(current);
}

export function removePinboardItem(id: string): PinnedFormulaItem[] {
  const current = readPinboardItems();
  return writePinboardItems(current.filter((entry) => entry.id !== id));
}

export function clearPinboard(): void {
  writePinboardItems([]);
}
