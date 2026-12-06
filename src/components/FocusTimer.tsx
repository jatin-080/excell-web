"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavbarHost } from "@/components/AppShellProviders";
import {
  DEFAULT_FOCUS_SESSION,
  parseFocusSession,
  readFocusSessionRaw,
  remainingFocusSeconds,
  subscribeFocusSession,
  toggleFocusSession,
  writeFocusSession,
} from "@/lib/focusSession";
import {
  getFocusAudioSnapshot,
  getFocusAudioServerSnapshot,
  subscribeFocusAudio,
  toggleFocusAudio,
} from "@/lib/focusAudio";

function useFocusSession() {
  const raw = useSyncExternalStore(
    subscribeFocusSession,
    readFocusSessionRaw,
    () => null,
  );
  const session = useMemo(() => parseFocusSession(raw), [raw]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 500);
    window.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const remaining = now
    ? remainingFocusSeconds(session, now)
    : session.remainingSec;
  const clock = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  return { session, remaining, clock };
}

export default function FocusTimer() {
  const { session, remaining, clock } = useFocusSession();
  const [error, setError] = useState("");
  const save: typeof writeFocusSession = (value) => {
    const ok = writeFocusSession(value);
    setError(
      ok
        ? ""
        : "This browser cannot save the timer. Enable site storage and try again.",
    );
    return ok;
  };
  return (
    <section
      aria-label="Study timer"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="m-0 text-base font-medium">{session.label} timer</h2>
        <span role="timer" className="font-mono text-3xl tabular-nums">
          {clock}
        </span>
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        {[
          [10, "Study"],
          [25, "Study"],
          [50, "Study"],
          [5, "Break"],
        ].map(([minutes, label]) => (
          <button
            key={`${minutes}`}
            type="button"
            aria-pressed={session.durationSec === Number(minutes) * 60}
            disabled={session.endsAt !== null && remaining > 0}
            onClick={() =>
              save({
                durationSec: Number(minutes) * 60,
                remainingSec: Number(minutes) * 60,
                endsAt: null,
                active: false,
                label: String(label),
              })
            }
            className="cursor-pointer rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs disabled:opacity-50"
          >
            {minutes} min {label === "Break" ? "break" : ""}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => save(toggleFocusSession(session, Date.now()))}
          className="cursor-pointer rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm text-white"
        >
          {remaining === 0 ? "Start again" : session.endsAt ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          onClick={() =>
            save({
              ...session,
              endsAt: null,
              active: false,
              remainingSec: session.durationSec,
            })
          }
          className="cursor-pointer rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm"
        >
          Reset
        </button>
      </div>
      {remaining === 0 && (
        <p role="status" className="mb-0 text-sm">
          Time’s up. Stretch, get some water, or take a break. There’s no rush
          to restart.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </section>
  );
}

export function FocusSessionBar() {
  const { isExamHidden } = useNavbarHost();
  const { session, remaining, clock } = useFocusSession();
  const audio = useSyncExternalStore(
    subscribeFocusAudio,
    getFocusAudioSnapshot,
    getFocusAudioServerSnapshot,
  );
  // A focus session and an exam clock should never compete for attention.
  useEffect(() => {
    if (isExamHidden) {
      if (session.endsAt)
        writeFocusSession({
          ...session,
          endsAt: null,
          remainingSec: remainingFocusSeconds(session, Date.now()),
        });
      if (audio.isPlaying) toggleFocusAudio();
    }
  }, [isExamHidden, session, audio.isPlaying]);
  if (isExamHidden || (!session.active && !audio.isPlaying)) return null;
  return (
    <aside
      aria-label="Current focus session"
      className="sticky bottom-0 z-40 flex flex-wrap items-center justify-center gap-4 border-t border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3 text-sm print:hidden"
    >
      <Link href="/tools/focus">
        {session.active
          ? remaining === 0
            ? "Session finished — take a breather"
            : `${session.label} · ${clock}${session.endsAt ? "" : " · paused"}`
          : "Focus audio"}
      </Link>
      {session.active && remaining > 0 && (
        <button
          type="button"
          onClick={() =>
            writeFocusSession(toggleFocusSession(session, Date.now()))
          }
          className="cursor-pointer"
        >
          {session.endsAt ? "Pause" : "Resume"}
        </button>
      )}
      {audio.isPlaying && (
        <button
          type="button"
          onClick={toggleFocusAudio}
          className="cursor-pointer"
        >
          Mute
        </button>
      )}
      {session.active && (
        <button
          type="button"
          onClick={() => writeFocusSession(DEFAULT_FOCUS_SESSION)}
          aria-label="End focus session"
          className="cursor-pointer"
        >
          End
        </button>
      )}
    </aside>
  );
}
