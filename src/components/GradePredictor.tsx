"use client";

import { useMemo, useState } from "react";
import {
  COURSE_GRADING_CONFIGS,
  CourseGradingConfig,
  CourseLevel,
  DEFAULT_SCORES,
  GRADE_SCALE,
  SCORE_FIELD_META,
  ScoreInputKey,
  ScoreMap,
} from "@/data/gradingConfig";
import {
  TermStagePreset,
  computeGradePrediction,
  getPresetRemainingKeys,
} from "@/lib/gradePredictor";

type LevelFilter = "All" | CourseLevel;
const LEVELS: LevelFilter[] = ["All", "Foundation", "Intermediate", "Advanced"];
const PASS_GRADES = GRADE_SCALE.filter((b) => b.status === "Pass");

export default function GradePredictor() {
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("All");
  const [selectedCode, setSelectedCode] = useState<string>(
    COURSE_GRADING_CONFIGS[2].code
  );
  const [targetLetter, setTargetLetter] = useState<string>("A");
  const [scores, setScores] = useState<ScoreMap>(DEFAULT_SCORES);
  const [expectedBonus, setExpectedBonus] = useState<number>(0);
  const [remainingKeys, setRemainingKeys] = useState<ScoreInputKey[]>(() =>
    getPresetRemainingKeys(COURSE_GRADING_CONFIGS[2], "mid_term")
  );
  const [hypotheticalScore, setHypotheticalScore] = useState<number>(75);

  const filteredCourses = useMemo(() => {
    return COURSE_GRADING_CONFIGS.filter(
      (c) => levelFilter === "All" || c.level === levelFilter
    );
  }, [levelFilter]);

  const selectedCourse: CourseGradingConfig = useMemo(() => {
    return (
      COURSE_GRADING_CONFIGS.find((c) => c.code === selectedCode) ??
      COURSE_GRADING_CONFIGS[0]
    );
  }, [selectedCode]);

  const prediction = useMemo(
    () =>
      computeGradePrediction({
        course: selectedCourse,
        completedScores: scores,
        remainingKeys,
        hypotheticalRemainingScore: hypotheticalScore,
        expectedBonus,
        targetLetter,
      }),
    [
      selectedCourse,
      scores,
      remainingKeys,
      hypotheticalScore,
      expectedBonus,
      targetLetter,
    ]
  );

  function handleCourseChange(code: string) {
    const nextCourse =
      COURSE_GRADING_CONFIGS.find((c) => c.code === code) ??
      COURSE_GRADING_CONFIGS[0];
    setSelectedCode(nextCourse.code);
    setExpectedBonus(0);
    setRemainingKeys(getPresetRemainingKeys(nextCourse, "mid_term"));
  }

  function applyPreset(preset: TermStagePreset) {
    setRemainingKeys(getPresetRemainingKeys(selectedCourse, preset));
  }

  function toggleRemaining(key: ScoreInputKey) {
    setRemainingKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function handleScoreChange(key: ScoreInputKey, rawValue: string) {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    const clamped = Number.isFinite(parsed)
      ? Math.min(100, Math.max(0, parsed))
      : 0;
    setScores((prev) => ({ ...prev, [key]: clamped }));
  }

  function handleBonusChange(rawValue: string) {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    const clamped = Number.isFinite(parsed)
      ? Math.min(selectedCourse.maxBonus, Math.max(0, parsed))
      : 0;
    setExpectedBonus(clamped);
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Grade Predictor
        </h1>
        <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Choose your target grade, mark which assessments are completed versus
          upcoming, and see the exact scores required on remaining exams.
        </p>
      </div>

      {/* Course & Target Selection */}
      <section
        aria-label="Course and target grade selection"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-3">
            <div
              role="group"
              aria-label="Filter courses by level"
              className="flex flex-wrap gap-1.5"
            >
              {LEVELS.map((lvl) => {
                const active = levelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`cursor-pointer rounded-md border px-3 py-1 text-sm font-medium transition-colors duration-150 ${
                      active
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="predictor-course-select"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
              >
                Course ({filteredCourses.length} available)
              </label>
              <select
                id="predictor-course-select"
                value={selectedCourse.code}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-base font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                {filteredCourses.map((course) => (
                  <option key={course.code} value={course.code}>
                    {course.code} — {course.title} ({course.level})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Target Grade Selector */}
          <div className="lg:w-72">
            <p className="mt-0 mb-1.5 text-sm font-medium text-[var(--color-text-secondary)]">
              Target Grade
            </p>
            <div
              role="group"
              aria-label="Target letter grade"
              className="grid grid-cols-6 gap-1.5"
            >
              {PASS_GRADES.map((band) => {
                const selected = targetLetter === band.letter;
                return (
                  <button
                    key={band.letter}
                    type="button"
                    onClick={() => setTargetLetter(band.letter)}
                    className={`cursor-pointer rounded-lg border py-2 text-center text-sm font-semibold transition-colors duration-150 ${
                      selected
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                        : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]/50"
                    }`}
                  >
                    {band.letter}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Formula summary + Stage presets */}
        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="m-0 font-mono text-xs break-words text-[var(--color-text-primary)] sm:text-sm">
              {selectedCourse.formulaDisplay}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => applyPreset("start_of_term")}
              className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              All Upcoming
            </button>
            <button
              type="button"
              onClick={() => applyPreset("mid_term")}
              className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Mid-Term Stage
            </button>
            <button
              type="button"
              onClick={() => applyPreset("pre_end_term")}
              className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Only Final Left
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Completed vs Remaining Assessments & Cutoffs */}
        <div className="space-y-6 lg:col-span-7">
          <section
            aria-label="Assessment status and known scores"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
          <div className="mb-4 border-b border-[var(--color-border)] pb-3">
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Completed vs. Remaining Assessments
            </h2>
            <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
              Mark an assessment as <strong>Completed</strong> to enter your
              known score, or <strong>Upcoming</strong> to include it in your
              required-score projection.
            </p>
          </div>

          <div className="space-y-3">
            {selectedCourse.inputs.map((inputKey) => {
              const meta = SCORE_FIELD_META[inputKey];
              const isRemaining = remainingKeys.includes(inputKey);
              const val = scores[inputKey];

              return (
                <div
                  key={inputKey}
                  className={`rounded-lg border p-3.5 transition-colors duration-150 ${
                    isRemaining
                      ? "border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/35"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {meta.label}
                      </span>
                      <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                        {meta.description}
                      </p>
                    </div>

                    <div className="flex rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => isRemaining && toggleRemaining(inputKey)}
                        className={`cursor-pointer rounded px-2.5 py-1 transition-colors ${
                          !isRemaining
                            ? "bg-[var(--color-text-primary)] text-white"
                            : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        Completed
                      </button>
                      <button
                        type="button"
                        onClick={() => !isRemaining && toggleRemaining(inputKey)}
                        className={`cursor-pointer rounded px-2.5 py-1 transition-colors ${
                          isRemaining
                            ? "bg-[var(--color-accent)] text-white"
                            : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        Upcoming
                      </button>
                    </div>
                  </div>

                  {!isRemaining ? (
                    <div className="mt-3 flex items-center gap-3">
                      <input
                        aria-label={`${meta.label} completed score slider`}
                        type="range"
                        min={meta.min}
                        max={meta.max}
                        step={1}
                        value={val}
                        onChange={(e) =>
                          handleScoreChange(inputKey, e.target.value)
                        }
                        className="flex-1 accent-[var(--color-accent)]"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          aria-label={`${meta.label} completed score`}
                          type="number"
                          min={meta.min}
                          max={meta.max}
                          step={1}
                          value={val}
                          onChange={(e) =>
                            handleScoreChange(inputKey, e.target.value)
                          }
                          className="w-16 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                        />
                        <span className="text-xs text-[var(--color-text-muted)]">
                          /100
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2.5 mb-0 text-xs font-medium text-[var(--color-accent)]">
                      Included in target projection (simulated at{" "}
                      {hypotheticalScore}/100 in live slider)
                    </p>
                  )}
                </div>
              );
            })}

            {selectedCourse.maxBonus > 0 && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="predictor-bonus"
                    className="text-sm font-semibold text-[var(--color-text-primary)]"
                  >
                    Expected Bonus Marks (applied on pass)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="predictor-bonus"
                      type="number"
                      min={0}
                      max={selectedCourse.maxBonus}
                      step={0.5}
                      value={expectedBonus}
                      onChange={(e) => handleBonusChange(e.target.value)}
                      className="w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                    />
                    <span className="text-xs text-[var(--color-text-muted)]">
                      / {selectedCourse.maxBonus}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
          </section>

          {/* Full Grade Cutoff Table */}
          <section
            aria-label="All grade targets"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <h2 className="mt-0 mb-3 text-base font-semibold text-[var(--color-text-primary)]">
              All Target Grade Cutoffs
            </h2>
            <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                    <th className="px-3 py-2">Grade</th>
                    <th className="px-3 py-2">Min T</th>
                    <th className="px-3 py-2 text-right">Required Avg</th>
                  </tr>
                </thead>
                <tbody>
                  {prediction.rows.map((row) => (
                    <tr
                      key={row.letter}
                      className={`border-b border-[var(--color-border)] last:border-b-0 ${
                        row.letter === targetLetter
                          ? "bg-[var(--color-accent-light)]/45"
                          : ""
                      }`}
                    >
                      <td className="px-3 py-2 font-semibold text-[var(--color-text-primary)]">
                        {row.letter}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                        ≥ {row.minTotal}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">
                        {row.status === "unreachable" ? (
                          <span className="text-xs text-[var(--color-text-muted)]">
                            Unreachable
                          </span>
                        ) : row.status === "secured" ? (
                          <span className="text-emerald-700">Secured</span>
                        ) : (
                          <span className="text-[var(--color-text-primary)]">
                            {row.requiredScore}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right: Projection Summary & Scenarios */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          {/* Primary Target Projection Card */}
          <section
            aria-label="Target grade projection"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="m-0 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Target: {prediction.targetBand.letter} Grade (≥{" "}
                  {prediction.targetBand.minScore})
                </p>
                <div className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                  {prediction.requiredUniformForTarget === null ? (
                    <span className="text-rose-700">Unreachable</span>
                  ) : prediction.requiredUniformForTarget === 0 ? (
                    <span className="text-emerald-700">Secured (0 needed)</span>
                  ) : (
                    <span>
                      Need{" "}
                      <span className="text-[var(--color-accent)]">
                        {prediction.requiredUniformForTarget}%
                      </span>{" "}
                      avg
                    </span>
                  )}
                </div>
                <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
                  {prediction.remainingKeys.length === 0
                    ? "All assessments marked completed."
                    : prediction.remainingKeys.length === 1
                    ? `Required score in ${
                        SCORE_FIELD_META[prediction.remainingKeys[0]].shortLabel
                      } out of 100.`
                    : `Minimum uniform score across ${prediction.remainingKeys.length} upcoming assessments.`}
                </p>
              </div>
              <span className="rounded-full bg-[var(--color-accent-light)] px-3 py-1 text-xs font-semibold text-[var(--color-accent)]">
                {prediction.targetBand.points} pts
              </span>
            </div>

            {/* Score Range Bar */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Current Floor (0% left)
                </div>
                <div className="mt-0.5 text-base font-bold text-[var(--color-text-primary)]">
                  {prediction.floorScore.toFixed(1)} ({prediction.floorGrade})
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Max Possible (100% left)
                </div>
                <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                  {prediction.ceilingScore.toFixed(1)} ({prediction.ceilingGrade})
                </div>
              </div>
            </div>

            {/* Interactive What-If Slider */}
            {prediction.remainingKeys.length > 0 && (
              <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <label
                    htmlFor="hypothetical-remaining-slider"
                    className="text-[var(--color-text-primary)]"
                  >
                    What if upcoming assessments score:
                  </label>
                  <span className="font-bold text-[var(--color-accent)]">
                    {hypotheticalScore} / 100
                  </span>
                </div>
                <input
                  id="hypothetical-remaining-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={hypotheticalScore}
                  onChange={(e) => setHypotheticalScore(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--color-accent)]"
                />
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-[var(--color-text-secondary)]">
                    Projected Final:{" "}
                    <strong className="text-[var(--color-text-primary)]">
                      {prediction.hypotheticalScore.toFixed(2)}
                    </strong>{" "}
                    ({prediction.hypotheticalGrade})
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      prediction.targetDelta >= 0
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {prediction.targetDelta >= 0
                      ? `+${prediction.targetDelta.toFixed(1)} above target`
                      : `${prediction.targetDelta.toFixed(1)} vs target`}
                  </span>
                </div>
              </div>
            )}

            {prediction.eligibilityWarnings.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {prediction.eligibilityWarnings.map((warning) => (
                  <p
                    key={warning}
                    className="m-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                  >
                    {warning}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* End Term Sensitivity Matrix (when F + others remain) */}
          {prediction.sensitivityRows.length > 0 && (
            <section
              aria-label="End Term trade-off matrix"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
            >
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                End Term Trade-off for {prediction.targetBand.letter} Grade
              </h2>
              <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
                Required End Term (F) score depending on how well you perform on
                your other remaining assessments.
              </p>
              <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                      <th className="px-3 py-2">Other Remaining Avg</th>
                      <th className="px-3 py-2 text-right">Required End Term</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prediction.sensitivityRows.map((row) => (
                      <tr
                        key={row.assumedOtherScore}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                          {row.assumedOtherScore} / 100
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {row.requiredEndTerm === null ? (
                            <span className="text-xs text-[var(--color-text-muted)]">
                              Unreachable
                            </span>
                          ) : row.requiredEndTerm === 0 ? (
                            <span className="text-emerald-700">0 (Secured)</span>
                          ) : (
                            <span className="text-[var(--color-text-primary)]">
                              {row.requiredEndTerm} / 100
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
