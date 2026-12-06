import {
  writeBookmarkedIds,
  writeMistakeIds,
  normalizeStudyIdList,
} from "@/lib/practiceStorage";
import { studyStorage } from "@/lib/studyStorage";
export interface StudyBackupPayload {
  app: "EXCELL";
  version: 1;
  exportedAt: string;
  storage: Record<string, string>;
}

export const BACKUP_STORAGE_KEYS = [
  "excell_practice_attempt_history_v1",
  "excell_practice_attempt_meta_v1",
  "excell_practice_topic_progress_v1",
  "excell_practice_bookmarks_v1",
  "excell_practice_mistakes_v1",
  "excell_practice_mistake_causes_v1",
  "excell_practice_ui_theme_v1",
  "excell_flashcards_mastery_v1",
  "excell_flashcards_daily_goal_v1",
  "excell_flashcards_custom_v1",
  "excell_subject_mastery_v1",
  "excell_cgpa_planner_state_v1",
  "excell_custom_weightage_builder_v1",
  "excell_exam_countdowns_v1",
  "excell_exam_pinboard_v1",
  "excell_reader_settings_v1",
  "excell_study_desk_scratchpad_v1",
  "excell_focus_session_v1",
  "excell_reader_positions_v1",
  "excell_quick_checks_v1",
] as const;

const ALL_EXCELL_EXTRA_KEYS = [
  "excell_practice_in_progress_draft_v1",
  "excell_study_changes_v1",
  "excell_practice_remote_ids_v1",
  "excell_practice_study_sync_user_v1",
  "excell_practice_study_guest_dirty_v1",
  "excell_pwa_install_dismissed_v1",
] as const;

export function dispatchAllStudyEvents(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("storage"));
  window.dispatchEvent(new Event("excell-flashcards-mastery-change"));
  window.dispatchEvent(new Event("excell-flashcards-daily-change"));
  window.dispatchEvent(new Event("excell-flashcards-custom-change"));
  window.dispatchEvent(new Event("excell-subject-mastery-change"));
  window.dispatchEvent(new Event("excell-cgpa-planner-change"));
  window.dispatchEvent(new Event("excell-custom-weightage-change"));
  window.dispatchEvent(new Event("excell-exam-countdowns-change"));
  window.dispatchEvent(new Event("excell-exam-pinboard-change"));
  window.dispatchEvent(new Event("excell-mistake-causes-change"));
  window.dispatchEvent(new Event("excell-reader-settings-change"));
  window.dispatchEvent(new Event("excell-study-desk-scratchpad-change"));
  window.dispatchEvent(new Event("excell-topic-progress-change"));
  window.dispatchEvent(new Event("excell-practice-draft-change"));
}

const ALLOWED_KEY_SET = new Set<string>(BACKUP_STORAGE_KEYS);

export function buildStudyBackupPayload(): StudyBackupPayload {
  const storage: Record<string, string> = {};
  if (typeof window !== "undefined") {
    for (const key of BACKUP_STORAGE_KEYS) {
      try {
        const val = studyStorage.getItem(key);
        if (val !== null) {
          storage[key] = val;
        }
      } catch {
        // Ignore storage read errors cleanly.
      }
    }
  }

  return {
    app: "EXCELL",
    version: 1,
    exportedAt: new Date().toISOString(),
    storage,
  };
}

export function downloadStudyBackupJson(): {
  keyCount: number;
  filename: string;
} {
  const payload = buildStudyBackupPayload();
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `excell-study-backup-${dateTag}.json`;
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {
    keyCount: Object.keys(payload.storage).length,
    filename,
  };
}

export function importStudyBackupJson(rawText: string): {
  ok: boolean;
  restoredKeys: number;
  message: string;
} {
  if (typeof window === "undefined") {
    return {
      ok: false,
      restoredKeys: 0,
      message: "Import is only supported in the browser.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      restoredKeys: 0,
      message: "Invalid JSON file. Choose a valid EXCELL backup (.json).",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      restoredKeys: 0,
      message: "Backup file format mismatch.",
    };
  }

  const obj = parsed as Partial<StudyBackupPayload>;
  if (
    obj.app !== "EXCELL" ||
    obj.version !== 1 ||
    !obj.storage ||
    typeof obj.storage !== "object" ||
    Array.isArray(obj.storage)
  ) {
    return {
      ok: false,
      restoredKeys: 0,
      message: "Unrecognized EXCELL backup version or missing storage payload.",
    };
  }

  let restoredKeys = 0;
  let skippedKeys = 0;
  for (const [key, rawVal] of Object.entries(obj.storage)) {
    if (!ALLOWED_KEY_SET.has(key) || typeof rawVal !== "string") {
      skippedKeys += 1;
      continue;
    }
    try {
      // Verify JSON keys are parseable before writing
      if (
        key !== "excell_practice_ui_theme_v1" &&
        key !== "excell_study_desk_scratchpad_v1"
      ) {
        JSON.parse(rawVal);
      }
      if (
        key === "excell_practice_bookmarks_v1" ||
        key === "excell_practice_mistakes_v1"
      ) {
        const ids = JSON.parse(rawVal);
        if (!Array.isArray(ids)) throw new Error("Invalid saved question list");
        if (key === "excell_practice_bookmarks_v1")
          writeBookmarkedIds(normalizeStudyIdList(ids));
        else writeMistakeIds(normalizeStudyIdList(ids));
      } else studyStorage.setItem(key, rawVal);
      restoredKeys += 1;
    } catch {
      skippedKeys += 1;
    }
  }

  dispatchAllStudyEvents();

  if (restoredKeys === 0) {
    return {
      ok: false,
      restoredKeys: 0,
      message: "No valid study data keys were found in that backup file.",
    };
  }

  return {
    ok: true,
    restoredKeys,
    message: `Restored ${restoredKeys} study ${
      restoredKeys === 1 ? "dataset" : "datasets"
    } successfully.${skippedKeys ? ` ${skippedKeys} invalid or unsupported entries were skipped.` : ""}`,
  };
}

export function clearAllLocalStudyData(): number {
  if (typeof window === "undefined") return 0;
  let cleared = 0;
  const allKeys = [...BACKUP_STORAGE_KEYS, ...ALL_EXCELL_EXTRA_KEYS];
  for (const key of allKeys) {
    try {
      if (studyStorage.getItem(key) !== null) {
        cleared += 1;
      }
      studyStorage.removeItem(key);
    } catch {
      // Ignore storage errors cleanly.
    }
  }
  dispatchAllStudyEvents();
  return cleared;
}
