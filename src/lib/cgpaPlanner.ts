import { studyStorage } from "@/lib/studyStorage";
export type PlannerGradeLetter = "S" | "A" | "B" | "C" | "D" | "E" | "U";

export interface PlannerGradeOption {
  letter: PlannerGradeLetter;
  points: number;
  label: string;
}

export const PLANNER_GRADE_OPTIONS: PlannerGradeOption[] = [
  { letter: "S", points: 10, label: "S (10)" },
  { letter: "A", points: 9, label: "A (9)" },
  { letter: "B", points: 8, label: "B (8)" },
  { letter: "C", points: 7, label: "C (7)" },
  { letter: "D", points: 6, label: "D (6)" },
  { letter: "E", points: 4, label: "E (4)" },
  { letter: "U", points: 0, label: "U (0)" },
];

export const PLANNER_GRADE_POINTS: Record<PlannerGradeLetter, number> = {
  S: 10,
  A: 9,
  B: 8,
  C: 7,
  D: 6,
  E: 4,
  U: 0,
};

export interface PlannedCourseRow {
  id: string;
  code: string;
  title: string;
  credits: number;
  grade: PlannerGradeLetter;
  included: boolean;
}

export interface PlannedSemester {
  id: string;
  name: string;
  courses: PlannedCourseRow[];
}

export interface PriorAcademicRecord {
  enabled: boolean;
  completedCredits: number;
  currentCgpa: number;
}

export interface SemesterSummary {
  id: string;
  name: string;
  courseCount: number;
  attemptedCredits: number;
  earnedCredits: number;
  gradePoints: number;
  sgpa: number;
}

export interface CgpaSimulationResult {
  semesterSummaries: SemesterSummary[];
  totalAttemptedCredits: number;
  totalEarnedCredits: number;
  totalGradePoints: number;
  cumulativeCgpa: number;
  gradeCounts: Record<PlannerGradeLetter, number>;
}

export interface TargetCgpaAdvice {
  status: "achieved" | "achievable" | "unreachable" | "invalid";
  requiredFutureGpa: number | null;
  message: string;
}

export function parseCourseCredits(creditsStr: string): number {
  const parts = creditsStr
    .split("+")
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (parts.length === 0) return 4;
  return parts.reduce((sum, n) => sum + n, 0);
}

export function simulateCgpa(
  semesters: PlannedSemester[],
  prior: PriorAcademicRecord
): CgpaSimulationResult {
  const gradeCounts: Record<PlannerGradeLetter, number> = {
    S: 0,
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    U: 0,
  };

  let totalAttemptedCredits =
    prior.enabled && prior.completedCredits > 0 ? prior.completedCredits : 0;
  let totalEarnedCredits = totalAttemptedCredits;
  let totalGradePoints =
    prior.enabled && prior.completedCredits > 0
      ? prior.completedCredits * Math.min(10, Math.max(0, prior.currentCgpa))
      : 0;

  const semesterSummaries: SemesterSummary[] = semesters.map((sem) => {
    let attemptedCredits = 0;
    let earnedCredits = 0;
    let gradePoints = 0;
    let activeCount = 0;

    for (const course of sem.courses) {
      if (!course.included) continue;
      const credits = Number.isFinite(course.credits)
        ? Math.max(0, course.credits)
        : 0;
      const pts = PLANNER_GRADE_POINTS[course.grade];
      activeCount += 1;
      attemptedCredits += credits;
      if (course.grade !== "U") {
        earnedCredits += credits;
      }
      gradePoints += credits * pts;
      gradeCounts[course.grade] += 1;
    }

    totalAttemptedCredits += attemptedCredits;
    totalEarnedCredits += earnedCredits;
    totalGradePoints += gradePoints;

    return {
      id: sem.id,
      name: sem.name,
      courseCount: activeCount,
      attemptedCredits,
      earnedCredits,
      gradePoints,
      sgpa: attemptedCredits > 0 ? gradePoints / attemptedCredits : 0,
    };
  });

  const cumulativeCgpa =
    totalAttemptedCredits > 0 ? totalGradePoints / totalAttemptedCredits : 0;

  return {
    semesterSummaries,
    totalAttemptedCredits,
    totalEarnedCredits,
    totalGradePoints,
    cumulativeCgpa,
    gradeCounts,
  };
}

