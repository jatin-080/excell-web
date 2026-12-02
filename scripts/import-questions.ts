import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { mockQuestions } from "../src/data/mockQuestions";
import type { Database, Json } from "../src/lib/supabase/types";
import type {
  OptionId,
  QuestionType,
  QuizLevel,
  QuizQuestion,
  QuizSubject,
} from "../src/types/quiz";

const EXPECTED_COLUMNS = [
  "id",
  "subject",
  "topic",
  "level",
  "exam_type",
  "question_type",
  "prompt",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_answer",
  "explanation",
  "marks",
  "negative_marks",
  "image_file",
  "image_alt",
] as const;

type CsvColumn = (typeof EXPECTED_COLUMNS)[number];

const VALID_SUBJECTS: ReadonlySet<QuizSubject> = new Set([
  "Basic Circuits",
  "Digital Logic & Systems",
  "Engineering Math",
  "C Programming",
]);

const VALID_LEVELS: ReadonlySet<QuizLevel> = new Set([
  "Foundation",
  "Intermediate",
  "Advanced",
]);

const VALID_TYPES: ReadonlySet<QuestionType> = new Set(["MCQ", "MSQ", "NAT"]);
const VALID_OPTIONS: readonly OptionId[] = ["A", "B", "C", "D"];
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const NUMERIC_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const MAX_DIAGRAM_BYTES = 5 * 1024 * 1024;
const DIAGRAM_BUCKET = "question-diagrams";

const MIME_TYPE_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

const PLACEHOLDER_TOKENS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "your-supabase-service-role-key",
];

interface ParsedCsvRow {
  rowNumber: number;
  startLine: number;
  fields: string[];
}

interface ValidatedRow {
  rowNumber: number;
  startLine: number;
  id: string;
  subject: QuizSubject;
  topic: string;
  level: QuizLevel;
  examType: string;
  questionType: QuestionType;
  prompt: string;
  options: [string, string, string, string] | [];
  correctAnswer: OptionId | OptionId[] | number;
  explanation: string;
  marks: 1 | 2;
  negativeMarks: number;
  imageFile: string | null;
  imagePath: string | null;
  imageMimeType: string | null;
  imageAlt: string | null;
}

interface CliOptions {
  csvPath: string;
  localMode: boolean;
  dryRun: boolean;
}

function printUsage(): void {
  console.log(
    [
      "Usage:",
      "  npm run import:questions -- <path-to-csv> [--local] [--dry-run]",
      "  npx tsx scripts/import-questions.ts <path-to-csv> [--local] [--dry-run]",
      "",
      "Options:",
      "  --local     Copy diagrams to public/diagrams/ and merge rows into src/data/importedQuestions.json",
      "  --dry-run   Validate CSV rows and diagram files without writing to Supabase or local files",
      "  --help      Show this help message",
    ].join("\n")
  );
}

function parseCliArgs(argv: string[]): CliOptions | null {
  let csvPath: string | null = null;
  let localMode = false;
  let dryRun = false;

  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      printUsage();
      return null;
    }
    if (arg === "--local") {
      localMode = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`Unknown flag "${arg}". Run with --help for usage.`);
    }
    if (csvPath !== null) {
      throw new Error(`Unexpected extra argument "${arg}". Provide one CSV file path.`);
    }
    csvPath = arg;
  }

  if (!csvPath) {
    printUsage();
    throw new Error("Missing <path-to-csv> argument.");
  }

  return { csvPath, localMode, dryRun };
}

function loadEnvFiles(rootDir: string): void {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let value = line.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  }
}

function cleanEnvValue(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_TOKENS.some((tok) => lower.includes(tok))) {
    return null;
  }
  return trimmed;
}

