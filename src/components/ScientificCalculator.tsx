"use client";

import { useEffect, useState } from "react";
import type { QuizUiTheme } from "@/types/quiz";

export interface ScientificCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: QuizUiTheme;
  canInsertNat?: boolean;
  onInsertValue?: (value: string) => void;
  closeOnEscape?: boolean;
}

type AngleUnit = "DEG" | "RAD";

type Token =
  | { type: "number"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount += 1;
        numStr += expr[i];
        i += 1;
      }
      if (
        i < expr.length &&
        (expr[i] === "e" || expr[i] === "E") &&
        i + 1 < expr.length &&
        (/[0-9]/.test(expr[i + 1]) ||
          ((expr[i + 1] === "+" || expr[i + 1] === "-") &&
            i + 2 < expr.length &&
            /[0-9]/.test(expr[i + 2])))
      ) {
        numStr += expr[i];
        i += 1;
        if (expr[i] === "+" || expr[i] === "-") {
          numStr += expr[i];
          i += 1;
        }
        while (i < expr.length && /[0-9]/.test(expr[i])) {
          numStr += expr[i];
          i += 1;
        }
      }

      if (dotCount > 1 || numStr === ".") {
        throw new Error("Invalid number");
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error("Invalid number");
      }
      tokens.push({ type: "number", value: parsed });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[a-zA-Z0-9]/.test(expr[i])) {
        ident += expr[i];
        i += 1;
      }
      tokens.push({ type: "ident", value: ident.toLowerCase() });
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i += 1;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i += 1;
      continue;
    }

    if (ch === "π") {
      tokens.push({ type: "ident", value: "pi" });
      i += 1;
      continue;
    }

    if (ch === "×") {
      tokens.push({ type: "op", value: "*" });
      i += 1;
      continue;
    }

    if (ch === "÷") {
      tokens.push({ type: "op", value: "/" });
      i += 1;
      continue;
    }

    if (ch === "−") {
      tokens.push({ type: "op", value: "-" });
      i += 1;
      continue;
    }

    if ("+-*/%^!".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected token: ${ch}`);
  }

  return tokens;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Factorial domain error");
  }
  let res = 1;
  for (let k = 2; k <= n; k += 1) {
    res *= k;
  }
  return res;
}

/**
 * Pure TypeScript recursive-descent mathematical evaluator (no eval / no Function).
 */
function evaluateMathExpression(rawExpr: string, angleUnit: AngleUnit): number {
  const tokens = tokenize(rawExpr);
  if (tokens.length === 0) return 0;

  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  };

  const toRadians = (val: number) =>
    angleUnit === "DEG" ? (val * Math.PI) / 180 : val;
  const fromRadians = (val: number) =>
    angleUnit === "DEG" ? (val * 180) / Math.PI : val;

  function parseExpression(): number {
    let left = parseTerm();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
        consume();
        const right = parseTerm();
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (pos < tokens.length) {
      const tok = peek();
      if (
        tok.type === "op" &&
        (tok.value === "*" || tok.value === "/" || tok.value === "%")
      ) {
        consume();
        const right = parsePower();
        if (tok.value === "*") left *= right;
        else if (tok.value === "/") {
          if (right === 0) throw new Error("Division by zero");
          left /= right;
        } else {
          if (right === 0) throw new Error("Modulo by zero");
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const tok = peek();
    if (tok && tok.type === "op" && tok.value === "^") {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const tok = peek();
    if (tok && tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume();
      const val = parseUnary();
      return tok.value === "-" ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok && tok.type === "op" && tok.value === "!") {
        consume();
        val = factorial(val);
      } else {
        break;
      }
    }
    return val;
  }

  function applyFunction(name: string, arg: number): number {
    switch (name) {
      case "sin":
        return Math.sin(toRadians(arg));
      case "cos":
        return Math.cos(toRadians(arg));
      case "tan": {
        const rad = toRadians(arg);
        if (Math.abs(Math.cos(rad)) < 1e-15) {
          throw new Error("Undefined tangent");
        }
        return Math.tan(rad);
      }
      case "asin":
        if (arg < -1 || arg > 1) throw new Error("Domain error");
        return fromRadians(Math.asin(arg));
      case "acos":
        if (arg < -1 || arg > 1) throw new Error("Domain error");
        return fromRadians(Math.acos(arg));
      case "atan":
        return fromRadians(Math.atan(arg));
      case "ln":
        if (arg <= 0) throw new Error("Log domain error");
        return Math.log(arg);
      case "log":
        if (arg <= 0) throw new Error("Log domain error");
        return Math.log10(arg);
      case "sqrt":
        if (arg < 0) throw new Error("Square root domain error");
        return Math.sqrt(arg);
      case "cbrt":
        return Math.cbrt(arg);
      case "exp":
        return Math.exp(arg);
      case "abs":
        return Math.abs(arg);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end of expression");

    if (tok.type === "number") {
      consume();
      return tok.value;
    }

    if (tok.type === "lparen") {
      consume();
      const val = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== "rparen") {
        throw new Error("Mismatched parentheses");
      }
      consume();
      return val;
    }

    if (tok.type === "ident") {
      consume();
      if (tok.value === "pi") return Math.PI;
      if (tok.value === "e") return Math.E;

      const next = peek();
      if (next && next.type === "lparen") {
        consume();
        const arg = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== "rparen") {
          throw new Error("Mismatched parentheses");
        }
        consume();
        return applyFunction(tok.value, arg);
      }
      throw new Error(`Expected '(' after ${tok.value}`);
    }

    throw new Error("Syntax error");
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error("Unexpected trailing tokens");
  }
  if (!Number.isFinite(result)) {
    throw new Error("Result out of range");
  }
  return result;
}

function formatCalculatorResult(value: number): string {
  const cleaned = Math.abs(value) < 1e-12 ? 0 : value;
  const rounded = Number(cleaned.toPrecision(12));
  return String(rounded);
}

export default function ScientificCalculator({
  isOpen,
  onClose,
  theme = "excell",
  canInsertNat = false,
  onInsertValue,
  closeOnEscape = true,
}: ScientificCalculatorProps) {
  const [expression, setExpression] = useState<string>("");
  const [display, setDisplay] = useState<string>("0");
  const [angleUnit, setAngleUnit] = useState<AngleUnit>("DEG");
  const [memory, setMemory] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen) return null;

  function appendToken(token: string) {
    setErrorMsg(null);
    setExpression((prev) => `${prev}${token}`);
  }

  function handleClearAll() {
    setExpression("");
    setDisplay("0");
    setErrorMsg(null);
  }

  function handleBackspace() {
    setErrorMsg(null);
    setExpression((prev) => prev.slice(0, -1));
  }

  function handleEvaluate() {
    const source = expression.trim() || display;
    try {
      const val = evaluateMathExpression(source, angleUnit);
      const formatted = formatCalculatorResult(val);
      setDisplay(formatted);
      setExpression(formatted);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    }
  }

  function handleUnaryOperation(
    fn: (val: number) => number,
    label?: string
  ) {
    setErrorMsg(null);
    const source = expression.trim() || display;
    try {
      const current = evaluateMathExpression(source, angleUnit);
      const next = fn(current);
      if (!Number.isFinite(next)) {
        throw new Error("Math Error");
      }
      const formatted = formatCalculatorResult(next);
      setDisplay(formatted);
      setExpression(formatted);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : label
          ? `${label} error`
          : "Error"
      );
    }
  }

  function handleNegate() {
    const source = expression.trim();
    if (!source) {
      if (display !== "0") {
        const flipped = display.startsWith("-") ? display.slice(1) : `-${display}`;
        setDisplay(flipped);
        setExpression(flipped);
      }
      return;
    }
    if (source.startsWith("-(") && source.endsWith(")")) {
      setExpression(source.slice(2, -1));
      return;
    }
    setExpression(`-(${source})`);
  }

  function readNumericDisplay(): number | null {
    try {
      const source = expression.trim() || display;
      return evaluateMathExpression(source, angleUnit);
    } catch {
      setErrorMsg("Enter a valid number first");
      return null;
    }
  }

  function handleMemoryClear() {
    setMemory(0);
    setHasMemory(false);
  }

  function handleMemoryRecall() {
    setErrorMsg(null);
    const formatted = formatCalculatorResult(memory);
    setDisplay(formatted);
    setExpression((prev) => (prev ? `${prev}${formatted}` : formatted));
  }

  function handleMemoryStore() {
    const val = readNumericDisplay();
    if (val === null) return;
    setMemory(val);
    setHasMemory(true);
  }

  function handleMemoryAdd(sign: 1 | -1) {
    const val = readNumericDisplay();
    if (val === null) return;
    setMemory((prev) => prev + sign * val);
    setHasMemory(true);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(display);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 1200);
    } catch {
      // Ignore clipboard denials gracefully.
    }
  }

  const isTcs = theme === "tcs";
  const shellClasses = isTcs
    ? "border-2 border-[#2c5b8c] bg-[#f1f5f9] text-[#0f172a] rounded shadow-2xl"
    : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] rounded-xl shadow-[var(--shadow-tray)]";
  const headerClasses = isTcs
    ? "bg-[#2c5b8c] text-white"
    : "bg-[var(--color-accent)] text-white";
  const sciBtnClasses = isTcs
    ? "border border-[#cbd5e1] bg-[#e2e8f0] text-[#1e293b] hover:bg-[#cbd5e1]"
    : "border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-accent-light)]/50";
  const numBtnClasses = isTcs
    ? "border border-[#cbd5e1] bg-white text-[#0f172a] hover:bg-[#f8fafc]"
    : "border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]";
  const opBtnClasses = isTcs
    ? "border border-[#94a3b8] bg-[#dbeafe] text-[#1e3a8a] hover:bg-[#bfdbfe]"
    : "border border-[var(--color-accent)]/30 bg-[var(--color-accent-light)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white";

  return (
    <div
      role="dialog"
      aria-label="Scientific Calculator"
      aria-modal="false"
      data-calculator-dialog="true"
      className={`fixed inset-x-2 top-14 z-[80] mx-auto w-auto max-w-[344px] sm:inset-x-auto sm:top-16 sm:right-5 sm:w-[344px] ${shellClasses}`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between px-3 py-2 ${headerClasses} ${
          isTcs ? "rounded-t-[2px]" : "rounded-t-[11px]"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-wide">
            Scientific Calculator
          </span>
          {hasMemory && (
            <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[0.65rem] font-bold">
              M
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          className="cursor-pointer rounded border-0 bg-white/15 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/25"
        >
          ✕
        </button>
      </div>

      {/* Screen */}
      <div className="p-2.5">
        <div
          className={`mb-2 rounded border px-2.5 py-2 ${
            isTcs
              ? "border-[#94a3b8] bg-white"
              : "border-[var(--color-border)] bg-[var(--color-bg-base)]"
          }`}
        >
          <input
            type="text"
            aria-label="Calculator expression"
            value={expression}
            onChange={(e) => {
              setErrorMsg(null);
              setExpression(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleEvaluate();
              }
            }}
            placeholder="0"
            className="w-full border-0 bg-transparent text-right font-mono text-xs text-slate-500 focus:outline-none"
          />
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="text-[0.65rem] font-semibold tracking-wider text-slate-600 uppercase">
              {angleUnit}
            </span>
            <output
              aria-live="polite"
              className="truncate font-mono text-xl font-bold"
            >
              {errorMsg ? errorMsg : display}
            </output>
          </div>
        </div>

        {/* Angle + Memory Row */}
        <div className="mb-1.5 grid grid-cols-6 gap-1">
          <button
            type="button"
            onClick={() =>
              setAngleUnit((u) => (u === "DEG" ? "RAD" : "DEG"))
            }
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-bold ${opBtnClasses}`}
          >
            {angleUnit}
          </button>
          <button
            type="button"
            onClick={handleMemoryClear}
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-semibold ${sciBtnClasses}`}
          >
            MC
          </button>
          <button
            type="button"
            onClick={handleMemoryRecall}
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-semibold ${sciBtnClasses}`}
          >
            MR
          </button>
          <button
            type="button"
            onClick={handleMemoryStore}
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-semibold ${sciBtnClasses}`}
          >
            MS
          </button>
          <button
            type="button"
            onClick={() => handleMemoryAdd(1)}
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-semibold ${sciBtnClasses}`}
          >
            M+
          </button>
          <button
            type="button"
            onClick={() => handleMemoryAdd(-1)}
            className={`cursor-pointer rounded py-1 text-[0.7rem] font-semibold ${sciBtnClasses}`}
          >
            M-
          </button>
        </div>

        {/* Scientific Keypad */}
        <div className="mb-1.5 grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => appendToken("sin(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            sin
          </button>
          <button
            type="button"
            onClick={() => appendToken("cos(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            cos
          </button>
          <button
            type="button"
            onClick={() => appendToken("tan(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            tan
          </button>
          <button
            type="button"
            onClick={() => appendToken("pi")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            π
          </button>
          <button
            type="button"
            onClick={() => appendToken("e")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            e
          </button>

          <button
            type="button"
            onClick={() => appendToken("asin(")}
            className={`cursor-pointer rounded py-1.5 text-[0.7rem] font-medium ${sciBtnClasses}`}
          >
            sin⁻¹
          </button>
          <button
            type="button"
            onClick={() => appendToken("acos(")}
            className={`cursor-pointer rounded py-1.5 text-[0.7rem] font-medium ${sciBtnClasses}`}
          >
            cos⁻¹
          </button>
          <button
            type="button"
            onClick={() => appendToken("atan(")}
            className={`cursor-pointer rounded py-1.5 text-[0.7rem] font-medium ${sciBtnClasses}`}
          >
            tan⁻¹
          </button>
          <button
            type="button"
            onClick={() => appendToken("ln(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            ln
          </button>
          <button
            type="button"
            onClick={() => appendToken("log(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            log
          </button>

          <button
            type="button"
            onClick={() => handleUnaryOperation((v) => v * v, "x²")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            x²
          </button>
          <button
            type="button"
            onClick={() => handleUnaryOperation((v) => v * v * v, "x³")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            x³
          </button>
          <button
            type="button"
            onClick={() => appendToken("^")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            xʸ
          </button>
          <button
            type="button"
            onClick={() => appendToken("sqrt(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            √x
          </button>
          <button
            type="button"
            onClick={() => appendToken("!")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            n!
          </button>

          <button
            type="button"
            onClick={() =>
              handleUnaryOperation((v) => {
                if (v === 0) throw new Error("Division by zero");
                return 1 / v;
              }, "1/x")
            }
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            1/x
          </button>
          <button
            type="button"
            onClick={() => appendToken("10^(")}
            className={`cursor-pointer rounded py-1.5 text-[0.7rem] font-medium ${sciBtnClasses}`}
          >
            10ˣ
          </button>
          <button
            type="button"
            onClick={() => appendToken("exp(")}
            className={`cursor-pointer rounded py-1.5 text-[0.7rem] font-medium ${sciBtnClasses}`}
          >
            eˣ
          </button>
          <button
            type="button"
            onClick={() => appendToken("(")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            (
          </button>
          <button
            type="button"
            onClick={() => appendToken(")")}
            className={`cursor-pointer rounded py-1.5 text-xs font-medium ${sciBtnClasses}`}
          >
            )
          </button>
        </div>

        {/* Standard Digits & Operators */}
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => appendToken("7")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            7
          </button>
          <button
            type="button"
            onClick={() => appendToken("8")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            8
          </button>
          <button
            type="button"
            onClick={() => appendToken("9")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            9
          </button>
          <button
            type="button"
            onClick={() => appendToken("/")}
            className={`cursor-pointer rounded py-2 text-sm font-bold ${opBtnClasses}`}
          >
            ÷
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="cursor-pointer rounded border border-rose-300 bg-rose-50 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            C
          </button>

          <button
            type="button"
            onClick={() => appendToken("4")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            4
          </button>
          <button
            type="button"
            onClick={() => appendToken("5")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            5
          </button>
          <button
            type="button"
            onClick={() => appendToken("6")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            6
          </button>
          <button
            type="button"
            onClick={() => appendToken("*")}
            className={`cursor-pointer rounded py-2 text-sm font-bold ${opBtnClasses}`}
          >
            ×
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className={`cursor-pointer rounded py-2 text-xs font-bold ${sciBtnClasses}`}
          >
            ⌫
          </button>

          <button
            type="button"
            onClick={() => appendToken("1")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            1
          </button>
          <button
            type="button"
            onClick={() => appendToken("2")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            2
          </button>
          <button
            type="button"
            onClick={() => appendToken("3")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            3
          </button>
          <button
            type="button"
            onClick={() => appendToken("-")}
            className={`cursor-pointer rounded py-2 text-sm font-bold ${opBtnClasses}`}
          >
            −
          </button>
          <button
            type="button"
            onClick={handleNegate}
            className={`cursor-pointer rounded py-2 text-xs font-bold ${sciBtnClasses}`}
          >
            +/−
          </button>

          <button
            type="button"
            onClick={() => appendToken("0")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => appendToken(".")}
            className={`cursor-pointer rounded py-2 text-sm font-semibold ${numBtnClasses}`}
          >
            .
          </button>
          <button
            type="button"
            onClick={() => appendToken("%")}
            className={`cursor-pointer rounded py-2 text-xs font-semibold ${sciBtnClasses}`}
          >
            mod
          </button>
          <button
            type="button"
            onClick={() => appendToken("+")}
            className={`cursor-pointer rounded py-2 text-sm font-bold ${opBtnClasses}`}
          >
            +
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            className={`cursor-pointer rounded border-0 py-2 text-sm font-bold text-white ${
              isTcs
                ? "bg-[#198754] hover:bg-[#157347]"
                : "bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)]"
            }`}
          >
            =
          </button>
        </div>

        {/* Utility row */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className={`cursor-pointer rounded px-2.5 py-1 text-[0.72rem] font-medium ${sciBtnClasses}`}
          >
            {copiedNotice ? "Copied!" : "Copy Result"}
          </button>
          {canInsertNat && onInsertValue && (
            <button
              type="button"
              onClick={() => onInsertValue(display)}
              className={`cursor-pointer rounded border-0 px-2.5 py-1 text-[0.72rem] font-semibold text-white ${
                isTcs
                  ? "bg-[#2c5b8c] hover:bg-[#1e4064]"
                  : "bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)]"
              }`}
            >
              Use in NAT Answer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
