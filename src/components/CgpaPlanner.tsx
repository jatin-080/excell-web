"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COURSE_GRADING_CONFIGS } from "@/data/gradingConfig";
import {
  DEFAULT_CGPA_PLANNER_STATE,
  INITIAL_SAMPLE_SEMESTERS,
  PLANNER_GRADE_OPTIONS,
  PlannedCourseRow,
  PlannerGradeLetter,
  PriorAcademicRecord,
  calculateTargetCgpaAdvice,
  parseCourseCredits,
  readCgpaPlannerState,
  simulateCgpa,
  subscribeCgpaPlannerState,
  writeCgpaPlannerState,
  type CgpaPlannerPersistedState,
} from "@/lib/cgpaPlanner";

export default function CgpaPlanner() {
  const nextIdRef = useRef(100);
  const getNextId = (prefix: string) => {
    nextIdRef.current += 1;
    return `${prefix}-${nextIdRef.current}`;
  };

  const plannerState = useSyncExternalStore<CgpaPlannerPersistedState>(
    subscribeCgpaPlannerState,
    readCgpaPlannerState,
    () => DEFAULT_CGPA_PLANNER_STATE
  );
  const { semesters, prior, targetCgpa, upcomingCredits } = plannerState;

  const [presetCourseCode, setPresetCourseCode] = useState<string>(
    COURSE_GRADING_CONFIGS[0].code
  );
  const [creditDrafts, setCreditDrafts] = useState<Record<string, string>>({});
  const [completedCreditsDraft, setCompletedCreditsDraft] = useState<
    string | null
  >(null);
  const [priorCgpaDraft, setPriorCgpaDraft] = useState<string | null>(null);
  const [targetCgpaDraft, setTargetCgpaDraft] = useState<string | null>(null);
  const [upcomingCreditsDraft, setUpcomingCreditsDraft] = useState<
    string | null
  >(null);

  function savePlanner(
    updater: (prev: CgpaPlannerPersistedState) => CgpaPlannerPersistedState
  ) {
    const latest = readCgpaPlannerState();
    writeCgpaPlannerState(updater(latest));
  }

  const summary = useMemo(
    () => simulateCgpa(semesters, prior),
    [semesters, prior]
  );

  const advice = useMemo(
    () =>
      calculateTargetCgpaAdvice({
        currentCredits: summary.totalAttemptedCredits,
        currentGradePoints: summary.totalGradePoints,
        targetCgpa,
        upcomingCredits,
      }),
    [
      summary.totalAttemptedCredits,
      summary.totalGradePoints,
      targetCgpa,
      upcomingCredits,
    ]
  );

  function addSemester() {
    savePlanner((prev) => {
      const num = prev.semesters.length + 1;
      return {
        ...prev,
        semesters: [
          ...prev.semesters,
          {
            id: getNextId("sem"),
            name: `Semester ${num}`,
            courses: [
              {
                id: getNextId("course"),
                code: `EE${num}01`,
                title: "Planned Elective Course",
                credits: 4,
                grade: "A",
                included: true,
              },
            ],
          },
        ],
      };
    });
  }

  function removeSemester(semId: string) {
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.filter((s) => s.id !== semId),
    }));
  }

  function updateSemesterName(semId: string, name: string) {
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semId ? { ...s, name } : s
      ),
    }));
  }

  function addCustomCourse(semId: string) {
    const newRow: PlannedCourseRow = {
      id: getNextId("course"),
      code: "COURSE",
      title: "New Course",
      credits: 4,
      grade: "A",
      included: true,
    };
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semId ? { ...s, courses: [...s.courses, newRow] } : s
      ),
    }));
  }

  function addPresetCourse(semId: string) {
    const config =
      COURSE_GRADING_CONFIGS.find((c) => c.code === presetCourseCode) ??
      COURSE_GRADING_CONFIGS[0];
    const newRow: PlannedCourseRow = {
      id: getNextId("course"),
      code: config.code,
      title: config.title,
      credits: parseCourseCredits(config.credits),
      grade: "A",
      included: true,
    };
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semId ? { ...s, courses: [...s.courses, newRow] } : s
      ),
    }));
  }

  function updateCourse(
    semId: string,
    courseId: string,
    patch: Partial<PlannedCourseRow>
  ) {
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semId
          ? {
              ...s,
              courses: s.courses.map((c) =>
                c.id === courseId ? { ...c, ...patch } : c
              ),
            }
          : s
      ),
    }));
  }

  function removeCourse(semId: string, courseId: string) {
    savePlanner((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) =>
        s.id === semId
          ? { ...s, courses: s.courses.filter((c) => c.id !== courseId) }
          : s
      ),
    }));
  }

  function setPrior(
    updater: (prevPrior: PriorAcademicRecord) => PriorAcademicRecord
  ) {
    savePlanner((prev) => ({
      ...prev,
      prior: updater(prev.prior),
    }));
  }

  function loadSamplePlan() {
    setCreditDrafts({});
    setCompletedCreditsDraft(null);
    setPriorCgpaDraft(null);
    setTargetCgpaDraft(null);
    setUpcomingCreditsDraft(null);
    writeCgpaPlannerState({
      version: 1,
      semesters: INITIAL_SAMPLE_SEMESTERS,
      prior: { enabled: false, completedCredits: 32, currentCgpa: 8.2 },
      targetCgpa: 8.5,
      upcomingCredits: 16,
    });
  }

  function startBlankPlan() {
    setCreditDrafts({});
    setCompletedCreditsDraft(null);
    setPriorCgpaDraft(null);
    setTargetCgpaDraft(null);
    setUpcomingCreditsDraft(null);
    writeCgpaPlannerState({
      version: 1,
      semesters: [
        {
          id: getNextId("sem"),
          name: "Semester 1",
          courses: [
            {
              id: getNextId("course"),
              code: "EE1101",
              title: "Course 1",
              credits: 4,
              grade: "A",
              included: true,
            },
          ],
        },
      ],
      prior: { enabled: false, completedCredits: 0, currentCgpa: 0 },
      targetCgpa: 8.5,
      upcomingCredits: 16,
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            CGPA &amp; Grade Point Planner
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            Simulate semester SGPA and cumulative CGPA using the credit-weighted
            scale: S=10, A=9, B=8, C=7, D=6, E=4, U=0.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadSamplePlan}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Reset sample plan
          </button>
          <button
            type="button"
            onClick={startBlankPlan}
            className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Start blank
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Prior Record + Semesters */}
        <div className="space-y-6 lg:col-span-8">
          {/* Optional Prior Academic Record */}
          <section
            aria-label="Prior completed credits"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  Include Prior Completed Semesters
                </span>
                <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                  Add your existing CGPA and completed credits before planning
                  upcoming terms.
                </p>
              </div>
              <input
                type="checkbox"
                checked={prior.enabled}
                onChange={(e) =>
                  setPrior((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
            </label>

            {prior.enabled && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prior-credits"
                    className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                  >
                    Completed Credits
                  </label>
                  <input
                    id="prior-credits"
                    type="number"
                    min={0}
                    max={300}
                    step={1}
                    value={completedCreditsDraft ?? String(prior.completedCredits)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCompletedCreditsDraft(raw);
                      if (raw.trim() === "") return;
                      const num = Number(raw);
                      if (!Number.isFinite(num)) return;
                      setPrior((prev) => ({
                        ...prev,
                        completedCredits: Math.max(0, Math.min(300, num)),
                      }));
                    }}
                    onBlur={() => setCompletedCreditsDraft(null)}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prior-cgpa"
                    className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                  >
                    Current CGPA (0.00 – 10.00)
                  </label>
                  <input
                    id="prior-cgpa"
                    type="number"
                    min={0}
                    max={10}
                    step={0.01}
                    value={priorCgpaDraft ?? String(prior.currentCgpa)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setPriorCgpaDraft(raw);
                      if (raw.trim() === "") return;
                      const num = Number(raw);
                      if (!Number.isFinite(num)) return;
                      setPrior((prev) => ({
                        ...prev,
                        currentCgpa: Math.min(10, Math.max(0, num)),
                      }));
                    }}
                    onBlur={() => setPriorCgpaDraft(null)}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Quick-Add Course Catalog Bar */}
          <section
            aria-label="Course preset selector"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <label
              htmlFor="catalog-preset-select"
              className="mb-1.5 block text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase"
            >
              Course Catalog Quick-Pick (for adding to any semester)
            </label>
            <select
              id="catalog-preset-select"
              value={presetCourseCode}
              onChange={(e) => setPresetCourseCode(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
            >
              {COURSE_GRADING_CONFIGS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.title} ({parseCourseCredits(c.credits)} cr)
                </option>
              ))}
            </select>
          </section>

          {/* Semester Cards */}
          {semesters.map((sem, idx) => {
            const semStats = summary.semesterSummaries[idx];
            return (
              <section
                key={sem.id}
                aria-label={sem.name}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      aria-label={`Semester ${idx + 1} name`}
                      type="text"
                      value={sem.name}
                      onChange={(e) =>
                        updateSemesterName(sem.id, e.target.value)
                      }
                      className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-base font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-border)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-base)] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
                      SGPA {semStats.sgpa.toFixed(2)} ·{" "}
                      {semStats.attemptedCredits} cr
                    </span>
                    {semesters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSemester(sem.id)}
                        className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2 py-1 text-xs text-[var(--color-text-secondary)] hover:text-rose-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Course rows */}
                <div className="space-y-2.5">
                  {sem.courses.map((course) => (
                    <div
                      key={course.id}
                      className={`grid grid-cols-1 gap-2.5 rounded-lg border p-3 sm:grid-cols-12 sm:items-center ${
                        course.included
                          ? "border-[var(--color-border)] bg-[var(--color-bg-base)]"
                          : "border-dashed border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 opacity-65"
                      }`}
                    >
                      <div className="flex items-center gap-2 sm:col-span-6">
                        <input
                          type="checkbox"
                          checked={course.included}
                          aria-label={`Include ${course.title} in calculation`}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, {
                              included: e.target.checked,
                            })
                          }
                          className="h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                        />
                        <input
                          type="text"
                          aria-label="Course title"
                          value={course.title}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, {
                              title: e.target.value,
                            })
                          }
                          className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1.5 py-1 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2 sm:col-span-3">
                        <label
                          htmlFor={`course-credits-${course.id}`}
                          className="text-xs text-[var(--color-text-muted)]"
                        >
                          Cr
                        </label>
                        <input
                          id={`course-credits-${course.id}`}
                          type="number"
                          aria-label={`Credits for ${course.title}`}
                          min={0.5}
                          max={15}
                          step={0.5}
                          value={
                            creditDrafts[course.id] ?? String(course.credits)
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCreditDrafts((prev) => ({
                              ...prev,
                              [course.id]: raw,
                            }));
                            if (raw.trim() === "") return;
                            const parsed = Number(raw);
                            if (!Number.isFinite(parsed)) return;
                            updateCourse(sem.id, course.id, {
                              credits: Math.max(0.5, Math.min(15, parsed)),
                            });
                          }}
                          onBlur={() =>
                            setCreditDrafts((prev) => {
                              const next = { ...prev };
                              delete next[course.id];
                              return next;
                            })
                          }
                          className="w-16 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-1 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:col-span-3">
                        <select
                          aria-label={`Grade for ${course.title}`}
                          value={course.grade}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, {
                              grade: e.target.value as PlannerGradeLetter,
                            })
                          }
                          className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-1 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                        >
                          {PLANNER_GRADE_OPTIONS.map((opt) => (
                            <option key={opt.letter} value={opt.letter}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          aria-label={`Delete ${course.title}`}
                          onClick={() => removeCourse(sem.id, course.id)}
                          className="cursor-pointer rounded px-2 py-1 text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-bg-muted)] hover:text-rose-700"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Course Actions */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addPresetCourse(sem.id)}
                    className="cursor-pointer rounded-lg border border-[var(--color-accent)]/40 bg-[var(--color-accent-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                  >
                    + Add selected catalog course
                  </button>
                  <button
                    type="button"
                    onClick={() => addCustomCourse(sem.id)}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  >
                    + Add custom course
                  </button>
                </div>
              </section>
            );
          })}

          <button
            type="button"
            onClick={addSemester}
            className="w-full cursor-pointer rounded-xl border border-dashed border-[var(--color-accent)]/60 bg-[var(--color-bg-surface)] py-3 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]/50"
          >
            + Add Another Semester
          </button>
        </div>

        {/* Right: Cumulative Summary & Target CGPA Advisor */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <section
            aria-label="Cumulative CGPA summary"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <p className="m-0 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Projected Cumulative CGPA
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-4xl font-bold tracking-tight text-[var(--color-accent)]">
                {summary.cumulativeCgpa.toFixed(2)}
              </span>
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                / 10.00
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Attempted
                </div>
                <div className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                  {summary.totalAttemptedCredits} cr
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Earned
                </div>
                <div className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                  {summary.totalEarnedCredits} cr
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Points
                </div>
                <div className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                  {summary.totalGradePoints.toFixed(0)}
                </div>
              </div>
            </div>

            {/* Planned Grade Distribution */}
            <div className="mt-4">
              <p className="mt-0 mb-2 text-xs font-semibold text-[var(--color-text-secondary)]">
                Planned Grade Mix
              </p>
              <div className="grid grid-cols-7 gap-1 text-center">
                {PLANNER_GRADE_OPTIONS.map((opt) => (
                  <div
                    key={opt.letter}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] py-1.5"
                  >
                    <div className="text-xs font-bold text-[var(--color-text-primary)]">
                      {opt.letter}
                    </div>
                    <div className="text-[0.7rem] text-[var(--color-text-muted)]">
                      {summary.gradeCounts[opt.letter]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Target CGPA Advisor */}
          <section
            aria-label="Target CGPA advisor"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
              Target CGPA Advisor
            </h2>
            <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
              Calculate the average GPA needed over future credits to hit your
              graduation goal.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="target-cgpa-input"
                  className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                >
                  Target CGPA
                </label>
                <input
                  id="target-cgpa-input"
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={targetCgpaDraft ?? String(targetCgpa)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setTargetCgpaDraft(raw);
                    if (raw.trim() === "") return;
                    const num = Number(raw);
                    if (!Number.isFinite(num)) return;
                    savePlanner((prev) => ({
                      ...prev,
                      targetCgpa: Math.max(0, Math.min(10, num)),
                    }));
                  }}
                  onBlur={() => setTargetCgpaDraft(null)}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="upcoming-credits-input"
                  className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]"
                >
                  Future Credits
                </label>
                <input
                  id="upcoming-credits-input"
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  value={upcomingCreditsDraft ?? String(upcomingCredits)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setUpcomingCreditsDraft(raw);
                    if (raw.trim() === "") return;
                    const num = Number(raw);
                    if (!Number.isFinite(num)) return;
                    savePlanner((prev) => ({
                      ...prev,
                      upcomingCredits: Math.max(
                        1,
                        Math.min(200, Math.round(num))
                      ),
                    }));
                  }}
                  onBlur={() => setUpcomingCreditsDraft(null)}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                />
              </div>
            </div>

            <div
              className={`mt-3 rounded-lg border p-3 text-xs leading-relaxed ${
                advice.status === "achieved"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : advice.status === "achievable"
                  ? "border-[var(--color-accent)]/30 bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {advice.message}
            </div>
          </section>

          {/* Grade Point Reference */}
          <section
            aria-label="Grade point reference"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <h2 className="mt-0 mb-2.5 text-base font-semibold text-[var(--color-text-primary)]">
              Grade Point Scale
            </h2>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {PLANNER_GRADE_OPTIONS.map((opt) => (
                <div
                  key={opt.letter}
                  className="flex items-center justify-between rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5"
                >
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    Grade {opt.letter}
                  </span>
                  <span className="text-[var(--color-text-secondary)]">
                    {opt.points} pts
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
