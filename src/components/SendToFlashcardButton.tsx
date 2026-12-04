"use client";

import { useSyncExternalStore } from "react";
import type { FlashcardSubject } from "@/data/flashcards";
import {
  EMPTY_CUSTOM_FLASHCARDS,
  addCustomFlashcard,
  hasCustomFlashcard,
  readCustomFlashcards,
  subscribeCustomFlashcards,
  type CustomFlashcardItem,
} from "@/lib/flashcardStorage";

export interface SendToFlashcardButtonProps {
  sourceId: string;
  subject: FlashcardSubject;
  topic: string;
  concept: string;
  formulaRule: string;
  quickNote: string;
  compact?: boolean;
}

const emptySubscribe = () => () => {};

export default function SendToFlashcardButton({
  sourceId,
  subject,
  topic,
  concept,
  formulaRule,
  quickNote,
  compact = false,
}: SendToFlashcardButtonProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const customCards = useSyncExternalStore<CustomFlashcardItem[]>(
    subscribeCustomFlashcards,
    readCustomFlashcards,
    () => EMPTY_CUSTOM_FLASHCARDS
  );

  const saved = isHydrated && hasCustomFlashcard(customCards, sourceId);

  function handleSave() {
    if (saved) return;
    addCustomFlashcard({
      sourceId,
      subject,
      topic,
      concept,
      formulaRule,
      quickNote,
    });
  }

  return (
    <button
      type="button"
      data-send-flashcard-btn={sourceId}
      data-saved={saved ? "true" : "false"}
      aria-pressed={saved}
      disabled={saved}
      onClick={handleSave}
      className={`inline-flex items-center gap-1 rounded-md border font-semibold transition-colors print:hidden ${
        compact ? "px-2 py-0.5 text-[0.68rem]" : "px-2.5 py-1 text-[0.72rem]"
      } ${
        saved
          ? "cursor-default border-emerald-300 bg-emerald-50 text-emerald-800"
          : "cursor-pointer border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      }`}
    >
      <span>{saved ? "Saved to Flashcards ✓" : "+ Send to Flashcards"}</span>
    </button>
  );
}