function parseRfc4180Csv(rawContent: string): ParsedCsvRow[] {
  const content = rawContent.replace(/^\uFEFF/, "");
  const rows: ParsedCsvRow[] = [];

  let currentFields: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let fieldStart = true;
  let physicalLine = 1;
  let rowStartLine = 1;

  let i = 0;
  while (i < content.length) {
    const ch = content[i];

    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          currentField += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        fieldStart = false;
        i += 1;
        continue;
      }

      if (ch === "\r") {
        if (content[i + 1] === "\n") {
          currentField += "\n";
          physicalLine += 1;
          i += 2;
          continue;
        }
        currentField += "\n";
        physicalLine += 1;
        i += 1;
        continue;
      }

      if (ch === "\n") {
        currentField += "\n";
        physicalLine += 1;
        i += 1;
        continue;
      }

      currentField += ch;
      i += 1;
      continue;
    }

    if (fieldStart && ch === '"') {
      inQuotes = true;
      fieldStart = false;
      i += 1;
      continue;
    }

    if (ch === ",") {
      currentFields.push(currentField);
      currentField = "";
      fieldStart = true;
      i += 1;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && content[i + 1] === "\n") {
        i += 2;
      } else {
        i += 1;
      }
      currentFields.push(currentField);
      const isBlankRow =
        currentFields.length === 1 && currentFields[0].trim() === "";
      if (!isBlankRow) {
        rows.push({
          rowNumber: rows.length + 1,
          startLine: rowStartLine,
          fields: currentFields,
        });
      }
      physicalLine += 1;
      rowStartLine = physicalLine;
      currentFields = [];
      currentField = "";
      fieldStart = true;
      continue;
    }

    currentField += ch;
    fieldStart = false;
    i += 1;
  }

  if (inQuotes) {
    throw new Error(
      `Malformed CSV near line ${rowStartLine}: unclosed double-quoted field.`
    );
  }

  if (currentFields.length > 0 || currentField.length > 0) {
    currentFields.push(currentField);
    const isBlankRow =
      currentFields.length === 1 && currentFields[0].trim() === "";
    if (!isBlankRow) {
      rows.push({
        rowNumber: rows.length + 1,
        startLine: rowStartLine,
        fields: currentFields,
      });
    }
  }

  return rows;
}

