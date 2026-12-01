import {
  CourseGradingConfig,
  EligibilityState,
  GRADE_SCALE,
  GradeBand,
  ScoreInputKey,
  ScoreMap,
  calculateCourseGrade,
  computeRawScore,
} from "@/data/gradingConfig";

export type TermStagePreset = "start_of_term" | "mid_term" | "pre_end_term";

export interface TargetPredictionRow {
  letter: string;
  points: number;
  minTotal: number;
  requiredScore: number | null;
  status: "secured" | "achievable" | "unreachable";
}

export interface EndTermSensitivityRow {
  assumedOtherScore: number;
  requiredEndTerm: number | null;
}

export interface GradePredictionSummary {
  targetBand: GradeBand;
  remainingKeys: ScoreInputKey[];
  completedKeys: ScoreInputKey[];
  floorScore: number;
  floorGrade: string;
  ceilingScore: number;
  ceilingGrade: string;
  hypotheticalScore: number;
  hypotheticalGrade: string;
  hypotheticalPoints: number;
  hypotheticalStatus: "Pass" | "Fail" | "Incomplete";
  hypotheticalNote: string;
  requiredUniformForTarget: number | null;
  targetDelta: number;
  rows: TargetPredictionRow[];
  sensitivityRows: EndTermSensitivityRow[];
  eligibilityWarnings: string[];
}

export function getPresetRemainingKeys(
  course: CourseGradingConfig,
  preset: TermStagePreset
): ScoreInputKey[] {
  if (preset === "start_of_term") {
    return [...course.inputs];
  }

  if (preset === "mid_term") {
    const midRemaining = course.inputs.filter((k) =>
      ["qz2", "f", "oppe2", "gp", "il", "id", "report", "labAndViva"].includes(k)
    );
    return midRemaining.length > 0
      ? midRemaining
      : course.inputs.slice(Math.max(0, course.inputs.length - 1));
  }

  // pre_end_term
  const finalRemaining = course.inputs.filter((k) =>
    ["f", "il", "id", "report", "labAndViva"].includes(k)
  );
  return finalRemaining.length > 0
    ? finalRemaining
    : course.inputs.slice(Math.max(0, course.inputs.length - 1));
}

function buildScenarioScores(
  completedScores: ScoreMap,
  remainingKeys: ScoreInputKey[],
  uniformValue: number,
  overrides?: Partial<Record<ScoreInputKey, number>>
): ScoreMap {
  const next: ScoreMap = { ...completedScores };
  for (const key of remainingKeys) {
    next[key] = uniformValue;
  }
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      if (typeof v === "number") {
        next[k as ScoreInputKey] = v;
      }
    }
  }
  return next;
}

function evaluateScenario(
  course: CourseGradingConfig,
  scores: ScoreMap,
  bonusMarks: number
) {
  const fullEligibility: EligibilityState = {
    weeklyEligible: true,
    attendedQuiz: true,
    attendedEndTerm: true,
    attendedLab: true,
  };
  return calculateCourseGrade(course, scores, bonusMarks, fullEligibility);
}

