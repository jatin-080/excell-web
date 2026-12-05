export type NumberBase = 2 | 8 | 10 | 16;
export type BitWidth = 4 | 8 | 16;

export interface ParsedBaseInput {
  valid: boolean;
  value: number | null;
  error?: string;
}

export interface BaseFormats {
  binary: string;
  groupedBinary: string;
  octal: string;
  decimal: string;
  hex: string;
}

export interface TwosComplementResult {
  bits: BitWidth;
  minSigned: number;
  maxSigned: number;
  isOverflow: boolean;
  isNonInteger: boolean;
  maskedUnsigned: number;
  signedInterpreted: number;
  twosComplementBits: string;
  groupedTwosBits: string;
  onesComplementBits: string;
  hexWord: string;
  signBit: 0 | 1;
}

// Magnitude-only digit checks; parseNumberInput strips at most one leading sign.
const BASE_PATTERNS: Record<NumberBase, RegExp> = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^[0-9]+$/,
  16: /^[0-9a-fA-F]+$/,
};

export function parseNumberInput(raw: string, base: NumberBase): ParsedBaseInput {
  let cleaned = raw.trim().replace(/[\s_]+/g, "");
  if (!cleaned) {
    return { valid: false, value: null, error: "Enter a value to convert." };
  }

  let sign = 1;
  if (cleaned.startsWith("-")) {
    sign = -1;
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  }

  if (base === 2 && (cleaned.startsWith("0b") || cleaned.startsWith("0B"))) {
    cleaned = cleaned.slice(2);
  } else if (base === 8 && (cleaned.startsWith("0o") || cleaned.startsWith("0O"))) {
    cleaned = cleaned.slice(2);
  } else if (base === 16 && (cleaned.startsWith("0x") || cleaned.startsWith("0X"))) {
    cleaned = cleaned.slice(2);
  }

  if (!cleaned || !BASE_PATTERNS[base].test(cleaned)) {
    const label =
      base === 2
        ? "binary (0–1)"
        : base === 8
        ? "octal (0–7)"
        : base === 10
        ? "integer decimal (0–9)"
        : "hexadecimal (0–9, A–F)";
    return { valid: false, value: null, error: `Invalid ${label} digits.` };
  }

  const magnitude = Number.parseInt(cleaned, base);
  if (!Number.isFinite(magnitude) || !Number.isSafeInteger(magnitude)) {
    return {
      valid: false,
      value: null,
      error: "Value exceeds safe integer precision.",
    };
  }

  const finalVal = magnitude === 0 ? 0 : sign * magnitude;
  return { valid: true, value: finalVal };
}

export function groupBits(bitStr: string, groupSize = 4): string {
  if (bitStr.length <= groupSize) return bitStr;
  const groups: string[] = [];
  for (let end = bitStr.length; end > 0; end -= groupSize) {
    const start = Math.max(0, end - groupSize);
    groups.unshift(bitStr.slice(start, end));
  }
  return groups.join(" ");
}

export function formatBases(value: number): BaseFormats {
  const intVal = Math.trunc(value);
  const isNeg = intVal < 0;
  const absVal = Math.abs(intVal);
  const prefix = isNeg ? "-" : "";
  const binMag = absVal.toString(2);
  const padLen = Math.ceil(binMag.length / 4) * 4;
  const paddedBinMag = binMag.padStart(padLen, "0");

  return {
    binary: `${prefix}${binMag}`,
    groupedBinary: `${prefix}${groupBits(paddedBinMag, 4)}`,
    octal: `${prefix}${absVal.toString(8)}`,
    decimal: String(intVal === 0 ? 0 : intVal),
    hex: `${prefix}${absVal.toString(16).toUpperCase()}`,
  };
}

export function computeTwosComplement(
  value: number,
  bits: BitWidth
): TwosComplementResult {
  const isNonInteger = !Number.isInteger(value);
  const intVal = Math.trunc(value);
  const mod = 1 << bits;
  const half = 1 << (bits - 1);
  const minSigned = -half;
  const maxSigned = half - 1;
  const isOverflow = isNonInteger || intVal < minSigned || intVal > maxSigned;

  const maskedUnsigned = ((intVal % mod) + mod) % mod;
  const twosComplementBits = maskedUnsigned.toString(2).padStart(bits, "0");
  const onesComplementBits = twosComplementBits
    .split("")
    .map((b) => (b === "1" ? "0" : "1"))
    .join("");
  const signBit: 0 | 1 = twosComplementBits[0] === "1" ? 1 : 0;
  const signedInterpreted = signBit === 1 ? maskedUnsigned - mod : maskedUnsigned;
  const hexWord = `0x${maskedUnsigned
    .toString(16)
    .toUpperCase()
    .padStart(bits / 4, "0")}`;

  return {
    bits,
    minSigned,
    maxSigned,
    isOverflow,
    isNonInteger,
    maskedUnsigned,
    signedInterpreted,
    twosComplementBits,
    groupedTwosBits: groupBits(twosComplementBits, 4),
    onesComplementBits,
    hexWord,
    signBit,
  };
}

export function bitsToTwosComplementValue(bitString: string): number {
  const clean = bitString.replace(/\s+/g, "");
  if (!/^[01]+$/.test(clean) || clean.length === 0) return 0;
  const bits = clean.length;
  const unsigned = Number.parseInt(clean, 2);
  const mod = 1 << bits;
  return clean[0] === "1" ? unsigned - mod : unsigned;
}

// ── K-Map & Boolean SOP Simplifier (Quine-McCluskey + Petrick) ────────────

export type KMapVarCount = 2 | 3 | 4;
export type KMapCellValue = 0 | 1 | "X";

export interface KMapLayout {
  varCount: KMapVarCount;
  rowVarsLabel: string;
  colVarsLabel: string;
  rowLabels: string[];
  colLabels: string[];
  /** grid[rowIdx][colIdx] = minterm index */
  grid: number[][];
  varNames: string[];
}

export interface KMapImplicantResult {
  termText: string;
  termLatex: string;
  minterms: number[];
}

export interface KMapSimplificationResult {
  sopText: string;
  sopLatex: string;
  minterms: number[];
  dontCares: number[];
  implicants: KMapImplicantResult[];
}

export function getKMapLayout(varCount: KMapVarCount): KMapLayout {
  if (varCount === 2) {
    return {
      varCount: 2,
      rowVarsLabel: "A",
      colVarsLabel: "B",
      rowLabels: ["0", "1"],
      colLabels: ["0", "1"],
      grid: [
        [0, 1],
        [2, 3],
      ],
      varNames: ["A", "B"],
    };
  }

  if (varCount === 3) {
    return {
      varCount: 3,
      rowVarsLabel: "A",
      colVarsLabel: "BC",
      rowLabels: ["0", "1"],
      colLabels: ["00", "01", "11", "10"],
      grid: [
        [0, 1, 3, 2],
        [4, 5, 7, 6],
      ],
      varNames: ["A", "B", "C"],
    };
  }

  return {
    varCount: 4,
    rowVarsLabel: "AB",
    colVarsLabel: "CD",
    rowLabels: ["00", "01", "11", "10"],
    colLabels: ["00", "01", "11", "10"],
    grid: [
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [12, 13, 15, 14],
      [8, 9, 11, 10],
    ],
    varNames: ["A", "B", "C", "D"],
  };
}

interface Implicant {
  value: number;
  dash: number;
  minterms: number[];
}

