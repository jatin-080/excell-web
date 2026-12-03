"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  DEFAULT_MARKING_SCHEME,
  SAMPLE_EVALUATOR_TRANSCRIPT,
  parseAndEvaluateTranscript,
  type EvaluatedQuestionStatus,
  type MarkingSchemeConfig,
} from "@/lib/evaluatorParser";

type QuestionTableFilter = "all" | EvaluatedQuestionStatus;

const SCHEME_PRESETS: Array<{
  label: string;
  positiveMarks: number;
  negativeMarks: number;
}> = [
  { label: "+1 / −0.25", positiveMarks: 1, negativeMarks: 0.25 },
  { label: "+2 / −0.5", positiveMarks: 2, negativeMarks: 0.5 },
  { label: "+4 / −1", positiveMarks: 4, negativeMarks: 1 },
  { label: "+1 / 0 (No Neg.)", positiveMarks: 1, negativeMarks: 0 },
];

export default function QuizEvaluatorClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [transcriptText, setTranscriptText] = useState<string>("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSizeBytes, setFileSizeBytes] = useState<number | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [scheme, setScheme] = useState<MarkingSchemeConfig>(
    DEFAULT_MARKING_SCHEME
  );
  const [positiveDraft, setPositiveDraft] = useState<string | null>(null);
  const [negativeDraft, setNegativeDraft] = useState<string | null>(null);
  const [rowFilter, setRowFilter] = useState<QuestionTableFilter>("all");

  const report = useMemo(
    () => parseAndEvaluateTranscript(transcriptText, scheme),
    [transcriptText, scheme]
  );

  const filteredRows = useMemo(() => {
    if (rowFilter === "all") return report.rows;
    return report.rows.filter((r) => r.status === rowFilter);
  }, [report.rows, rowFilter]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSizeBytes(file.size);
    setFileError(null);

    const isSupportedText =
      file.type.startsWith("text/") ||
      file.type === "application/csv" ||
      /\.(txt|csv|html?|tsv|md|log)$/i.test(file.name);

    if (!isSupportedText) {
      setFileError(
        `Unsupported file format "${file.name}". Please upload a .txt, .csv, or .html response sheet, or paste the transcript text directly below.`
      );
      return;
    }

    try {
      const content = await file.text();
      setTranscriptText(content);
      setRowFilter("all");
    } catch {
      setFileError(
        `Could not read "${file.name}". Please verify the file encoding or paste its contents below.`
      );
    }
  }

  function handleLoadSample() {
    setFileName("sample-response-sheet.txt");
    setFileSizeBytes(SAMPLE_EVALUATOR_TRANSCRIPT.length);
    setFileError(null);
    setTranscriptText(SAMPLE_EVALUATOR_TRANSCRIPT);
    setRowFilter("all");
  }

  function handleClear() {
    setTranscriptText("");
    setFileName(null);
    setFileSizeBytes(null);
    setFileError(null);
    setRowFilter("all");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handlePositiveChange(raw: string) {
    setPositiveDraft(raw);
    if (raw.trim() === "") return;
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    setScheme((prev) => ({
      ...prev,
      positiveMarks: Math.max(0.25, Math.min(100, num)),
    }));
  }

  function handleNegativeChange(raw: string) {
    setNegativeDraft(raw);
    if (raw.trim() === "") return;
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    setScheme((prev) => ({
      ...prev,
      negativeMarks: Math.max(0, Math.min(50, num)),
    }));
  }

  const filterTabs: Array<{
    key: QuestionTableFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "All", count: report.totalQuestions },
    { key: "correct", label: "Correct", count: report.correctCount },
    { key: "incorrect", label: "Incorrect", count: report.incorrectCount },
    { key: "skipped", label: "Skipped", count: report.skippedCount },
  ];

  const hasText = transcriptText.trim().length > 0;
  const hasEvaluatedRows = report.totalQuestions > 0;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mt-0 mb-1.5 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            Client-Side Response Sheet Scorer
          </p>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Quiz Evaluator
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            Paste a response sheet or upload a{" "}
            <code className="font-mono text-sm">.txt</code>,{" "}
            <code className="font-mono text-sm">.csv</code>, or{" "}
            <code className="font-mono text-sm">.html</code> file to evaluate
            scores, negative marks, accuracy, and section performance locally in
            your browser.
          </p>
        </div>

        <Link
          href={
            hasEvaluatedRows
              ? `/tools/predictor?score=${encodeURIComponent(
                  String(report.percentage)
                )}`
              : "/tools/predictor"
          }
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[var(--color-accent)] bg-[var(--color-bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] no-underline shadow-[var(--shadow-card)] transition-colors duration-150 hover:bg-[var(--color-accent-light)] sm:self-auto"
        >
          Project Final Grade →
        </Link>
      </div>

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Input / Paste / Upload + Marking Scheme + Breakdown Tables */}
        <div className="space-y-6 lg:col-span-7">
          {/* Input & Marking Scheme Card */}
          <section
            aria-label="Transcript input and marking scheme"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
          >
            {/* Marking Scheme Config */}
            <div className="mb-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-sm font-semibold text-[var(--color-text-primary)]">
                  Marking Scheme Defaults
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {SCHEME_PRESETS.map((preset) => {
                    const active =
                      scheme.positiveMarks === preset.positiveMarks &&
                      scheme.negativeMarks === preset.negativeMarks;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setScheme((prev) => ({
                            ...prev,
                            positiveMarks: preset.positiveMarks,
                            negativeMarks: preset.negativeMarks,
                          }))
                        }
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                            : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="eval-positive-marks"
                    className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                  >
                    Positive Marks (Correct)
                  </label>
                  <input
                    id="eval-positive-marks"
                    type="number"
                    min={0.25}
                    max={100}
                    step={0.25}
                    value={positiveDraft ?? String(scheme.positiveMarks)}
                    onChange={(e) => handlePositiveChange(e.target.value)}
                    onBlur={() => setPositiveDraft(null)}
                    className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="eval-negative-marks"
                    className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                  >
                    Negative Marks Deducted (Wrong)
                  </label>
                  <input
                    id="eval-negative-marks"
                    type="number"
                    min={0}
                    max={50}
                    step={0.05}
                    value={negativeDraft ?? String(scheme.negativeMarks)}
                    onChange={(e) => handleNegativeChange(e.target.value)}
                    onBlur={() => setNegativeDraft(null)}
                    className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                </div>
              </div>

              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                <input
                  type="checkbox"
                  checked={scheme.useTranscriptMarksIfPresent}
                  onChange={(e) =>
                    setScheme((prev) => ({
                      ...prev,
                      useTranscriptMarksIfPresent: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                <span>
                  Use per-question marks / negative penalty when specified in
                  the transcript
                </span>
              </label>
            </div>

            {/* File Upload */}
            <div className="mb-4">
              <label
                htmlFor="transcript-file-input"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
              >
                Upload Response Sheet (.txt, .csv, or .html)
              </label>
              <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <input
                  ref={fileInputRef}
                  id="transcript-file-input"
                  type="file"
                  accept=".txt,.csv,.html,.htm,.tsv,.md,.log"
                  onChange={handleFileUpload}
                  className="block w-full cursor-pointer text-sm text-[var(--color-text-secondary)] file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-[var(--color-border)] file:bg-[var(--color-bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--color-text-primary)] hover:file:border-[var(--color-accent)]"
                />
                {fileName && !fileError && (
                  <p className="mt-2 mb-0 text-xs font-medium text-[var(--color-accent)]">
                    Loaded: {fileName}
                    {typeof fileSizeBytes === "number"
                      ? ` (${Math.max(1, Math.round(fileSizeBytes / 1024))} KB)`
                      : ""}
                  </p>
                )}
                {fileError && (
                  <p className="mt-2 mb-0 text-xs text-rose-700">{fileError}</p>
                )}
              </div>
            </div>

            {/* Paste Area */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="transcript-textarea"
                  className="text-sm font-medium text-[var(--color-text-secondary)]"
                >
                  Or Paste Response Transcript
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="cursor-pointer rounded-md border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] px-3 py-1 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                  >
                    Load Sample Transcript
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!hasText && !fileName}
                    className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                id="transcript-textarea"
                rows={10}
                value={transcriptText}
                onChange={(e) => {
                  setTranscriptText(e.target.value);
                  setFileError(null);
                }}
                placeholder={`Paste response lines or blocks in any clean format:\nQ1: C / C\nQ2: -- / 6\nQuestion ID: DL-201 | Section: Digital Logic | Chosen: B | Key: B | Marks: 2\nOr CSV rows: Question ID, Section, Chosen, Correct, Marks`}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 font-mono text-xs leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none sm:text-[0.8rem]"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
                <span>
                  Supports shorthand (<code className="font-mono">Q1: A / B</code>), labeled blocks, CSV/TSV, and HTML tables.
                </span>
                <span className="tabular-nums">
                  {report.totalParsedRows} rows detected
                </span>
              </div>
            </div>
          </section>

          {/* Section / Subject Breakdown Table */}
          {report.sectionBreakdown.length > 0 && (
            <section
              aria-label="Section breakdown"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                  Section / Subject Breakdown
                </h2>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {report.sectionBreakdown.length}{" "}
                  {report.sectionBreakdown.length === 1
                    ? "section"
                    : "sections"}
                </span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[0.7rem] font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase">
                      <th className="px-3 py-2.5">Section</th>
                      <th className="px-3 py-2.5 text-right">Qs</th>
                      <th className="px-3 py-2.5 text-right">Correct</th>
                      <th className="px-3 py-2.5 text-right">Wrong</th>
                      <th className="px-3 py-2.5 text-right">Skipped</th>
                      <th className="px-3 py-2.5 text-right">Neg.</th>
                      <th className="px-3 py-2.5 text-right">Score</th>
                      <th className="px-3 py-2.5 text-right">Acc.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.sectionBreakdown.map((sec) => (
                      <tr
                        key={sec.section}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="px-3 py-2 font-medium text-[var(--color-text-primary)]">
                          {sec.section}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[var(--color-text-secondary)]">
                          {sec.totalQuestions}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-emerald-700">
                          {sec.correctCount}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-rose-700">
                          {sec.incorrectCount}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[var(--color-text-muted)]">
                          {sec.skippedCount}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-rose-700">
                          {sec.negativeDeducted > 0
                            ? `−${sec.negativeDeducted.toFixed(2)}`
                            : "0"}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[var(--color-text-primary)]">
                          {sec.score} / {sec.maxScore}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[var(--color-accent)]">
                          {sec.accuracyPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Filterable Question-by-Question Table */}
          {report.rows.length > 0 && (
            <section
              aria-label="Question by question evaluation"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-6"
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                  Question-by-Question Breakdown
                </h2>

                <div className="flex flex-wrap gap-1.5">
                  {filterTabs.map((tab) => {
                    const active = rowFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setRowFilter(tab.key)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                            : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-6 text-center text-sm text-[var(--color-text-secondary)]">
                  No questions match the &ldquo;{rowFilter}&rdquo; filter.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[0.7rem] font-semibold tracking-wide text-[var(--color-text-secondary)] uppercase">
                        <th className="px-3 py-2.5">Question ID</th>
                        <th className="px-3 py-2.5">Section</th>
                        <th className="px-3 py-2.5">Chosen</th>
                        <th className="px-3 py-2.5">Correct Key</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((row) => {
                        const statusPillClass =
                          row.status === "correct"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : row.status === "incorrect"
                            ? "border-rose-200 bg-rose-50 text-rose-800"
                            : "border-slate-200 bg-slate-100 text-slate-700";

                        return (
                          <tr
                            key={`${row.rowIndex}-${row.questionId}`}
                            className="border-b border-[var(--color-border)] last:border-b-0"
                          >
                            <td className="px-3 py-2 font-mono font-semibold text-[var(--color-text-primary)]">
                              {row.questionId}
                            </td>
                            <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                              {row.section}
                            </td>
                            <td className="px-3 py-2 font-mono font-medium text-[var(--color-text-primary)]">
                              {row.chosenOption ?? "—"}
                            </td>
                            <td className="px-3 py-2 font-mono font-semibold text-[var(--color-accent)]">
                              {row.correctKey ?? "—"}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-block rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold capitalize ${statusPillClass}`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-mono font-semibold tabular-nums ${
                                row.marksAwarded > 0
                                  ? "text-emerald-700"
                                  : row.marksAwarded < 0
                                  ? "text-rose-700"
                                  : "text-[var(--color-text-muted)]"
                              }`}
                            >
                              {row.marksAwarded > 0
                                ? `+${row.marksAwarded}`
                                : row.marksAwarded}{" "}
                              <span className="font-normal text-[var(--color-text-muted)]">
                                / {row.maxMarks}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right: Sticky Live Results Summary */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          <section
            aria-label="Live evaluation summary"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            {hasEvaluatedRows ? (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="m-0 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                      Total Score
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-bold tracking-tight tabular-nums text-[var(--color-text-primary)]">
                        {report.totalScore}
                      </span>
                      <span className="text-base font-medium tabular-nums text-[var(--color-text-secondary)]">
                        / {report.maxScore}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="inline-block rounded-full bg-[var(--color-accent-light)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--color-accent)]">
                      {report.percentage}% Score
                    </span>
                    <div className="mt-1 text-xs font-semibold text-emerald-700 tabular-nums">
                      {report.accuracyPct}% Accuracy
                    </div>
                  </div>
                </div>

                {/* Attempt / Correct / Incorrect / Skipped Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center sm:grid-cols-4">
                  <div>
                    <div className="text-[0.68rem] font-medium text-[var(--color-text-secondary)]">
                      Attempted
                    </div>
                    <div className="mt-0.5 text-base font-bold tabular-nums text-[var(--color-text-primary)]">
                      {report.attemptedCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.68rem] font-medium text-[var(--color-text-secondary)]">
                      Correct
                    </div>
                    <div className="mt-0.5 text-base font-bold tabular-nums text-emerald-700">
                      {report.correctCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.68rem] font-medium text-[var(--color-text-secondary)]">
                      Incorrect
                    </div>
                    <div className="mt-0.5 text-base font-bold tabular-nums text-rose-700">
                      {report.incorrectCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.68rem] font-medium text-[var(--color-text-secondary)]">
                      Skipped
                    </div>
                    <div className="mt-0.5 text-base font-bold tabular-nums text-slate-600">
                      {report.skippedCount}
                    </div>
                  </div>
                </div>

                {/* Positive vs Negative Breakdown */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                    <span className="block text-[0.68rem] font-medium text-emerald-800">
                      Positive Earned
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                      +{report.positiveMarksEarned}
                    </span>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2">
                    <span className="block text-[0.68rem] font-medium text-rose-800">
                      Negative Deducted
                    </span>
                    <span className="font-mono text-sm font-bold text-rose-800 tabular-nums">
                      −{report.negativeMarksDeducted}
                    </span>
                  </div>
                </div>

                {report.warnings.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {report.warnings.map((warn) => (
                      <p
                        key={warn}
                        className="m-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                      >
                        {warn}
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t border-[var(--color-border)] pt-4">
                  <Link
                    href={`/tools/predictor?score=${encodeURIComponent(
                      String(report.percentage)
                    )}`}
                    className="flex w-full items-center justify-center rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white no-underline transition-colors duration-150 hover:bg-[var(--color-accent-hover)]"
                  >
                    Project Final Grade →
                  </Link>
                  <p className="mt-2 mb-0 text-center text-[0.7rem] text-[var(--color-text-muted)]">
                    Carry your {report.percentage}% score into the Grade
                    Predictor to project final letter grades.
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <span className="inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                  {hasText ? "No scorable pairs found" : "Ready to evaluate"}
                </span>
                <h2 className="mt-3 mb-1.5 text-lg font-semibold text-[var(--color-text-primary)]">
                  {hasText
                    ? "Check transcript key formatting"
                    : "Live Results Summary"}
                </h2>
                <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {hasText
                    ? "Lines were read, but no Question + Chosen + Correct Key pairs could be scored yet. Try including both your chosen option and the correct key (e.g. Q1: A / B)."
                    : "Paste your response transcript or upload a .txt, .csv, or .html file on the left. Scores, accuracy, and section totals update instantly."}
                </p>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="w-full cursor-pointer rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-accent)] hover:text-white"
                  >
                    Load Sample Transcript
                  </button>
                  <Link
                    href="/tools/predictor"
                    className="flex w-full items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-xs font-semibold text-[var(--color-text-secondary)] no-underline transition-colors duration-150 hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
                  >
                    Project Final Grade →
                  </Link>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
