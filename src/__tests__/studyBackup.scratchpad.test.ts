import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  READER_SETTINGS_KEY,
  STUDY_DESK_SCRATCHPAD_KEY,
  readReaderSettings,
  readStudyDeskScratchpad,
  writeReaderSettings,
  writeStudyDeskScratchpad,
} from "@/lib/readerSettingsStorage";
import {
  buildStudyBackupPayload,
  importStudyBackupJson,
} from "@/lib/studyBackup";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe("studyBackup export and restore", () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    const events = new EventTarget();
    vi.stubGlobal("localStorage", memoryStorage);
    vi.stubGlobal("window", {
      localStorage: memoryStorage,
      dispatchEvent: (event: Event) => events.dispatchEvent(event),
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("exports and restores JSON-serialized study keys intact", () => {
    const bookmarksKey = "excell_practice_bookmarks_v1";
    const bookmarksValue = JSON.stringify(["bc-001", "dl-002"]);

    memoryStorage.setItem(bookmarksKey, bookmarksValue);
    writeReaderSettings({ fontSize: "lg", paperTint: "sepia" });

    const exported = JSON.stringify(buildStudyBackupPayload());
    memoryStorage.clear();

    expect(memoryStorage.getItem(bookmarksKey)).toBeNull();
    expect(memoryStorage.getItem(READER_SETTINGS_KEY)).toBeNull();

    const restoreResult = importStudyBackupJson(exported);

    expect(restoreResult.ok).toBe(true);
    expect(restoreResult.restoredKeys).toBe(2);
    expect(memoryStorage.getItem(bookmarksKey)).toBe(bookmarksValue);
    expect(readReaderSettings()).toEqual({ fontSize: "lg", paperTint: "sepia" });
  });

  it("regression: restores both JSON study keys and plain-text scratchpad notes intact", () => {
    const bookmarksKey = "excell_practice_bookmarks_v1";
    const bookmarksValue = JSON.stringify(["bc-001", "em-004"]);
    const scratchpadNote = "Remember: V = IR, check KVL loop 2";

    memoryStorage.setItem(bookmarksKey, bookmarksValue);
    writeStudyDeskScratchpad(scratchpadNote);

    const payload = buildStudyBackupPayload();
    expect(payload.storage[bookmarksKey]).toBe(bookmarksValue);
    expect(payload.storage[STUDY_DESK_SCRATCHPAD_KEY]).toBe(scratchpadNote);

    const exportedJson = JSON.stringify(payload);

    memoryStorage.clear();
    expect(memoryStorage.getItem(bookmarksKey)).toBeNull();
    expect(memoryStorage.getItem(STUDY_DESK_SCRATCHPAD_KEY)).toBeNull();
    expect(readStudyDeskScratchpad()).toBe("");

    const restoreResult = importStudyBackupJson(exportedJson);

    expect(restoreResult.ok).toBe(true);
    expect(restoreResult.restoredKeys).toBe(2);
    expect(restoreResult.skippedKeys).toBe(0);
    expect(memoryStorage.getItem(bookmarksKey)).toBe(bookmarksValue);
    expect(memoryStorage.getItem(STUDY_DESK_SCRATCHPAD_KEY)).toBe(
      scratchpadNote
    );
    expect(readStudyDeskScratchpad()).toBe(scratchpadNote);
  });

  it("reports restored vs skipped keys when a backup contains invalid JSON or unknown entries", () => {
    const malformedBackup = JSON.stringify({
      app: "EXCELL",
      version: 1,
      exportedAt: "2026-12-05T00:00:00.000Z",
      storage: {
        [STUDY_DESK_SCRATCHPAD_KEY]: "Node A = 6 V",
        excell_practice_ui_theme_v1: "tcs",
        excell_practice_bookmarks_v1: "{not valid json",
        excell_unknown_foreign_key: "ignored",
        excell_practice_mistakes_v1: 12345,
      },
    });

    const restoreResult = importStudyBackupJson(malformedBackup);

    expect(restoreResult.ok).toBe(true);
    expect(restoreResult.restoredKeys).toBe(2);
    expect(restoreResult.skippedKeys).toBe(3);
    expect(restoreResult.message).toContain("skipped 3 invalid entries");
    expect(memoryStorage.getItem(STUDY_DESK_SCRATCHPAD_KEY)).toBe("Node A = 6 V");
    expect(memoryStorage.getItem("excell_practice_ui_theme_v1")).toBe("tcs");
    expect(memoryStorage.getItem("excell_practice_bookmarks_v1")).toBeNull();
    expect(memoryStorage.getItem("excell_unknown_foreign_key")).toBeNull();
  });
});