function popcount(n: number): number {
  let count = 0;
  let x = n >>> 0;
  while (x !== 0) {
    count += x & 1;
    x >>>= 1;
  }
  return count;
}

function isSubsetSorted(sub: readonly number[], sup: readonly number[]): boolean {
  let i = 0;
  let j = 0;
  while (i < sub.length && j < sup.length) {
    if (sub[i] === sup[j]) {
      i += 1;
      j += 1;
    } else if (sub[i] > sup[j]) {
      j += 1;
    } else {
      return false;
    }
  }
  return i === sub.length;
}

function mergeSortedUnique(a: readonly number[], bVal: number): number[] {
  if (a.includes(bVal)) return [...a];
  const next = [...a, bVal];
  next.sort((x, y) => x - y);
  return next;
}

function formatImplicant(
  imp: Implicant,
  varNames: readonly string[]
): { termText: string; termLatex: string } {
  const n = varNames.length;
  let text = "";
  let latex = "";

  for (let i = 0; i < n; i += 1) {
    const bitPos = n - 1 - i;
    if ((imp.dash >> bitPos) & 1) continue;
    const isOne = ((imp.value >> bitPos) & 1) === 1;
    const name = varNames[i];
    if (isOne) {
      text += name;
      latex += name;
    } else {
      text += `${name}'`;
      latex += `\\overline{${name}}`;
    }
  }

  if (!text) {
    return { termText: "1", termLatex: "1" };
  }
  return { termText: text, termLatex: latex };
}

function coversMinterm(imp: Implicant, minterm: number): boolean {
  const activeMask = ~imp.dash;
  return (minterm & activeMask) === (imp.value & activeMask);
}

export function simplifyKMap(
  varCount: KMapVarCount,
  truthTable: ReadonlyArray<KMapCellValue>
): KMapSimplificationResult {
  const totalCells = 1 << varCount;
  const varNames =
    varCount === 2
      ? ["A", "B"]
      : varCount === 3
      ? ["A", "B", "C"]
      : ["A", "B", "C", "D"];

  const ones: number[] = [];
  const dontCares: number[] = [];

  for (let m = 0; m < totalCells; m += 1) {
    const val = truthTable[m] ?? 0;
    if (val === 1) ones.push(m);
    else if (val === "X") dontCares.push(m);
  }

  if (ones.length === 0) {
    return {
      sopText: "0",
      sopLatex: "0",
      minterms: ones,
      dontCares,
      implicants: [],
    };
  }

  if (ones.length + dontCares.length === totalCells) {
    return {
      sopText: "1",
      sopLatex: "1",
      minterms: ones,
      dontCares,
      implicants: [
        {
          termText: "1",
          termLatex: "1",
          minterms: Array.from({ length: totalCells }, (_, i) => i),
        },
      ],
    };
  }

  const allOn = [...ones, ...dontCares];
  let currentLevel: Implicant[] = allOn.map((m) => ({
    value: m,
    dash: 0,
    minterms: [m],
  }));

  const primeMap = new Map<string, Implicant>();

  while (currentLevel.length > 0) {
    const used = new Array<boolean>(currentLevel.length).fill(false);
    const nextMap = new Map<string, Implicant>();

    for (let i = 0; i < currentLevel.length; i += 1) {
      for (let j = i + 1; j < currentLevel.length; j += 1) {
        const a = currentLevel[i];
        const b = currentLevel[j];
        if (a.dash !== b.dash) continue;
        const diff = a.value ^ b.value;
        if (popcount(diff) !== 1) continue;

        used[i] = true;
        used[j] = true;
        const nextVal = a.value & ~diff;
        const nextDash = a.dash | diff;
        const key = `${nextVal}:${nextDash}`;
        if (!nextMap.has(key)) {
          const mergedMinterms = Array.from(
            new Set([...a.minterms, ...b.minterms])
          ).sort((x, y) => x - y);
          nextMap.set(key, {
            value: nextVal,
            dash: nextDash,
            minterms: mergedMinterms,
          });
        }
      }
    }

    for (let i = 0; i < currentLevel.length; i += 1) {
      if (!used[i]) {
        const imp = currentLevel[i];
        const key = `${imp.value}:${imp.dash}`;
        if (!primeMap.has(key)) {
          primeMap.set(key, imp);
        }
      }
    }

    currentLevel = Array.from(nextMap.values());
  }

  const allPrimes = Array.from(primeMap.values()).filter((imp) =>
    ones.some((m) => coversMinterm(imp, m))
  );

  const selectedIndices = new Set<number>();
  let remainingOnes = [...ones];
  let activePrimeIndices = allPrimes.map((_, idx) => idx);

  const literalCount = (imp: Implicant) => varCount - popcount(imp.dash);

  // Iteratively extract essential prime implicants and apply row dominance
  let progress = true;
  while (remainingOnes.length > 0 && progress) {
    progress = false;

    const coveringMap = new Map<number, number[]>();
    for (const m of remainingOnes) {
      const covering = activePrimeIndices.filter((piIdx) =>
        coversMinterm(allPrimes[piIdx], m)
      );
      coveringMap.set(m, covering);
    }

    const essentialFound = new Set<number>();
    for (const covering of coveringMap.values()) {
      if (covering.length === 1) {
        essentialFound.add(covering[0]);
      }
    }

    if (essentialFound.size > 0) {
      progress = true;
      for (const piIdx of essentialFound) {
        selectedIndices.add(piIdx);
      }
      remainingOnes = remainingOnes.filter(
        (m) =>
          !Array.from(essentialFound).some((piIdx) =>
            coversMinterm(allPrimes[piIdx], m)
          )
      );
      activePrimeIndices = activePrimeIndices.filter(
        (piIdx) =>
          !essentialFound.has(piIdx) &&
          remainingOnes.some((m) => coversMinterm(allPrimes[piIdx], m))
      );
      continue;
    }

    // Row dominance pruning on remaining primes
    const coverageByPi = new Map<number, Set<number>>();
    for (const piIdx of activePrimeIndices) {
      coverageByPi.set(
        piIdx,
        new Set(
          remainingOnes.filter((m) => coversMinterm(allPrimes[piIdx], m))
        )
      );
    }

    const dominated = new Set<number>();
    for (const aIdx of activePrimeIndices) {
      const covA = coverageByPi.get(aIdx);
      if (!covA || covA.size === 0) {
        dominated.add(aIdx);
        continue;
      }
      const litA = literalCount(allPrimes[aIdx]);

      for (const bIdx of activePrimeIndices) {
        if (aIdx === bIdx || dominated.has(bIdx)) continue;
        const covB = coverageByPi.get(bIdx);
        if (!covB) continue;
        const litB = literalCount(allPrimes[bIdx]);

        let aSubsetOfB = true;
        for (const m of covA) {
          if (!covB.has(m)) {
            aSubsetOfB = false;
            break;
          }
        }
        if (!aSubsetOfB) continue;

        const isStrictSuperset = covB.size > covA.size;
        if (
          (isStrictSuperset && litB <= litA) ||
          (!isStrictSuperset && (litB < litA || (litB === litA && bIdx < aIdx)))
        ) {
          dominated.add(aIdx);
          break;
        }
      }
    }

    if (dominated.size > 0) {
      progress = true;
      activePrimeIndices = activePrimeIndices.filter(
        (piIdx) => !dominated.has(piIdx)
      );
    }
  }

  // Petrick's Method for any cyclic core
  if (remainingOnes.length > 0 && activePrimeIndices.length > 0) {
    let sopProducts: number[][] = [[]];

    for (const m of remainingOnes) {
      const covering = activePrimeIndices.filter((piIdx) =>
        coversMinterm(allPrimes[piIdx], m)
      );
      const nextMap = new Map<string, number[]>();
      for (const prod of sopProducts) {
        for (const piIdx of covering) {
          const merged = mergeSortedUnique(prod, piIdx);
          nextMap.set(merged.join(","), merged);
        }
      }

      // Absorb: X + XY = X
      const sorted = Array.from(nextMap.values()).sort(
        (a, b) => a.length - b.length
      );
      const minimal: number[][] = [];
      for (const candidate of sorted) {
        const absorbed = minimal.some((kept) => isSubsetSorted(kept, candidate));
        if (!absorbed) {
          minimal.push(candidate);
        }
      }
      sopProducts = minimal;
    }

    if (sopProducts.length > 0) {
      let bestProd = sopProducts[0];
      let bestCount = bestProd.length;
      let bestLiterals = Number.POSITIVE_INFINITY;

      for (const prod of sopProducts) {
        const termCnt = prod.length;
        let litSum = 0;
        for (const piIdx of prod) {
          litSum += literalCount(allPrimes[piIdx]);
        }
        if (
          termCnt < bestCount ||
          (termCnt === bestCount && litSum < bestLiterals)
        ) {
          bestProd = prod;
          bestCount = termCnt;
          bestLiterals = litSum;
        }
      }

      for (const piIdx of bestProd) {
        selectedIndices.add(piIdx);
      }
    }
  }

  const chosenImplicants = Array.from(selectedIndices)
    .map((idx) => allPrimes[idx])
    .sort((a, b) => {
      const litDiff = literalCount(a) - literalCount(b);
      if (litDiff !== 0) return litDiff;
      return (a.minterms[0] ?? 0) - (b.minterms[0] ?? 0);
    });

  const formatted: KMapImplicantResult[] = chosenImplicants.map((imp) => {
    const { termText, termLatex } = formatImplicant(imp, varNames);
    return {
      termText,
      termLatex,
      minterms: imp.minterms.filter((m) => truthTable[m] === 1 || truthTable[m] === "X"),
    };
  });

  const sopText = formatted.map((f) => f.termText).join(" + ") || "0";
  const sopLatex = formatted.map((f) => f.termLatex).join(" + ") || "0";

  return {
    sopText,
    sopLatex,
    minterms: ones,
    dontCares,
    implicants: formatted,
  };
}

