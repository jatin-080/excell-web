"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import MathText from "@/components/MathText";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  getKMapLayout,
  simplifyKMap,
  type KMapCellValue,
  type KMapVarCount,
} from "@/lib/engineeringCalculators";

const VAR_COUNTS: readonly KMapVarCount[] = [2, 3, 4];

function createDefaultTruthTable(vars: KMapVarCount): KMapCellValue[] {
  const len = 1 << vars;
  const arr = new Array<KMapCellValue>(len).fill(0);
  if (vars === 2) {
    arr[1] = 1;
    arr[2] = 1;
  } else if (vars === 3) {
    arr[0] = 1;
    arr[2] = 1;
    arr[5] = 1;
    arr[7] = 1;
  } else {
    arr[0] = 1;
    arr[2] = 1;
    arr[5] = 1;
    arr[7] = 1;
    arr[8] = 1;
    arr[10] = 1;
    arr[13] = "X";
    arr[15] = "X";
  }
  return arr;
}

function nextCellValue(curr: KMapCellValue): KMapCellValue {
  if (curr === 0) return 1;
  if (curr === 1) return "X";
  return 0;
}

function getCellClasses(val: KMapCellValue): string {
  if (val === 1) {
    return "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)] font-bold";
  }
  if (val === "X") {
    return "border-amber-300 bg-amber-50 text-amber-800 font-bold";
  }
  return "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] font-medium";
}

