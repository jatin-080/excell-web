// Keep study data separate from authentication storage and from other accounts.
const OWNER_KEY = "excell_active_study_owner_v1";
let activeOwner = "guest";
let revision = 0;
export function getLastStudyOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}
export function getStudyOwner() {
  return activeOwner;
}
export function getStudyRevision() {
  return revision;
}
export function selectStudyOwner(userId: string | null) {
  const next = userId || "guest";
  if (next !== activeOwner) {
    activeOwner = next;
    revision += 1;
  }
  try {
    window.localStorage.setItem(OWNER_KEY, next);
  } catch {
    /* Storage callers report their own failures. */
  }
}
function scopedKey(key: string) {
  return `excell_account:${activeOwner}:${key}`;
}
function legacyOwner() {
  return (
    window.localStorage.getItem("excell_practice_study_sync_user_v1") || "guest"
  );
}
export const studyStorage = {
  key: scopedKey,
  getItem(key: string): string | null {
    const current = window.localStorage.getItem(scopedKey(key));
    if (current !== null) return current;
    // One-way migration: legacy data belongs to its last synced account, or guest.
    if (legacyOwner() === activeOwner) {
      const old = window.localStorage.getItem(key);
      if (old !== null) {
        try {
          window.localStorage.setItem(scopedKey(key), old);
          // Keep the ownership marker until every legacy dataset has migrated.
          if (key !== "excell_practice_study_sync_user_v1")
            window.localStorage.removeItem(key);
        } catch {
          /* A full disk must not make existing legacy data unreadable. */
        }
      }
      return old;
    }
    return null;
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(scopedKey(key), value);
    } catch (error) {
      window.dispatchEvent(new Event("excell-storage-error"));
      throw error;
    }
  },
  removeItem(key: string) {
    window.localStorage.removeItem(scopedKey(key));
    if (
      legacyOwner() === activeOwner &&
      key !== "excell_practice_study_sync_user_v1"
    )
      window.localStorage.removeItem(key);
  },
};