export function calculateTargetCgpaAdvice(params: {
  currentCredits: number;
  currentGradePoints: number;
  targetCgpa: number;
  upcomingCredits: number;
}): TargetCgpaAdvice {
  const { currentCredits, currentGradePoints, targetCgpa, upcomingCredits } =
    params;

  if (
    !Number.isFinite(targetCgpa) ||
    targetCgpa < 0 ||
    targetCgpa > 10 ||
    !Number.isFinite(upcomingCredits) ||
    upcomingCredits <= 0
  ) {
    return {
      status: "invalid",
      requiredFutureGpa: null,
      message: "Enter a target CGPA between 0 and 10 and positive upcoming credits.",
    };
  }

  const totalFutureCredits = currentCredits + upcomingCredits;
  const requiredTotalPoints = targetCgpa * totalFutureCredits;
  const neededPoints = requiredTotalPoints - currentGradePoints;
  const requiredFutureGpa = neededPoints / upcomingCredits;

  if (requiredFutureGpa <= 0) {
    return {
      status: "achieved",
      requiredFutureGpa: 0,
      message: `Target CGPA ${targetCgpa.toFixed(2)} is already secured with your current credit buffer.`,
    };
  }

  if (requiredFutureGpa > 10) {
    return {
      status: "unreachable",
      requiredFutureGpa,
      message: `Reaching ${targetCgpa.toFixed(2)} in ${upcomingCredits} credits would require ${requiredFutureGpa.toFixed(2)} average GPA (above the 10.00 ceiling).`,
    };
  }

  return {
    status: "achievable",
    requiredFutureGpa,
    message: `Average at least ${requiredFutureGpa.toFixed(2)} GPA across your next ${upcomingCredits} credits to finish at ${targetCgpa.toFixed(2)} CGPA.`,
  };
}

export const INITIAL_SAMPLE_SEMESTERS: PlannedSemester[] = [
  {
    id: "sem-1",
    name: "Semester 1 — Foundation",
    courses: [
      {
        id: "c-1",
        code: "EE1101",
        title: "Electronic Systems Thinking and Circuits",
        credits: 4,
        grade: "A",
        included: true,
      },
      {
        id: "c-2",
        code: "EE1901",
        title: "Electronic Systems Thinking and Circuits Lab",
        credits: 1,
        grade: "S",
        included: true,
      },
      {
        id: "c-3",
        code: "MA1101",
        title: "Math for Electronics I",
        credits: 4,
        grade: "B",
        included: true,
      },
      {
        id: "c-4",
        code: "CS1101",
        title: "Introduction to C Programming",
        credits: 4,
        grade: "A",
        included: true,
      },
    ],
  },
  {
    id: "sem-2",
    name: "Semester 2 — Core",
    courses: [
      {
        id: "c-5",
        code: "EE1102",
        title: "Digital Systems",
        credits: 4,
        grade: "S",
        included: true,
      },
      {
        id: "c-6",
        code: "EE2101",
        title: "Signals and Systems",
        credits: 5,
        grade: "A",
        included: true,
      },
      {
        id: "c-7",
        code: "EE2102",
        title: "Analog Electronic Systems",
        credits: 4,
        grade: "B",
        included: true,
      },
    ],
  },
];

export const CGPA_PLANNER_STORAGE_KEY = "excell_cgpa_planner_state_v1";
export const CGPA_PLANNER_EVENT = "excell-cgpa-planner-change";

export interface CgpaPlannerPersistedState {
  version: 1;
  semesters: PlannedSemester[];
  prior: PriorAcademicRecord;
  targetCgpa: number;
  upcomingCredits: number;
}