function isOptionId(value: string): value is OptionId {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

function validateAndNormalizeRows(
  parsedRows: ParsedCsvRow[],
  diagramsDir: string
): ValidatedRow[] {
  if (parsedRows.length === 0) {
    throw new Error("CSV file is empty.");
  }

  const headerRow = parsedRows[0];
  const headers = headerRow.fields.map((h) => h.trim());
  const missingHeaders = EXPECTED_COLUMNS.filter((col) => !headers.includes(col));
  const extraHeaders = headers.filter(
    (col) => !(EXPECTED_COLUMNS as readonly string[]).includes(col)
  );

  if (missingHeaders.length > 0 || extraHeaders.length > 0) {
    const parts: string[] = [];
    if (missingHeaders.length > 0) {
      parts.push(`missing required column(s): ${missingHeaders.join(", ")}`);
    }
    if (extraHeaders.length > 0) {
      parts.push(`unexpected column(s): ${extraHeaders.join(", ")}`);
    }
    throw new Error(
      `Invalid CSV header on row 1 (line ${headerRow.startLine}): ${parts.join("; ")}. Expected columns: ${EXPECTED_COLUMNS.join(", ")}`
    );
  }

  const uniqueHeaderCount = new Set(headers).size;
  if (uniqueHeaderCount !== headers.length) {
    throw new Error("Invalid CSV header on row 1: duplicate column names found.");
  }

  const headerIndex = new Map<CsvColumn, number>();
  headers.forEach((name, idx) => {
    headerIndex.set(name as CsvColumn, idx);
  });

  const dataRows = parsedRows.slice(1);
  if (dataRows.length === 0) {
    throw new Error("CSV contains a header row but no question rows.");
  }

  const errors: string[] = [];
  const validated: ValidatedRow[] = [];
  const seenIds = new Map<string, number>();

  for (const row of dataRows) {
    const labelPrefix = `Row ${row.rowNumber} (CSV line ${row.startLine}`;
    if (row.fields.length !== headers.length) {
      errors.push(
        `${labelPrefix}): expected ${headers.length} columns, found ${row.fields.length}.`
      );
      continue;
    }

    const getCell = (col: CsvColumn): string => {
      const idx = headerIndex.get(col) ?? -1;
      return idx >= 0 ? row.fields[idx] ?? "" : "";
    };

    const id = getCell("id").trim();
    const rowLabel = id ? `${labelPrefix}, id="${id}")` : `${labelPrefix})`;

    if (!id) {
      errors.push(`${rowLabel}: "id" is required.`);
    } else {
      if (id.length > 64 || !ID_PATTERN.test(id)) {
        errors.push(
          `${rowLabel}: invalid "id" format "${id}". Expected lowercase hyphenated slug like "bc-101" or "dls-102" (matching /^[a-z0-9]+(?:-[a-z0-9]+)+$/).`
        );
      }
      const prevRow = seenIds.get(id);
      if (prevRow !== undefined) {
        errors.push(
          `${rowLabel}: duplicate "id" "${id}" (already defined at Row ${prevRow}).`
        );
      } else {
        seenIds.set(id, row.rowNumber);
      }
    }

    const subjectRaw = getCell("subject").trim();
    if (!VALID_SUBJECTS.has(subjectRaw as QuizSubject)) {
      errors.push(
        `${rowLabel}: invalid "subject" "${subjectRaw}". Must be one of: ${Array.from(VALID_SUBJECTS).join(", ")}.`
      );
    }

    const topic = getCell("topic").trim();
    if (!topic) {
      errors.push(`${rowLabel}: "topic" must be a non-empty string.`);
    }

    const levelRaw = getCell("level").trim();
    if (!VALID_LEVELS.has(levelRaw as QuizLevel)) {
      errors.push(
        `${rowLabel}: invalid "level" "${levelRaw}". Must be one of: ${Array.from(VALID_LEVELS).join(", ")}.`
      );
    }

    const examType = getCell("exam_type").trim();
    if (!examType) {
      errors.push(`${rowLabel}: "exam_type" must be a non-empty string.`);
    } else if (examType === "Custom Practice") {
      errors.push(
        `${rowLabel}: "exam_type" cannot be "Custom Practice" (reserved for UI filtering).`
      );
    }

    const qTypeRaw = getCell("question_type").trim();
    if (!VALID_TYPES.has(qTypeRaw as QuestionType)) {
      errors.push(
        `${rowLabel}: invalid "question_type" "${qTypeRaw}". Must be one of: MCQ, MSQ, NAT.`
      );
    }

    const prompt = getCell("prompt").trim();
    if (!prompt) {
      errors.push(`${rowLabel}: "prompt" must be non-empty.`);
    }

    const rawOptions = [
      getCell("option_a").trim(),
      getCell("option_b").trim(),
      getCell("option_c").trim(),
      getCell("option_d").trim(),
    ];

    let normalizedOptions: [string, string, string, string] | [] = [];
    if (qTypeRaw === "MCQ" || qTypeRaw === "MSQ") {
      const emptyLabels = VALID_OPTIONS.filter((_, idx) => !rawOptions[idx]);
      if (emptyLabels.length > 0) {
        errors.push(
          `${rowLabel}: ${qTypeRaw} requires 4 non-empty options (missing: ${emptyLabels.map((l) => `option_${l.toLowerCase()}`).join(", ")}).`
        );
      } else if (new Set(rawOptions).size !== 4) {
        errors.push(
          `${rowLabel}: ${qTypeRaw} requires 4 unique options (duplicate option text found).`
        );
      } else {
        normalizedOptions = [
          rawOptions[0],
          rawOptions[1],
          rawOptions[2],
          rawOptions[3],
        ];
      }
    } else if (qTypeRaw === "NAT") {
      const nonEmptyLabels = VALID_OPTIONS.filter((_, idx) => Boolean(rawOptions[idx]));
      if (nonEmptyLabels.length > 0) {
        errors.push(
          `${rowLabel}: NAT questions must have empty option_a..option_d columns (non-empty: ${nonEmptyLabels.map((l) => `option_${l.toLowerCase()}`).join(", ")}).`
        );
      }
    }

    const correctRaw = getCell("correct_answer").trim();
    let parsedCorrect: OptionId | OptionId[] | number | null = null;
    if (qTypeRaw === "MCQ") {
      if (!isOptionId(correctRaw)) {
        errors.push(
          `${rowLabel}: MCQ "correct_answer" must be one of A, B, C, or D (got "${correctRaw}").`
        );
      } else {
        parsedCorrect = correctRaw;
      }
    } else if (qTypeRaw === "MSQ") {
      if (!correctRaw) {
        errors.push(
          `${rowLabel}: MSQ "correct_answer" is required (e.g. "A|C").`
        );
      } else {
        const parts = correctRaw.split("|").map((p) => p.trim());
        const hasInvalidToken = parts.some((p) => !isOptionId(p));
        if (hasInvalidToken) {
          errors.push(
            `${rowLabel}: MSQ "correct_answer" "${correctRaw}" must contain pipe-separated options from A|B|C|D (e.g. "A|C").`
          );
        } else if (new Set(parts).size !== parts.length) {
          errors.push(
            `${rowLabel}: MSQ "correct_answer" "${correctRaw}" contains duplicate option letters.`
          );
        } else {
          parsedCorrect = (parts as OptionId[]).sort(
            (a, b) => VALID_OPTIONS.indexOf(a) - VALID_OPTIONS.indexOf(b)
          );
        }
      }
    } else if (qTypeRaw === "NAT") {
      if (!correctRaw || !NUMERIC_PATTERN.test(correctRaw)) {
        errors.push(
          `${rowLabel}: NAT "correct_answer" must be a finite number (got "${correctRaw}").`
        );
      } else {
        const numericVal = Number(correctRaw);
        if (!Number.isFinite(numericVal)) {
          errors.push(
            `${rowLabel}: NAT "correct_answer" "${correctRaw}" is not a finite number.`
          );
        } else {
          parsedCorrect = numericVal === 0 ? 0 : numericVal;
        }
      }
    }

    const explanation = getCell("explanation").trim();
    if (!explanation) {
      errors.push(`${rowLabel}: "explanation" must be non-empty.`);
    }

    const marksRaw = getCell("marks").trim();
    let marks: 1 | 2 | null = null;
    if (marksRaw !== "1" && marksRaw !== "2") {
      errors.push(
        `${rowLabel}: "marks" must be 1 or 2 (got "${marksRaw}").`
      );
    } else {
      marks = marksRaw === "1" ? 1 : 2;
    }

    const negRaw = getCell("negative_marks").trim();
    let negativeMarks: number | null = null;
    if (!negRaw || !NUMERIC_PATTERN.test(negRaw)) {
      errors.push(
        `${rowLabel}: "negative_marks" must be a valid non-negative number (got "${negRaw}").`
      );
    } else {
      const negNum = Number(negRaw);
      if (!Number.isFinite(negNum) || negNum < 0) {
        errors.push(
          `${rowLabel}: "negative_marks" must be >= 0 (got "${negRaw}").`
        );
      } else if (marks !== null && negNum > marks) {
        errors.push(
          `${rowLabel}: "negative_marks" (${negNum}) cannot exceed "marks" (${marks}).`
        );
      } else if ((qTypeRaw === "MSQ" || qTypeRaw === "NAT") && negNum !== 0) {
        errors.push(
          `${rowLabel}: ${qTypeRaw} questions must have negative_marks = 0 (got ${negNum}).`
        );
      } else {
        negativeMarks = negNum === 0 ? 0 : negNum;
      }
    }

    const imageFileRaw = getCell("image_file").trim();
    const imageAltRaw = getCell("image_alt").trim();
    let imageFile: string | null = null;
    let imagePath: string | null = null;
    let imageMimeType: string | null = null;
    let imageAlt: string | null = null;

    if (imageFileRaw) {
      const normalizedRel = imageFileRaw.replace(/^\/+/, "");
      if (
        normalizedRel.includes("..") ||
        normalizedRel.includes("\\") ||
        imageFileRaw.startsWith("/") ||
        /[\0?#]/.test(normalizedRel)
      ) {
        errors.push(
          `${rowLabel}: invalid "image_file" "${imageFileRaw}". Provide a relative path inside content/diagrams/ without "..", leading "/", or backslashes.`
        );
      } else {
        const ext = path.extname(normalizedRel).toLowerCase();
        const mime = MIME_TYPE_BY_EXT[ext];
        if (!mime) {
          errors.push(
            `${rowLabel}: unsupported diagram format for "${imageFileRaw}". Allowed extensions: ${Object.keys(MIME_TYPE_BY_EXT).join(", ")}.`
          );
        } else {
          const resolvedPath = path.resolve(diagramsDir, normalizedRel);
          const diagramsRootWithSep = diagramsDir.endsWith(path.sep)
            ? diagramsDir
            : diagramsDir + path.sep;
          if (!resolvedPath.startsWith(diagramsRootWithSep)) {
            errors.push(
              `${rowLabel}: "image_file" "${imageFileRaw}" escapes content/diagrams/.`
            );
          } else if (!fs.existsSync(resolvedPath)) {
            errors.push(
              `${rowLabel}: diagram file not found at "${path.relative(process.cwd(), resolvedPath)}".`
            );
          } else {
            const stat = fs.statSync(resolvedPath);
            if (!stat.isFile()) {
              errors.push(
                `${rowLabel}: "${imageFileRaw}" is not a regular file.`
              );
            } else if (stat.size === 0) {
              errors.push(
                `${rowLabel}: diagram file "${imageFileRaw}" is empty (0 bytes).`
              );
            } else if (stat.size > MAX_DIAGRAM_BYTES) {
              errors.push(
                `${rowLabel}: diagram file "${imageFileRaw}" (${stat.size} bytes) exceeds 5 MB bucket limit.`
              );
            } else {
              imageFile = normalizedRel;
              imagePath = resolvedPath;
              imageMimeType = mime;
              imageAlt = imageAltRaw || null;
            }
          }
        }
      }
    } else if (imageAltRaw) {
      errors.push(
        `${rowLabel}: "image_alt" was provided without an "image_file".`
      );
    }

    if (
      errors.length === 0 &&
      marks !== null &&
      negativeMarks !== null &&
      parsedCorrect !== null
    ) {
      validated.push({
        rowNumber: row.rowNumber,
        startLine: row.startLine,
        id,
        subject: subjectRaw as QuizSubject,
        topic,
        level: levelRaw as QuizLevel,
        examType,
        questionType: qTypeRaw as QuestionType,
        prompt,
        options: normalizedOptions,
        correctAnswer: parsedCorrect,
        explanation,
        marks,
        negativeMarks,
        imageFile,
        imagePath,
        imageMimeType,
        imageAlt,
      });
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Validation failed with ${errors.length} error(s):\n  - ${errors.join("\n  - ")}`
    );
  }

  return validated;
}

function toQuizQuestion(row: ValidatedRow, imageUrl?: string): QuizQuestion {
  const base = {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    level: row.level,
    examType: row.examType,
    prompt: row.prompt,
    explanation: row.explanation,
    marks: row.marks,
    negativeMarks: row.negativeMarks,
    ...(imageUrl ? { imageUrl } : {}),
    ...(row.imageAlt ? { imageAlt: row.imageAlt } : {}),
  };

  if (row.questionType === "NAT") {
    return {
      ...base,
      type: "NAT",
      options: [],
      correctAnswer: row.correctAnswer as number,
    };
  }

  const tupleOptions = row.options as [string, string, string, string];
  if (row.questionType === "MCQ") {
    return {
      ...base,
      type: "MCQ",
      options: tupleOptions,
      correctAnswer: row.correctAnswer as OptionId,
    };
  }

  return {
    ...base,
    type: "MSQ",
    options: tupleOptions,
    correctAnswer: row.correctAnswer as OptionId[],
  };
}

function readExistingLocalImported(filePath: string): QuizQuestion[] {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${filePath}`);
  }
  return parsed as QuizQuestion[];
}

function runLocalImport(
  rows: ValidatedRow[],
  rootDir: string,
  dryRun: boolean
): void {
  const publicDiagramsDir = path.join(rootDir, "public", "diagrams");
  const importedJsonPath = path.join(
    rootDir,
    "src",
    "data",
    "importedQuestions.json"
  );

  const coreIds = new Set(mockQuestions.map((q) => q.id));
  const existingImported = readExistingLocalImported(importedJsonPath);
  const existingMap = new Map<string, QuizQuestion>(
    existingImported.map((q) => [q.id, q])
  );

  let copiedDiagrams = 0;
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCoreCount = 0;

  for (const row of rows) {
    if (coreIds.has(row.id)) {
      skippedCoreCount += 1;
      console.log(`  [skip] ${row.id} (immutable starter bank ID)`);
      continue;
    }

    let imageUrl: string | undefined;
    if (row.imageFile && row.imagePath) {
      const destPath = path.resolve(publicDiagramsDir, row.imageFile);
      if (!dryRun) {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(row.imagePath, destPath);
      }
      copiedDiagrams += 1;
      imageUrl = `/diagrams/${row.imageFile}`;
    }

    const questionObj = toQuizQuestion(row, imageUrl);
    if (existingMap.has(row.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
    }
    existingMap.set(row.id, questionObj);
  }

  const mergedList = Array.from(existingMap.values());
  if (!dryRun) {
    fs.mkdirSync(path.dirname(importedJsonPath), { recursive: true });
    fs.writeFileSync(
      importedJsonPath,
      `${JSON.stringify(mergedList, null, 2)}\n`,
      "utf8"
    );
  }

  const totalLocalBank = coreIds.size + mergedList.length;
  const prefix = dryRun ? "[dry-run local]" : "[local]";
  console.log(
    `${prefix} Validated ${rows.length} row(s): ${addedCount} added, ${updatedCount} updated, ${skippedCoreCount} core-bank skipped, ${copiedDiagrams} diagram(s) ${dryRun ? "checked" : "copied"}.`
  );
  console.log(
    `${prefix} Output target: ${path.relative(rootDir, importedJsonPath)} (total local bank: ${totalLocalBank} questions).`
  );
}

async function runSupabaseImport(
  rows: ValidatedRow[],
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<void> {
  const client = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const ids = rows.map((r) => r.id);
  const { data: existingRows, error: lookupError } = await client
    .from("quiz_questions")
    .select("id")
    .in("id", ids);

  if (lookupError) {
    throw new Error(
      `Failed to query existing question IDs from Supabase: ${lookupError.message}`
    );
  }

  const existingIds = new Set((existingRows ?? []).map((r) => r.id));
  let insertedCount = 0;
  let skippedCount = 0;
  let uploadedDiagrams = 0;

  for (const row of rows) {
    if (existingIds.has(row.id)) {
      skippedCount += 1;
      console.log(`  [skip] ${row.id} (already exists in public.quiz_questions)`);
      continue;
    }

    let imageUrl: string | null = null;
    if (row.imageFile && row.imagePath && row.imageMimeType) {
      const fileBuffer = fs.readFileSync(row.imagePath);
      const { error: uploadError } = await client.storage
        .from(DIAGRAM_BUCKET)
        .upload(row.imageFile, fileBuffer, {
          upsert: true,
          contentType: row.imageMimeType,
        });

      if (uploadError) {
        throw new Error(
          `Row ${row.rowNumber} (id="${row.id}"): failed to upload diagram "${row.imageFile}" to "${DIAGRAM_BUCKET}": ${uploadError.message}`
        );
      }

      const { data: publicUrlData } = client.storage
        .from(DIAGRAM_BUCKET)
        .getPublicUrl(row.imageFile);
      imageUrl = publicUrlData.publicUrl;
      uploadedDiagrams += 1;
    }

    const insertPayload: Database["public"]["Tables"]["quiz_questions"]["Insert"] =
      {
        id: row.id,
        subject: row.subject,
        topic: row.topic,
        level: row.level,
        exam_type: row.examType,
        question_type: row.questionType,
        prompt: row.prompt,
        options: row.options as unknown as Json,
        correct_answer: row.correctAnswer as unknown as Json,
        explanation: row.explanation,
        marks: row.marks,
        negative_marks: row.negativeMarks,
        image_url: imageUrl,
        image_alt: row.imageAlt,
        is_active: true,
      };

    const { error: insertError } = await client
      .from("quiz_questions")
      .insert(insertPayload);

    if (insertError) {
      if (insertError.code === "23505") {
        skippedCount += 1;
        console.log(`  [skip] ${row.id} (existing ID constraint)`);
        continue;
      }
      throw new Error(
        `Row ${row.rowNumber} (id="${row.id}"): Supabase insert failed: ${insertError.message}`
      );
    }

    insertedCount += 1;
    console.log(
      `  [insert] ${row.id} (${row.subject} · ${row.questionType} · ${row.marks}m${imageUrl ? " · +diagram" : ""})`
    );
  }

  console.log(
    `[supabase] Completed: ${insertedCount} inserted, ${skippedCount} skipped, ${uploadedDiagrams} diagram(s) uploaded to "${DIAGRAM_BUCKET}".`
  );
}

async function main(): Promise<void> {
  const rootDir = process.cwd();
  loadEnvFiles(rootDir);

  const options = parseCliArgs(process.argv.slice(2));
  if (!options) return;

  const resolvedCsvPath = path.resolve(rootDir, options.csvPath);
  if (!fs.existsSync(resolvedCsvPath)) {
    throw new Error(`CSV file not found: ${resolvedCsvPath}`);
  }

  const rawCsv = fs.readFileSync(resolvedCsvPath, "utf8");
  const parsedRows = parseRfc4180Csv(rawCsv);
  const diagramsDir = path.resolve(rootDir, "content", "diagrams");
  const validatedRows = validateAndNormalizeRows(parsedRows, diagramsDir);

  console.log(
    `Validated ${validatedRows.length} question row(s) from ${path.relative(rootDir, resolvedCsvPath)}.`
  );

  if (options.localMode || options.dryRun) {
    if (options.dryRun && !options.localMode) {
      const diagramCount = validatedRows.filter((r) => Boolean(r.imageFile)).length;
      console.log(
        `[dry-run] All ${validatedRows.length} row(s) and ${diagramCount} diagram reference(s) passed validation. No database or file changes were made.`
      );
      return;
    }
    runLocalImport(validatedRows, rootDir, options.dryRun);
    return;
  }

  const supabaseUrl =
    cleanEnvValue(process.env.SUPABASE_URL) ??
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and/or SUPABASE_SERVICE_ROLE_KEY. Set them in your environment/.env.local for Supabase upload, or pass --local / --dry-run."
    );
  }

  await runSupabaseImport(validatedRows, supabaseUrl, serviceRoleKey);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`\nImport aborted:\n${message}`);
  process.exit(1);
});
