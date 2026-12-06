import { studyStorage } from "@/lib/studyStorage";
/**
 * Grading configuration and calculation engine for EXCELL.
 * Pure, brand-neutral implementation of course evaluation formulas,
 * eligibility checks, absolute grade scale, and bonus mark rules.
 */

export type CourseLevel = "Foundation" | "Intermediate" | "Advanced";

export type ScoreInputKey =
  | "gaa"
  | "gaa1"
  | "gaa2"
  | "qz1"
  | "qz2"
  | "f"
  | "oppe1"
  | "oppe2"
  | "oppe"
  | "grpa"
  | "nppe"
  | "bpta"
  | "vmt"
  | "le"
  | "lv"
  | "d"
  | "gp"
  | "tla"
  | "ol"
  | "il"
  | "we"
  | "id"
  | "experiment"
  | "report"
  | "attendance"
  | "labAndViva";

export interface ScoreFieldMeta {
  key: ScoreInputKey;
  label: string;
  shortLabel: string;
  description: string;
  min: number;
  max: number;
}

export const SCORE_FIELD_META: Record<ScoreInputKey, ScoreFieldMeta> = {
  gaa: {
    key: "gaa",
    label: "Weekly Graded Assignments (GAA)",
    shortLabel: "GAA",
    description: "Average score in the first 10 weekly graded assignments (0–100).",
    min: 0,
    max: 100,
  },
  gaa1: {
    key: "gaa1",
    label: "Objective Assignments (GAA1)",
    shortLabel: "GAA1",
    description: "Average score of objective assignments in the first 10 weeks (0–100).",
    min: 0,
    max: 100,
  },
  gaa2: {
    key: "gaa2",
    label: "Programming Assignments (GAA2)",
    shortLabel: "GAA2",
    description: "Average of weekly programming assignment scores in the first 10 weeks (0–100).",
    min: 0,
    max: 100,
  },
  qz1: {
    key: "qz1",
    label: "Quiz 1 (Qz1)",
    shortLabel: "Qz1",
    description: "Score in proctored Quiz 1 (0 if not attempted).",
    min: 0,
    max: 100,
  },
  qz2: {
    key: "qz2",
    label: "Quiz 2 (Qz2)",
    shortLabel: "Qz2",
    description: "Score in proctored Quiz 2 (0 if not attempted).",
    min: 0,
    max: 100,
  },
  f: {
    key: "f",
    label: "End Term Exam (F)",
    shortLabel: "End Term",
    description: "Score in the final end-term examination (0–100).",
    min: 0,
    max: 100,
  },
  oppe1: {
    key: "oppe1",
    label: "Programming Exam 1 (OPPE 1)",
    shortLabel: "OPPE 1",
    description: "Score in Online Proctored Programming Exam 1 (0–100).",
    min: 0,
    max: 100,
  },
  oppe2: {
    key: "oppe2",
    label: "Programming Exam 2 (OPPE 2)",
    shortLabel: "OPPE 2",
    description: "Score in Online Proctored Programming Exam 2 (0–100).",
    min: 0,
    max: 100,
  },
  oppe: {
    key: "oppe",
    label: "Programming Exam (OPPE)",
    shortLabel: "OPPE",
    description: "Score in the online remote proctored programming exam (0–100).",
    min: 0,
    max: 100,
  },
  grpa: {
    key: "grpa",
    label: "Graded Programming Assignments (GrPA)",
    shortLabel: "GrPA",
    description: "Average / best-4 score in graded programming assignments (0–100).",
    min: 0,
    max: 100,
  },
  nppe: {
    key: "nppe",
    label: "Practice Programming Exam (NPPE)",
    shortLabel: "NPPE",
    description: "Average of NPPE assignments (0–100).",
    min: 0,
    max: 100,
  },
  bpta: {
    key: "bpta",
    label: "Biweekly Programming Tests (BPTA)",
    shortLabel: "BPTA",
    description: "Average of all 4 biweekly programming test scores (0–100).",
    min: 0,
    max: 100,
  },
  vmt: {
    key: "vmt",
    label: "Virtual Machine Tasks (VMT)",
    shortLabel: "VMT",
    description: "Average of all 10 virtual machine task assignments (0–100).",
    min: 0,
    max: 100,
  },
  le: {
    key: "le",
    label: "Lab Experiments (LE)",
    shortLabel: "LE",
    description: "Average score across all 8 lab experiments (0–100).",
    min: 0,
    max: 100,
  },
  lv: {
    key: "lv",
    label: "Lab Viva (LV)",
    shortLabel: "LV",
    description: "Score in Lab Viva assessment (0–100).",
    min: 0,
    max: 100,
  },
  d: {
    key: "d",
    label: "Design Assignment (D)",
    shortLabel: "Design",
    description: "Score in simulation / design assignment (0–100).",
    min: 0,
    max: 100,
  },
  gp: {
    key: "gp",
    label: "Group Project (GP)",
    shortLabel: "Project",
    description: "Combined score across Milestone I (50) and Milestone II (50), out of 100.",
    min: 0,
    max: 100,
  },
  tla: {
    key: "tla",
    label: "Timed Lab Assignments (TLA)",
    shortLabel: "TLA",
    description: "Average of all 6 timed lab assignment scores (0–100).",
    min: 0,
    max: 100,
  },
  ol: {
    key: "ol",
    label: "Online Lab (OL)",
    shortLabel: "OL",
    description: "Average of all 5 online lab scores (0–100).",
    min: 0,
    max: 100,
  },
  il: {
    key: "il",
    label: "In-Person Lab (IL)",
    shortLabel: "IL",
    description: "In-person lab task and demonstration score (0–100).",
    min: 0,
    max: 100,
  },
  we: {
    key: "we",
    label: "Weekly Experiments (WE)",
    shortLabel: "WE",
    description: "Average score in online weekly lab experiments (0–100).",
    min: 0,
    max: 100,
  },
  id: {
    key: "id",
    label: "In-Person Demonstration (ID)",
    shortLabel: "ID",
    description: "Score in the in-person lab demonstration (0–100).",
    min: 0,
    max: 100,
  },
  experiment: {
    key: "experiment",
    label: "Lab Experiment",
    shortLabel: "Experiment",
    description: "Score in practical lab experiments (0–100).",
    min: 0,
    max: 100,
  },
  report: {
    key: "report",
    label: "Lab Report",
    shortLabel: "Report",
    description: "Score in lab report submission (0–100).",
    min: 0,
    max: 100,
  },
  attendance: {
    key: "attendance",
    label: "Lab Attendance Score",
    shortLabel: "Attendance",
    description: "In-person lab attendance score (0–100).",
    min: 0,
    max: 100,
  },
  labAndViva: {
    key: "labAndViva",
    label: "Lab Experiment & Viva",
    shortLabel: "Lab & Viva",
    description: "Score in in-person lab experiment and viva (0–100).",
    min: 0,
    max: 100,
  },
};