// ── Resistor Color Code & RC/RL Time Constants ──────────────────────────────

export type ResistorColorKey =
  | "black"
  | "brown"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "violet"
  | "gray"
  | "white"
  | "gold"
  | "silver";

export interface ResistorColorDef {
  key: ResistorColorKey;
  label: string;
  hex: string;
  textHex: string;
  digit: number | null;
  multiplier: number | null;
  multiplierLabel: string;
  tolerancePct: number | null;
}

export const RESISTOR_COLORS: readonly ResistorColorDef[] = [
  {
    key: "black",
    label: "Black",
    hex: "#18181b",
    textHex: "#ffffff",
    digit: 0,
    multiplier: 1,
    multiplierLabel: "×1 Ω",
    tolerancePct: null,
  },
  {
    key: "brown",
    label: "Brown",
    hex: "#7c4a2d",
    textHex: "#ffffff",
    digit: 1,
    multiplier: 10,
    multiplierLabel: "×10 Ω",
    tolerancePct: 1,
  },
  {
    key: "red",
    label: "Red",
    hex: "#dc2626",
    textHex: "#ffffff",
    digit: 2,
    multiplier: 100,
    multiplierLabel: "×100 Ω",
    tolerancePct: 2,
  },
  {
    key: "orange",
    label: "Orange",
    hex: "#ea580c",
    textHex: "#ffffff",
    digit: 3,
    multiplier: 1e3,
    multiplierLabel: "×1 kΩ",
    tolerancePct: null,
  },
  {
    key: "yellow",
    label: "Yellow",
    hex: "#eab308",
    textHex: "#18181b",
    digit: 4,
    multiplier: 1e4,
    multiplierLabel: "×10 kΩ",
    tolerancePct: null,
  },
  {
    key: "green",
    label: "Green",
    hex: "#16a34a",
    textHex: "#ffffff",
    digit: 5,
    multiplier: 1e5,
    multiplierLabel: "×100 kΩ",
    tolerancePct: 0.5,
  },
  {
    key: "blue",
    label: "Blue",
    hex: "#2563eb",
    textHex: "#ffffff",
    digit: 6,
    multiplier: 1e6,
    multiplierLabel: "×1 MΩ",
    tolerancePct: 0.25,
  },
  {
    key: "violet",
    label: "Violet",
    hex: "#7c3aed",
    textHex: "#ffffff",
    digit: 7,
    multiplier: 1e7,
    multiplierLabel: "×10 MΩ",
    tolerancePct: 0.1,
  },
  {
    key: "gray",
    label: "Gray",
    hex: "#64748b",
    textHex: "#ffffff",
    digit: 8,
    multiplier: 1e8,
    multiplierLabel: "×100 MΩ",
    tolerancePct: 0.05,
  },
  {
    key: "white",
    label: "White",
    hex: "#f8fafc",
    textHex: "#18181b",
    digit: 9,
    multiplier: 1e9,
    multiplierLabel: "×1 GΩ",
    tolerancePct: null,
  },
  {
    key: "gold",
    label: "Gold",
    hex: "#ca8a04",
    textHex: "#ffffff",
    digit: null,
    multiplier: 0.1,
    multiplierLabel: "×0.1 Ω",
    tolerancePct: 5,
  },
  {
    key: "silver",
    label: "Silver",
    hex: "#94a3b8",
    textHex: "#0f172a",
    digit: null,
    multiplier: 0.01,
    multiplierLabel: "×0.01 Ω",
    tolerancePct: 10,
  },
];

export function getResistorColor(key: ResistorColorKey): ResistorColorDef {
  return (
    RESISTOR_COLORS.find((c) => c.key === key) ?? RESISTOR_COLORS[0]
  );
}

export function formatResistance(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return "—";
  if (ohms >= 1e9) return `${Number((ohms / 1e9).toPrecision(4))} GΩ`;
  if (ohms >= 1e6) return `${Number((ohms / 1e6).toPrecision(4))} MΩ`;
  if (ohms >= 1e3) return `${Number((ohms / 1e3).toPrecision(4))} kΩ`;
  return `${Number(ohms.toPrecision(4))} Ω`;
}

export function formatTimeSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  if (sec === 0) return "0 s";
  if (sec < 1e-6) return `${Number((sec * 1e9).toPrecision(4))} ns`;
  if (sec < 1e-3) return `${Number((sec * 1e6).toPrecision(4))} µs`;
  if (sec < 1) return `${Number((sec * 1e3).toPrecision(4))} ms`;
  return `${Number(sec.toPrecision(4))} s`;
}

export function formatFrequencyHz(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return "—";
  if (hz >= 1e6) return `${Number((hz / 1e6).toPrecision(4))} MHz`;
  if (hz >= 1e3) return `${Number((hz / 1e3).toPrecision(4))} kHz`;
  return `${Number(hz.toPrecision(4))} Hz`;
}

