/**
 * Pure TypeScript client-side response-sheet / transcript parser and scorer
 * for the EXCELL Quiz Evaluator tool (/tools/quiz-evaluator).
 * Supports flexible pasted text, labeled blocks, shorthand lines, CSV/TSV, and HTML tables.
 */

export interface MarkingSchemeConfig {
  positiveMarks: number;
  negativeMarks: number;
  useTranscriptMarksIfPresent: boolean;
}

export type EvaluatedQuestionStatus = "correct" | "incorrect" | "skipped";

export interface ParsedResponseRow {
  rowIndex: number;
  questionId: string;
  section: string;
  chosenOption: string | null;
  correctKey: string | null;
  explicitMarks: number | null;
  explicitNegativeMarks: number | null;
  rawLine: string;
}

export interface EvaluatedQuestionRow extends ParsedResponseRow {
  status: EvaluatedQuestionStatus;
  maxMarks: number;
  negativeMarks: number;
  marksAwarded: number;
  marksDeducted: number;
}

export interface SectionEvaluationSummary {
  section: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  score: number;
  maxScore: number;
  negativeDeducted: number;
  accuracyPct: number;
}

export interface TranscriptEvaluationReport {
  totalParsedRows: number;
  totalQuestions: number;
  missingKeyCount: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  accuracyPct: number;
  positiveMarksEarned: number;
  negativeMarksDeducted: number;
  rows: EvaluatedQuestionRow[];
  unscoredRows: ParsedResponseRow[];
  sectionBreakdown: SectionEvaluationSummary[];
  warnings: string[];
}

export const DEFAULT_MARKING_SCHEME: MarkingSchemeConfig = {
  positiveMarks: 1,
  negativeMarks: 0.25,
  useTranscriptMarksIfPresent: true,
};

export const SAMPLE_EVALUATOR_TRANSCRIPT = `Section: Basic Circuits
Q1: C / C
Q2: 6 / 6
Q3: A / B
Q4: -- / 6

Question ID: DL-201
Section: Digital Logic & Systems
Chosen Option: B, D
Correct Key: B, D
Marks: 2

Question ID: DL-202
Section: Digital Logic & Systems
Chosen Option: A
Correct Key: C
Marks: 2
Negative: 0.5

Question ID: SS-301 | Section: Signals & Systems | Chosen: A | Key: A | Marks: 1
Question ID: SS-302 | Section: Signals & Systems | Chosen: Unattempted | Key: 8.5 | Marks: 2
Question ID: CE-401, Control Engineering, D, D, 1, 0.25
Question ID: CE-402, Control Engineering, B, A, 2, 0.5`;

const SKIPPED_TOKENS = new Set([
  "",
  "-",
  "--",
  "---",
  "na",
  "n/a",
  "none",
  "null",
  "nil",
  "unattempted",
  "skipped",
  "skip",
  "not attempted",
  "not answered",
  "not_answered",
  "not_visited",
  "not visited",
  "blank",
  "[skipped]",
  "(skipped)",
]);

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

/**
 * Converts HTML response tables or document markup into clean line-based text
 * while keeping raw plain text untouched.
 */
export function normalizeTranscriptInput(rawText: string): string {
  if (!rawText || typeof rawText !== "string") return "";

  const looksLikeHtml =
    /<(?:table|tr|td|th|html|body|div|p|span|br|li)\b[^>]*>/i.test(rawText);

  let text = rawText;
  if (looksLikeHtml) {
    text = text
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<\/t[dh]\s*>/gi, "\t")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:tr|p|div|li|h[1-6]|section|article)\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " ");
    text = decodeHtmlEntities(text);
  }

  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \u00A0]+/g, (m) => (m.includes("\t") ? "\t" : " "))
    .trim();
}

