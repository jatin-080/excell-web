"use client";

import { useMemo, useState } from "react";
import {
  COURSE_GRADING_CONFIGS,
  CourseGradingConfig,
  CourseLevel,
  DEFAULT_SCORES,
  EligibilityState,
  GRADE_SCALE,
  SCORE_FIELD_META,
  ScoreInputKey,
  ScoreMap,
  calculateCourseGrade,
  computeTargetEndTermScores,
} from "@/data/gradingConfig";

type LevelFilter = "All" | CourseLevel;

const LEVELS: LevelFilter[] = ["All", "Foundation", "Intermediate", "Advanced"];

export default function GradingCalculator() {
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState<string>(
    COURSE_GRADING_CONFIGS[0].code
  );
  const [scores, setScores] = useState<ScoreMap>(DEFAULT_SCORES);
  const [bonusMarks, setBonusMarks] = useState<number>(0);
  const [eligibility, setEligibility] = useState<EligibilityState>({
    weeklyEligible: true,
    attendedQuiz: true,
    attendedEndTerm: true,
    attendedLab: true,
  });

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COURSE_GRADING_CONFIGS.filter((c) => {
      const matchesLevel = levelFilter === "All" || c.level === levelFilter;
      const matchesQuery =
        q === "" ||
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q);
      return matchesLevel && matchesQuery;
    });
  }, [levelFilter, searchQuery]);

  const selectedCourse: CourseGradingConfig = useMemo(() => {
    return (
      COURSE_GRADING_CONFIGS.find((c) => c.code === selectedCode) ??
      COURSE_GRADING_CONFIGS[0]
    );
  }, [selectedCode]);

  const result = useMemo(
    () => calculateCourseGrade(selectedCourse, scores, bonusMarks, eligibility),
    [selectedCourse, scores, bonusMarks, eligibility]
  );

  const targetRows = useMemo(
    () => computeTargetEndTermScores(selectedCourse, scores, bonusMarks),
    [selectedCourse, scores, bonusMarks]
  );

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
    setBonusMarks(clamped);
  }

  function handleCourseSelect(code: string) {
    setSelectedCode(code);
    setBonusMarks(0);
  }

  function handleReset() {
    setScores(DEFAULT_SCORES);
    setBonusMarks(0);
    setEligibility({
      weeklyEligible: true,
      attendedQuiz: true,
      attendedEndTerm: true,
      attendedLab: true,
    });
  }

  const statusBadgeClasses =
    result.status === "Pass"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : result.status === "Incomplete"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-rose-50 text-rose-800 border-rose-200";

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-5 sm:py-10">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Course Grade Calculator
        </h1>
        <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Select a course, enter your assessment scores, and calculate your
          final score, letter grade, and required End Term marks.
        </p>
      </div>

      {/* Course Selector Panel */}
      <section
        aria-label="Course selection"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Level Filter Tabs */}
          <div
            role="group"
            aria-label="Filter by course level"
            className="flex flex-wrap gap-1.5"
          >
            {LEVELS.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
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

          {/* Search Input */}
          <div className="w-full sm:w-64">
            <label htmlFor="course-search" className="sr-only">
              Search courses
            </label>
            <input
              id="course-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name or code..."
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
          </div>
        </div>

        {/* Course Dropdown */}
        <div className="mt-4">
          <label
            htmlFor="course-select"
            className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]"
          >
            Course ({filteredCourses.length} available)
          </label>
          <select
            id="course-select"
            value={selectedCourse.code}
            onChange={(e) => handleCourseSelect(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-2.5 text-base font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
          >
            {filteredCourses.length === 0 ? (
              <option value={selectedCourse.code}>
                No matching courses — showing {selectedCourse.code}
              </option>
            ) : (
              filteredCourses.map((course) => (
                <option key={course.code} value={course.code}>
                  {course.code} — {course.title} ({course.level}, {course.credits}{" "}
                  cr)
                </option>
              ))
            )}
          </select>
        </div>

        {/* Selected Course Formula & Metadata */}
        <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
              {selectedCourse.code}
            </span>
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
              {selectedCourse.level}
            </span>
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
              {selectedCourse.credits} Credits
            </span>
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-xs font-medium capitalize text-[var(--color-text-secondary)]">
              {selectedCourse.kind}
            </span>
            {selectedCourse.requiresWorkedOutGa && (
              <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                Handwritten GA upload required
              </span>
            )}
          </div>

          <p className="mt-2.5 mb-1 font-mono text-xs leading-relaxed text-[var(--color-text-primary)] sm:text-sm">
            {selectedCourse.formulaDisplay}
          </p>
          <p className="m-0 text-xs text-[var(--color-text-secondary)] sm:text-sm">
            <strong className="font-medium text-[var(--color-text-primary)]">
              Eligibility:
            </strong>{" "}
            {selectedCourse.eligibilitySummary}
          </p>
        </div>
      </section>

      {/* Main Two-Column Calculator Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Score Inputs & Eligibility */}
        <section
          aria-label="Assessment scores"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7"
        >
          <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
            <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
              Assessment Scores
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-text-primary)]"
            >
              Reset defaults
            </button>
          </div>

          {/* Dynamic Score Fields */}
          <div className="space-y-4">
            {selectedCourse.inputs.map((inputKey) => {
              const meta = SCORE_FIELD_META[inputKey];
              const val = scores[inputKey];
              return (
                <div
                  key={inputKey}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`score-${inputKey}`}
                      className="text-sm font-medium text-[var(--color-text-primary)]"
                    >
                      {meta.label}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id={`score-${inputKey}`}
                        type="number"
                        min={meta.min}
                        max={meta.max}
                        step={1}
                        value={val}
                        onChange={(e) =>
                          handleScoreChange(inputKey, e.target.value)
                        }
                        className="w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                      />
                      <span className="text-xs text-[var(--color-text-muted)]">
                        / 100
                      </span>
                    </div>
                  </div>
                  <input
                    aria-label={`${meta.label} slider`}
                    type="range"
                    min={meta.min}
                    max={meta.max}
                    step={1}
                    value={val}
                    onChange={(e) =>
                      handleScoreChange(inputKey, e.target.value)
                    }
                    className="mt-2 w-full accent-[var(--color-accent)]"
                  />
                  <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
                    {meta.description}
                  </p>
                </div>
              );
            })}

            {/* Bonus Marks */}
            {selectedCourse.maxBonus > 0 && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="bonus-marks"
                    className="text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    Bonus / Participation Marks
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="bonus-marks"
                      type="number"
                      min={0}
                      max={selectedCourse.maxBonus}
                      step={0.5}
                      value={bonusMarks}
                      onChange={(e) => handleBonusChange(e.target.value)}
                      className="w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                    />
                    <span className="text-xs text-[var(--color-text-muted)]">
                      / {selectedCourse.maxBonus}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                  {selectedCourse.bonusNote}
                </p>
              </div>
            )}
          </div>

          {/* Eligibility & Attendance Toggles */}
          <div className="mt-5 border-t border-[var(--color-border)] pt-4">
            <h3 className="mt-0 mb-3 text-sm font-semibold text-[var(--color-text-primary)]">
              Eligibility &amp; Attendance Checks
            </h3>
            <div className="space-y-2.5 text-sm text-[var(--color-text-secondary)]">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={eligibility.weeklyEligible}
                  onChange={(e) =>
                    setEligibility((prev) => ({
                      ...prev,
                      weeklyEligible: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                />
                <span>
                  Met weekly assignment eligibility threshold (≥ 40/100)
                </span>
              </label>

              {selectedCourse.requiresQuizAttendance && (
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={eligibility.attendedQuiz}
                    onChange={(e) =>
                      setEligibility((prev) => ({
                        ...prev,
                        attendedQuiz: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>Attended at least one of the two proctored quizzes</span>
                </label>
              )}

              {selectedCourse.hasEndTerm && (
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={eligibility.attendedEndTerm}
                    onChange={(e) =>
                      setEligibility((prev) => ({
                        ...prev,
                        attendedEndTerm: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>Attended the in-person End Term examination</span>
                </label>
              )}

              {selectedCourse.kind === "lab" && (
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={eligibility.attendedLab}
                    onChange={(e) =>
                      setEligibility((prev) => ({
                        ...prev,
                        attendedLab: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>Attended the mandatory in-person lab session</span>
                </label>
              )}
            </div>
          </div>
        </section>

        {/* Right: Results & Target Planner */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Grade Summary Card */}
          <section
            aria-label="Calculated grade result"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="m-0 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
                  Projected Grade
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
                    {result.letterGrade}
                  </span>
                  <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                    {result.gradePoints} Grade Points
                  </span>
                </div>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClasses}`}
              >
                {result.status}
              </span>
            </div>

            {/* Score Breakdown */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Base Score
                </div>
                <div className="mt-0.5 text-base font-semibold text-[var(--color-text-primary)]">
                  {result.rawScore.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Bonus
                </div>
                <div className="mt-0.5 text-base font-semibold text-[var(--color-text-primary)]">
                  +{result.bonusApplied.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Final (T)
                </div>
                <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                  {result.finalScore.toFixed(2)}
                </div>
              </div>
            </div>

            {result.branchNote && (
              <p className="mt-3 mb-0 rounded-md bg-[var(--color-accent-light)] px-3 py-2 text-xs text-[var(--color-accent)]">
                {result.branchNote}
              </p>
            )}

            <p className="mt-3 mb-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {result.statusNote}
            </p>
          </section>

          {/* Target End Term Planner */}
          {selectedCourse.hasEndTerm && targetRows.length > 0 && (
            <section
              aria-label="Required End Term score by target grade"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
            >
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                End Term Target Planner
              </h2>
              <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
                Minimum End Term (F) score needed out of 100 to reach each
                grade, keeping your other scores fixed.
              </p>

              <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                      <th className="px-3 py-2">Grade</th>
                      <th className="px-3 py-2">Min T</th>
                      <th className="px-3 py-2 text-right">Required F</th>
                    </tr>
                  </thead>
                  <tbody>
                    {targetRows.map((row) => (
                      <tr
                        key={row.letter}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="px-3 py-2 font-semibold text-[var(--color-text-primary)]">
                          {row.letter}
                        </td>
                        <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                          ≥ {row.minTotal}
                        </td>
                        <td className="px-3 py-2 text-right font-medium">
                          {row.requiredF === null ? (
                            <span className="text-xs text-[var(--color-text-muted)]">
                              Unreachable
                            </span>
                          ) : row.requiredF === 0 ? (
                            <span className="text-emerald-700">0 (Secured)</span>
                          ) : (
                            <span className="text-[var(--color-text-primary)]">
                              {row.requiredF} / 100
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

          {/* Absolute Grade Scale Reference */}
          <section
            aria-label="Absolute grading scale"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <h2 className="mt-0 mb-3 text-base font-semibold text-[var(--color-text-primary)]">
              Absolute Grading Scale
            </h2>
            <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                    <th className="px-3 py-2">Score (T)</th>
                    <th className="px-3 py-2">Grade</th>
                    <th className="px-3 py-2 text-right">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {GRADE_SCALE.map((band) => (
                    <tr
                      key={band.letter}
                      className="border-b border-[var(--color-border)] last:border-b-0"
                    >
                      <td className="px-3 py-1.5 text-[var(--color-text-secondary)]">
                        {band.rangeLabel}
                      </td>
                      <td className="px-3 py-1.5 font-semibold text-[var(--color-text-primary)]">
                        {band.letter}
                      </td>
                      <td className="px-3 py-1.5 text-right text-[var(--color-text-secondary)]">
                        {band.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