export function formatEngineeringUnit(
  value: number,
  unit: "Ω" | "Hz" | "s" | "F"
): string {
  if (unit === "Ω") return formatResistance(value);
  if (unit === "s") return formatTimeSec(value);
  if (unit === "Hz") return formatFrequencyHz(value);
  if (!Number.isFinite(value) || value < 0) return "—";
  if (value === 0) return "0 F";
  if (value < 1e-9) return `${Number((value * 1e12).toPrecision(4))} pF`;
  if (value < 1e-6) return `${Number((value * 1e9).toPrecision(4))} nF`;
  if (value < 1e-3) return `${Number((value * 1e6).toPrecision(4))} µF`;
  if (value < 1) return `${Number((value * 1e3).toPrecision(4))} mF`;
  return `${Number(value.toPrecision(4))} F`;
}

export interface ResistorResult {
  ohms: number;
  formatted: string;
  tolerancePct: number;
  minFormatted: string;
  maxFormatted: string;
  significand: number;
  multiplier: number;
}

export function calculateResistorValue(params: {
  bands: 4 | 5;
  band1: ResistorColorKey;
  band2: ResistorColorKey;
  band3: ResistorColorKey;
  multiplier: ResistorColorKey;
  tolerance: ResistorColorKey;
}): ResistorResult {
  const d1 = getResistorColor(params.band1).digit ?? 0;
  const d2 = getResistorColor(params.band2).digit ?? 0;
  const d3 = getResistorColor(params.band3).digit ?? 0;
  const mult = getResistorColor(params.multiplier).multiplier ?? 1;
  const tol = getResistorColor(params.tolerance).tolerancePct ?? 5;

  const significand =
    params.bands === 4 ? d1 * 10 + d2 : d1 * 100 + d2 * 10 + d3;
  const ohms = significand * mult;
  const delta = ohms * (tol / 100);

  return {
    ohms,
    formatted: formatResistance(ohms),
    tolerancePct: tol,
    minFormatted: formatResistance(Math.max(0, ohms - delta)),
    maxFormatted: formatResistance(ohms + delta),
    significand,
    multiplier: mult,
  };
}

export interface RcCalculationResult {
  tauSec: number;
  fcHz: number;
  fiveTauSec: number;
  valid: boolean;
}

export function calculateRcMetrics(
  rOhms: number,
  cFarads: number
): RcCalculationResult {
  if (
    !Number.isFinite(rOhms) ||
    !Number.isFinite(cFarads) ||
    rOhms <= 0 ||
    cFarads <= 0
  ) {
    return { tauSec: 0, fcHz: 0, fiveTauSec: 0, valid: false };
  }
  const tauSec = rOhms * cFarads;
  const fcHz = 1 / (2 * Math.PI * tauSec);
  return {
    tauSec,
    fcHz,
    fiveTauSec: 5 * tauSec,
    valid: true,
  };
}

export function calculateRlMetrics(
  rOhms: number,
  lHenries: number
): RcCalculationResult {
  if (
    !Number.isFinite(rOhms) ||
    !Number.isFinite(lHenries) ||
    rOhms <= 0 ||
    lHenries <= 0
  ) {
    return { tauSec: 0, fcHz: 0, fiveTauSec: 0, valid: false };
  }
  const tauSec = lHenries / rOhms;
  const fcHz = rOhms / (2 * Math.PI * lHenries);
  return {
    tauSec,
    fcHz,
    fiveTauSec: 5 * tauSec,
    valid: true,
  };
}

// ── Op-Amp Gain Calculator ──────────────────────────────────────────────────

export type OpAmpTopology = "inverting" | "non-inverting" | "differential";

export interface OpAmpInput {
  topology: OpAmpTopology;
  r1Ohms: number;
  rfOhms: number;
  r2Ohms: number;
  rgOhms: number;
  balancedDiff: boolean;
  vIn1: number;
  vIn2: number;
  vRail: number;
}

export interface OpAmpResult {
  valid: boolean;
  error?: string;
  gainAv: number;
  gainDb: number | null;
  vOutIdeal: number;
  vOutClamped: number;
  isSaturated: boolean;
  saturationSide: "positive" | "negative" | null;
  invGainAv?: number;
  nonInvGainAv?: number;
  dominantPath?: "inverting" | "non-inverting" | "balanced";
}

export function calculateOpAmp(input: OpAmpInput): OpAmpResult {
  const {
    topology,
    r1Ohms,
    rfOhms,
    r2Ohms,
    rgOhms,
    balancedDiff,
    vIn1,
    vIn2,
    vRail,
  } = input;

  if (!Number.isFinite(vRail) || vRail <= 0) {
    return {
      valid: false,
      error: "Supply rail V_rail must be greater than 0 V.",
      gainAv: 0,
      gainDb: null,
      vOutIdeal: 0,
      vOutClamped: 0,
      isSaturated: false,
      saturationSide: null,
    };
  }

  if (
    !Number.isFinite(r1Ohms) ||
    !Number.isFinite(rfOhms) ||
    r1Ohms <= 0 ||
    rfOhms < 0
  ) {
    return {
      valid: false,
      error: "Input resistor must be > 0 and feedback resistor must be ≥ 0.",
      gainAv: 0,
      gainDb: null,
      vOutIdeal: 0,
      vOutClamped: 0,
      isSaturated: false,
      saturationSide: null,
    };
  }

  let gainAv = 0;
  let vOutIdeal = 0;
  let invGainAv: number | undefined;
  let nonInvGainAv: number | undefined;
  let dominantPath: OpAmpResult["dominantPath"];

  if (topology === "inverting") {
    gainAv = -(rfOhms / r1Ohms);
    vOutIdeal = gainAv * vIn1;
  } else if (topology === "non-inverting") {
    gainAv = 1 + rfOhms / r1Ohms;
    vOutIdeal = gainAv * vIn1;
  } else {
    if (balancedDiff) {
      gainAv = rfOhms / r1Ohms;
      vOutIdeal = gainAv * (vIn2 - vIn1);
      dominantPath = "balanced";
    } else {
      if (
        !Number.isFinite(r2Ohms) ||
        !Number.isFinite(rgOhms) ||
        r2Ohms <= 0 ||
        rgOhms < 0
      ) {
        return {
          valid: false,
          error: "Non-inverting leg resistors R2 > 0 and Rg ≥ 0 are required.",
          gainAv: 0,
          gainDb: null,
          vOutIdeal: 0,
          vOutClamped: 0,
          isSaturated: false,
          saturationSide: null,
        };
      }
      const invTerm = -(rfOhms / r1Ohms);
      const nonInvTerm = (rgOhms / (r2Ohms + rgOhms)) * (1 + rfOhms / r1Ohms);
      invGainAv = invTerm;
      nonInvGainAv = nonInvTerm;
      const invContrib = invTerm * vIn1;
      const nonInvContrib = nonInvTerm * vIn2;
      vOutIdeal = nonInvContrib + invContrib;
      if (Math.abs(invContrib) > Math.abs(nonInvContrib)) {
        gainAv = invTerm;
        dominantPath = "inverting";
      } else {
        gainAv = nonInvTerm;
        dominantPath = "non-inverting";
      }
    }
  }

  const absGain = Math.abs(gainAv);
  const gainDb = absGain > 0 ? 20 * Math.log10(absGain) : null;
  const isSaturated = Math.abs(vOutIdeal) > vRail;
  const saturationSide =
    vOutIdeal > vRail ? "positive" : vOutIdeal < -vRail ? "negative" : null;
  const vOutClamped = Math.max(-vRail, Math.min(vRail, vOutIdeal));

  return {
    valid: true,
    gainAv,
    gainDb,
    vOutIdeal,
    vOutClamped,
    isSaturated,
    saturationSide,
    invGainAv,
    nonInvGainAv,
    dominantPath,
  };
}