function normalizeAnswerToken(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = raw
    .trim()
    .replace(/^["'`[\]()]+|["'`[\]()]+$/g, "")
    .trim();
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  if (SKIPPED_TOKENS.has(lower)) return null;
  return cleaned;
}

function parseFiniteNumber(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = raw.trim().replace(/[^0-9.+-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "+" || cleaned === ".") {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseMarksValue(raw: string | null | undefined): number | null {
  const num = parseFiniteNumber(raw);
  if (num === null) return null;
  return Math.abs(num);
}

function splitDelimitedRow(line: string, delimiter: "," | "\t" | "|"): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  cells.push(current.trim());
  return cells;
}

function extractOptionLetters(value: string): string[] | null {
  const parts = value
    .toUpperCase()
    .split(/[\s,;&+/]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return null;
  const allSingleOptions = parts.every((p) => /^[A-F]$/.test(p));
  if (!allSingleOptions) return null;

  return Array.from(new Set(parts)).sort();
}

export function answersMatch(chosen: string, correct: string): boolean {
  const chosenTrimmed = chosen.trim();
  const correctTrimmed = correct.trim();

  const chosenLetters = extractOptionLetters(chosenTrimmed);
  const correctLetters = extractOptionLetters(correctTrimmed);
  if (chosenLetters && correctLetters) {
    return (
      chosenLetters.length === correctLetters.length &&
      chosenLetters.every((letter, idx) => letter === correctLetters[idx])
    );
  }

  const chosenNumeric = Number(chosenTrimmed);
  const correctNumeric = Number(correctTrimmed);
  if (
    chosenTrimmed !== "" &&
    correctTrimmed !== "" &&
    Number.isFinite(chosenNumeric) &&
    Number.isFinite(correctNumeric)
  ) {
    return Math.abs(chosenNumeric - correctNumeric) <= 1e-5;
  }

  return chosenTrimmed.toLowerCase() === correctTrimmed.toLowerCase();
}

type FieldKey =
  | "questionId"
  | "section"
  | "chosenOption"
  | "correctKey"
  | "explicitMarks"
  | "explicitNegativeMarks";

const LABELED_FIELD_RULES: Array<{ key: FieldKey; pattern: RegExp }> = [
  {
    key: "questionId",
    pattern:
      /^(?:question\s*id|q\.?\s*id|qid|question\s*no\.?|q\.?\s*no\.?|qno|question|q#)\s*[:=\-]\s*(.+)$/i,
  },
  {
    key: "section",
    pattern: /^(?:subject|section|topic|module|part)\s*[:=\-]\s*(.+)$/i,
  },
  {
    key: "chosenOption",
    pattern:
      /^(?:chosen\s*option|chosen\s*answer|chosen|selected\s*option|selected\s*answer|selected|your\s*answer|your\s*response|user\s*answer|candidate\s*response|marked\s*option|marked|response|ans\s*given)\s*[:=\-]\s*(.+)$/i,
  },
  {
    key: "correctKey",
    pattern:
      /^(?:correct\s*key|correct\s*option|correct\s*answer|answer\s*key|official\s*key|right\s*answer|expected\s*answer|correct|key|ans)\s*[:=\-]\s*(.+)$/i,
  },
  {
    key: "explicitMarks",
    pattern:
      /^(?:max\s*marks|positive\s*marks|full\s*marks|marks|weight)\s*[:=\-]\s*(.+)$/i,
  },
  {
    key: "explicitNegativeMarks",
    pattern:
      /^(?:negative\s*marks|neg\.?\s*marks|negative|penalty|neg)\s*[:=\-]\s*(.+)$/i,
  },
];

function matchLabeledField(segment: string): { key: FieldKey; value: string } | null {
  const trimmed = segment.trim();
  if (!trimmed) return null;
  for (const rule of LABELED_FIELD_RULES) {
    const match = trimmed.match(rule.pattern);
    if (match) {
      return { key: rule.key, value: match[1].trim() };
    }
  }
  return null;
}

interface DraftBlock {
  questionId: string | null;
  section: string | null;
  chosenOption: string | null;
  hasChosenField: boolean;
  correctKey: string | null;
  hasCorrectField: boolean;
  explicitMarks: number | null;
  explicitNegativeMarks: number | null;
  rawLines: string[];
}

function createEmptyDraft(): DraftBlock {
  return {
    questionId: null,
    section: null,
    chosenOption: null,
    hasChosenField: false,
    correctKey: null,
    hasCorrectField: false,
    explicitMarks: null,
    explicitNegativeMarks: null,
    rawLines: [],
  };
}

function applyLabeledField(draft: DraftBlock, key: FieldKey, value: string): void {
  switch (key) {
    case "questionId":
      draft.questionId = value.trim() || null;
      break;
    case "section":
      draft.section = value.trim() || null;
      break;
    case "chosenOption":
      draft.hasChosenField = true;
      draft.chosenOption = normalizeAnswerToken(value);
      break;
    case "correctKey":
      draft.hasCorrectField = true;
      draft.correctKey = normalizeAnswerToken(value);
      break;
    case "explicitMarks":
      draft.explicitMarks = parseMarksValue(value);
      break;
    case "explicitNegativeMarks":
      draft.explicitNegativeMarks = parseMarksValue(value);
      break;
  }
}

interface CsvColumnMap {
  questionId?: number;
  section?: number;
  chosenOption?: number;
  correctKey?: number;
  explicitMarks?: number;
  explicitNegativeMarks?: number;
}

function detectCsvHeaderMap(cells: string[]): CsvColumnMap | null {
  const map: CsvColumnMap = {};
  let hits = 0;

  cells.forEach((rawCell, idx) => {
    const cell = rawCell.trim().toLowerCase().replace(/[_-]+/g, " ");
    if (!cell) return;

    if (
      map.questionId === undefined &&
      /^(?:question\s*id|q\s*id|qid|question\s*no|q\s*no|qno|question|q)$/.test(
        cell
      )
    ) {
      map.questionId = idx;
      hits += 1;
    } else if (
      map.section === undefined &&
      /^(?:subject|section|topic|module|part)$/.test(cell)
    ) {
      map.section = idx;
      hits += 1;
    } else if (
      map.chosenOption === undefined &&
      /(?:chosen|selected|your\s*answer|your\s*response|user\s*answer|candidate|response|marked)/.test(
        cell
      )
    ) {
      map.chosenOption = idx;
      hits += 1;
    } else if (
      map.correctKey === undefined &&
      /(?:correct|answer\s*key|official\s*key|^key$|expected)/.test(cell)
    ) {
      map.correctKey = idx;
      hits += 1;
    } else if (
      map.explicitNegativeMarks === undefined &&
      /(?:negative|neg\s*marks|penalty)/.test(cell)
    ) {
      map.explicitNegativeMarks = idx;
      hits += 1;
    } else if (
      map.explicitMarks === undefined &&
      /^(?:marks|max\s*marks|positive\s*marks|weight)$/.test(cell)
    ) {
      map.explicitMarks = idx;
      hits += 1;
    }
  });

  if (
    hits >= 2 &&
    (map.chosenOption !== undefined || map.correctKey !== undefined)
  ) {
    return map;
  }
  return null;
}

function looksLikeAnswerToken(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (SKIPPED_TOKENS.has(trimmed.toLowerCase())) return true;
  if (extractOptionLetters(trimmed) !== null) return true;
  return /^[-+]?\d+(?:\.\d+)?$/.test(trimmed);
}

function parseShorthandLine(
  line: string,
  activeSection: string,
  rowIndex: number
): ParsedResponseRow | null {
  // Pattern 1: "Q1: A (Correct: B)" or "Q1: B (Key: B)"
  const parenKeyMatch = line.match(
    /^\s*(?:Q\.?\s*|Question\s+)?([A-Za-z0-9_.-]+)\s*[:\-–)]\s*([^()]+?)\s*\(\s*(?:correct(?:\s*key|\s*answer)?|key|expected)\s*[:=]\s*([^)]+)\)\s*$/i
  );
  if (parenKeyMatch) {
    return {
      rowIndex,
      questionId: parenKeyMatch[1].trim(),
      section: activeSection,
      chosenOption: normalizeAnswerToken(parenKeyMatch[2]),
      correctKey: normalizeAnswerToken(parenKeyMatch[3]),
      explicitMarks: null,
      explicitNegativeMarks: null,
      rawLine: line,
    };
  }

  // Pattern 2: "Q1: A / B", "1. A / B", "1) -- / C", "Q-12 - A | B"
  const slashMatch = line.match(
    /^\s*(?:Q\.?\s*|Question\s+)?([A-Za-z0-9_.-]+)\s*(?:[:\-–.)])\s*(.+?)\s*(?:\/|\|)\s*(.+?)\s*$/i
  );
  if (slashMatch) {
    const qIdRaw = slashMatch[1].trim();
    const leftVal = slashMatch[2].trim();
    const rightVal = slashMatch[3].trim();

    if (
      qIdRaw &&
      looksLikeAnswerToken(leftVal) &&
      looksLikeAnswerToken(rightVal)
    ) {
      // Optional trailing marks annotation like "C [2]" or "C (2 marks)"
      let cleanRight = rightVal;
      let explicitMarks: number | null = null;
      const marksHint = rightVal.match(/^(.+?)\s*\[(\d+(?:\.\d+)?)\]\s*$/);
      if (marksHint) {
        cleanRight = marksHint[1].trim();
        explicitMarks = parseMarksValue(marksHint[2]);
      }

      return {
        rowIndex,
        questionId: /^\d+$/.test(qIdRaw) ? `Q${qIdRaw}` : qIdRaw,
        section: activeSection,
        chosenOption: normalizeAnswerToken(leftVal),
        correctKey: normalizeAnswerToken(cleanRight),
        explicitMarks,
        explicitNegativeMarks: null,
        rawLine: line,
      };
    }
  }

  return null;
}

function parseSingleLineLabeledRecord(
  line: string,
  activeSection: string,
  rowIndex: number
): ParsedResponseRow | null {
  const delimiter: "|" | "," | "\t" | null = line.includes("|")
    ? "|"
    : line.includes("\t")
    ? "\t"
    : line.includes(",")
    ? ","
    : null;

  if (!delimiter) return null;

  const segments = splitDelimitedRow(line, delimiter);
  if (segments.length < 2) return null;

  const draft = createEmptyDraft();
  let labeledHits = 0;

  for (const seg of segments) {
    const matched = matchLabeledField(seg);
    if (matched) {
      applyLabeledField(draft, matched.key, matched.value);
      labeledHits += 1;
    }
  }

  if (labeledHits === 0) return null;

  // Handle positional segments after a labeled Question ID, e.g.
  // "Question ID: CE-401, Control Engineering, D, D, 1, 0.25"
  if (
    labeledHits === 1 &&
    draft.questionId !== null &&
    !draft.hasChosenField &&
    !draft.hasCorrectField &&
    segments.length >= 3
  ) {
    const unlabeled = segments.slice(1).map((s) => s.trim());
    if (
      unlabeled.length >= 3 &&
      !looksLikeAnswerToken(unlabeled[0]) &&
      looksLikeAnswerToken(unlabeled[1]) &&
      looksLikeAnswerToken(unlabeled[2])
    ) {
      draft.section = unlabeled[0] || activeSection;
      draft.hasChosenField = true;
      draft.chosenOption = normalizeAnswerToken(unlabeled[1]);
      draft.hasCorrectField = true;
      draft.correctKey = normalizeAnswerToken(unlabeled[2]);
      if (unlabeled[3] !== undefined) {
        draft.explicitMarks = parseMarksValue(unlabeled[3]);
      }
      if (unlabeled[4] !== undefined) {
        draft.explicitNegativeMarks = parseMarksValue(unlabeled[4]);
      }
    } else if (
      unlabeled.length >= 2 &&
      looksLikeAnswerToken(unlabeled[0]) &&
      looksLikeAnswerToken(unlabeled[1])
    ) {
      draft.hasChosenField = true;
      draft.chosenOption = normalizeAnswerToken(unlabeled[0]);
      draft.hasCorrectField = true;
      draft.correctKey = normalizeAnswerToken(unlabeled[1]);
      if (unlabeled[2] !== undefined) {
        draft.explicitMarks = parseMarksValue(unlabeled[2]);
      }
      if (unlabeled[3] !== undefined) {
        draft.explicitNegativeMarks = parseMarksValue(unlabeled[3]);
      }
    }
  } else if (labeledHits < 2) {
    return null;
  }

  if (!draft.hasChosenField && !draft.hasCorrectField) return null;

  return {
    rowIndex,
    questionId: draft.questionId || `Q${rowIndex}`,
    section: draft.section || activeSection,
    chosenOption: draft.chosenOption,
    correctKey: draft.correctKey,
    explicitMarks: draft.explicitMarks,
    explicitNegativeMarks: draft.explicitNegativeMarks,
    rawLine: line,
  };
}

function parsePositionalCsvLine(
  line: string,
  headerMap: CsvColumnMap | null,
  activeSection: string,
  rowIndex: number
): ParsedResponseRow | null {
  const delimiter: "\t" | "," | "|" | null = line.includes("\t")
    ? "\t"
    : line.includes(",")
    ? ","
    : line.includes("|")
    ? "|"
    : null;
  if (!delimiter) return null;

  const cells = splitDelimitedRow(line, delimiter);
  if (cells.length < 3) return null;

  if (headerMap) {
    const qIdRaw =
      headerMap.questionId !== undefined ? cells[headerMap.questionId] : "";
    const secRaw =
      headerMap.section !== undefined ? cells[headerMap.section] : "";
    const chosenRaw =
      headerMap.chosenOption !== undefined
        ? cells[headerMap.chosenOption]
        : "";
    const correctRaw =
      headerMap.correctKey !== undefined ? cells[headerMap.correctKey] : "";
    const marksRaw =
      headerMap.explicitMarks !== undefined
        ? cells[headerMap.explicitMarks]
        : undefined;
    const negRaw =
      headerMap.explicitNegativeMarks !== undefined
        ? cells[headerMap.explicitNegativeMarks]
        : undefined;

    const chosenOption = normalizeAnswerToken(chosenRaw);
    const correctKey = normalizeAnswerToken(correctRaw);
    if (chosenOption === null && correctKey === null && !qIdRaw.trim()) {
      return null;
    }

    return {
      rowIndex,
      questionId: qIdRaw.trim() || `Q${rowIndex}`,
      section: secRaw.trim() || activeSection,
      chosenOption,
      correctKey,
      explicitMarks: parseMarksValue(marksRaw),
      explicitNegativeMarks: parseMarksValue(negRaw),
      rawLine: line,
    };
  }

  // Headerless CSV fallback
  const [c0, c1, c2, c3, c4, c5] = cells;
  if (cells.length === 3 && looksLikeAnswerToken(c1) && looksLikeAnswerToken(c2)) {
    return {
      rowIndex,
      questionId: c0 || `Q${rowIndex}`,
      section: activeSection,
      chosenOption: normalizeAnswerToken(c1),
      correctKey: normalizeAnswerToken(c2),
      explicitMarks: null,
      explicitNegativeMarks: null,
      rawLine: line,
    };
  }

  if (
    cells.length >= 4 &&
    looksLikeAnswerToken(c1) &&
    looksLikeAnswerToken(c2) &&
    parseMarksValue(c3) !== null
  ) {
    return {
      rowIndex,
      questionId: c0 || `Q${rowIndex}`,
      section: activeSection,
      chosenOption: normalizeAnswerToken(c1),
      correctKey: normalizeAnswerToken(c2),
      explicitMarks: parseMarksValue(c3),
      explicitNegativeMarks: c4 !== undefined ? parseMarksValue(c4) : null,
      rawLine: line,
    };
  }

  if (
    cells.length >= 4 &&
    looksLikeAnswerToken(c2) &&
    looksLikeAnswerToken(c3)
  ) {
    return {
      rowIndex,
      questionId: c0 || `Q${rowIndex}`,
      section: c1 || activeSection,
      chosenOption: normalizeAnswerToken(c2),
      correctKey: normalizeAnswerToken(c3),
      explicitMarks: c4 !== undefined ? parseMarksValue(c4) : null,
      explicitNegativeMarks: c5 !== undefined ? parseMarksValue(c5) : null,
      rawLine: line,
    };
  }

  return null;
}

/**
 * Parses arbitrary response-sheet text, CSV/TSV, or HTML markup into normalized question rows.
 * Guaranteed not to throw on malformed or noisy input.
 */
export function parseTranscriptText(rawText: string): ParsedResponseRow[] {
  const normalized = normalizeTranscriptInput(rawText);
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const results: ParsedResponseRow[] = [];

  let activeSection = "General";
  let csvHeaderMap: CsvColumnMap | null = null;
  let draft = createEmptyDraft();

  const flushDraft = () => {
    if (
      draft.hasChosenField ||
      draft.hasCorrectField
    ) {
      results.push({
        rowIndex: results.length + 1,
        questionId: draft.questionId || `Q${results.length + 1}`,
        section: draft.section || activeSection,
        chosenOption: draft.chosenOption,
        correctKey: draft.correctKey,
        explicitMarks: draft.explicitMarks,
        explicitNegativeMarks: draft.explicitNegativeMarks,
        rawLine: draft.rawLines.join(" | "),
      });
    }
    draft = createEmptyDraft();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushDraft();
      continue;
    }

    // 1. Check for CSV / TSV header row
    const delimiter: "\t" | "," | "|" | null = line.includes("\t")
      ? "\t"
      : line.includes(",")
      ? ","
      : line.includes("|")
      ? "|"
      : null;

    if (delimiter && !line.includes(":")) {
      const cells = splitDelimitedRow(line, delimiter);
      const detectedHeader = detectCsvHeaderMap(cells);
      if (detectedHeader) {
        flushDraft();
        csvHeaderMap = detectedHeader;
        continue;
      }
    }

    // 2. Check for single-line labeled record ("Question ID: ... | Chosen: ... | Key: ...")
    const singleLabeled = parseSingleLineLabeledRecord(
      line,
      activeSection,
      results.length + 1
    );
    if (singleLabeled) {
      flushDraft();
      results.push(singleLabeled);
      continue;
    }

    // 3. Check for multi-line labeled field ("Question ID: ...", "Chosen Option: ...", etc.)
    const labeledField = matchLabeledField(line);
    if (labeledField) {
      const isStartingNewBlock =
        (labeledField.key === "questionId" &&
          (draft.questionId !== null ||
            draft.hasChosenField ||
            draft.hasCorrectField)) ||
        (labeledField.key === "chosenOption" && draft.hasChosenField) ||
        (labeledField.key === "correctKey" && draft.hasCorrectField);

      if (isStartingNewBlock) {
        flushDraft();
      }

      // Standalone "Section: ..." before any question starts acts as sticky section header
      if (
        labeledField.key === "section" &&
        draft.questionId === null &&
        !draft.hasChosenField &&
        !draft.hasCorrectField
      ) {
        activeSection = labeledField.value || "General";
        continue;
      }

      applyLabeledField(draft, labeledField.key, labeledField.value);
      draft.rawLines.push(line);
      continue;
    }

    // 4. Check for bracketed section header like "[Signals & Systems]" or "### Basic Circuits"
    const bracketSection = line.match(/^(?:\[([^\]]+)\]|#{1,3}\s+(.+))$/);
    if (bracketSection) {
      const secName = (bracketSection[1] || bracketSection[2] || "").trim();
      if (secName && secName.length <= 60) {
        flushDraft();
        activeSection = secName;
        continue;
      }
    }

    // 5. Check for shorthand line ("Q1: A / B", "1. B / C")
    const shorthand = parseShorthandLine(
      line,
      activeSection,
      results.length + 1
    );
    if (shorthand) {
      flushDraft();
      results.push(shorthand);
      continue;
    }

    // 6. Check for CSV / TSV data row
    const csvRow = parsePositionalCsvLine(
      line,
      csvHeaderMap,
      activeSection,
      results.length + 1
    );
    if (csvRow) {
      flushDraft();
      results.push(csvRow);
      continue;
    }
  }

  flushDraft();
  return results;
}

/**
 * Evaluates parsed response rows against the provided marking scheme and returns
 * complete summary metrics, section breakdown, and per-question statuses.
 */
export function evaluateParsedResponses(
  parsedRows: ReadonlyArray<ParsedResponseRow>,
  scheme: MarkingSchemeConfig
): TranscriptEvaluationReport {
  const safePositive =
    Number.isFinite(scheme.positiveMarks) && scheme.positiveMarks > 0
      ? scheme.positiveMarks
      : 1;
  const safeNegative =
    Number.isFinite(scheme.negativeMarks) && scheme.negativeMarks >= 0
      ? scheme.negativeMarks
      : 0;

  const evaluatedRows: EvaluatedQuestionRow[] = [];
  const unscoredRows: ParsedResponseRow[] = [];

  interface SectionAcc {
    section: string;
    totalQuestions: number;
    attemptedCount: number;
    correctCount: number;
    incorrectCount: number;
    skippedCount: number;
    score: number;
    maxScore: number;
    negativeDeducted: number;
  }

  const sectionMap = new Map<string, SectionAcc>();

  let attemptedCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let totalScore = 0;
  let maxScore = 0;
  let positiveMarksEarned = 0;
  let negativeMarksDeducted = 0;

  for (const row of parsedRows) {
    if (row.correctKey === null) {
      unscoredRows.push(row);
      continue;
    }

    const qMaxMarks =
      scheme.useTranscriptMarksIfPresent && row.explicitMarks !== null
        ? row.explicitMarks
        : safePositive;

    const qNegativeMarks =
      scheme.useTranscriptMarksIfPresent && row.explicitNegativeMarks !== null
        ? row.explicitNegativeMarks
        : safeNegative;

    let status: EvaluatedQuestionStatus;
    let marksAwarded = 0;
    let marksDeducted = 0;

    if (row.chosenOption === null) {
      status = "skipped";
      skippedCount += 1;
    } else if (answersMatch(row.chosenOption, row.correctKey)) {
      status = "correct";
      attemptedCount += 1;
      correctCount += 1;
      marksAwarded = roundTwo(qMaxMarks);
      positiveMarksEarned += marksAwarded;
    } else {
      status = "incorrect";
      attemptedCount += 1;
      incorrectCount += 1;
      marksDeducted = roundTwo(qNegativeMarks);
      marksAwarded = roundTwo(-marksDeducted);
      negativeMarksDeducted += marksDeducted;
    }

    totalScore += marksAwarded;
    maxScore += qMaxMarks;

    evaluatedRows.push({
      ...row,
      status,
      maxMarks: roundTwo(qMaxMarks),
      negativeMarks: roundTwo(qNegativeMarks),
      marksAwarded,
      marksDeducted,
    });

    const secKey = row.section || "General";
    const acc = sectionMap.get(secKey) ?? {
      section: secKey,
      totalQuestions: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      skippedCount: 0,
      score: 0,
      maxScore: 0,
      negativeDeducted: 0,
    };

    acc.totalQuestions += 1;
    if (status === "correct") {
      acc.attemptedCount += 1;
      acc.correctCount += 1;
    } else if (status === "incorrect") {
      acc.attemptedCount += 1;
      acc.incorrectCount += 1;
    } else {
      acc.skippedCount += 1;
    }
    acc.score += marksAwarded;
    acc.maxScore += qMaxMarks;
    acc.negativeDeducted += marksDeducted;
    sectionMap.set(secKey, acc);
  }

  const roundedTotal = roundTwo(totalScore);
  const roundedMax = roundTwo(maxScore);
  const percentage =
    roundedMax > 0 ? roundTwo((roundedTotal / roundedMax) * 100) : 0;
  const accuracyPct =
    attemptedCount > 0 ? roundTwo((correctCount / attemptedCount) * 100) : 0;

  const sectionBreakdown: SectionEvaluationSummary[] = Array.from(
    sectionMap.values()
  ).map((acc) => ({
    ...acc,
    score: roundTwo(acc.score),
    maxScore: roundTwo(acc.maxScore),
    negativeDeducted: roundTwo(acc.negativeDeducted),
    accuracyPct:
      acc.attemptedCount > 0
        ? roundTwo((acc.correctCount / acc.attemptedCount) * 100)
        : 0,
  }));

  const warnings: string[] = [];
  if (unscoredRows.length > 0) {
    warnings.push(
      `${unscoredRows.length} ${
        unscoredRows.length === 1 ? "entry was" : "entries were"
      } skipped from scoring because no Correct Key was detected.`
    );
  }

  return {
    totalParsedRows: parsedRows.length,
    totalQuestions: evaluatedRows.length,
    missingKeyCount: unscoredRows.length,
    attemptedCount,
    correctCount,
    incorrectCount,
    skippedCount,
    totalScore: roundedTotal,
    maxScore: roundedMax,
    percentage,
    accuracyPct,
    positiveMarksEarned: roundTwo(positiveMarksEarned),
    negativeMarksDeducted: roundTwo(negativeMarksDeducted),
    rows: evaluatedRows,
    unscoredRows,
    sectionBreakdown,
    warnings,
  };
}

export function parseAndEvaluateTranscript(
  rawText: string,
  scheme: MarkingSchemeConfig
): TranscriptEvaluationReport {
  const parsed = parseTranscriptText(rawText);
  return evaluateParsedResponses(parsed, scheme);
}
