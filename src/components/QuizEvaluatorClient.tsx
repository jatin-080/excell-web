"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { COURSE_GRADING_CONFIGS } from "@/data/gradingConfig";
import {
  AssessmentKind,
  QuizEvaluationResult,
  evaluateQuizTranscript,
} from "@/lib/quizEvaluator";

const SAMPLE_TRANSCRIPT = `Q1. Apply KVL around the single-loop RLC circuit at DC steady state:
Inductor acts as a short circuit and capacitor acts as an open circuit.
Calculated capacitor voltage Vc = 12 V.

Q2. Find the Thevenin resistance seen across terminals A-B:
Short independent voltage sources -> Rth = (6 || 3) + 4 = 6 ohms.

Q3. State the Nyquist sampling criterion for a bandlimited signal at 4 kHz:
Minimum sampling rate fs >= 8 kHz.`;

export default function QuizEvaluatorClient() {
  const [courseCode, setCourseCode] = useState<string>(
    COURSE_GRADING_CONFIGS[2].code
  );
  const [assessmentKind, setAssessmentKind] =
    useState<AssessmentKind>("quiz1");
  const [transcriptText, setTranscriptText] = useState<string>("");
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [fileSizeBytes, setFileSizeBytes] = useState<number | undefined>(
    undefined
  );
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [result, setResult] = useState<QuizEvaluationResult | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSizeBytes(file.size);
    setFileNotice(null);

    const isTextLike =
      file.type.startsWith("text/") ||
      /\.(txt|md|csv|json|log)$/i.test(file.name);

    if (isTextLike) {
      const content = await file.text();
      setTranscriptText(content);
    } else {
      setFileNotice(
        `Selected "${file.name}". Binary/PDF parsing will be added in Phase 2 — you can also paste your text transcript below.`
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const evaluation = await evaluateQuizTranscript({
        transcriptText,
        fileName,
        fileSizeBytes,
        courseCode,
        assessmentKind,
      });
      setResult(evaluation);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLoadSample() {
    setFileName("sample-ece-quiz1-transcript.txt");
    setFileSizeBytes(SAMPLE_TRANSCRIPT.length);
    setFileNotice(null);
    setTranscriptText(SAMPLE_TRANSCRIPT);
  }

  function handleClear() {
    setTranscriptText("");
    setFileName(undefined);
    setFileSizeBytes(undefined);
    setFileNotice(null);
    setResult(null);
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          Preview UI · Scoring Engine Coming Soon
        </div>
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Quiz Evaluator
        </h1>
        <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Upload or paste your quiz response transcript to preview the evaluation
          workflow. Automated answer-key scoring will be enabled in an upcoming
          release.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Upload / Paste Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="eval-course-select"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
              >
                Course
              </label>
              <select
                id="eval-course-select"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                <option value="GENERAL">General Engineering Practice</option>
                {COURSE_GRADING_CONFIGS.map((course) => (
                  <option key={course.code} value={course.code}>
                    {course.code} — {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="eval-assessment-select"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
              >
                Assessment Type
              </label>
              <select
                id="eval-assessment-select"
                value={assessmentKind}
                onChange={(e) =>
                  setAssessmentKind(e.target.value as AssessmentKind)
                }
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                <option value="quiz1">Quiz 1</option>
                <option value="quiz2">Quiz 2</option>
                <option value="end_term">End Term</option>
                <option value="practice">Practice Set</option>
              </select>
            </div>
          </div>

          {/* File upload dropzone */}
          <div className="mt-4">
            <label
              htmlFor="transcript-file-input"
              className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
            >
              Upload Transcript File (.txt, .md, .csv, .json, or .pdf placeholder)
            </label>
            <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-4">
              <input
                id="transcript-file-input"
                type="file"
                accept=".txt,.md,.csv,.json,.pdf"
                onChange={handleFileChange}
                className="block w-full cursor-pointer text-sm text-[var(--color-text-secondary)] file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-[var(--color-border)] file:bg-[var(--color-bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--color-text-primary)] hover:file:border-[var(--color-accent)]"
              />
              {fileName && (
                <p className="mt-2 mb-0 text-xs font-medium text-[var(--color-accent)]">
                  Loaded file: {fileName}
                  {typeof fileSizeBytes === "number"
                    ? ` (${Math.max(1, Math.round(fileSizeBytes / 1024))} KB)`
                    : ""}
                </p>
              )}
              {fileNotice && (
                <p className="mt-2 mb-0 text-xs text-amber-800">{fileNotice}</p>
              )}
            </div>
          </div>

          {/* Paste Transcript */}
          <div className="mt-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="transcript-textarea"
                className="text-sm font-medium text-[var(--color-text-secondary)]"
              >
                Or Paste Response Transcript
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  Load sample transcript
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="cursor-pointer rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  Clear
                </button>
              </div>
            </div>

            <textarea
              id="transcript-textarea"
              rows={8}
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              placeholder="Paste your quiz answers, question markers (Q1, Q2...), or response transcript here..."
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3 text-sm leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--color-text-muted)]">
              {transcriptText.trim().length} characters entered
            </span>
            <button
              type="submit"
              disabled={isSubmitting || (!transcriptText.trim() && !fileName)}
              className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Inspecting..." : "Evaluate Transcript"}
            </button>
          </div>
        </form>

        {/* Right: Evaluation Result Card */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          <section
            aria-label="Evaluation status card"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            {result ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    {result.statusLabel}
                  </span>
                  <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                    {result.courseCode}
                  </span>
                </div>

                <h2 className="mt-3 mb-1.5 text-lg font-semibold text-[var(--color-text-primary)]">
                  {result.headline}
                </h2>
                <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {result.summary}
                </p>

                {/* Score Placeholder Box */}
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
                  <div>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      Score
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-amber-700">
                      Pending
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      Lines
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                      {result.inspection.lineCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      Q Markers
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                      {result.inspection.detectedQuestionMarkers}
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-[var(--color-border)] pt-3">
                  <p className="mt-0 mb-2 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                    Upcoming Evaluation Pipeline
                  </p>
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    {result.nextSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>

                <p className="mt-4 mb-0 rounded-md bg-[var(--color-bg-base)] px-3 py-2 font-mono text-[0.72rem] text-[var(--color-text-muted)]">
                  {result.integrationNote}
                </p>
              </div>
            ) : (
              <div>
                <span className="inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                  Awaiting transcript
                </span>
                <h2 className="mt-3 mb-1.5 text-lg font-semibold text-[var(--color-text-primary)]">
                  Pending / Scoring Logic Coming Soon
                </h2>
                <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  Upload a transcript file or paste your quiz responses on the
                  left, then click <strong>Evaluate Transcript</strong> to test
                  the modular stub response.
                </p>
                <div className="rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  No automated marks are generated yet. Once course answer keys
                  and rubric weights are connected,{" "}
                  <code className="font-mono text-[var(--color-accent)]">
                    evaluateQuizTranscript()
                  </code>{" "}
                  will return per-question scores and solution feedback here.
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