// ============================================================================
// 5. AC PHASOR, IMPEDANCE, RLC RESONANCE & PF CORRECTION
// ============================================================================

export interface ComplexPhasorResult {
  real: number;
  imag: number;
  magnitude: number;
  angleDeg: number;
}

export interface AcPhasorAnalysisInput {
  z1Real: number;
  z1Imag: number;
  z2Real: number;
  z2Imag: number;
  // RLC resonance inputs
  rlcR: number;
  rlcLHenry: number;
  rlcCFarad: number;
  // Power factor correction inputs
  pfRealPowerWatts: number;
  pfVrms: number;
  pfFreqHz: number;
  pfInitial: number;
  pfTarget: number;
}

export interface AcPhasorAnalysisResult {
  valid: boolean;
  error?: string;
  z1Polar: ComplexPhasorResult;
  z2Polar: ComplexPhasorResult;
  series: ComplexPhasorResult;
  parallel: ComplexPhasorResult | null;
  resonanceValid: boolean;
  resonanceFreqHz: number | null;
  qFactor: number | null;
  bandwidthHz: number | null;
  pfCorrectionValid: boolean;
  pfCorrectionError?: string;
  pfCapFarads: number | null;
  reactiveKvarCompensated: number | null;
}

function toPolar(real: number, imag: number): ComplexPhasorResult {
  const magnitude = Math.hypot(real, imag);
  const angleDeg =
    magnitude === 0 ? 0 : (Math.atan2(imag, real) * 180) / Math.PI;
  return { real, imag, magnitude, angleDeg };
}

export function polarToRectangular(
  magnitude: number,
  angleDeg: number
): ComplexPhasorResult {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    real: magnitude * Math.cos(rad),
    imag: magnitude * Math.sin(rad),
    magnitude: Math.abs(magnitude),
    angleDeg,
  };
}

export function calculateAcPhasorAnalysis(
  input: AcPhasorAnalysisInput
): AcPhasorAnalysisResult {
  const {
    z1Real,
    z1Imag,
    z2Real,
    z2Imag,
    rlcR,
    rlcLHenry,
    rlcCFarad,
    pfRealPowerWatts,
    pfVrms,
    pfFreqHz,
    pfInitial,
    pfTarget,
  } = input;

  if (
    !Number.isFinite(z1Real) ||
    !Number.isFinite(z1Imag) ||
    !Number.isFinite(z2Real) ||
    !Number.isFinite(z2Imag)
  ) {
    return {
      valid: false,
      error: "All rectangular impedance components must be finite numbers.",
      z1Polar: toPolar(0, 0),
      z2Polar: toPolar(0, 0),
      series: toPolar(0, 0),
      parallel: null,
      resonanceValid: false,
      resonanceFreqHz: null,
      qFactor: null,
      bandwidthHz: null,
      pfCorrectionValid: false,
      pfCapFarads: null,
      reactiveKvarCompensated: null,
    };
  }

  const z1Polar = toPolar(z1Real, z1Imag);
  const z2Polar = toPolar(z2Real, z2Imag);
  const sumR = z1Real + z2Real;
  const sumX = z1Imag + z2Imag;
  const series = toPolar(sumR, sumX);

  const sumMagSq = sumR * sumR + sumX * sumX;
  let parallel: ComplexPhasorResult | null = null;
  if (sumMagSq > 1e-18) {
    const prodR = z1Real * z2Real - z1Imag * z2Imag;
    const prodX = z1Real * z2Imag + z1Imag * z2Real;
    const parR = (prodR * sumR + prodX * sumX) / sumMagSq;
    const parX = (prodX * sumR - prodR * sumX) / sumMagSq;
    parallel = toPolar(parR, parX);
  }

  let resonanceValid = false;
  let resonanceFreqHz: number | null = null;
  let qFactor: number | null = null;
  let bandwidthHz: number | null = null;
  if (
    Number.isFinite(rlcR) &&
    Number.isFinite(rlcLHenry) &&
    Number.isFinite(rlcCFarad) &&
    rlcR > 0 &&
    rlcLHenry > 0 &&
    rlcCFarad > 0
  ) {
    resonanceValid = true;
    resonanceFreqHz = 1 / (2 * Math.PI * Math.sqrt(rlcLHenry * rlcCFarad));
    qFactor = (1 / rlcR) * Math.sqrt(rlcLHenry / rlcCFarad);
    bandwidthHz = resonanceFreqHz / qFactor;
  }

  let pfCorrectionValid = false;
  let pfCorrectionError: string | undefined;
  let pfCapFarads: number | null = null;
  let reactiveKvarCompensated: number | null = null;

  if (
    pfRealPowerWatts > 0 &&
    pfVrms > 0 &&
    pfFreqHz > 0 &&
    pfInitial > 0 &&
    pfInitial <= 1 &&
    pfTarget > 0 &&
    pfTarget <= 1
  ) {
    if (pfTarget < pfInitial) {
      pfCorrectionError =
        "Target power factor should be ≥ initial lagging power factor for capacitive correction.";
    } else {
      const phi1 = Math.acos(pfInitial);
      const phi2 = Math.acos(pfTarget);
      const qc = pfRealPowerWatts * (Math.tan(phi1) - Math.tan(phi2));
      const c = qc / (2 * Math.PI * pfFreqHz * pfVrms * pfVrms);
      pfCorrectionValid = true;
      reactiveKvarCompensated = qc / 1000;
      pfCapFarads = c;
    }
  } else {
    pfCorrectionError =
      "Enter P > 0, Vrms > 0, f > 0, and power factors in (0, 1].";
  }

  return {
    valid: true,
    z1Polar,
    z2Polar,
    series,
    parallel,
    resonanceValid,
    resonanceFreqHz,
    qFactor,
    bandwidthHz,
    pfCorrectionValid,
    pfCorrectionError,
    pfCapFarads,
    reactiveKvarCompensated,
  };
}

// ============================================================================
// 6. 2ND-ORDER CONTROL / RLC STEP RESPONSE
// ============================================================================

export type SecondOrderRegime =
  | "Undamped"
  | "Underdamped"
  | "Critically Damped"
  | "Overdamped";

export interface SecondOrderResult {
  valid: boolean;
  error?: string;
  omegaN: number;
  zeta: number;
  coeffA: number;
  coeffB: number;
  regime: SecondOrderRegime;
  polesText: string;
  omegaD: number | null;
  overshootPct: number;
  peakTimeSec: number | null;
  riseTimeSec: number | null;
  settlingTime2PctSec: number | null;
  settlingTime5PctSec: number | null;
}

