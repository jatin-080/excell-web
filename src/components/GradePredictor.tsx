"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ASSESSMENT_PRESETS,
  type AssessmentPresetId,
  COURSE_GRADING_CONFIGS,
  type CourseGradingConfig,
  type CourseLevel,
  type CustomWeightComponent,
  DEFAULT_SCORES,
  GATE_ALIGNED_COMPONENTS,
  GRADE_SCALE,
  SCORE_FIELD_META,
  STANDARD_UNIVERSITY_COMPONENTS,
  type ScoreInputKey,
  type ScoreMap,
  computeWeightedTargetProjection,
  readCustomWeightComponents,
  subscribeCustomWeightComponents,
  writeCustomWeightComponents,
} from "@/data/gradingConfig";
import {
  type TermStagePreset,
  computeGradePrediction,
  getPresetRemainingKeys,
} from "@/lib/gradePredictor";

type LevelFilter = "All" | CourseLevel;
const LEVELS: LevelFilter[] = ["All", "Foundation", "Intermediate", "Advanced"];
const PASS_GRADES = GRADE_SCALE.filter((b) => b.status === "Pass");

const PRESET_TABS: Array<{ id: AssessmentPresetId; label: string }> = [
  { id: "course-templates", label: "Course Templates" },
  { id: "standard-university", label: "Standard University (30/50/20)" },
  { id: "gate-aligned", label: "GATE-Aligned Practice" },
  { id: "custom-builder", label: "Custom Weightage Builder" },
];

const EMPTY_COMPONENTS: CustomWeightComponent[] = [];

function resolveInitialCourse(courseParam: string | null): CourseGradingConfig {
  if (courseParam) {
    const trimmed = courseParam.trim().toLowerCase();
    const match = COURSE_GRADING_CONFIGS.find(
      (c) => c.code.toLowerCase() === trimmed
    );
    if (match) return match;
  }
  return COURSE_GRADING_CONFIGS[2] ?? COURSE_GRADING_CONFIGS[0];
}

function parsePrefillScore(scoreParam: string | null): number | null {
  if (!scoreParam) return null;
  const parsed = Number(scoreParam);
  if (!Number.isFinite(parsed)) return null;
  return Number(Math.min(100, Math.max(0, parsed)).toFixed(2));
}