export default function KMapSimplifierCalculator() {
  const shouldReduce = useReducedMotion();
  const [varCount, setVarCount] = useState<KMapVarCount>(4);
  const [truthTable, setTruthTable] = useState<KMapCellValue[]>(() =>
    createDefaultTruthTable(4)
  );

  const layout = useMemo(() => getKMapLayout(varCount), [varCount]);
  const result = useMemo(
    () => simplifyKMap(varCount, truthTable),
    [varCount, truthTable]
  );

  function handleVarCountChange(nextVars: KMapVarCount) {
    setVarCount(nextVars);
    setTruthTable(createDefaultTruthTable(nextVars));
  }

  function handleToggleMinterm(minterm: number) {
    setTruthTable((prev) =>
      prev.map((val, idx) => (idx === minterm ? nextCellValue(val) : val))
    );
  }

  function handleFillAll(value: KMapCellValue) {
    setTruthTable(new Array<KMapCellValue>(1 << varCount).fill(value));
  }

  function handleLoadSample() {
    setTruthTable(createDefaultTruthTable(varCount));
  }

  const varListLabel = layout.varNames.join(",");
  const mintermNotation =
    result.minterms.length > 0
      ? `\\Sigma m(${result.minterms.join(",")})`
      : "\\Sigma m()";
  const dontCareNotation =
    result.dontCares.length > 0
      ? ` + \\Sigma d(${result.dontCares.join(",")})`
      : "";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Interactive K-Map Grid + Simplified SOP Output */}
      <section
        aria-label="Interactive Karnaugh map grid"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Karnaugh Map ({varCount}-Variable)
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Click any cell to cycle{" "}
              <span className="font-mono font-semibold">0 → 1 → X</span> (Don&apos;t
              Care). Gray-code ordering is applied automatically.
            </p>
          </div>

          <LayoutGroup id="kmap-var-count">
            <div
              role="group"
              aria-label="Select number of variables"
              className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-0.5"
            >
              {VAR_COUNTS.map((n) => {
                const active = varCount === n;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleVarCountChange(n)}
                    className={`relative cursor-pointer rounded-md border-0 px-3 py-1 text-xs font-semibold ${
                      active
                        ? "text-white"
                        : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="kmap-var-count-pill"
                        transition={
                          shouldReduce ? { duration: 0 } : EXEC_SPRING
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-[var(--color-accent)]"
                      />
                    )}
                    <span className="relative z-10">{n} Vars</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] px-2 py-0.5 font-semibold text-[var(--color-accent)]">
              1 = Minterm
            </span>
            <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
              X = Don&apos;t Care
            </span>
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-0.5 font-medium text-[var(--color-text-secondary)]">
              0 = Zero
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleLoadSample}
              className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Sample
            </button>
            <button
              type="button"
              onClick={() => handleFillAll(0)}
              className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Clear (0)
            </button>
            <button
              type="button"
              onClick={() => handleFillAll(1)}
              className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              All 1s
            </button>
          </div>
        </div>

        {/* K-Map Matrix */}
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full align-middle">
            <table className="w-full max-w-md border-collapse text-center">
              <thead>
                <tr>
                  <th className="p-2 text-right font-mono text-xs font-semibold text-[var(--color-text-muted)]">
                    {layout.rowVarsLabel} \ {layout.colVarsLabel}
                  </th>
                  {layout.colLabels.map((colLbl) => (
                    <th
                      key={colLbl}
                      className="p-2 font-mono text-xs font-semibold text-[var(--color-text-primary)]"
                    >
                      {colLbl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {layout.grid.map((rowMinterms, rowIdx) => (
                  <tr key={layout.rowLabels[rowIdx]}>
                    <th className="p-2 text-right font-mono text-xs font-semibold text-[var(--color-text-primary)]">
                      {layout.rowLabels[rowIdx]}
                    </th>
                    {rowMinterms.map((minterm) => {
                      const val = truthTable[minterm] ?? 0;
                      return (
                        <td key={minterm} className="p-1">
                          <motion.button
                            type="button"
                            onClick={() => handleToggleMinterm(minterm)}
                            aria-label={`Minterm m${minterm}, current value ${val}`}
                            whileHover={
                              shouldReduce ? undefined : { scale: 1.03 }
                            }
                            whileTap={
                              shouldReduce ? undefined : { scale: 0.91 }
                            }
                            transition={
                              shouldReduce ? { duration: 0 } : EXEC_SPRING
                            }
                            className={`relative flex h-14 w-full min-w-[54px] cursor-pointer items-center justify-center rounded-lg border text-base transition-colors hover:border-[var(--color-accent)] sm:h-16 ${getCellClasses(
                              val
                            )}`}
                          >
                            <motion.span
                              key={String(val)}
                              initial={
                                shouldReduce
                                  ? false
                                  : { scale: 0.72, opacity: 0 }
                              }
                              animate={{ scale: 1, opacity: 1 }}
                              transition={
                                shouldReduce ? { duration: 0 } : EXEC_SPRING
                              }
                              className="font-mono"
                            >
                              {val}
                            </motion.span>
                            <span className="absolute right-1.5 bottom-1 font-mono text-[0.62rem] font-normal opacity-65">
                              m{minterm}
                            </span>
                          </motion.button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Simplified SOP Expression Output */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Minimal Sum-of-Products (SOP)
            </span>
            <span className="font-mono text-xs text-[var(--color-text-secondary)]">
              {result.implicants.length}{" "}
              {result.implicants.length === 1 ? "prime implicant" : "prime implicants"}
            </span>
          </div>

          <motion.div
            key={`${varCount}-${result.sopText}`}
            initial={shouldReduce ? false : { opacity: 0.5, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.18, ease: EXEC_EASE }
            }
            className="mt-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-4 py-3"
          >
            <MathText
              text={`$$F(${varListLabel}) = ${result.sopLatex}$$`}
              className="text-base text-[var(--color-text-primary)]"
            />
          </motion.div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
            <span>
              Plain text:{" "}
              <code className="rounded bg-[var(--color-bg-muted)] px-1.5 py-0.5 font-mono font-semibold text-[var(--color-text-primary)]">
                F = {result.sopText}
              </code>
            </span>
            <MathText
              text={`$${mintermNotation}${dontCareNotation}$`}
              inline
              className="text-xs text-[var(--color-text-muted)]"
            />
          </div>

          {result.implicants.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--color-border)] pt-3">
              {result.implicants.map((imp, idx) => (
                <span
                  key={`${imp.termText}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs"
                >
                  <MathText
                    text={`$${imp.termLatex}$`}
                    inline
                    className="font-semibold text-[var(--color-accent)]"
                  />
                  <span className="font-mono text-[0.68rem] text-[var(--color-text-muted)]">
                    ({imp.minterms.map((m) => `m${m}`).join(",")})
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right: Synchronized Compact Truth Table */}
      <section
        aria-label="Synchronized truth table"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-5"
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
              Synchronized Truth Table
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
              Click any row output to update both the table and K-Map.
            </p>
          </div>
          <span className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-text-secondary)]">
            {1 << varCount} rows
          </span>
        </div>

        <div className="max-h-[460px] overflow-y-auto rounded-lg border border-[var(--color-border)]">
          <table className="w-full border-collapse text-center text-xs">
            <thead className="sticky top-0 bg-[var(--color-bg-muted)]">
              <tr className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                <th className="px-2 py-2 font-mono font-semibold">m</th>
                {layout.varNames.map((v) => (
                  <th key={v} className="px-2 py-2 font-mono font-semibold">
                    {v}
                  </th>
                ))}
                <th className="px-2 py-2 font-mono font-semibold">F</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {truthTable.map((val, m) => {
                const bits = m.toString(2).padStart(varCount, "0").split("");
                return (
                  <tr
                    key={m}
                    className={
                      val === 1
                        ? "bg-[var(--color-accent-light)]/35"
                        : val === "X"
                        ? "bg-amber-50/50"
                        : "bg-[var(--color-bg-surface)]"
                    }
                  >
                    <td className="px-2 py-1.5 font-mono text-[var(--color-text-muted)]">
                      {m}
                    </td>
                    {bits.map((b, bIdx) => (
                      <td
                        key={bIdx}
                        className="px-2 py-1.5 font-mono text-[var(--color-text-primary)]"
                      >
                        {b}
                      </td>
                    ))}
                    <td className="px-2 py-1">
                      <button
                        type="button"
                        onClick={() => handleToggleMinterm(m)}
                        aria-label={`Toggle truth table row m${m}`}
                        className={`min-w-[36px] cursor-pointer rounded border px-2 py-0.5 font-mono text-xs ${getCellClasses(
                          val
                        )}`}
                      >
                        {val}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
