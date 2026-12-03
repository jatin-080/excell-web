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
  type EligibilityState,
  GATE_ALIGNED_COMPONENTS,
  GRADE_SCALE,
  SCORE_FIELD_META,
  STANDARD_UNIVERSITY_COMPONENTS,
  type ScoreInputKey,
  type ScoreMap,
  calculateCourseGrade,
  calculateWeightedBreakdown,
  computeTargetEndTermScores,
  readCustomWeightComponents,
  subscribeCustomWeightComponents,
  writeCustomWeightComponents,
} from "@/data/gradingConfig";

type LevelFilter = "All" | CourseLevel;

const LEVELS: LevelFilter[] = ["All", "Foundation", "Intermediate", "Advanced"];

const PRESET_TABS: Array<{ id: AssessmentPresetId; label: string }> = [
  { id: "course-templates", label: "Course Templates" },
  { id: "standard-university", label: "Standard University (30/50/20)" },
  { id: "gate-aligned", label: "GATE-Aligned Practice" },
  { id: "custom-builder", label: "Custom Weightage Builder" },
];

const EMPTY_COMPONENTS: CustomWeightComponent[] = [];

function resolveInitialCourseCode(courseParam: string | null): string {
  if (!courseParam) return COURSE_GRADING_CONFIGS[0].code;
  const trimmed = courseParam.trim().toLowerCase();
  const match = COURSE_GRADING_CONFIGS.find(
    (c) => c.code.toLowerCase() === trimmed
  );
  return match ? match.code : COURSE_GRADING_CONFIGS[0].code;
}

function parsePrefillScore(scoreParam: string | null): number | null {
  if (!scoreParam) return null;
  const parsed = Number(scoreParam);
  if (!Number.isFinite(parsed)) return null;
  return Number(Math.min(100, Math.max(0, parsed)).toFixed(2));
}

