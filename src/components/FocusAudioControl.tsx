"use client";

import { useId, useSyncExternalStore } from "react";
import {
  getFocusAudioServerSnapshot,
  getFocusAudioSnapshot,
  setFocusAudioMode,
  setFocusAudioVolume,
  subscribeFocusAudio,
  toggleFocusAudio,
  type FocusNoiseMode,
} from "@/lib/focusAudio";

export interface FocusAudioControlProps {
  compact?: boolean;
}

export default function FocusAudioControl({
  compact = false,
}: FocusAudioControlProps) {
  const volumeId = useId();
  const audio = useSyncExternalStore(
    subscribeFocusAudio,
    getFocusAudioSnapshot,
    getFocusAudioServerSnapshot
  );

  return (
    <div
      data-focus-audio="true"
      className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] ${
        compact ? "p-2.5" : "p-3.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFocusAudio}
            disabled={!audio.supported}
            aria-pressed={audio.isPlaying}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              audio.isPlaying
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
            }`}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              {audio.isPlaying ? (
                <>
                  <rect x="3" y="3" width="3.5" height="10" rx="0.8" />
                  <rect x="9.5" y="3" width="3.5" height="10" rx="0.8" />
                </>
              ) : (
                <polygon points="4,2.5 13,8 4,13.5" />
              )}
            </svg>
            <span>{!audio.supported ? "Audio unavailable in this browser" : audio.isPlaying ? "Mute sound" : "Play sound"}</span>
          </button>


        </div>

        <div
          role="group"
          aria-label="Noise color"
          className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5"
        >
          {(
            [
              { id: "brown", label: "Brown" },
              { id: "white", label: "White" },
              { id: "pink", label: "Pink" },
            ] as ReadonlyArray<{ id: FocusNoiseMode; label: string }>
          ).map((item) => {
            const active = audio.mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFocusAudioMode(item.id)}
                className={`cursor-pointer rounded-md border-0 px-2 py-0.5 text-[0.68rem] font-semibold transition-colors ${
                  active
                    ? "bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                    : "bg-transparent text-[var(--color-text-secondary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2.5">
        <label
          htmlFor={volumeId}
          className="shrink-0 text-[0.68rem] font-semibold text-[var(--color-text-secondary)]"
        >
          Volume
        </label>
        <input
          id={volumeId}
          type="range"
          min={0}
          max={100}
          value={Math.round(audio.volume * 100)}
          onChange={(e) => setFocusAudioVolume(Number(e.target.value) / 100)}
          className="h-1.5 w-full cursor-pointer accent-[var(--color-accent)]"
        />
        <span className="w-8 shrink-0 text-right font-mono text-[0.68rem] font-semibold text-[var(--color-text-primary)]">
          {Math.round(audio.volume * 100)}%
        </span>
      </div>
    </div>
  );
}