export type CourseKind = "theory" | "programming" | "lab";

export type FormulaId =
  | "standard_theory"
  | "c_programming"
  | "linux_programming"
  | "embedded_c"
  | "signals_systems"
  | "python_programming"
  | "dsp"
  | "control_engineering"
  | "professional_growth"
  | "estc_lab"
  | "tla_il_lab"
  | "ol_il_lab"
  | "we_id_lab"
  | "embedded_c_lab";

export interface CourseGradingConfig {
  code: string;
  title: string;
  level: CourseLevel;
  credits: string;
  kind: CourseKind;
  formulaId: FormulaId;
  formulaDisplay: string;
  inputs: ScoreInputKey[];
  hasEndTerm: boolean;
  requiresQuizAttendance: boolean;
  requiresOppePass: boolean;
  oppeMode?: "single" | "dual";
  requiresWorkedOutGa: boolean;
  maxBonus: number;
  bonusNote: string;
  eligibilitySummary: string;
}

export const COURSE_GRADING_CONFIGS: CourseGradingConfig[] = [
  // ---------------- Foundation Level ----------------
  {
    code: "HS1101",
    title: "English I",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional course activities (if offered), added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; must attend End Term.",
  },
  {
    code: "MA1101",
    title: "Math for Electronics I",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE1101",
    title: "Electronic Systems Thinking and Circuits",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE1901",
    title: "Electronic Systems Thinking and Circuits Lab",
    level: "Foundation",
    credits: "1",
    kind: "lab",
    formulaId: "estc_lab",
    formulaDisplay: "T = 1(Attendance) × (0.5×Experiment + 0.5×Report)",
    inputs: ["experiment", "report"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Mandatory attendance at the in-person practical lab session.",
  },
  {
    code: "CS1101",
    title: "Introduction to C Programming",
    level: "Foundation",
    credits: "4",
    kind: "programming",
    formulaId: "c_programming",
    formulaDisplay: "T = 0.1×GAA + 0.2×Qz1 + 0.4×F + max(0.15×OPPE1 + 0.15×OPPE2, 0.20×max(OPPE1, OPPE2))",
    inputs: ["gaa", "qz1", "oppe1", "oppe2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: false,
    requiresOppePass: true,
    oppeMode: "dual",
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assessments ≥ 40 for End Term; must attend End Term AND score ≥ 40 in at least one OPPE.",
  },
  {
    code: "CS1901",
    title: "Introduction to C Programming Lab",
    level: "Foundation",
    credits: "1",
    kind: "lab",
    formulaId: "tla_il_lab",
    formulaDisplay: "T = 0.5×TLA + 0.5×IL",
    inputs: ["tla", "il"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Average of best 4 out of 6 Timed Lab Assignments ≥ 40 AND attend the in-person lab.",
  },
  {
    code: "HS1102",
    title: "English II",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; must attend End Term.",
  },
  {
    code: "CS1102",
    title: "Introduction to Linux Programming",
    level: "Foundation",
    credits: "4",
    kind: "programming",
    formulaId: "linux_programming",
    formulaDisplay: "T = 0.1×GAA + 0.05×NPPE + 0.2×Qz1 + 0.25×OPPE + 0.3×F + 0.05×BPTA + 0.05×VMT",
    inputs: ["gaa", "nppe", "qz1", "oppe", "bpta", "vmt", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: false,
    requiresOppePass: true,
    oppeMode: "single",
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assessments ≥ 40; first 3 BPT avg ≥ 40 for OPPE; attend End Term AND OPPE ≥ 40.",
  },
  {
    code: "CS1902",
    title: "Introduction to the Linux Shell Lab",
    level: "Foundation",
    credits: "1",
    kind: "lab",
    formulaId: "ol_il_lab",
    formulaDisplay: "T = 0.5×OL + 0.5×IL",
    inputs: ["ol", "il"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Average of all 5 online lab scores ≥ 40 AND attend the in-person lab.",
  },
  {
    code: "EE1102",
    title: "Digital Systems",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE1103",
    title: "Electrical and Electronic Circuits",
    level: "Foundation",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "2 marks for PA submission + up to 3 marks for tutorial submissions (4/8/12 tutorials ≥ 60% → 1/2/3 marks), added on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE1902",
    title: "Electronics Lab",
    level: "Foundation",
    credits: "3",
    kind: "lab",
    formulaId: "we_id_lab",
    formulaDisplay: "T = 0.4×WE + 0.6×ID",
    inputs: ["we", "id"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Best 6 of 8 online labs ≥ 40, minimum 40% in WE, and mandatory in-person lab demonstration.",
  },
  {
    code: "CS2101",
    title: "Embedded C Programming",
    level: "Foundation",
    credits: "4",
    kind: "programming",
    formulaId: "embedded_c",
    formulaDisplay: "T = 0.1×GAA + 0.1×GrPA + max(0.5×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.2×Qz2)",
    inputs: ["gaa", "grpa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 6 weekly assignments ≥ 40 AND at least 1 quiz attended; must attend End Term.",
  },
  {
    code: "CS2901",
    title: "Embedded C Lab",
    level: "Foundation",
    credits: "1",
    kind: "lab",
    formulaId: "embedded_c_lab",
    formulaDisplay: "T = 0.2×Attendance + 0.8×LabAndViva",
    inputs: ["attendance", "labAndViva"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "In-person lab only; attending the in-person lab is mandatory.",
  },

  // ---------------- Intermediate (Diploma) Level ----------------
  {
    code: "MA2101",
    title: "Math for Electronics II",
    level: "Intermediate",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE2101",
    title: "Signals and Systems",
    level: "Intermediate",
    credits: "4+1",
    kind: "theory",
    formulaId: "signals_systems",
    formulaDisplay: "T = 0.1×GAA + max(0.5×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.2×Qz2) + 0.1×GrPA",
    inputs: ["gaa", "grpa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "CS1002",
    title: "Python Programming",
    level: "Intermediate",
    credits: "4",
    kind: "programming",
    formulaId: "python_programming",
    formulaDisplay: "T = 0.1×GAA1 + 0.1×GAA2 + 0.1×Qz1 + 0.4×F + 0.25×max(PE1, PE2) + 0.15×min(PE1, PE2)",
    inputs: ["gaa1", "gaa2", "qz1", "oppe1", "oppe2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: false,
    requiresOppePass: true,
    oppeMode: "dual",
    requiresWorkedOutGa: false,
    maxBonus: 5,
    bonusNote: "Completing the OPPE System Compatibility Test (SCT) is mandatory to receive bonus marks.",
    eligibilitySummary: "Best 5 of first 7 weekly assessments ≥ 40; must attend End Term AND score ≥ 40 in at least one OPPE.",
  },
  {
    code: "EE2102",
    title: "Analog Electronic Systems",
    level: "Intermediate",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE2901",
    title: "Analog Electronics Lab",
    level: "Intermediate",
    credits: "3",
    kind: "lab",
    formulaId: "we_id_lab",
    formulaDisplay: "T = 0.4×WE + 0.6×ID",
    inputs: ["we", "id"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Best 4 of 6 online labs ≥ 40, minimum 40% in WE, and mandatory in-person lab demonstration.",
  },
  {
    code: "EE3101",
    title: "Digital Signal Processing",
    level: "Intermediate",
    credits: "4+1",
    kind: "theory",
    formulaId: "dsp",
    formulaDisplay: "T = 0.1×GAA + 0.1×LE + 0.05×LV + max(0.55×F + 0.1×max(Qz1, Qz2), 0.45×F + 0.15×Qz1 + 0.15×Qz2)",
    inputs: ["gaa", "le", "lv", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE3103",
    title: "Sensors and Application",
    level: "Intermediate",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE3901",
    title: "Sensors Laboratory",
    level: "Intermediate",
    credits: "3",
    kind: "lab",
    formulaId: "we_id_lab",
    formulaDisplay: "T = 0.4×WE + 0.6×ID",
    inputs: ["we", "id"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Best 6 of 8 online labs ≥ 40, minimum 40% in WE, and mandatory in-person lab demonstration.",
  },
  {
    code: "EE2103",
    title: "Digital System Design",
    level: "Intermediate",
    credits: "4",
    kind: "theory",
    formulaId: "embedded_c",
    formulaDisplay: "T = 0.1×GAA + 0.1×GrPA + max(0.5×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.2×Qz2)",
    inputs: ["gaa", "grpa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE2902",
    title: "Digital System Design Laboratory",
    level: "Intermediate",
    credits: "1",
    kind: "lab",
    formulaId: "we_id_lab",
    formulaDisplay: "T = 0.4×WE + 0.6×ID",
    inputs: ["we", "id"],
    hasEndTerm: false,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: false,
    maxBonus: 0,
    bonusNote: "No bonus marks applicable for this lab course.",
    eligibilitySummary: "Minimum 40% in WE (4 experiments) and mandatory in-person lab demonstration.",
  },
  {
    code: "EE3102",
    title: "Control Engineering",
    level: "Intermediate",
    credits: "4",
    kind: "theory",
    formulaId: "control_engineering",
    formulaDisplay: "T = 0.1×GAA + 0.45×F + 0.2×Qz1 + 0.2×Qz2 + 0.05×D",
    inputs: ["gaa", "qz1", "qz2", "d", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },

  // ---------------- Advanced Level ----------------
  {
    code: "EE4104",
    title: "Computer Organization",
    level: "Advanced",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE3104",
    title: "Electromagnetic Fields and Transmission Lines",
    level: "Advanced",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "EE4102",
    title: "VLSI & CMOS Circuit Design",
    level: "Advanced",
    credits: "4",
    kind: "theory",
    formulaId: "standard_theory",
    formulaDisplay: "T = 0.1×GAA + max(0.6×F + 0.2×max(Qz1, Qz2), 0.4×F + 0.2×Qz1 + 0.3×Qz2)",
    inputs: ["gaa", "qz1", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: true,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Up to 2 marks for mock tests (avg ≥ 40) + up to 3 marks for additional activities, added only on passing.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40 AND at least 1 quiz attended; handwritten GA upload mandatory.",
  },
  {
    code: "GN3001",
    title: "Strategies for Professional Growth",
    level: "Advanced",
    credits: "4",
    kind: "theory",
    formulaId: "professional_growth",
    formulaDisplay: "T = 0.15×GAA + 0.25×GP + 0.25×Qz2 + 0.35×F",
    inputs: ["gaa", "gp", "qz2", "f"],
    hasEndTerm: true,
    requiresQuizAttendance: false,
    requiresOppePass: false,
    requiresWorkedOutGa: true,
    maxBonus: 5,
    bonusNote: "Bonus marks for additional activities may be awarded at instructor discretion, provided the student passes.",
    eligibilitySummary: "Best 5 of first 7 weekly assignments ≥ 40; Quiz 2 + Group Project + End Term.",
  },
];

export interface GradeBand {
  letter: string;
  minScore: number;
  points: number;
  status: "Pass" | "Fail";
  rangeLabel: string;
}

export const GRADE_SCALE: GradeBand[] = [
  { letter: "S", minScore: 90, points: 10, status: "Pass", rangeLabel: "T ≥ 90" },
  { letter: "A", minScore: 80, points: 9, status: "Pass", rangeLabel: "80 ≤ T < 90" },
  { letter: "B", minScore: 70, points: 8, status: "Pass", rangeLabel: "70 ≤ T < 80" },
  { letter: "C", minScore: 60, points: 7, status: "Pass", rangeLabel: "60 ≤ T < 70" },
  { letter: "D", minScore: 50, points: 6, status: "Pass", rangeLabel: "50 ≤ T < 60" },
  { letter: "E", minScore: 40, points: 4, status: "Pass", rangeLabel: "40 ≤ T < 50" },
  { letter: "U", minScore: 0, points: 0, status: "Fail", rangeLabel: "T < 40" },
];

export type ScoreMap = Record<ScoreInputKey, number>;

export const DEFAULT_SCORES: ScoreMap = {
  gaa: 80,
  gaa1: 80,
  gaa2: 80,
  qz1: 70,
  qz2: 75,
  f: 70,
  oppe1: 70,
  oppe2: 75,
  oppe: 75,
  grpa: 80,
  nppe: 80,
  bpta: 80,
  vmt: 80,
  le: 80,
  lv: 80,
  d: 80,
  gp: 80,
  tla: 80,
  ol: 80,
  il: 80,
  we: 80,
  id: 80,
  experiment: 80,
  report: 80,
  attendance: 100,
  labAndViva: 80,
};

export interface EligibilityState {
  weeklyEligible: boolean;
  attendedQuiz: boolean;
  attendedEndTerm: boolean;
  attendedLab: boolean;
}

export interface GradeCalculationResult {
  rawScore: number;
  bonusApplied: number;
  finalScore: number;
  letterGrade: string;
  gradePoints: number;
  status: "Pass" | "Fail" | "Incomplete";
  statusNote: string;
  branchNote?: string;
}

function clampScore(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function computeRawScore(
  formulaId: FormulaId,
  scores: ScoreMap,
  attendedLab = true
): { rawScore: number; branchNote?: string } {
  const s = (key: ScoreInputKey) => clampScore(scores[key]);

  switch (formulaId) {
    case "standard_theory": {
      const opt1 = 0.6 * s("f") + 0.2 * Math.max(s("qz1"), s("qz2"));
      const opt2 = 0.4 * s("f") + 0.2 * s("qz1") + 0.3 * s("qz2");
      const best = Math.max(opt1, opt2);
      return {
        rawScore: 0.1 * s("gaa") + best,
        branchNote:
          opt1 >= opt2
            ? `Higher branch used: 0.6F + 0.2×max(Qz1, Qz2) = ${opt1.toFixed(2)}`
            : `Higher branch used: 0.4F + 0.2Qz1 + 0.3Qz2 = ${opt2.toFixed(2)}`,
      };
    }
    case "c_programming": {
      const op1 = 0.15 * s("oppe1") + 0.15 * s("oppe2");
      const op2 = 0.2 * Math.max(s("oppe1"), s("oppe2"));
      const bestOp = Math.max(op1, op2);
      return {
        rawScore: 0.1 * s("gaa") + 0.2 * s("qz1") + 0.4 * s("f") + bestOp,
        branchNote:
          op1 >= op2
            ? `Higher OPPE branch: 0.15(OPPE1 + OPPE2) = ${op1.toFixed(2)}`
            : `Higher OPPE branch: 0.20×max(OPPE1, OPPE2) = ${op2.toFixed(2)}`,
      };
    }
    case "linux_programming":
      return {
        rawScore:
          0.1 * s("gaa") +
          0.05 * s("nppe") +
          0.2 * s("qz1") +
          0.25 * s("oppe") +
          0.3 * s("f") +
          0.05 * s("bpta") +
          0.05 * s("vmt"),
      };
    case "embedded_c": {
      const opt1 = 0.5 * s("f") + 0.2 * Math.max(s("qz1"), s("qz2"));
      const opt2 = 0.4 * s("f") + 0.2 * s("qz1") + 0.2 * s("qz2");
      const best = Math.max(opt1, opt2);
      return {
        rawScore: 0.1 * s("gaa") + 0.1 * s("grpa") + best,
        branchNote:
          opt1 >= opt2
            ? `Higher branch used: 0.5F + 0.2×max(Qz1, Qz2) = ${opt1.toFixed(2)}`
            : `Higher branch used: 0.4F + 0.2Qz1 + 0.2Qz2 = ${opt2.toFixed(2)}`,
      };
    }
    case "signals_systems": {
      const opt1 = 0.5 * s("f") + 0.2 * Math.max(s("qz1"), s("qz2"));
      const opt2 = 0.4 * s("f") + 0.2 * s("qz1") + 0.2 * s("qz2");
      const best = Math.max(opt1, opt2);
      return {
        rawScore: 0.1 * s("gaa") + best + 0.1 * s("grpa"),
        branchNote:
          opt1 >= opt2
            ? `Higher branch used: 0.5F + 0.2×max(Qz1, Qz2) = ${opt1.toFixed(2)}`
            : `Higher branch used: 0.4F + 0.2Qz1 + 0.2Qz2 = ${opt2.toFixed(2)}`,
      };
    }
    case "python_programming": {
      const pe1 = s("oppe1");
      const pe2 = s("oppe2");
      const raw =
        0.1 * s("gaa1") +
        0.1 * s("gaa2") +
        0.1 * s("qz1") +
        0.4 * s("f") +
        0.25 * Math.max(pe1, pe2) +
        0.15 * Math.min(pe1, pe2);
      return {
        rawScore: Math.min(100, raw),
      };
    }
    case "dsp": {
      const opt1 = 0.55 * s("f") + 0.1 * Math.max(s("qz1"), s("qz2"));
      const opt2 = 0.45 * s("f") + 0.15 * s("qz1") + 0.15 * s("qz2");
      const best = Math.max(opt1, opt2);
      return {
        rawScore: 0.1 * s("gaa") + 0.1 * s("le") + 0.05 * s("lv") + best,
        branchNote:
          opt1 >= opt2
            ? `Higher branch used: 0.55F + 0.1×max(Qz1, Qz2) = ${opt1.toFixed(2)}`
            : `Higher branch used: 0.45F + 0.15Qz1 + 0.15Qz2 = ${opt2.toFixed(2)}`,
      };
    }
    case "control_engineering":
      return {
        rawScore:
          0.1 * s("gaa") +
          0.45 * s("f") +
          0.2 * s("qz1") +
          0.2 * s("qz2") +
          0.05 * s("d"),
      };
    case "professional_growth":
      return {
        rawScore:
          0.15 * s("gaa") +
          0.25 * s("gp") +
          0.25 * s("qz2") +
          0.35 * s("f"),
      };
    case "estc_lab":
      return {
        rawScore: attendedLab ? 0.5 * s("experiment") + 0.5 * s("report") : 0,
      };
    case "tla_il_lab":
      return {
        rawScore: 0.5 * s("tla") + 0.5 * s("il"),
      };
    case "ol_il_lab":
      return {
        rawScore: 0.5 * s("ol") + 0.5 * s("il"),
      };
    case "we_id_lab":
      return {
        rawScore: 0.4 * s("we") + 0.6 * s("id"),
      };
    case "embedded_c_lab":
      return {
        rawScore: 0.2 * s("attendance") + 0.8 * s("labAndViva"),
      };
  }
}

export function getGradeForScore(score: number): GradeBand {
  for (const band of GRADE_SCALE) {
    if (score >= band.minScore) {
      return band;
    }
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1];
}

export function calculateCourseGrade(
  course: CourseGradingConfig,
  scores: ScoreMap,
  bonusMarks: number,
  eligibility: EligibilityState
): GradeCalculationResult {
  const effectiveBonus = clampScore(bonusMarks, 0, course.maxBonus);

  // Check weekly assignment eligibility
  if (!eligibility.weeklyEligible) {
    return {
      rawScore: 0,
      bonusApplied: 0,
      finalScore: 0,
      letterGrade: "WA",
      gradePoints: 0,
      status: "Fail",
      statusNote: "Not eligible for the End Term / final assessment (weekly assignment requirement < 40). Repeat the course.",
    };
  }

  // Check quiz attendance requirement
  if (course.requiresQuizAttendance && !eligibility.attendedQuiz) {
    return {
      rawScore: 0,
      bonusApplied: 0,
      finalScore: 0,
      letterGrade: "WQ",
      gradePoints: 0,
      status: "Fail",
      statusNote: "Not eligible for the End Term exam (0 quizzes attended). Repeat the course.",
    };
  }

  // Check lab attendance for lab courses
  if (course.kind === "lab" && !eligibility.attendedLab) {
    return {
      rawScore: 0,
      bonusApplied: 0,
      finalScore: 0,
      letterGrade: "U",
      gradePoints: 0,
      status: "Fail",
      statusNote: "In-person lab attendance is mandatory to obtain a final lab grade.",
    };
  }

  // Check WE >= 40 for we_id_lab
  if (course.formulaId === "we_id_lab" && clampScore(scores.we) < 40) {
    return {
      rawScore: computeRawScore(course.formulaId, scores, eligibility.attendedLab).rawScore,
      bonusApplied: 0,
      finalScore: computeRawScore(course.formulaId, scores, eligibility.attendedLab).rawScore,
      letterGrade: "U",
      gradePoints: 0,
      status: "Fail",
      statusNote: "Minimum 40% in Weekly Experiments (WE) is required to pass this lab.",
    };
  }

  const { rawScore, branchNote } = computeRawScore(
    course.formulaId,
    scores,
    eligibility.attendedLab
  );

  // Check OPPE pass requirement
  let passedOppe = true;
  if (course.requiresOppePass) {
    if (course.oppeMode === "dual") {
      passedOppe = Math.max(clampScore(scores.oppe1), clampScore(scores.oppe2)) >= 40;
    } else {
      passedOppe = clampScore(scores.oppe) >= 40;
    }
  }

  // End Term absence -> I or I_BOTH
  if (course.hasEndTerm && !eligibility.attendedEndTerm) {
    if (course.requiresOppePass && !passedOppe) {
      return {
        rawScore,
        bonusApplied: 0,
        finalScore: rawScore,
        letterGrade: "I_BOTH",
        gradePoints: 0,
        status: "Incomplete",
        statusNote: "Absent in End Term and OPPE requirement (< 40) not met. Complete both in the next term or repeat the course.",
        branchNote,
      };
    }
    return {
      rawScore,
      bonusApplied: 0,
      finalScore: rawScore,
      letterGrade: "I",
      gradePoints: 0,
      status: "Incomplete",
      statusNote: "Absent in End Term alone. Eligible to take the supplementary End Term exam in the next term.",
      branchNote,
    };
  }

  // Failed OPPE while attending End Term -> I_OP if T >= 40, else U
  if (course.requiresOppePass && !passedOppe) {
    if (rawScore >= 40) {
      return {
        rawScore,
        bonusApplied: 0,
        finalScore: rawScore,
        letterGrade: "I_OP",
        gradePoints: 0,
        status: "Incomplete",
        statusNote: "Total score T ≥ 40, but OPPE score < 40. Complete OPPE alone in the next term or repeat the course.",
        branchNote,
      };
    }
    return {
      rawScore,
      bonusApplied: 0,
      finalScore: rawScore,
      letterGrade: "U",
      gradePoints: 0,
      status: "Fail",
      statusNote: "OPPE < 40 and Total Score T < 40. Repeat the entire course.",
      branchNote,
    };
  }

  // Standard pass/fail check (bonus only applies if student passes T >= 40)
  if (rawScore < 40) {
    return {
      rawScore,
      bonusApplied: 0,
      finalScore: rawScore,
      letterGrade: "U",
      gradePoints: 0,
      status: "Fail",
      statusNote: "Total Course Score T < 40 (bonus marks are only added after passing). Appear for supplementary exam or repeat.",
      branchNote,
    };
  }

  const finalScore = Math.min(100, rawScore + effectiveBonus);
  const bonusApplied = Math.max(0, finalScore - rawScore);
  const band = getGradeForScore(finalScore);

  return {
    rawScore,
    bonusApplied,
    finalScore,
    letterGrade: band.letter,
    gradePoints: band.points,
    status: "Pass",
    statusNote: `Passed with ${band.letter} grade (${band.points} grade points).`,
    branchNote,
  };
}

export interface TargetEndTermRow {
  letter: string;
  minTotal: number;
  requiredF: number | null; // null if unreachable even with F=100
}

/**
 * Computes the minimum integer End Term score (0–100) needed to reach each
 * passing grade band, keeping all other entered scores and bonus fixed.
 */
export function computeTargetEndTermScores(
  course: CourseGradingConfig,
  scores: ScoreMap,
  bonusMarks: number
): TargetEndTermRow[] {
  if (!course.hasEndTerm) return [];

  const passingBands = GRADE_SCALE.filter((b) => b.status === "Pass");
  const effectiveBonus = clampScore(bonusMarks, 0, course.maxBonus);

  return passingBands.map((band) => {
    let requiredF: number | null = null;
    for (let fVal = 0; fVal <= 100; fVal++) {
      const testScores: ScoreMap = { ...scores, f: fVal };
      const { rawScore } = computeRawScore(course.formulaId, testScores, true);
      if (rawScore >= 40) {
        const withBonus = Math.min(100, rawScore + effectiveBonus);
        if (withBonus >= band.minScore) {
          requiredF = fVal;
          break;
        }
      }
    }
    return {
      letter: band.letter,
      minTotal: band.minScore,
      requiredF,
    };
  });
}

// ================= COLLEGE-AGNOSTIC PRESETS & CUSTOM WEIGHTAGE BUILDER =================

export type AssessmentPresetId =
  | "course-templates"
  | "standard-university"
  | "gate-aligned"
  | "custom-builder";

export interface CustomWeightComponent {
  id: string;
  label: string;
  weightPct: number;
  score: number;
}

export interface PresetMetadata {
  id: Exclude<AssessmentPresetId, "course-templates">;
  title: string;
  shortLabel: string;
  subtitle: string;
  formulaSummary: string;
  maxBonus: number;
  defaultComponents: CustomWeightComponent[];
}

export const STANDARD_UNIVERSITY_COMPONENTS: CustomWeightComponent[] = [
  { id: "std-mid", label: "Mid-Sem Exam", weightPct: 30, score: 74 },
  { id: "std-end", label: "End-Sem Exam", weightPct: 50, score: 78 },
  {
    id: "std-internal",
    label: "Internals (Quizzes / Lab / Assignments)",
    weightPct: 20,
    score: 85,
  },
];

export const GATE_ALIGNED_COMPONENTS: CustomWeightComponent[] = [
  {
    id: "gate-ga",
    label: "General Aptitude (GA)",
    weightPct: 15,
    score: 80,
  },
  {
    id: "gate-em",
    label: "Engineering Mathematics",
    weightPct: 13,
    score: 72,
  },
  {
    id: "gate-core",
    label: "Core Technical Subjects (ECE / EEE)",
    weightPct: 72,
    score: 68,
  },
];

export const ASSESSMENT_PRESETS: Record<
  Exclude<AssessmentPresetId, "course-templates">,
  PresetMetadata
> = {
  "standard-university": {
    id: "standard-university",
    title: "Standard University Scheme",
    shortLabel: "Standard (30/50/20)",
    subtitle:
      "Classic engineering semester split: Mid-Sem 30% + End-Sem 50% + Internal Assessments 20%.",
    formulaSummary: "T = 0.30 × Mid-Sem + 0.50 × End-Sem + 0.20 × Internals",
    maxBonus: 5,
    defaultComponents: STANDARD_UNIVERSITY_COMPONENTS,
  },
  "gate-aligned": {
    id: "gate-aligned",
    title: "GATE-Aligned Practice Benchmark",
    shortLabel: "GATE-Aligned",
    subtitle:
      "Scaled 100-mark diagnostic split: General Aptitude 15% + Engineering Math 13% + Core Technical 72%.",
    formulaSummary: "Score = 0.15 × GA + 0.13 × Engg Math + 0.72 × Core Technical",
    maxBonus: 0,
    defaultComponents: GATE_ALIGNED_COMPONENTS,
  },
  "custom-builder": {
    id: "custom-builder",
    title: "Custom Weightage Builder",
    shortLabel: "Custom Builder",
    subtitle:
      "Add, rename, and weight any course components to match your college syllabus (saved locally in this browser).",
    formulaSummary: "T = Σ (weight_i / 100) × score_i",
    maxBonus: 5,
    defaultComponents: STANDARD_UNIVERSITY_COMPONENTS.map((c, idx) => ({
      ...c,
      id: `custom-comp-${idx + 1}`,
    })),
  },
};

export const CUSTOM_WEIGHTAGE_STORAGE_KEY =
  "excell_custom_weightage_builder_v1";
export const CUSTOM_WEIGHTAGE_EVENT = "excell-custom-weightage-change";

const DEFAULT_CUSTOM_COMPONENTS: CustomWeightComponent[] =
  ASSESSMENT_PRESETS["custom-builder"].defaultComponents;

let cachedCustomWeightsRaw: string | null | undefined = undefined;
let cachedCustomWeightsVal: CustomWeightComponent[] = DEFAULT_CUSTOM_COMPONENTS;

function sanitizeComponents(raw: unknown): CustomWeightComponent[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const cleaned: CustomWeightComponent[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<CustomWeightComponent>;
    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : `custom-comp-${i + 1}`;
    const label =
      typeof obj.label === "string" && obj.label.trim()
        ? obj.label.slice(0, 80)
        : `Component ${i + 1}`;
    const weightPct =
      typeof obj.weightPct === "number" && Number.isFinite(obj.weightPct)
        ? Math.max(0, Math.min(100, obj.weightPct))
        : 0;
    const score =
      typeof obj.score === "number" && Number.isFinite(obj.score)
        ? Math.max(0, Math.min(100, obj.score))
        : 0;
    cleaned.push({ id, label, weightPct, score });
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function subscribeCustomWeightComponents(
  callback: () => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === studyStorage.key(CUSTOM_WEIGHTAGE_STORAGE_KEY)) {
      cachedCustomWeightsRaw = undefined;
      callback();
    }
  };
  const handleCustom = () => {
    cachedCustomWeightsRaw = undefined;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(CUSTOM_WEIGHTAGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CUSTOM_WEIGHTAGE_EVENT, handleCustom);
  };
}

export function readCustomWeightComponents(): CustomWeightComponent[] {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_COMPONENTS;
  try {
    const raw = studyStorage.getItem(CUSTOM_WEIGHTAGE_STORAGE_KEY);
    if (raw === cachedCustomWeightsRaw) return cachedCustomWeightsVal;
    cachedCustomWeightsRaw = raw;
    if (!raw) {
      cachedCustomWeightsVal = DEFAULT_CUSTOM_COMPONENTS;
      return cachedCustomWeightsVal;
    }
    const parsed: unknown = JSON.parse(raw);
    const cleaned = sanitizeComponents(parsed);
    if (!cleaned) {
      cachedCustomWeightsVal = DEFAULT_CUSTOM_COMPONENTS;
      return cachedCustomWeightsVal;
    }
    cachedCustomWeightsVal = cleaned;
    return cachedCustomWeightsVal;
  } catch {
    cachedCustomWeightsRaw = undefined;
    cachedCustomWeightsVal = DEFAULT_CUSTOM_COMPONENTS;
    return cachedCustomWeightsVal;
  }
}

export function writeCustomWeightComponents(
  components: CustomWeightComponent[]
): void {
  if (typeof window === "undefined") return;
  try {
    const cleaned = sanitizeComponents(components) ?? DEFAULT_CUSTOM_COMPONENTS;
    const serialized = JSON.stringify(cleaned);
    studyStorage.setItem(CUSTOM_WEIGHTAGE_STORAGE_KEY, serialized);
    cachedCustomWeightsRaw = serialized;
    cachedCustomWeightsVal = cleaned;
    window.dispatchEvent(new Event(CUSTOM_WEIGHTAGE_EVENT));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export interface WeightedBreakdownResult {
  totalWeightPct: number;
  weightWarning: string | null;
  rawScore: number;
  bonusApplied: number;
  finalScore: number;
  letterGrade: string;
  gradePoints: number;
  status: "Pass" | "Fail";
  statusNote: string;
  contributions: Array<{
    id: string;
    label: string;
    weightPct: number;
    score: number;
    weightedContribution: number;
  }>;
}

export function calculateWeightedBreakdown(
  components: CustomWeightComponent[],
  bonusMarks = 0,
  maxBonus = 5
): WeightedBreakdownResult {
  const totalWeightPct = Number(
    components.reduce((acc, c) => acc + Math.max(0, c.weightPct), 0).toFixed(2)
  );
  const weightWarning =
    Math.abs(totalWeightPct - 100) > 0.05
      ? `Component weights sum to ${totalWeightPct}% (target: 100%). Score uses direct Σ(weight% × score).`
      : null;

  const contributions = components.map((c) => {
    const clampedScore = clampScore(c.score, 0, 100);
    const clampedWeight = Math.max(0, Math.min(100, c.weightPct));
    const weightedContribution = Number(
      ((clampedWeight / 100) * clampedScore).toFixed(2)
    );
    return {
      id: c.id,
      label: c.label,
      weightPct: clampedWeight,
      score: clampedScore,
      weightedContribution,
    };
  });

  const rawScore = Number(
    Math.min(
      100,
      contributions.reduce((acc, item) => acc + item.weightedContribution, 0)
    ).toFixed(2)
  );
  const effectiveBonus = clampScore(bonusMarks, 0, maxBonus);
  if (rawScore < 40) {
    return {
      totalWeightPct,
      weightWarning,
      rawScore,
      bonusApplied: 0,
      finalScore: rawScore,
      letterGrade: "U",
      gradePoints: 0,
      status: "Fail",
      statusNote: "Total Score T < 40 (pass threshold is 40/100).",
      contributions,
    };
  }

  const finalScore = Number(Math.min(100, rawScore + effectiveBonus).toFixed(2));
  const bonusApplied = Number(Math.max(0, finalScore - rawScore).toFixed(2));
  const band = getGradeForScore(finalScore);
  return {
    totalWeightPct,
    weightWarning,
    rawScore,
    bonusApplied,
    finalScore,
    letterGrade: band.letter,
    gradePoints: band.points,
    status: "Pass",
    statusNote: `Passed with ${band.letter} grade (${band.points} grade points).`,
    contributions,
  };
}

export interface WeightedTargetProjection {
  completedContribution: number;
  upcomingWeightPct: number;
  simulatedFinalScore: number;
  simulatedLetter: string;
  requiredUpcomingAvg: number | null;
  status: "secured" | "achievable" | "unreachable" | "no_upcoming";
  message: string;
  rows: Array<{
    letter: string;
    minTotal: number;
    requiredAvg: number | null;
    status: "secured" | "achievable" | "unreachable" | "no_upcoming";
  }>;
}

export function computeWeightedTargetProjection(params: {
  components: CustomWeightComponent[];
  upcomingIds: string[];
  targetLetter: string;
  hypotheticalScore: number;
  bonusMarks: number;
  maxBonus: number;
}): WeightedTargetProjection {
  const {
    components,
    upcomingIds,
    targetLetter,
    hypotheticalScore,
    bonusMarks,
    maxBonus,
  } = params;
  const effectiveBonus = clampScore(bonusMarks, 0, maxBonus);
  const completedContribution = components
    .filter((c) => !upcomingIds.includes(c.id))
    .reduce((sum, c) => sum + (c.weightPct / 100) * clampScore(c.score, 0, 100), 0);
  const upcomingWeightPct = components
    .filter((c) => upcomingIds.includes(c.id))
    .reduce((sum, c) => sum + Math.max(0, c.weightPct), 0);

  const clampedHypo = clampScore(hypotheticalScore, 0, 100);
  const simRaw = Math.min(
    100,
    completedContribution + (upcomingWeightPct / 100) * clampedHypo
  );
  const simulatedFinalScore = Number(
    (simRaw >= 40 ? Math.min(100, simRaw + effectiveBonus) : simRaw).toFixed(2)
  );
  const simulatedLetter =
    simRaw < 40 ? "U" : getGradeForScore(simulatedFinalScore).letter;

  const passingBands = GRADE_SCALE.filter((b) => b.status === "Pass");

  const computeForTarget = (minScore: number) => {
    const neededRaw = Math.max(40, minScore - effectiveBonus);
    if (completedContribution >= neededRaw) {
      return { requiredAvg: 0, status: "secured" as const };
    }
    if (upcomingWeightPct <= 0) {
      return { requiredAvg: null, status: "no_upcoming" as const };
    }
    const avgNeeded = ((neededRaw - completedContribution) * 100) / upcomingWeightPct;
    if (avgNeeded > 100) {
      return { requiredAvg: null, status: "unreachable" as const };
    }
    return {
      requiredAvg: Number(Math.max(0, avgNeeded).toFixed(1)),
      status: "achievable" as const,
    };
  };

  const rows = passingBands.map((band) => {
    const calc = computeForTarget(band.minScore);
    return {
      letter: band.letter,
      minTotal: band.minScore,
      requiredAvg: calc.requiredAvg,
      status: calc.status,
    };
  });

  const targetBand =
    passingBands.find((b) => b.letter === targetLetter) ?? passingBands[1];
  const primary = computeForTarget(targetBand.minScore);

  const message =
    primary.status === "secured"
      ? `Target ${targetBand.letter} (${targetBand.minScore}+) is already secured from completed assessments alone.`
      : primary.status === "no_upcoming"
      ? `All components are marked Completed; mark at least one exam as Upcoming to project target ${targetBand.letter}.`
      : primary.status === "unreachable"
      ? `Even 100/100 across upcoming weights (${upcomingWeightPct}%) cannot reach ${targetBand.minScore} with current completed scores.`
      : `Average at least ${primary.requiredAvg}/100 across your remaining ${upcomingWeightPct}% assessment weight to reach ${targetBand.letter}.`;

  return {
    completedContribution: Number(completedContribution.toFixed(2)),
    upcomingWeightPct: Number(upcomingWeightPct.toFixed(2)),
    simulatedFinalScore,
    simulatedLetter,
    requiredUpcomingAvg: primary.requiredAvg,
    status: primary.status,
    message,
    rows,
  };
}