export const DEFAULT_CGPA_PLANNER_STATE: CgpaPlannerPersistedState = {
  version: 1,
  semesters: INITIAL_SAMPLE_SEMESTERS,
  prior: {
    enabled: false,
    completedCredits: 32,
    currentCgpa: 8.2,
  },
  targetCgpa: 8.5,
  upcomingCredits: 16,
};

let cachedCgpaRaw: string | null | undefined = undefined;
let cachedCgpaValue: CgpaPlannerPersistedState = DEFAULT_CGPA_PLANNER_STATE;

function isValidCgpaPlannerState(
  raw: unknown
): raw is CgpaPlannerPersistedState {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<CgpaPlannerPersistedState>;
  if (!Array.isArray(candidate.semesters) || candidate.semesters.length === 0) {
    return false;
  }
  if (!candidate.prior || typeof candidate.prior !== "object") return false;
  if (
    typeof candidate.targetCgpa !== "number" ||
    !Number.isFinite(candidate.targetCgpa)
  ) {
    return false;
  }
  if (
    typeof candidate.upcomingCredits !== "number" ||
    !Number.isFinite(candidate.upcomingCredits)
  ) {
    return false;
  }
  return true;
}

export function normalizeCgpaPlannerState(
  state: CgpaPlannerPersistedState
): CgpaPlannerPersistedState {
  return {
    version: 1,
    semesters: state.semesters.map((sem) => ({
      id: sem.id,
      name: sem.name,
      courses: sem.courses.map((c) => ({
        ...c,
        credits: Math.max(0.5, Math.min(15, Number(c.credits) || 0.5)),
      })),
    })),
    prior: {
      enabled: Boolean(state.prior.enabled),
      completedCredits: Math.max(
        0,
        Math.min(300, Number(state.prior.completedCredits) || 0)
      ),
      currentCgpa: Math.max(
        0,
        Math.min(10, Number(state.prior.currentCgpa) || 0)
      ),
    },
    targetCgpa: Math.max(0, Math.min(10, Number(state.targetCgpa) || 0)),
    upcomingCredits: Math.max(
      1,
      Math.min(200, Math.round(Number(state.upcomingCredits) || 1))
    ),
  };
}

export function subscribeCgpaPlannerState(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key == null || e.key === studyStorage.key(CGPA_PLANNER_STORAGE_KEY)) {
      cachedCgpaRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedCgpaRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(CGPA_PLANNER_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CGPA_PLANNER_EVENT, handleCustom);
  };
}

export function readCgpaPlannerState(): CgpaPlannerPersistedState {
  if (typeof window === "undefined") return DEFAULT_CGPA_PLANNER_STATE;
  try {
    const raw = studyStorage.getItem(CGPA_PLANNER_STORAGE_KEY);
    if (raw === cachedCgpaRaw) return cachedCgpaValue;
    cachedCgpaRaw = raw;
    if (!raw) {
      cachedCgpaValue = DEFAULT_CGPA_PLANNER_STATE;
      return cachedCgpaValue;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidCgpaPlannerState(parsed)) {
      cachedCgpaValue = DEFAULT_CGPA_PLANNER_STATE;
      return cachedCgpaValue;
    }
    cachedCgpaValue = normalizeCgpaPlannerState(parsed);
    return cachedCgpaValue;
  } catch {
    cachedCgpaRaw = undefined;
    cachedCgpaValue = DEFAULT_CGPA_PLANNER_STATE;
    return cachedCgpaValue;
  }
}

export function writeCgpaPlannerState(next: CgpaPlannerPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = normalizeCgpaPlannerState(next);
    const serialized = JSON.stringify(normalized);
    studyStorage.setItem(CGPA_PLANNER_STORAGE_KEY, serialized);
    cachedCgpaRaw = serialized;
    cachedCgpaValue = normalized;
    window.dispatchEvent(new Event(CGPA_PLANNER_EVENT));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}