export function calculateSecondOrderResponse(params: {
  inputMode: "wn-zeta" | "poly";
  omegaN: number;
  zeta: number;
  coeffA: number;
  coeffB: number;
}): SecondOrderResult {
  let omegaN = params.omegaN;
  let zeta = params.zeta;
  let coeffA = params.coeffA;
  let coeffB = params.coeffB;

  if (params.inputMode === "poly") {
    if (!Number.isFinite(coeffA) || !Number.isFinite(coeffB) || coeffB <= 0 || coeffA < 0) {
      return {
        valid: false,
        error: "Characteristic polynomial s² + as + b requires a ≥ 0 and b > 0.",
        omegaN: 0,
        zeta: 0,
        coeffA,
        coeffB,
        regime: "Underdamped",
        polesText: "—",
        omegaD: null,
        overshootPct: 0,
        peakTimeSec: null,
        riseTimeSec: null,
        settlingTime2PctSec: null,
        settlingTime5PctSec: null,
      };
    }
    omegaN = Math.sqrt(coeffB);
    zeta = coeffA / (2 * omegaN);
  } else {
    if (!Number.isFinite(omegaN) || !Number.isFinite(zeta) || omegaN <= 0 || zeta < 0) {
      return {
        valid: false,
        error: "Natural frequency ωₙ must be > 0 and damping ratio ζ ≥ 0.",
        omegaN: 0,
        zeta: 0,
        coeffA: 0,
        coeffB: 0,
        regime: "Underdamped",
        polesText: "—",
        omegaD: null,
        overshootPct: 0,
        peakTimeSec: null,
        riseTimeSec: null,
        settlingTime2PctSec: null,
        settlingTime5PctSec: null,
      };
    }
    coeffA = 2 * zeta * omegaN;
    coeffB = omegaN * omegaN;
  }

  if (zeta === 0) {
    return {
      valid: true,
      omegaN,
      zeta,
      coeffA,
      coeffB,
      regime: "Undamped",
      polesText: `± j${omegaN.toFixed(3)}`,
      omegaD: omegaN,
      overshootPct: 100,
      peakTimeSec: Math.PI / omegaN,
      riseTimeSec: Math.PI / (2 * omegaN),
      settlingTime2PctSec: null,
      settlingTime5PctSec: null,
    };
  }

  if (zeta < 1 - 1e-6) {
    const sq = Math.sqrt(1 - zeta * zeta);
    const sigma = zeta * omegaN;
    const omegaD = omegaN * sq;
    const overshootPct = 100 * Math.exp((-Math.PI * zeta) / sq);
    const peakTimeSec = Math.PI / omegaD;
    const riseTimeSec = (Math.PI - Math.acos(zeta)) / omegaD;
    const settlingTime2PctSec = 4 / sigma;
    const settlingTime5PctSec = 3 / sigma;

    return {
      valid: true,
      omegaN,
      zeta,
      coeffA,
      coeffB,
      regime: "Underdamped",
      polesText: `-${sigma.toFixed(3)} ± j${omegaD.toFixed(3)}`,
      omegaD,
      overshootPct,
      peakTimeSec,
      riseTimeSec,
      settlingTime2PctSec,
      settlingTime5PctSec,
    };
  }

  if (Math.abs(zeta - 1) <= 1e-6) {
    return {
      valid: true,
      omegaN,
      zeta: 1,
      coeffA,
      coeffB,
      regime: "Critically Damped",
      polesText: `-${omegaN.toFixed(3)} (repeated real)`,
      omegaD: 0,
      overshootPct: 0,
      peakTimeSec: null,
      riseTimeSec: null,
      settlingTime2PctSec: 5.833 / omegaN,
      settlingTime5PctSec: 4.744 / omegaN,
    };
  }

  const rootTerm = omegaN * Math.sqrt(zeta * zeta - 1);
  const p1 = -zeta * omegaN + rootTerm;
  const p2 = -zeta * omegaN - rootTerm;
  const domMag = Math.abs(p1);

  return {
    valid: true,
    omegaN,
    zeta,
    coeffA,
    coeffB,
    regime: "Overdamped",
    polesText: `${p1.toFixed(3)}, ${p2.toFixed(3)}`,
    omegaD: null,
    overshootPct: 0,
    peakTimeSec: null,
    riseTimeSec: null,
    settlingTime2PctSec: 4 / domMag,
    settlingTime5PctSec: 3 / domMag,
  };
}

// ============================================================================
// 7. 555 TIMER (ASTABLE) & E12/E24 STANDARD RESISTOR FINDER
// ============================================================================

export interface Timer555Result {
  valid: boolean;
  error?: string;
  frequencyHz: number;
  periodSec: number;
  tHighSec: number;
  tLowSec: number;
  dutyCyclePct: number;
}

export function calculateAstable555(params: {
  raOhms: number;
  rbOhms: number;
  cFarads: number;
}): Timer555Result {
  const { raOhms, rbOhms, cFarads } = params;
  if (
    !Number.isFinite(raOhms) ||
    !Number.isFinite(rbOhms) ||
    !Number.isFinite(cFarads) ||
    raOhms <= 0 ||
    rbOhms <= 0 ||
    cFarads <= 0
  ) {
    return {
      valid: false,
      error: "RA, RB, and C must all be greater than 0 in standard astable mode.",
      frequencyHz: 0,
      periodSec: 0,
      tHighSec: 0,
      tLowSec: 0,
      dutyCyclePct: 0,
    };
  }

  const tHighSec = Math.LN2 * (raOhms + rbOhms) * cFarads;
  const tLowSec = Math.LN2 * rbOhms * cFarads;
  const periodSec = tHighSec + tLowSec;
  const frequencyHz = 1 / periodSec;
  const dutyCyclePct = ((raOhms + rbOhms) / (raOhms + 2 * rbOhms)) * 100;

  return {
    valid: true,
    frequencyHz,
    periodSec,
    tHighSec,
    tLowSec,
    dutyCyclePct,
  };
}

export type ESeries = "E12" | "E24";

const E12_MANTISSAS = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const E24_MANTISSAS = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9,
  4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

export interface ResistorPairMatch {
  topology: "Series" | "Parallel";
  r1Ohms: number;
  r2Ohms: number;
  equivalentOhms: number;
  errorPct: number;
}

export interface StandardResistorFinderResult {
  valid: boolean;
  error?: string;
  targetOhms: number;
  series: ESeries;
  closestSingleOhms: number;
  singleErrorPct: number;
  bestSeriesPair: ResistorPairMatch | null;
  bestParallelPair: ResistorPairMatch | null;
}

function generateSeriesValues(series: ESeries, minDecade = 0, maxDecade = 7): number[] {
  const mantissas = series === "E12" ? E12_MANTISSAS : E24_MANTISSAS;
  const values: number[] = [];
  for (let exp = minDecade; exp <= maxDecade; exp++) {
    const mult = Math.pow(10, exp);
    for (const m of mantissas) {
      values.push(Number((m * mult).toPrecision(4)));
    }
  }
  return values;
}

