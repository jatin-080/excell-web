"use client";

import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { copyTextWithFallback } from "@/lib/clipboard";
import { evaluateBooleanExpressionToTruthTable } from "@/lib/engineeringCalculators";

const BOOLEAN_PRESETS = [
  {
    label: "(A AND B) OR (NOT C)",
    expr: "(A AND B) OR (NOT C)",
  },
  {
    label: "3-Input Parity (A ^ B ^ C)",
    expr: "A ^ B ^ C",
  },
  {
    label: "Majority Voter",
    expr: "(A & B) | (B & C) | (A & C)",
  },
  {
    label: "4-Var Multiplexer",
    expr: "(~S & A) | (S & B)",
  },
] as const;

export default function BooleanTruthTableCalculator() {
  const [expression, setExpression] = useState("(A AND B) OR (NOT C)");
  const [copiedForm, setCopiedForm] = useState<"sop" | "pos" | null>(null);

  const result = useMemo(
    () => evaluateBooleanExpressionToTruthTable(expression),
    [expression]
  );

  function handleCopy(kind: "sop" | "pos", value: string) {
    void copyTextWithFallback(value).then((ok) => {
      if (!ok) return;
      setCopiedForm(kind);
      window.setTimeout(() => {
        setCopiedForm((cur) => (cur === kind ? null : cur));
      }, 1800);
    });
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Expression Input & Canonical Forms */}
      <section
        aria-label="Boolean expression input and canonical forms"
        className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
            Boolean Expression → Truth Table &amp; Canonical SOP / POS
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
            Supports up to 5 variables with{" "}
            <code className="rounded bg-[var(--color-bg-muted)] px-1 py-0.5 font-mono text-[0.72rem]">
              AND / &amp; / *
            </code>
            ,{" "}
            <code className="rounded bg-[var(--color-bg-muted)] px-1 py-0.5 font-mono text-[0.72rem]">
              OR / | / +
            </code>
            ,{" "}
            <code className="rounded bg-[var(--color-bg-muted)] px-1 py-0.5 font-mono text-[0.72rem]">
              NOT / ! / ~ / &apos;
            </code>
            ,{" "}
            <code className="rounded bg-[var(--color-bg-muted)] px-1 py-0.5 font-mono text-[0.72rem]">
              XOR / ^
            </code>
            , NAND, NOR, XNOR, and parentheses.
          </p>
        </div>

        <div>
          <label
            htmlFor="boolean-expr-input"
            className="mb-1.5 block text-xs font-semibold tracking-wider text-[var(--color-text-secondary)] uppercase"
          >
            Boolean Expression
          </label>
          <input
            id="boolean-expr-input"
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="e.g. (A AND B) OR (NOT C)"
            spellCheck={false}
            autoComplete="off"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3.5 py-2.5 font-mono text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            Presets:
          </span>
          {BOOLEAN_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setExpression(preset.expr)}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                expression === preset.expr
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-text-primary)]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {!result.valid ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            {result.error}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Canonical SOP */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
                  Canonical SOP (Σm)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      "sop",
                      `${result.canonicalSopShorthand} = ${result.canonicalSopAlgebraic}`
                    )
                  }
                  className="cursor-pointer rounded border border-[var(--color-border)] bg-white px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  {copiedForm === "sop" ? "Copied ✓" : "Copy SOP"}
                </button>
              </div>
              <div className="font-mono text-sm font-bold text-[var(--color-text-primary)]">
                {result.canonicalSopShorthand}
              </div>
              <div className="mt-1.5 overflow-x-auto text-sm text-[var(--color-text-primary)]">
                <MathText text={`$$F = ${result.canonicalSopLatex}$$`} />
              </div>
            </div>

            {/* Canonical POS */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
                  Canonical POS (ΠM)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      "pos",
                      `${result.canonicalPosShorthand} = ${result.canonicalPosAlgebraic}`
                    )
                  }
                  className="cursor-pointer rounded border border-[var(--color-border)] bg-white px-2 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  {copiedForm === "pos" ? "Copied ✓" : "Copy POS"}
                </button>
              </div>
              <div className="font-mono text-sm font-bold text-[var(--color-text-primary)]">
                {result.canonicalPosShorthand}
              </div>
              <div className="mt-1.5 overflow-x-auto text-sm text-[var(--color-text-primary)]">
                <MathText text={`$$F = ${result.canonicalPosLatex}$$`} />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Right: Complete Truth Table */}
      <section
        aria-label="Generated truth table"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-6"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h3 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
              Truth Table ({result.valid ? `${result.rows.length} rows` : "—"})
            </h3>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              {result.valid
                ? `Variables: ${
                    result.variables.length > 0
                      ? result.variables.join(", ")
                      : "Constant"
                  } · ${result.minterms.length} minterms · ${
                    result.maxterms.length
                  } maxterms`
                : "Enter a valid Boolean expression to generate rows."}
            </p>
          </div>
        </div>

        {result.valid ? (
          <div className="max-h-[430px] overflow-auto rounded-xl border border-[var(--color-border)]">
            <table className="w-full border-collapse text-center font-mono text-xs sm:text-sm">
              <thead className="sticky top-0 bg-[var(--color-bg-muted)] text-[0.72rem] font-bold tracking-wider text-[var(--color-text-secondary)] uppercase">
                <tr>
                  <th className="border-b border-[var(--color-border)] px-3 py-2 text-left">
                    Row
                  </th>
                  {result.variables.map((v) => (
                    <th
                      key={v}
                      className="border-b border-[var(--color-border)] px-3 py-2"
                    >
                      {v}
                    </th>
                  ))}
                  <th className="border-b border-[var(--color-border)] bg-[var(--color-accent-light)]/60 px-3 py-2 text-[var(--color-accent)]">
                    F
                  </th>
                  <th className="border-b border-[var(--color-border)] px-3 py-2 text-right">
                    Term
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-bg-surface)]">
                {result.rows.map((row) => (
                  <tr
                    key={row.index}
                    className={
                      row.output === 1
                        ? "bg-emerald-50/45"
                        : "hover:bg-[var(--color-bg-base)]"
                    }
                  >
                    <td className="px-3 py-1.5 text-left text-[var(--color-text-muted)]">
                      {row.index}
                    </td>
                    {row.inputs.map((bit, idx) => (
                      <td
                        key={`${row.index}-${idx}`}
                        className="px-3 py-1.5 text-[var(--color-text-primary)]"
                      >
                        {bit}
                      </td>
                    ))}
                    <td
                      className={`px-3 py-1.5 font-bold ${
                        row.output === 1
                          ? "text-emerald-700"
                          : "text-[var(--color-text-muted)]"
                      }`}
                    >
                      {row.output}
                    </td>
                    <td className="px-3 py-1.5 text-right text-[0.72rem]">
                      <span
                        className={`rounded px-1.5 py-0.5 font-semibold ${
                          row.output === 1
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {row.output === 1 ? `m${row.index}` : `M${row.index}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-8 text-center text-xs text-[var(--color-text-muted)]">
            Truth table will appear here as soon as the expression parses cleanly.
          </div>
        )}
      </section>
    </div>
  );
}
