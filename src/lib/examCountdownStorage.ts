import { studyStorage } from "@/lib/studyStorage";
export interface ExamCountdownEntry {
  id: string;
  label: string;
  dateYmd: string; // YYYY-MM-DD
}

export const EXAM_COUNTDOWN_STORAGE_KEY = "excell_exam_countdowns_v1";
export const EXAM_COUNTDOWN_EVENT = "excell-exam-countdowns-change";
export const MAX_EXAM_COUNTDOWNS = 3;

const EMPTY_COUNTDOWNS: ExamCountdownEntry[] = [];

let cachedRaw: string | null | undefined = undefined;
let cachedParsed: ExamCountdownEntry[] = EMPTY_COUNTDOWNS;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isValidEntry(raw: unknown): raw is ExamCountdownEntry {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const obj = raw as Partial<ExamCountdownEntry>;
  return (
    typeof obj.id === "string" &&
    obj.id.trim().length > 0 &&
    typeof obj.label === "string" &&
    obj.label.trim().length > 0 &&
    typeof obj.dateYmd === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(obj.dateYmd)
  );
}

export function subscribeExamCountdowns(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key == null || event.key === studyStorage.key(EXAM_COUNTDOWN_STORAGE_KEY)) {
      cachedRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(EXAM_COUNTDOWN_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(EXAM_COUNTDOWN_EVENT, handleCustom);
  };
}

export function readExamCountdowns(): ExamCountdownEntry[] {
  if (!isBrowser()) return EMPTY_COUNTDOWNS;
  try {
    const raw = studyStorage.getItem(EXAM_COUNTDOWN_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_COUNTDOWNS;
      return EMPTY_COUNTDOWNS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_COUNTDOWNS;
      return EMPTY_COUNTDOWNS;
    }
    const clean = parsed
      .filter(isValidEntry)
      .slice(0, MAX_EXAM_COUNTDOWNS)
      .sort((a, b) => a.dateYmd.localeCompare(b.dateYmd));
    cachedParsed = clean;
    return clean;
  } catch {
    cachedRaw = undefined;
    cachedParsed = EMPTY_COUNTDOWNS;
    return EMPTY_COUNTDOWNS;
  }
}

export function writeExamCountdowns(
  entries: ReadonlyArray<ExamCountdownEntry>
): ExamCountdownEntry[] {
  const clean = entries
    .filter(isValidEntry)
    .slice(0, MAX_EXAM_COUNTDOWNS)
    .sort((a, b) => a.dateYmd.localeCompare(b.dateYmd));

  if (!isBrowser()) return clean;
  try {
    const serialized = JSON.stringify(clean);
    studyStorage.setItem(EXAM_COUNTDOWN_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = clean;
    window.dispatchEvent(new Event(EXAM_COUNTDOWN_EVENT));
  } catch {
    // Ignore storage quota errors gracefully.
  }
  return clean;
}

export function addExamCountdown(
  label: string,
  dateYmd: string
): ExamCountdownEntry[] {
  const cleanLabel = label.trim().slice(0, 28);
  if (!cleanLabel || !/^\d{4}-\d{2}-\d{2}$/.test(dateYmd)) {
    return readExamCountdowns();
  }
  const current = readExamCountdowns();
  const filtered = current.filter(
    (item) => item.label.toLowerCase() !== cleanLabel.toLowerCase()
  );
  const next: ExamCountdownEntry[] = [
    ...filtered,
    {
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      dateYmd,
    },
  ].slice(0, MAX_EXAM_COUNTDOWNS);

  return writeExamCountdowns(next);
}

export function removeExamCountdown(id: string): ExamCountdownEntry[] {
  const current = readExamCountdowns();
  return writeExamCountdowns(current.filter((item) => item.id !== id));
}

export function computeDaysLeft(dateYmd: string, today = new Date()): number {
  const [y, m, d] = dateYmd.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const targetUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  return Math.round((targetUtc - todayUtc) / 86_400_000);
}

export function getSuggestedExamDateYmd(offsetDays: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
