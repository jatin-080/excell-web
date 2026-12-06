import { studyStorage } from "@/lib/studyStorage";
export interface FocusSession {
  durationSec: number;
  remainingSec: number;
  endsAt: number | null;
  active: boolean;
  label: string;
}
export const FOCUS_SESSION_KEY = "excell_focus_session_v1";
export const FOCUS_SESSION_EVENT = "excell-focus-session-change";
export const DEFAULT_FOCUS_SESSION: FocusSession = {
  durationSec: 1500,
  remainingSec: 1500,
  endsAt: null,
  active: false,
  label: "Study",
};
export function parseFocusSession(raw: string | null): FocusSession {
  try {
    const value = JSON.parse(raw ?? "null") as FocusSession | null;
    if (
      value &&
      Number.isFinite(value.durationSec) &&
      value.durationSec > 0 &&
      value.durationSec <= 7200 &&
      Number.isFinite(value.remainingSec) &&
      value.remainingSec >= 0 &&
      value.remainingSec <= value.durationSec &&
      (value.endsAt === null ||
        (Number.isFinite(value.endsAt) && value.endsAt > 0)) &&
      typeof value.active === "boolean" &&
      typeof value.label === "string"
    )
      return value;
  } catch {
    /* Use the default when storage is invalid. */
  }
  return DEFAULT_FOCUS_SESSION;
}
export function remainingFocusSeconds(
  session: FocusSession,
  now: number,
): number {
  return session.endsAt === null
    ? session.remainingSec
    : Math.max(
        0,
        Math.min(session.durationSec, Math.ceil((session.endsAt - now) / 1000)),
      );
}
export function readFocusSessionRaw(): string | null {
  try {
    return studyStorage.getItem(FOCUS_SESSION_KEY);
  } catch {
    return null;
  }
}
export function subscribeFocusSession(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(FOCUS_SESSION_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(FOCUS_SESSION_EVENT, listener);
  };
}
export function writeFocusSession(session: FocusSession): boolean {
  try {
    studyStorage.setItem(FOCUS_SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(FOCUS_SESSION_EVENT));
    return true;
  } catch {
    return false;
  }
}
export function toggleFocusSession(
  session: FocusSession,
  now: number,
): FocusSession {
  const remaining = remainingFocusSeconds(session, now) || session.durationSec;
  return {
    ...session,
    active: true,
    remainingSec: remaining,
    endsAt:
      session.endsAt !== null && remainingFocusSeconds(session, now) > 0
        ? null
        : now + remaining * 1000,
  };
}
