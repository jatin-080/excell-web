import { studyStorage } from "@/lib/studyStorage";
export type ReaderFontSize = "sm" | "base" | "lg" | "xl";
export type ReaderPaperTint = "white" | "sepia" | "night";

export interface ReaderSettings {
  fontSize: ReaderFontSize;
  paperTint: ReaderPaperTint;
}

export const READER_SETTINGS_KEY = "excell_reader_settings_v1";
export const READER_SETTINGS_EVENT = "excell-reader-settings-change";
export const STUDY_DESK_SCRATCHPAD_KEY = "excell_study_desk_scratchpad_v1";
export const STUDY_DESK_SCRATCHPAD_EVENT = "excell-study-desk-scratchpad-change";

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontSize: "base",
  paperTint: "white",
};

const FONT_SCALE_ORDER: readonly ReaderFontSize[] = ["sm", "base", "lg", "xl"];

let cachedSettingsRaw: string | null | undefined = undefined;
let cachedSettingsVal: ReaderSettings = DEFAULT_READER_SETTINGS;

let cachedScratchRaw: string | null | undefined = undefined;
let cachedScratchVal = "";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function subscribeReaderSettings(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key == null || event.key === studyStorage.key(READER_SETTINGS_KEY)) {
      cachedSettingsRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedSettingsRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(READER_SETTINGS_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(READER_SETTINGS_EVENT, handleCustom);
  };
}

export function readReaderSettings(): ReaderSettings {
  if (!isBrowser()) return DEFAULT_READER_SETTINGS;
  try {
    const raw = studyStorage.getItem(READER_SETTINGS_KEY);
    if (raw === cachedSettingsRaw) {
      return cachedSettingsVal;
    }
    cachedSettingsRaw = raw;
    if (!raw) {
      cachedSettingsVal = DEFAULT_READER_SETTINGS;
      return DEFAULT_READER_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    const fontSize: ReaderFontSize =
      parsed.fontSize === "sm" ||
      parsed.fontSize === "base" ||
      parsed.fontSize === "lg" ||
      parsed.fontSize === "xl"
        ? parsed.fontSize
        : "base";
    const paperTint: ReaderPaperTint =
      parsed.paperTint === "white" ||
      parsed.paperTint === "sepia" ||
      parsed.paperTint === "night"
        ? parsed.paperTint
        : "white";
    cachedSettingsVal = { fontSize, paperTint };
    return cachedSettingsVal;
  } catch {
    cachedSettingsRaw = undefined;
    cachedSettingsVal = DEFAULT_READER_SETTINGS;
    return DEFAULT_READER_SETTINGS;
  }
}

export function writeReaderSettings(next: ReaderSettings): ReaderSettings {
  if (!isBrowser()) return next;
  try {
    const serialized = JSON.stringify(next);
    studyStorage.setItem(READER_SETTINGS_KEY, serialized);
    cachedSettingsRaw = serialized;
    cachedSettingsVal = next;
    window.dispatchEvent(new Event(READER_SETTINGS_EVENT));
  } catch {
    // Ignore storage errors safely.
  }
  return next;
}

export function stepReaderFontSize(delta: -1 | 1): ReaderSettings {
  const cur = readReaderSettings();
  const idx = FONT_SCALE_ORDER.indexOf(cur.fontSize);
  const nextIdx = Math.max(
    0,
    Math.min(FONT_SCALE_ORDER.length - 1, idx + delta)
  );
  return writeReaderSettings({ ...cur, fontSize: FONT_SCALE_ORDER[nextIdx] });
}

export function setReaderPaperTint(paperTint: ReaderPaperTint): ReaderSettings {
  const cur = readReaderSettings();
  return writeReaderSettings({ ...cur, paperTint });
}

export function subscribeStudyDeskScratchpad(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key == null || event.key === studyStorage.key(STUDY_DESK_SCRATCHPAD_KEY)) {
      cachedScratchRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedScratchRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(STUDY_DESK_SCRATCHPAD_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STUDY_DESK_SCRATCHPAD_EVENT, handleCustom);
  };
}

export function readStudyDeskScratchpad(): string {
  if (!isBrowser()) return "";
  try {
    const raw = studyStorage.getItem(STUDY_DESK_SCRATCHPAD_KEY);
    if (raw === cachedScratchRaw) {
      return cachedScratchVal;
    }
    cachedScratchRaw = raw;
    cachedScratchVal = raw ?? "";
    return cachedScratchVal;
  } catch {
    cachedScratchRaw = undefined;
    cachedScratchVal = "";
    return "";
  }
}

export function writeStudyDeskScratchpad(value: string): void {
  if (!isBrowser()) return;
  try {
    studyStorage.setItem(STUDY_DESK_SCRATCHPAD_KEY, value);
    cachedScratchRaw = value;
    cachedScratchVal = value;
    window.dispatchEvent(new Event(STUDY_DESK_SCRATCHPAD_EVENT));
  } catch {
    // Ignore storage quota restrictions safely.
  }
}