function GradePredictorInner({
  initialCourseParam,
  initialScoreParam,
}: {
  initialCourseParam: string | null;
  initialScoreParam: string | null;
}) {
  const prefillScore = parsePrefillScore(initialScoreParam);
  const initialCourse = resolveInitialCourse(initialCourseParam);
  const nextCompIdRef = useRef(10);

  const [presetId, setPresetId] =
    useState<AssessmentPresetId>("course-templates");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("All");
  const [selectedCode, setSelectedCode] = useState<string>(initialCourse.code);
  const [targetLetter, setTargetLetter] = useState<string>("A");
  const [scores, setScores] = useState<ScoreMap>(() =>
    prefillScore !== null
      ? { ...DEFAULT_SCORES, qz1: prefillScore }
      : DEFAULT_SCORES
  );
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [expectedBonus, setExpectedBonus] = useState<number>(0);
  const [bonusDraft, setBonusDraft] = useState<string | null>(null);
  const [remainingKeys, setRemainingKeys] = useState<ScoreInputKey[]>(() =>
    getPresetRemainingKeys(initialCourse, "mid_term")
  );
  const [hypotheticalScore, setHypotheticalScore] = useState<number>(75);

  const [standardComponents, setStandardComponents] = useState<
    CustomWeightComponent[]
  >(() =>
    STANDARD_UNIVERSITY_COMPONENTS.map((c, idx) =>
      idx === 2 && prefillScore !== null ? { ...c, score: prefillScore } : c
    )
  );
  const [gateComponents, setGateComponents] = useState<CustomWeightComponent[]>(
    () =>
      GATE_ALIGNED_COMPONENTS.map((c, idx) =>
        idx === 2 && prefillScore !== null ? { ...c, score: prefillScore } : c
      )
  );
  const storedCustomComponents = useSyncExternalStore<CustomWeightComponent[]>(
    subscribeCustomWeightComponents,
    readCustomWeightComponents,
    () => STANDARD_UNIVERSITY_COMPONENTS
  );
  const [upcomingCompIds, setUpcomingCompIds] = useState<string[]>([
    "std-end",
    "gate-core",
    "custom-comp-2",
  ]);
  const [presetScoreDrafts, setPresetScoreDrafts] = useState<
    Record<string, string>
  >({});
  const [weightDrafts, setWeightDrafts] = useState<Record<string, string>>({});

  const filteredCourses = useMemo(() => {
    return COURSE_GRADING_CONFIGS.filter(
      (c) => levelFilter === "All" || c.level === levelFilter
    );
  }, [levelFilter]);

  const selectedCourse: CourseGradingConfig = useMemo(() => {
    if (filteredCourses.length > 0) {
      return (
        filteredCourses.find((c) => c.code === selectedCode) ??
        filteredCourses[0]
      );
    }
    return (
      COURSE_GRADING_CONFIGS.find((c) => c.code === selectedCode) ??
      COURSE_GRADING_CONFIGS[0]
    );
  }, [filteredCourses, selectedCode]);

  const activePresetMeta =
    presetId === "course-templates" ? null : ASSESSMENT_PRESETS[presetId];

  const activeComponents: CustomWeightComponent[] = useMemo(() => {
    if (presetId === "standard-university") return standardComponents;
    if (presetId === "gate-aligned") return gateComponents;
    if (presetId === "custom-builder") return storedCustomComponents;
    return EMPTY_COMPONENTS;
  }, [presetId, standardComponents, gateComponents, storedCustomComponents]);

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

  const weightedProjection = useMemo(
    () =>
      computeWeightedTargetProjection({
        components: activeComponents,
        upcomingIds: upcomingCompIds,
        targetLetter,
        hypotheticalScore,
        bonusMarks: expectedBonus,
        maxBonus: activePresetMeta?.maxBonus ?? 0,
      }),
    [
      activeComponents,
      upcomingCompIds,
      targetLetter,
      hypotheticalScore,
      expectedBonus,
      activePresetMeta?.maxBonus,
    ]
  );

  function handleLevelFilterChange(lvl: LevelFilter) {
    setLevelFilter(lvl);
    const nextFiltered = COURSE_GRADING_CONFIGS.filter(
      (c) => lvl === "All" || c.level === lvl
    );
    if (
      nextFiltered.length > 0 &&
      !nextFiltered.some((c) => c.code === selectedCode)
    ) {
      const nextCourse = nextFiltered[0];
      setSelectedCode(nextCourse.code);
      setExpectedBonus(0);
      setBonusDraft(null);
      setRemainingKeys(getPresetRemainingKeys(nextCourse, "mid_term"));
    }
  }

  function handleCourseChange(code: string) {
    const nextCourse =
      COURSE_GRADING_CONFIGS.find((c) => c.code === code) ??
      COURSE_GRADING_CONFIGS[0];
    setSelectedCode(nextCourse.code);
    setExpectedBonus(0);
    setBonusDraft(null);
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

  function toggleUpcomingComponent(id: string) {
    setUpcomingCompIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleScoreChange(key: ScoreInputKey, rawValue: string) {
    setScoreDrafts((prev) => ({ ...prev, [key]: rawValue }));
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    setScores((prev) => ({
      ...prev,
      [key]: Math.min(100, Math.max(0, parsed)),
    }));
  }

  function handleScoreBlur(key: ScoreInputKey) {
    const draft = scoreDrafts[key];
    if (draft !== undefined && draft.trim() === "") {
      setScores((prev) => ({ ...prev, [key]: 0 }));
    }
    setScoreDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleBonusChange(rawValue: string, maxAllowed: number) {
    setBonusDraft(rawValue);
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    setExpectedBonus(Math.min(maxAllowed, Math.max(0, parsed)));
  }

  function handleBonusBlur() {
    if (bonusDraft !== null && bonusDraft.trim() === "") {
      setExpectedBonus(0);
    }
    setBonusDraft(null);
  }

  function updatePresetComponents(
    updater: (prev: CustomWeightComponent[]) => CustomWeightComponent[]
  ) {
    if (presetId === "standard-university") {
      setStandardComponents(updater);
    } else if (presetId === "gate-aligned") {
      setGateComponents(updater);
    } else if (presetId === "custom-builder") {
      writeCustomWeightComponents(updater(readCustomWeightComponents()));
    }
  }

  function handleComponentScoreChange(id: string, rawValue: string) {
    setPresetScoreDrafts((prev) => ({ ...prev, [id]: rawValue }));
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(100, Math.max(0, parsed));
    updatePresetComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, score: clamped } : c))
    );
  }

  function handleComponentScoreBlur(id: string) {
    const draft = presetScoreDrafts[id];
    if (draft !== undefined && draft.trim() === "") {
      updatePresetComponents((prev) =>
        prev.map((c) => (c.id === id ? { ...c, score: 0 } : c))
      );
    }
    setPresetScoreDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function handleCustomWeightChange(id: string, rawValue: string) {
    setWeightDrafts((prev) => ({ ...prev, [id]: rawValue }));
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(100, Math.max(0, parsed));
    updatePresetComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, weightPct: clamped } : c))
    );
  }

  function handleCustomWeightBlur(id: string) {
    const draft = weightDrafts[id];
    if (draft !== undefined && draft.trim() === "") {
      updatePresetComponents((prev) =>
        prev.map((c) => (c.id === id ? { ...c, weightPct: 0 } : c))
      );
    }
    setWeightDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function handleAddCustomComponent() {
    nextCompIdRef.current += 1;
    const id = `custom-comp-${Date.now()}-${nextCompIdRef.current}`;
    updatePresetComponents((prev) => [
      ...prev,
      {
        id,
        label: `Component ${prev.length + 1}`,
        weightPct: 10,
        score: 75,
      },
    ]);
    setUpcomingCompIds((prev) => [...prev, id]);
  }

  function handleRemoveCustomComponent(id: string) {
    updatePresetComponents((prev) =>
      prev.length <= 1 ? prev : prev.filter((c) => c.id !== id)
    );
    setUpcomingCompIds((prev) => prev.filter((item) => item !== id));
  }

  const maxAllowedBonus =
    presetId === "course-templates"
      ? selectedCourse.maxBonus
      : activePresetMeta?.maxBonus ?? 0;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Header */}
      <div className="mb-6">
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Grade Predictor
        </h1>
        <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Choose your target grade, mark completed versus upcoming assessments,
          and project exact required scores across any grading scheme.
        </p>
      </div>

      {/* Assessment Preset Switcher */}
      <div
        role="tablist"
        aria-label="Grading scheme presets"
        className="mb-5 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        {PRESET_TABS.map((tab) => {
          const active = presetId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setPresetId(tab.id);
                setExpectedBonus(0);
                setBonusDraft(null);
              }}
              className={`shrink-0 cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
                active
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {prefillScore !== null && (
        <div className="mb-5 rounded-lg border border-[var(--color-accent)]/30 bg-[var(--color-accent-light)] px-4 py-2.5 text-xs font-medium text-[var(--color-accent)]">
          Prefilled Quiz Evaluator score ({prefillScore}%) into Quiz 1 /
          Internals. Mark remaining exams as Upcoming to project your target.
        </div>
      )}

      {/* Course & Target Selection */}
      <section
        aria-label="Course and target grade selection"
        className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          {presetId === "course-templates" ? (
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
                      onClick={() => handleLevelFilterChange(lvl)}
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
          ) : (
            <div className="flex-1">
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                {activePresetMeta?.title}
              </h2>
              <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
                {activePresetMeta?.subtitle}
              </p>
            </div>
          )}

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
        {presetId === "course-templates" ? (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="m-0 font-mono text-xs break-words text-[var(--color-text-primary)] sm:text-sm">
                {selectedCourse.formulaDisplay}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-1.5">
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
        ) : (
          <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3.5 font-mono text-xs text-[var(--color-text-primary)]">
            {activePresetMeta?.formulaSummary}
          </div>
        )}
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Completed vs Remaining Assessments & Cutoffs */}
        <div className="space-y-6 lg:col-span-7">
          <section
            aria-label="Assessment status and known scores"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
              <div>
                <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                  Completed vs. Remaining Assessments
                </h2>
                <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
                  Mark an assessment as <strong>Completed</strong> to enter your
                  known score, or <strong>Upcoming</strong> to include it in your
                  required-score projection.
                </p>
              </div>
              {presetId === "custom-builder" && (
                <button
                  type="button"
                  onClick={handleAddCustomComponent}
                  className="cursor-pointer rounded-md border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                >
                  + Add Component
                </button>
              )}
            </div>

            <div className="space-y-3">
              {presetId === "course-templates"
                ? selectedCourse.inputs.map((inputKey) => {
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
                              onClick={() => {
                                if (isRemaining) toggleRemaining(inputKey);
                              }}
                              className={`cursor-pointer rounded px-2.5 py-1 ${
                                !isRemaining
                                  ? "bg-[var(--color-text-primary)] text-white"
                                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                              }`}
                            >
                              Completed
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!isRemaining) toggleRemaining(inputKey);
                              }}
                              className={`cursor-pointer rounded px-2.5 py-1 ${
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
                              onChange={(e) => {
                                setScoreDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[inputKey];
                                  return next;
                                });
                                handleScoreChange(inputKey, e.target.value);
                              }}
                              className="flex-1 accent-[var(--color-accent)]"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                aria-label={`${meta.label} completed score`}
                                type="number"
                                min={meta.min}
                                max={meta.max}
                                step={1}
                                value={scoreDrafts[inputKey] ?? String(val)}
                                onChange={(e) =>
                                  handleScoreChange(inputKey, e.target.value)
                                }
                                onBlur={() => handleScoreBlur(inputKey)}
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
                  })
                : activeComponents.map((comp) => {
                    const isRemaining = upcomingCompIds.includes(comp.id);
                    return (
                      <div
                        key={comp.id}
                        className={`rounded-lg border p-3.5 transition-colors duration-150 ${
                          isRemaining
                            ? "border-[var(--color-accent)]/40 bg-[var(--color-accent-light)]/35"
                            : "border-[var(--color-border)] bg-[var(--color-bg-base)]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {presetId === "custom-builder" ? (
                              <>
                                <input
                                  type="text"
                                  aria-label="Component name"
                                  value={comp.label}
                                  onChange={(e) =>
                                    updatePresetComponents((prev) =>
                                      prev.map((c) =>
                                        c.id === comp.id
                                          ? { ...c, label: e.target.value }
                                          : c
                                      )
                                    )
                                  }
                                  className="rounded border border-[var(--color-border)] bg-white px-2 py-1 text-sm font-semibold text-[var(--color-text-primary)]"
                                />
                                <input
                                  type="number"
                                  aria-label={`${comp.label} weight percentage`}
                                  min={0}
                                  max={100}
                                  value={
                                    weightDrafts[comp.id] ??
                                    String(comp.weightPct)
                                  }
                                  onChange={(e) =>
                                    handleCustomWeightChange(
                                      comp.id,
                                      e.target.value
                                    )
                                  }
                                  onBlur={() => handleCustomWeightBlur(comp.id)}
                                  className="w-16 rounded border border-[var(--color-border)] bg-white px-2 py-1 text-right text-xs font-semibold text-[var(--color-text-primary)]"
                                />
                                <span className="text-xs text-[var(--color-text-muted)]">
                                  %
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                                  {comp.label}
                                </span>
                                <span className="rounded bg-[var(--color-bg-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)]">
                                  {comp.weightPct}%
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <div className="flex rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 text-xs font-medium">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isRemaining)
                                    toggleUpcomingComponent(comp.id);
                                }}
                                className={`cursor-pointer rounded px-2.5 py-1 ${
                                  !isRemaining
                                    ? "bg-[var(--color-text-primary)] text-white"
                                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                                }`}
                              >
                                Completed
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isRemaining)
                                    toggleUpcomingComponent(comp.id);
                                }}
                                className={`cursor-pointer rounded px-2.5 py-1 ${
                                  isRemaining
                                    ? "bg-[var(--color-accent)] text-white"
                                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                                }`}
                              >
                                Upcoming
                              </button>
                            </div>
                            {presetId === "custom-builder" &&
                              activeComponents.length > 1 && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${comp.label}`}
                                  onClick={() =>
                                    handleRemoveCustomComponent(comp.id)
                                  }
                                  className="cursor-pointer rounded px-2 py-1 text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-bg-muted)] hover:text-rose-700"
                                >
                                  ✕
                                </button>
                              )}
                          </div>
                        </div>

                        {!isRemaining ? (
                          <div className="mt-3 flex items-center gap-3">
                            <input
                              aria-label={`${comp.label} completed score slider`}
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={comp.score}
                              onChange={(e) => {
                                setPresetScoreDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[comp.id];
                                  return next;
                                });
                                handleComponentScoreChange(
                                  comp.id,
                                  e.target.value
                                );
                              }}
                              className="flex-1 accent-[var(--color-accent)]"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                aria-label={`${comp.label} completed score`}
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                value={
                                  presetScoreDrafts[comp.id] ??
                                  String(comp.score)
                                }
                                onChange={(e) =>
                                  handleComponentScoreChange(
                                    comp.id,
                                    e.target.value
                                  )
                                }
                                onBlur={() => handleComponentScoreBlur(comp.id)}
                                className="w-16 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                              />
                              <span className="text-xs text-[var(--color-text-muted)]">
                                /100
                              </span>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2.5 mb-0 text-xs font-medium text-[var(--color-accent)]">
                            Included in target projection ({comp.weightPct}%
                            weight at simulated {hypotheticalScore}/100)
                          </p>
                        )}
                      </div>
                    );
                  })}

              {maxAllowedBonus > 0 && (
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
                        max={maxAllowedBonus}
                        step={0.5}
                        value={bonusDraft ?? String(expectedBonus)}
                        onChange={(e) =>
                          handleBonusChange(e.target.value, maxAllowedBonus)
                        }
                        onBlur={handleBonusBlur}
                        className="w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                      />
                      <span className="text-xs text-[var(--color-text-muted)]">
                        / {maxAllowedBonus}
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
                  {presetId === "course-templates"
                    ? prediction.rows.map((row) => (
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
                      ))
                    : weightedProjection.rows.map((row) => (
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
                            {row.status === "unreachable" ||
                            row.status === "no_upcoming" ? (
                              <span className="text-xs text-[var(--color-text-muted)]">
                                Unreachable
                              </span>
                            ) : row.status === "secured" ? (
                              <span className="text-emerald-700">Secured</span>
                            ) : (
                              <span className="text-[var(--color-text-primary)]">
                                {row.requiredAvg}%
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
          {presetId === "course-templates" ? (
            <>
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
                        <span className="text-emerald-700">
                          Secured (0 needed)
                        </span>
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
                            SCORE_FIELD_META[prediction.remainingKeys[0]]
                              .shortLabel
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
                      {prediction.floorScore.toFixed(1)} (
                      {prediction.floorGrade})
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      Max Possible (100% left)
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                      {prediction.ceilingScore.toFixed(1)} (
                      {prediction.ceilingGrade})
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
                      onChange={(e) =>
                        setHypotheticalScore(Number(e.target.value))
                      }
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

              {prediction.sensitivityRows.length > 0 && (
                <section
                  aria-label="End Term trade-off matrix"
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
                >
                  <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                    End Term Trade-off for {prediction.targetBand.letter} Grade
                  </h2>
                  <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
                    Required End Term (F) score depending on how well you
                    perform on your other remaining assessments.
                  </p>
                  <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                          <th className="px-3 py-2">Other Remaining Avg</th>
                          <th className="px-3 py-2 text-right">
                            Required End Term
                          </th>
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
                                <span className="text-emerald-700">
                                  0 (Secured)
                                </span>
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
            </>
          ) : (
            <section
              aria-label="Target grade projection"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
            >
              <p className="m-0 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Target: {targetLetter} Grade
              </p>
              <div className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {weightedProjection.requiredUpcomingAvg === null ? (
                  <span className="text-rose-700">
                    {weightedProjection.status === "no_upcoming"
                      ? "No Upcoming Components"
                      : "Unreachable"}
                  </span>
                ) : weightedProjection.requiredUpcomingAvg === 0 ? (
                  <span className="text-emerald-700">Secured (0 needed)</span>
                ) : (
                  <span>
                    Need{" "}
                    <span className="text-[var(--color-accent)]">
                      {weightedProjection.requiredUpcomingAvg}%
                    </span>{" "}
                    avg
                  </span>
                )}
              </div>
              <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {weightedProjection.message}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
                <div>
                  <div className="text-xs text-[var(--color-text-secondary)]">
                    Banked Marks
                  </div>
                  <div className="mt-0.5 text-base font-bold text-[var(--color-text-primary)]">
                    {weightedProjection.completedContribution.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--color-text-secondary)]">
                    Remaining Weight
                  </div>
                  <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                    {weightedProjection.upcomingWeightPct}%
                  </div>
                </div>
              </div>

              {weightedProjection.upcomingWeightPct > 0 && (
                <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <label
                      htmlFor="hypothetical-weighted-slider"
                      className="text-[var(--color-text-primary)]"
                    >
                      What if upcoming assessments score:
                    </label>
                    <span className="font-bold text-[var(--color-accent)]">
                      {hypotheticalScore} / 100
                    </span>
                  </div>
                  <input
                    id="hypothetical-weighted-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={hypotheticalScore}
                    onChange={(e) =>
                      setHypotheticalScore(Number(e.target.value))
                    }
                    className="mt-2 w-full accent-[var(--color-accent)]"
                  />
                  <p className="mt-2 mb-0 text-sm text-[var(--color-text-secondary)]">
                    Projected Final:{" "}
                    <strong className="text-[var(--color-text-primary)]">
                      {weightedProjection.simulatedFinalScore.toFixed(2)}
                    </strong>{" "}
                    ({weightedProjection.simulatedLetter})
                  </p>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function GradePredictorWithSearchParams() {
  const searchParams = useSearchParams();
  const courseParam = searchParams.get("course");
  const scoreParam = searchParams.get("score");
  return (
    <GradePredictorInner
      key={`${courseParam ?? ""}|${scoreParam ?? ""}`}
      initialCourseParam={courseParam}
      initialScoreParam={scoreParam}
    />
  );
}

export default function GradePredictor() {
  return (
    <Suspense
      fallback={
        <GradePredictorInner
          initialCourseParam={null}
          initialScoreParam={null}
        />
      }
    >
      <GradePredictorWithSearchParams />
    </Suspense>
  );
}
