"use client";

import { useEffect, useState } from "react";
import type { QuizUiTheme } from "@/types/quiz";

export interface QuestionDiagramProps {
  imageUrl?: string;
  imageAlt?: string;
  theme?: QuizUiTheme;
  fallbackLabel?: string;
  className?: string;
}

type ZoomLevel = 1 | 1.5 | 2;

export default function QuestionDiagram({
  imageUrl,
  imageAlt,
  theme = "excell",
  fallbackLabel = "Question reference diagram",
  className = "",
}: QuestionDiagramProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(1);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        setLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [lightboxOpen]);

  if (!imageUrl) {
    return null;
  }

  const resolvedAlt = imageAlt?.trim() || fallbackLabel;
  const isTcs = theme === "tcs";

  function openLightbox() {
    setZoomLevel(1);
    setLightboxOpen(true);
  }

  function cycleZoom() {
    setZoomLevel((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  }

  return (
    <>
      <figure
        className={`m-0 overflow-hidden ${
          isTcs
            ? "rounded border border-[#cbd5e1] bg-[#f8fafc]"
            : "rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)]"
        } ${className}`.trim()}
      >
        {loadFailed ? (
          <div className="p-4 text-center text-xs text-[var(--color-text-muted)]">
            Diagram unavailable ({resolvedAlt}).
          </div>
        ) : (
          <button
            type="button"
            onClick={openLightbox}
            aria-label={`Inspect diagram in fullscreen lightbox: ${resolvedAlt}`}
            className="group block w-full cursor-zoom-in border-0 bg-transparent p-3 text-left transition-colors hover:bg-white/60 sm:p-4"
          >
            <div className="overflow-hidden rounded-lg border border-slate-200/80 bg-white p-2 sm:p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary local and Supabase diagram URLs with unknown intrinsic dimensions */}
              <img
                src={imageUrl}
                alt={resolvedAlt}
                loading="lazy"
                decoding="async"
                onError={() => setLoadFailed(true)}
                className="mx-auto block max-h-64 w-auto max-w-full object-contain sm:max-h-80"
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-[var(--color-text-secondary)]">
              <span className="truncate font-medium">{resolvedAlt}</span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 font-semibold transition-colors ${
                  isTcs
                    ? "border border-[#cbd5e1] bg-white text-[#1e3a8a] group-hover:bg-[#e8f2fc]"
                    : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-accent)] group-hover:border-[var(--color-accent)]"
                }`}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="7" cy="7" r="4.5" />
                  <line x1="10.5" y1="10.5" x2="14" y2="14" />
                  <line x1="7" y1="5" x2="7" y2="9" />
                  <line x1="5" y1="7" x2="9" y2="7" />
                </svg>
                Tap to zoom
              </span>
            </div>
          </button>
        )}
      </figure>

      {lightboxOpen && (
        <div
          data-diagram-lightbox="true"
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed diagram: ${resolvedAlt}`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-[2px] sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 sm:px-4">
              <p className="m-0 min-w-0 flex-1 truncate text-xs font-semibold text-slate-800 sm:text-sm">
                {resolvedAlt}
              </p>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={cycleZoom}
                  className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Zoom: {Math.round(zoomLevel * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close diagram preview"
                  className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {/* Scrollable zoomed canvas */}
            <div className="flex-1 overflow-auto bg-white p-3 sm:p-6">
              <div className="flex min-h-[240px] items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- Fullscreen diagram inspection */}
                <img
                  src={imageUrl}
                  alt={resolvedAlt}
                  onClick={cycleZoom}
                  style={
                    zoomLevel === 1
                      ? undefined
                      : { width: `${zoomLevel * 100}%`, maxWidth: "none" }
                  }
                  className={
                    zoomLevel === 1
                      ? "max-h-[72dvh] w-auto max-w-full cursor-zoom-in object-contain"
                      : "h-auto cursor-zoom-out object-contain"
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