function GradingCalculatorInner({
  initialCourseParam,
  initialScoreParam,
}: {
  initialCourseParam: string | null;
  initialScoreParam: string | null;
}) {
  const prefillScore = parsePrefillScore(initialScoreParam);
  const nextCompIdRef = useRef(10);

  const [presetId, setPresetId] =
    useState<AssessmentPresetId>("course-templates");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState<string>(() =>
    resolveInitialCourseCode(initialCourseParam)
  );
  const [scores, setScores] = useState<ScoreMap>(() =>
    prefillScore !== null
      ? { ...DEFAULT_SCORES, qz1: prefillScore }
      : DEFAULT_SCORES
  );
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [bonusMarks, setBonusMarks] = useState<number>(0);
  const [bonusDraft, setBonusDraft] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityState>({
    weeklyEligible: true,
    attendedQuiz: true,
    attendedEndTerm: true,
    attendedLab: true,
  });

  // Preset component scores for Standard University and GATE-Aligned presets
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
  const [weightDrafts, setWeightDrafts] = useState<Record<string, string>>({});
  const [presetScoreDrafts, setPresetScoreDrafts] = useState<
    Record<string, string>
  >({});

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

  // Keep selectedCourse synchronized with active filter results automatically.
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

  const templateResult = useMemo(
    () => calculateCourseGrade(selectedCourse, scores, bonusMarks, eligibility),
    [selectedCourse, scores, bonusMarks, eligibility]
  );

  const templateTargetRows = useMemo(
    () => computeTargetEndTermScores(selectedCourse, scores, bonusMarks),
    [selectedCourse, scores, bonusMarks]
  );

  const weightedResult = useMemo(
    () =>
      calculateWeightedBreakdown(
        activeComponents,
        bonusMarks,
        activePresetMeta?.maxBonus ?? 0
      ),
    [activeComponents, bonusMarks, activePresetMeta?.maxBonus]
  );

  function syncCourseAfterFilter(nextLevel: LevelFilter, nextQuery: string) {
    const q = nextQuery.trim().toLowerCase();
    const nextFiltered = COURSE_GRADING_CONFIGS.filter((c) => {
      const matchesLevel = nextLevel === "All" || c.level === nextLevel;
      const matchesQuery =
        q === "" ||
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q);
      return matchesLevel && matchesQuery;
    });
    if (
      nextFiltered.length > 0 &&
      !nextFiltered.some((c) => c.code === selectedCode)
    ) {
      setSelectedCode(nextFiltered[0].code);
      setBonusMarks(0);
      setBonusDraft(null);
    }
  }

  function handleLevelFilterChange(nextLevel: LevelFilter) {
    setLevelFilter(nextLevel);
    syncCourseAfterFilter(nextLevel, searchQuery);
  }

  function handleSearchChange(nextQuery: string) {
    setSearchQuery(nextQuery);
    syncCourseAfterFilter(levelFilter, nextQuery);
  }

  function handleScoreChange(key: ScoreInputKey, rawValue: string) {
    setScoreDrafts((prev) => ({ ...prev, [key]: rawValue }));
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(100, Math.max(0, parsed));
    setScores((prev) => ({ ...prev, [key]: clamped }));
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
    setBonusMarks(Math.min(maxAllowed, Math.max(0, parsed)));
  }

  function handleBonusBlur() {
    if (bonusDraft !== null && bonusDraft.trim() === "") {
      setBonusMarks(0);
    }
    setBonusDraft(null);
  }

  function handleCourseSelect(code: string) {
    setSelectedCode(code);
    setBonusMarks(0);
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
  }

  function handleRemoveCustomComponent(id: string) {
    updatePresetComponents((prev) =>
      prev.length <= 1 ? prev : prev.filter((c) => c.id !== id)
    );
  }

  function handleReset() {
    setScoreDrafts({});
    setPresetScoreDrafts({});
    setWeightDrafts({});
    setBonusMarks(0);
    setBonusDraft(null);
    if (presetId === "course-templates") {
      setScores(DEFAULT_SCORES);
      setEligibility({
        weeklyEligible: true,
        attendedQuiz: true,
        attendedEndTerm: true,
        attendedLab: true,
      });
    } else if (presetId === "standard-university") {
      setStandardComponents(STANDARD_UNIVERSITY_COMPONENTS);
    } else if (presetId === "gate-aligned") {
      setGateComponents(GATE_ALIGNED_COMPONENTS);
    } else {
      writeCustomWeightComponents(
        ASSESSMENT_PRESETS["custom-builder"].defaultComponents
      );
    }
  }

  const activeResult =
    presetId === "course-templates" ? templateResult : weightedResult;
  const maxAllowedBonus =
    presetId === "course-templates"
      ? selectedCourse.maxBonus
      : activePresetMeta?.maxBonus ?? 0;

  const statusBadgeClasses =
    activeResult.status === "Pass"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : activeResult.status === "Incomplete"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-rose-50 text-rose-800 border-rose-200";

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            Course Grade Calculator
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-base text-[var(--color-text-secondary)]">
            Switch between ECE/EEE course formulas, universal 30/50/20 semester
            schemes, GATE benchmarks, or your own custom weightages.
          </p>
        </div>

        <div className="shrink-0 self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-card)] sm:self-auto">
          <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">
            {COURSE_GRADING_CONFIGS.length}
          </span>{" "}
          courses · 3 presets · S–U scale
        </div>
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
                setBonusMarks(0);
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
          Quiz Evaluator score ({prefillScore}%) prefilled into Quiz /
          Assessment 1. Adjust remaining components below.
        </div>
      )}

      {/* Scheme / Course Selection Header */}
      {presetId === "course-templates" ? (
        <section
          aria-label="Course selection"
          className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
        >
          <div className="flex flex-col gap-3 md:grid md:grid-cols-12 md:items-end lg:flex lg:flex-row lg:items-end lg:gap-4">
            {/* Level Filter Tabs */}
            <div className="md:col-span-7 lg:shrink-0">
              <span className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                Level
              </span>
              <div
                role="group"
                aria-label="Filter by course level"
                className="flex flex-wrap items-center gap-1.5"
              >
                {LEVELS.map((lvl) => {
                  const active = levelFilter === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleLevelFilterChange(lvl)}
                      className={`h-9 cursor-pointer rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 xl:px-3 xl:text-sm ${
                        active
                          ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                          : "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Input */}
            <div className="w-full md:col-span-5 lg:w-48 lg:shrink-0 xl:w-56">
              <label
                htmlFor="course-search"
                className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]"
              >
                Search
              </label>
              <input
                id="course-search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Filter by name or code..."
                className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:bg-[var(--color-bg-surface)] focus:outline-none"
              />
            </div>

            {/* Course Dropdown */}
            <div className="min-w-0 md:col-span-12 lg:flex-1">
              <label
                htmlFor="course-select"
                className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]"
              >
                Course ({filteredCourses.length} available)
              </label>
              <select
                id="course-select"
                value={selectedCourse.code}
                onChange={(e) => handleCourseSelect(e.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                {filteredCourses.length === 0 ? (
                  <option value={selectedCourse.code}>
                    No matching courses — showing {selectedCourse.code}
                  </option>
                ) : (
                  filteredCourses.map((course) => (
                    <option key={course.code} value={course.code}>
                      {course.code} — {course.title} ({course.level},{" "}
                      {course.credits} cr)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Selected Course Formula & Metadata */}
          <div className="mt-3.5 flex flex-col gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/75 px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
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

              <p className="m-0 font-mono text-xs leading-relaxed break-words text-[var(--color-text-primary)] sm:text-[0.82rem]">
                {selectedCourse.formulaDisplay}
              </p>
            </div>

            <p className="m-0 shrink-0 text-xs leading-relaxed text-[var(--color-text-secondary)] lg:max-w-md lg:text-right">
              <strong className="font-medium text-[var(--color-text-primary)]">
                Eligibility:
              </strong>{" "}
              {selectedCourse.eligibilitySummary}
            </p>
          </div>
        </section>
      ) : (
        activePresetMeta && (
          <section
            aria-label="Selected preset summary"
            className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                  {activePresetMeta.title}
                </h2>
                <p className="mt-0.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                  {activePresetMeta.subtitle}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                  Math.abs(weightedResult.totalWeightPct - 100) <= 0.05
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                Total Weight: {weightedResult.totalWeightPct}%
              </span>
            </div>
            <p className="mt-2.5 mb-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/75 px-3 py-2 font-mono text-xs text-[var(--color-text-primary)]">
              {activePresetMeta.formulaSummary}
            </p>
          </section>
        )
      )}

      {/* Main Two-Column Calculator Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Score Inputs, Eligibility & Scale Reference */}
        <div className="space-y-6 lg:col-span-7">
          <section
            aria-label="Assessment scores"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h2 className="m-0 text-lg font-semibold text-[var(--color-text-primary)]">
                {presetId === "custom-builder"
                  ? "Custom Components & Weights"
                  : "Assessment Scores"}
              </h2>
              <div className="flex items-center gap-2">
                {presetId === "custom-builder" && (
                  <button
                    type="button"
                    onClick={handleAddCustomComponent}
                    className="cursor-pointer rounded-md border border-[var(--color-accent)] bg-[var(--color-accent-light)] px-2.5 py-1 text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white"
                  >
                    + Add Component
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-text-primary)]"
                >
                  Reset defaults
                </button>
              </div>
            </div>

            {/* Dynamic Score Fields */}
            {presetId === "course-templates" ? (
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
                            value={scoreDrafts[inputKey] ?? String(val)}
                            onChange={(e) =>
                              handleScoreChange(inputKey, e.target.value)
                            }
                            onBlur={() => handleScoreBlur(inputKey)}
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
                        onChange={(e) => {
                          setScoreDrafts((prev) => {
                            const next = { ...prev };
                            delete next[inputKey];
                            return next;
                          });
                          handleScoreChange(inputKey, e.target.value);
                        }}
                        className="mt-2 w-full accent-[var(--color-accent)]"
                      />
                      <p className="mt-1 mb-0 text-xs text-[var(--color-text-secondary)]">
                        {meta.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3.5">
                {activeComponents.map((comp) => (
                  <div
                    key={comp.id}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {presetId === "custom-builder" ? (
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
                          className="min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                        />
                      ) : (
                        <label
                          htmlFor={`comp-score-${comp.id}`}
                          className="text-sm font-medium text-[var(--color-text-primary)]"
                        >
                          {comp.label}
                        </label>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {presetId === "custom-builder" ? (
                          <div className="flex items-center gap-1">
                            <label
                              htmlFor={`comp-weight-${comp.id}`}
                              className="text-xs text-[var(--color-text-muted)]"
                            >
                              Wt
                            </label>
                            <input
                              id={`comp-weight-${comp.id}`}
                              type="number"
                              min={0}
                              max={100}
                              step={1}
                              value={
                                weightDrafts[comp.id] ?? String(comp.weightPct)
                              }
                              onChange={(e) =>
                                handleCustomWeightChange(
                                  comp.id,
                                  e.target.value
                                )
                              }
                              onBlur={() => handleCustomWeightBlur(comp.id)}
                              className="w-16 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2 py-1 text-right text-xs font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                            />
                            <span className="text-xs text-[var(--color-text-muted)]">
                              %
                            </span>
                          </div>
                        ) : (
                          <span className="rounded bg-[var(--color-accent-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                            {comp.weightPct}% weight
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          <input
                            id={`comp-score-${comp.id}`}
                            aria-label={`${comp.label} score`}
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            value={
                              presetScoreDrafts[comp.id] ?? String(comp.score)
                            }
                            onChange={(e) =>
                              handleComponentScoreChange(
                                comp.id,
                                e.target.value
                              )
                            }
                            onBlur={() => handleComponentScoreBlur(comp.id)}
                            className="w-20 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-right text-sm font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
                          />
                          <span className="text-xs text-[var(--color-text-muted)]">
                            / 100
                          </span>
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

                    <input
                      aria-label={`${comp.label} slider`}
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
                        handleComponentScoreChange(comp.id, e.target.value);
                      }}
                      className="mt-2 w-full accent-[var(--color-accent)]"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Bonus Marks */}
            {maxAllowedBonus > 0 && (
              <div className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] p-3">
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
                      max={maxAllowedBonus}
                      step={0.5}
                      value={bonusDraft ?? String(bonusMarks)}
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
                <p className="mt-1.5 mb-0 text-xs text-[var(--color-text-secondary)]">
                  {presetId === "course-templates"
                    ? selectedCourse.bonusNote
                    : "Added only after clearing the 40/100 passing threshold."}
                </p>
              </div>
            )}

            {/* Eligibility & Attendance Toggles (Course Templates) */}
            {presetId === "course-templates" && (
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
                      <span>
                        Attended at least one of the two proctored quizzes
                      </span>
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
            )}
          </section>

          {/* Absolute Grade Scale Reference */}
          <section
            aria-label="Absolute grading scale"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                Absolute Grading Scale
              </h2>
              <span className="text-xs text-[var(--color-text-muted)]">
                Final score T rounded to nearest integer band
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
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
        </div>

        {/* Right: Sticky Results & Target Planner */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          {/* Grade Summary Card */}
          <section
            aria-label="Calculated grade result"
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="m-0 text-xs font-medium tracking-wider text-[var(--color-text-muted)] uppercase">
                  Projected Grade
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
                    {activeResult.letterGrade}
                  </span>
                  <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                    {activeResult.gradePoints} Grade Points
                  </span>
                </div>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClasses}`}
              >
                {activeResult.status}
              </span>
            </div>

            {/* Score Breakdown */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-3 text-center">
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Base Score
                </div>
                <div className="mt-0.5 text-base font-semibold text-[var(--color-text-primary)]">
                  {activeResult.rawScore.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Bonus
                </div>
                <div className="mt-0.5 text-base font-semibold text-[var(--color-text-primary)]">
                  +{activeResult.bonusApplied.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-secondary)]">
                  Final (T)
                </div>
                <div className="mt-0.5 text-base font-bold text-[var(--color-accent)]">
                  {activeResult.finalScore.toFixed(2)}
                </div>
              </div>
            </div>

            {presetId === "course-templates" && templateResult.branchNote && (
              <p className="mt-3 mb-0 rounded-md bg-[var(--color-accent-light)] px-3 py-2 text-xs text-[var(--color-accent)]">
                {templateResult.branchNote}
              </p>
            )}

            {presetId !== "course-templates" && weightedResult.weightWarning && (
              <p className="mt-3 mb-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {weightedResult.weightWarning}
              </p>
            )}

            <p className="mt-3 mb-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {activeResult.statusNote}
            </p>
          </section>

          {/* Target End Term Planner OR Weighted Contribution Breakdown */}
          {presetId === "course-templates" ? (
            selectedCourse.hasEndTerm &&
            templateTargetRows.length > 0 && (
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

                <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                        <th className="px-3 py-2">Grade</th>
                        <th className="px-3 py-2">Min T</th>
                        <th className="px-3 py-2 text-right">Required F</th>
                      </tr>
                    </thead>
                    <tbody>
                      {templateTargetRows.map((row) => (
                        <tr
                          key={row.letter}
                          className="border-b border-[var(--color-border)] last:border-b-0"
                        >
                          <td className="px-3 py-1.5 font-semibold text-[var(--color-text-primary)]">
                            {row.letter}
                          </td>
                          <td className="px-3 py-1.5 text-[var(--color-text-secondary)]">
                            ≥ {row.minTotal}
                          </td>
                          <td className="px-3 py-1.5 text-right font-medium">
                            {row.requiredF === null ? (
                              <span className="text-xs text-[var(--color-text-muted)]">
                                Unreachable
                              </span>
                            ) : row.requiredF === 0 ? (
                              <span className="text-emerald-700">
                                0 (Secured)
                              </span>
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
            )
          ) : (
            <section
              aria-label="Component contribution breakdown"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
            >
              <h2 className="m-0 text-base font-semibold text-[var(--color-text-primary)]">
                Weighted Contribution Breakdown
              </h2>
              <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
                Contribution of each assessment component to your final 100-mark
                total.
              </p>

              <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                      <th className="px-3 py-2">Component</th>
                      <th className="px-3 py-2">Wt × Score</th>
                      <th className="px-3 py-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weightedResult.contributions.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="px-3 py-1.5 font-medium text-[var(--color-text-primary)]">
                          {item.label}
                        </td>
                        <td className="px-3 py-1.5 font-mono text-xs text-[var(--color-text-secondary)]">
                          {item.weightPct}% × {item.score}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-[var(--color-accent)]">
                          +{item.weightedContribution.toFixed(2)}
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

function GradingCalculatorWithSearchParams() {
  const searchParams = useSearchParams();
  const courseParam = searchParams.get("course");
  const scoreParam = searchParams.get("score");
  return (
    <GradingCalculatorInner
      key={`${courseParam ?? ""}|${scoreParam ?? ""}`}
      initialCourseParam={courseParam}
      initialScoreParam={scoreParam}
    />
  );
}

export default function GradingCalculator() {
  return (
    <Suspense
      fallback={
        <GradingCalculatorInner
          initialCourseParam={null}
          initialScoreParam={null}
        />
      }
    >
      <GradingCalculatorWithSearchParams />
    </Suspense>
  );
}
