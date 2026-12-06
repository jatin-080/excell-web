"use client";

import { useMemo, useSyncExternalStore } from "react";
import { studyStorage } from "@/lib/studyStorage";
import MathText from "@/components/MathText";
import type { SubjectNoteItem, SubjectRecord } from "@/data/subjects";
import { getUnitQuickCheckQuestions } from "@/data/unitQuickChecks";

interface UnitQuickCheckProps {
  subject: SubjectRecord;
  note: SubjectNoteItem;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export default function UnitQuickCheck({ subject, note }: UnitQuickCheckProps) {
  const questions = getUnitQuickCheckQuestions(subject, note);
  const storageKey = "excell_quick_checks_v1";
  const raw = useSyncExternalStore(
    (listener) => {
      window.addEventListener("storage", listener);
      window.addEventListener("excell-quick-check-change", listener);
      return () => {
        window.removeEventListener("storage", listener);
        window.removeEventListener("excell-quick-check-change", listener);
      };
    },
    () => {
      try {
        return studyStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const selectedByQ = useMemo<Record<string, number>>(() => {
    try {
      const value = JSON.parse(raw || "{}");
      return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};
    } catch {
      return {};
    }
  }, [raw]);
  function saveAnswers(answers: Record<string, number>) {
    try {
      studyStorage.setItem(storageKey, JSON.stringify(answers));
      window.dispatchEvent(new Event("excell-quick-check-change"));
    } catch {
      /* Global notice reports failure. */
    }
  }

  const answeredCount = questions.filter((q) => q.id in selectedByQ).length;
  const correctCount = questions.filter(
    (q) => selectedByQ[q.id] === q.correctIndex,
  ).length;

  function handleSelectOption(questionId: string, optionIdx: number) {
    if (questionId in selectedByQ) return;
    saveAnswers({ ...selectedByQ, [questionId]: optionIdx });
  }

  function handleRetryAll() {
    const remaining = { ...selectedByQ };
    for (const question of questions) delete remaining[question.id];
    saveAnswers(remaining);
  }

  return (
    <section
      aria-label="End-of-unit Quick Check mini-quiz"
      data-unit-quick-check="true"
      data-print-hide="true"
      className="rounded-xl border border-[var(--color-accent)]/35 bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 print:hidden"
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-[var(--color-accent)] uppercase">
            Quick check
          </span>
          <h2 className="mt-1.5 mb-0 text-base font-bold text-[var(--color-text-primary)]">
            What do you remember?
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Your first answer is kept until you choose Retry.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            data-quick-check-score="true"
            className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-text-primary)]"
          >
            {answeredCount === 0
              ? `0/${questions.length} answered`
              : `${correctCount}/${questions.length} correct`}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              data-quick-check-retry="true"
              onClick={handleRetryAll}
              className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              Retry
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, qIdx) => {
          const picked = selectedByQ[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = isAnswered && picked === q.correctIndex;

          return (
            <article
              key={q.id}
              data-quick-check-question={q.id}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4"
            >
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div className="text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                  Check {qIdx + 1} of {questions.length}
                </div>
                {isAnswered && (
                  <span
                    data-quick-check-feedback-badge={
                      isCorrect ? "correct" : "incorrect"
                    }
                    className={`rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold ${
                      isCorrect
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-rose-300 bg-rose-50 text-rose-800"
                    }`}
                  >
                    {isCorrect ? "Correct ✓" : "Needs Review"}
                  </span>
                )}
              </div>

              <div className="reader-prose mb-3 text-sm font-medium leading-relaxed text-[var(--color-text-primary)]">
                <MathText text={q.prompt} />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((optText, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isRightOption = optIdx === q.correctIndex;

                  let optStyle =
                    "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]/70";
                  if (isAnswered) {
                    if (isRightOption) {
                      optStyle =
                        "border-emerald-400 bg-emerald-50 text-emerald-950 font-medium";
                    } else if (isPicked && !isRightOption) {
                      optStyle =
                        "border-rose-400 bg-rose-50 text-rose-950 font-medium";
                    } else {
                      optStyle =
                        "border-[var(--color-border)] bg-[var(--color-bg-surface)]/70 text-[var(--color-text-muted)]";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      data-quick-check-option={`${q.id}-${optIdx}`}
                      aria-pressed={isPicked}
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`flex w-full cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-colors ${optStyle}`}
                    >
                      <span className="mt-0.5 font-mono text-[0.7rem] font-bold">
                        {OPTION_LETTERS[optIdx]}.
                      </span>
                      <span className="min-w-0 flex-1">
                        <MathText text={optText} inline />
                      </span>
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  data-quick-check-explanation={q.id}
                  className={`mt-3 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    isCorrect
                      ? "border-emerald-200 bg-emerald-50/75 text-emerald-950"
                      : "border-amber-200 bg-amber-50/75 text-amber-950"
                  }`}
                >
                  <strong className="font-semibold">
                    {isCorrect
                      ? "Spot on:"
                      : `Correct (${OPTION_LETTERS[q.correctIndex]}):`}
                  </strong>{" "}
                  <MathText text={q.explanation} inline />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