export function computeGradePrediction(params: {
  course: CourseGradingConfig;
  completedScores: ScoreMap;
  remainingKeys: ScoreInputKey[];
  hypotheticalRemainingScore: number;
  expectedBonus: number;
  targetLetter: string;
}): GradePredictionSummary {
  const {
    course,
    completedScores,
    remainingKeys,
    hypotheticalRemainingScore,
    expectedBonus,
    targetLetter,
  } = params;

  const passingBands = GRADE_SCALE.filter((b) => b.status === "Pass");
  const targetBand =
    passingBands.find((b) => b.letter === targetLetter) ?? passingBands[1]; // default A

  const completedKeys = course.inputs.filter(
    (key) => !remainingKeys.includes(key)
  );

  const floorResult = evaluateScenario(
    course,
    buildScenarioScores(completedScores, remainingKeys, 0),
    expectedBonus
  );

  const ceilingResult = evaluateScenario(
    course,
    buildScenarioScores(completedScores, remainingKeys, 100),
    expectedBonus
  );

  const hypotheticalResult = evaluateScenario(
    course,
    buildScenarioScores(
      completedScores,
      remainingKeys,
      hypotheticalRemainingScore
    ),
    expectedBonus
  );

  const rows: TargetPredictionRow[] = passingBands.map((band) => {
    if (remainingKeys.length === 0) {
      const secured =
        floorResult.status === "Pass" && floorResult.finalScore >= band.minScore;
      return {
        letter: band.letter,
        points: band.points,
        minTotal: band.minScore,
        requiredScore: secured ? 0 : null,
        status: secured ? "secured" : "unreachable",
      };
    }

    let requiredScore: number | null = null;
    for (let x = 0; x <= 100; x++) {
      const scenarioScores = buildScenarioScores(completedScores, remainingKeys, x);
      const res = evaluateScenario(course, scenarioScores, expectedBonus);
      if (res.status === "Pass" && res.finalScore >= band.minScore) {
        requiredScore = x;
        break;
      }
    }

    const status =
      requiredScore === null
        ? "unreachable"
        : requiredScore === 0
        ? "secured"
        : "achievable";

    return {
      letter: band.letter,
      points: band.points,
      minTotal: band.minScore,
      requiredScore,
      status,
    };
  });

  const targetRow = rows.find((r) => r.letter === targetBand.letter);
  const requiredUniformForTarget = targetRow?.requiredScore ?? null;

  // Sensitivity breakdown if End Term ('f') AND at least 1 other assessment are remaining
  const sensitivityRows: EndTermSensitivityRow[] = [];
  const hasRemainingEndTerm = remainingKeys.includes("f");
  const otherRemainingKeys = remainingKeys.filter((k) => k !== "f");

  if (hasRemainingEndTerm && otherRemainingKeys.length > 0) {
    const assumedValues = [50, 65, 80, 95];
    for (const assumed of assumedValues) {
      let requiredEndTerm: number | null = null;
      for (let fVal = 0; fVal <= 100; fVal++) {
        const scenarioScores = buildScenarioScores(
          completedScores,
          remainingKeys,
          assumed,
          { f: fVal }
        );
        const res = evaluateScenario(course, scenarioScores, expectedBonus);
        if (res.status === "Pass" && res.finalScore >= targetBand.minScore) {
          requiredEndTerm = fVal;
          break;
        }
      }
      sensitivityRows.push({ assumedOtherScore: assumed, requiredEndTerm });
    }
  }

  // Eligibility / threshold notices
  const eligibilityWarnings: string[] = [];
  const hasCompletedGaa =
    course.inputs.includes("gaa") && !remainingKeys.includes("gaa");
  if (hasCompletedGaa && completedScores.gaa < 40) {
    eligibilityWarnings.push(
      "Your entered GAA score is below 40. Ensure at least the minimum weekly assignment threshold is met to stay eligible for End Term."
    );
  }
  if (course.formulaId === "we_id_lab" && !remainingKeys.includes("we") && completedScores.we < 40) {
    eligibilityWarnings.push(
      "Weekly Experiments (WE) is below 40%. A minimum 40% in WE is required to pass this lab."
    );
  }
  if (course.requiresOppePass) {
    if (course.oppeMode === "single" && !remainingKeys.includes("oppe") && completedScores.oppe < 40) {
      eligibilityWarnings.push(
        "OPPE score is below 40. Passing the course requires scoring ≥ 40 in OPPE."
      );
    }
    if (
      course.oppeMode === "dual" &&
      !remainingKeys.includes("oppe1") &&
      !remainingKeys.includes("oppe2") &&
      Math.max(completedScores.oppe1, completedScores.oppe2) < 40
    ) {
      eligibilityWarnings.push(
        "Both OPPE 1 and OPPE 2 are below 40. At least one OPPE ≥ 40 is required to pass."
      );
    }
  }

  // Also check rawScore vs bonus note
  if (expectedBonus > 0) {
    const { rawScore } = computeRawScore(
      course.formulaId,
      buildScenarioScores(completedScores, remainingKeys, hypotheticalRemainingScore),
      true
    );
    if (rawScore < 40) {
      eligibilityWarnings.push(
        "Bonus marks are only applied once the base course score reaches 40 or higher."
      );
    }
  }

  return {
    targetBand,
    remainingKeys,
    completedKeys,
    floorScore: floorResult.finalScore,
    floorGrade: floorResult.letterGrade,
    ceilingScore: ceilingResult.finalScore,
    ceilingGrade: ceilingResult.letterGrade,
    hypotheticalScore: hypotheticalResult.finalScore,
    hypotheticalGrade: hypotheticalResult.letterGrade,
    hypotheticalPoints: hypotheticalResult.gradePoints,
    hypotheticalStatus: hypotheticalResult.status,
    hypotheticalNote: hypotheticalResult.statusNote,
    requiredUniformForTarget,
    targetDelta: hypotheticalResult.finalScore - targetBand.minScore,
    rows,
    sensitivityRows,
    eligibilityWarnings,
  };
}