export function findStandardResistors(
  targetOhms: number,
  series: ESeries
): StandardResistorFinderResult {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0 || targetOhms > 1e8) {
    return {
      valid: false,
      error: "Enter a target resistance between 0.1 Ω and 100 MΩ.",
      targetOhms: 0,
      series,
      closestSingleOhms: 0,
      singleErrorPct: 0,
      bestSeriesPair: null,
      bestParallelPair: null,
    };
  }

  const allValues = generateSeriesValues(series, -1, 7);
  let closestSingleOhms = allValues[0];
  let bestSingleErr = Math.abs(closestSingleOhms - targetOhms) / targetOhms;

  for (const val of allValues) {
    const err = Math.abs(val - targetOhms) / targetOhms;
    if (err < bestSingleErr) {
      bestSingleErr = err;
      closestSingleOhms = val;
    }
  }

  // Filter candidate values in a wide band around target for fast O(N^2) pair search
  const seriesCandidates = allValues.filter(
    (v) => v >= targetOhms * 0.01 && v <= targetOhms * 1.05
  );
  const parallelCandidates = allValues.filter(
    (v) => v >= targetOhms * 0.95 && v <= targetOhms * 100
  );

  let bestSeriesPair: ResistorPairMatch | null = null;
  for (let i = 0; i < seriesCandidates.length; i++) {
    for (let j = i; j < seriesCandidates.length; j++) {
      const r1 = seriesCandidates[i];
      const r2 = seriesCandidates[j];
      const eq = r1 + r2;
      const err = (Math.abs(eq - targetOhms) / targetOhms) * 100;
      if (!bestSeriesPair || err < bestSeriesPair.errorPct) {
        bestSeriesPair = {
          topology: "Series",
          r1Ohms: r1,
          r2Ohms: r2,
          equivalentOhms: eq,
          errorPct: err,
        };
      }
    }
  }

  let bestParallelPair: ResistorPairMatch | null = null;
  for (let i = 0; i < parallelCandidates.length; i++) {
    for (let j = i; j < parallelCandidates.length; j++) {
      const r1 = parallelCandidates[i];
      const r2 = parallelCandidates[j];
      const eq = (r1 * r2) / (r1 + r2);
      const err = (Math.abs(eq - targetOhms) / targetOhms) * 100;
      if (!bestParallelPair || err < bestParallelPair.errorPct) {
        bestParallelPair = {
          topology: "Parallel",
          r1Ohms: r1,
          r2Ohms: r2,
          equivalentOhms: eq,
          errorPct: err,
        };
      }
    }
  }

  return {
    valid: true,
    targetOhms,
    series,
    closestSingleOhms,
    singleErrorPct: bestSingleErr * 100,
    bestSeriesPair,
    bestParallelPair,
  };
}

// ============================================================================
// 8. BOOLEAN EXPRESSION → TRUTH TABLE, CANONICAL SOP & POS SOLVER
// ============================================================================

export interface BooleanTruthTableRow {
  index: number;
  inputs: number[];
  output: 0 | 1;
}

export interface BooleanTruthTableResult {
  valid: boolean;
  error?: string;
  variables: string[];
  rows: BooleanTruthTableRow[];
  minterms: number[];
  maxterms: number[];
  canonicalSopShorthand: string;
  canonicalPosShorthand: string;
  canonicalSopAlgebraic: string;
  canonicalPosAlgebraic: string;
  canonicalSopLatex: string;
  canonicalPosLatex: string;
}

type BoolToken =
  | { kind: "var"; name: string }
  | { kind: "const"; value: 0 | 1 }
  | { kind: "op"; op: "NOT" | "AND" | "OR" | "XOR" | "NAND" | "NOR" | "XNOR" }
  | { kind: "postfix_not" }
  | { kind: "lparen" }
  | { kind: "rparen" };

type BoolAst =
  | { type: "const"; value: 0 | 1 }
  | { type: "var"; name: string }
  | { type: "not"; child: BoolAst }
  | { type: "bin"; op: "AND" | "OR" | "XOR" | "NAND" | "NOR" | "XNOR"; left: BoolAst; right: BoolAst };

function tokenizeBooleanExpr(raw: string): BoolToken[] {
  const tokens: BoolToken[] = [];
  let i = 0;

  while (i < raw.length) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === "(") {
      tokens.push({ kind: "lparen" });
      i += 1;
      continue;
    }
    if (ch === ")") {
      tokens.push({ kind: "rparen" });
      i += 1;
      continue;
    }
    if (ch === "'") {
      tokens.push({ kind: "postfix_not" });
      i += 1;
      continue;
    }
    if (ch === "!" || ch === "~") {
      tokens.push({ kind: "op", op: "NOT" });
      i += 1;
      continue;
    }
    if (ch === "&") {
      if (raw[i + 1] === "&") i += 2;
      else i += 1;
      tokens.push({ kind: "op", op: "AND" });
      continue;
    }
    if (ch === "*" || ch === "·" || ch === "∧") {
      tokens.push({ kind: "op", op: "AND" });
      i += 1;
      continue;
    }
    if (ch === "|") {
      if (raw[i + 1] === "|") i += 2;
      else i += 1;
      tokens.push({ kind: "op", op: "OR" });
      continue;
    }
    if (ch === "+" || ch === "∨") {
      tokens.push({ kind: "op", op: "OR" });
      i += 1;
      continue;
    }
    if (ch === "^" || ch === "⊕") {
      tokens.push({ kind: "op", op: "XOR" });
      i += 1;
      continue;
    }
    if (ch === "0" || ch === "1") {
      tokens.push({ kind: "const", value: ch === "1" ? 1 : 0 });
      i += 1;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let word = "";
      while (i < raw.length && /[a-zA-Z0-9_]/.test(raw[i])) {
        word += raw[i];
        i += 1;
      }
      const upper = word.toUpperCase();
      if (upper === "AND") {
        tokens.push({ kind: "op", op: "AND" });
      } else if (upper === "OR") {
        tokens.push({ kind: "op", op: "OR" });
      } else if (upper === "NOT") {
        tokens.push({ kind: "op", op: "NOT" });
      } else if (upper === "XOR") {
        tokens.push({ kind: "op", op: "XOR" });
      } else if (upper === "NAND") {
        tokens.push({ kind: "op", op: "NAND" });
      } else if (upper === "NOR") {
        tokens.push({ kind: "op", op: "NOR" });
      } else if (upper === "XNOR") {
        tokens.push({ kind: "op", op: "XNOR" });
      } else if (upper === "TRUE") {
        tokens.push({ kind: "const", value: 1 });
      } else if (upper === "FALSE") {
        tokens.push({ kind: "const", value: 0 });
      } else if (word.length > 1 && /^[a-zA-Z]+$/.test(word)) {
        // Support compact product notation like AB or ABC
        for (let k = 0; k < word.length; k += 1) {
          if (k > 0) tokens.push({ kind: "op", op: "AND" });
          tokens.push({ kind: "var", name: word[k].toUpperCase() });
        }
      } else {
        tokens.push({ kind: "var", name: upper });
      }
      continue;
    }

    throw new Error(`Unsupported symbol "${ch}". Use A–E, AND/OR/NOT/XOR, &, |, +, !, ~, ^, or parentheses.`);
  }

  // Insert implicit AND where adjacent atoms/parens meet (e.g. A(B+C) or (A+B)(C+D) or A'B)
  const normalized: BoolToken[] = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const curr = tokens[idx];
    const prev = normalized[normalized.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.kind === "var" ||
        prev.kind === "const" ||
        prev.kind === "rparen" ||
        prev.kind === "postfix_not";
      const currStartsAtom =
        curr.kind === "var" ||
        curr.kind === "const" ||
        curr.kind === "lparen" ||
        (curr.kind === "op" && curr.op === "NOT");
      if (prevEndsAtom && currStartsAtom) {
        normalized.push({ kind: "op", op: "AND" });
      }
    }
    normalized.push(curr);
  }

  return normalized;
}

function evaluateBoolAst(node: BoolAst, env: Record<string, number>): number {
  switch (node.type) {
    case "const":
      return node.value;
    case "var":
      return env[node.name] ? 1 : 0;
    case "not":
      return evaluateBoolAst(node.child, env) ? 0 : 1;
    case "bin": {
      const l = evaluateBoolAst(node.left, env);
      const r = evaluateBoolAst(node.right, env);
      switch (node.op) {
        case "AND":
          return l & r;
        case "OR":
          return l | r;
        case "XOR":
          return l ^ r;
        case "NAND":
          return (l & r) ^ 1;
        case "NOR":
          return (l | r) ^ 1;
        case "XNOR":
          return (l ^ r) ^ 1;
      }
    }
  }
}

export function evaluateBooleanExpressionToTruthTable(
  rawExpression: string
): BooleanTruthTableResult {
  const emptyError = (msg: string): BooleanTruthTableResult => ({
    valid: false,
    error: msg,
    variables: [],
    rows: [],
    minterms: [],
    maxterms: [],
    canonicalSopShorthand: "",
    canonicalPosShorthand: "",
    canonicalSopAlgebraic: "",
    canonicalPosAlgebraic: "",
    canonicalSopLatex: "",
    canonicalPosLatex: "",
  });

  const trimmed = rawExpression.trim();
  if (!trimmed) {
    return emptyError("Enter a Boolean expression such as (A AND B) OR (NOT C).");
  }

  let tokens: BoolToken[];
  try {
    tokens = tokenizeBooleanExpr(trimmed);
  } catch (err) {
    return emptyError(
      err instanceof Error ? err.message : "Invalid Boolean expression."
    );
  }

  if (tokens.length === 0) {
    return emptyError("Enter a valid Boolean expression.");
  }

  let pos = 0;
  const varsFound = new Set<string>();

  const peek = () => tokens[pos];
  const consume = () => {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  };

  function parseOr(): BoolAst {
    let left = parseXor();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok.kind === "op" && (tok.op === "OR" || tok.op === "NOR")) {
        consume();
        const right = parseXor();
        left = { type: "bin", op: tok.op, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseXor(): BoolAst {
    let left = parseAnd();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok.kind === "op" && (tok.op === "XOR" || tok.op === "XNOR")) {
        consume();
        const right = parseAnd();
        left = { type: "bin", op: tok.op, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseAnd(): BoolAst {
    let left = parseUnary();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok.kind === "op" && (tok.op === "AND" || tok.op === "NAND")) {
        consume();
        const right = parseUnary();
        left = { type: "bin", op: tok.op, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): BoolAst {
    const tok = peek();
    if (tok && tok.kind === "op" && tok.op === "NOT") {
      consume();
      return { type: "not", child: parseUnary() };
    }
    return parsePostfix();
  }

  function parsePostfix(): BoolAst {
    let node = parsePrimary();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok && tok.kind === "postfix_not") {
        consume();
        node = { type: "not", child: node };
      } else {
        break;
      }
    }
    return node;
  }

  function parsePrimary(): BoolAst {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end of expression.");

    if (tok.kind === "const") {
      consume();
      return { type: "const", value: tok.value };
    }
    if (tok.kind === "var") {
      consume();
      varsFound.add(tok.name);
      return { type: "var", name: tok.name };
    }
    if (tok.kind === "lparen") {
      consume();
      const inner = parseOr();
      const close = peek();
      if (!close || close.kind !== "rparen") {
        throw new Error("Mismatched parentheses in expression.");
      }
      consume();
      return inner;
    }

    throw new Error("Unexpected operator or token in expression.");
  }

  let ast: BoolAst;
  try {
    ast = parseOr();
    if (pos < tokens.length) {
      throw new Error("Unexpected trailing tokens in expression.");
    }
  } catch (err) {
    return emptyError(
      err instanceof Error ? err.message : "Could not parse Boolean expression."
    );
  }

  const variables = Array.from(varsFound).sort();
  if (variables.length === 0) {
    // Constant expression 0 or 1 — evaluate cleanly with single dummy display
    const out = evaluateBoolAst(ast, {}) ? 1 : 0;
    return {
      valid: true,
      variables: [],
      rows: [{ index: 0, inputs: [], output: out }],
      minterms: out === 1 ? [0] : [],
      maxterms: out === 0 ? [0] : [],
      canonicalSopShorthand: out === 1 ? "1 (Tautology)" : "0 (Contradiction)",
      canonicalPosShorthand: out === 1 ? "1 (Tautology)" : "0 (Contradiction)",
      canonicalSopAlgebraic: String(out),
      canonicalPosAlgebraic: String(out),
      canonicalSopLatex: String(out),
      canonicalPosLatex: String(out),
    };
  }

  if (variables.length > 5) {
    return emptyError(
      `Found ${variables.length} variables (${variables.join(", ")}). Limit is 5 variables (32 truth-table rows) for readability.`
    );
  }

  const n = variables.length;
  const totalRows = 1 << n;
  const rows: BooleanTruthTableRow[] = [];
  const minterms: number[] = [];
  const maxterms: number[] = [];

  for (let idx = 0; idx < totalRows; idx += 1) {
    const inputs: number[] = [];
    const env: Record<string, number> = {};
    for (let bit = 0; bit < n; bit += 1) {
      const val = (idx >> (n - 1 - bit)) & 1;
      inputs.push(val);
      env[variables[bit]] = val;
    }
    const output: 0 | 1 = evaluateBoolAst(ast, env) ? 1 : 0;
    rows.push({ index: idx, inputs, output });
    if (output === 1) minterms.push(idx);
    else maxterms.push(idx);
  }

  const canonicalSopShorthand =
    minterms.length > 0 ? `Σm(${minterms.join(", ")})` : "0";
  const canonicalPosShorthand =
    maxterms.length > 0 ? `ΠM(${maxterms.join(", ")})` : "1";

  const sopTermsText = minterms.map((m) =>
    variables
      .map((v, bit) => (((m >> (n - 1 - bit)) & 1) === 1 ? v : `${v}'`))
      .join("")
  );
  const sopTermsLatex = minterms.map((m) =>
    variables
      .map((v, bit) =>
        ((m >> (n - 1 - bit)) & 1) === 1 ? v : `\\overline{${v}}`
      )
      .join("")
  );

  const posTermsText = maxterms.map(
    (M) =>
      `(${variables
        .map((v, bit) => (((M >> (n - 1 - bit)) & 1) === 0 ? v : `${v}'`))
        .join(" + ")})`
  );
  const posTermsLatex = maxterms.map(
    (M) =>
      `(${variables
        .map((v, bit) =>
          ((M >> (n - 1 - bit)) & 1) === 0 ? v : `\\overline{${v}}`
        )
        .join(" + ")})`
  );

  const canonicalSopAlgebraic =
    sopTermsText.length === 0
      ? "0"
      : sopTermsText.length === totalRows
      ? "1"
      : sopTermsText.join(" + ");

  const canonicalPosAlgebraic =
    posTermsText.length === 0
      ? "1"
      : posTermsText.length === totalRows
      ? "0"
      : posTermsText.join(" · ");

  const canonicalSopLatex =
    minterms.length === 0
      ? "0"
      : `\\Sigma m(${minterms.join(",\\,")}) = ${sopTermsLatex.slice(0, 12).join(" + ")}${
          sopTermsLatex.length > 12 ? " + \\dots" : ""
        }`;

  const canonicalPosLatex =
    maxterms.length === 0
      ? "1"
      : `\\Pi M(${maxterms.join(",\\,")}) = ${posTermsLatex.slice(0, 12).join("")}${
          posTermsLatex.length > 12 ? "\\cdots" : ""
        }`;

  return {
    valid: true,
    variables,
    rows,
    minterms,
    maxterms,
    canonicalSopShorthand,
    canonicalPosShorthand,
    canonicalSopAlgebraic,
    canonicalPosAlgebraic,
    canonicalSopLatex,
    canonicalPosLatex,
  };
}

