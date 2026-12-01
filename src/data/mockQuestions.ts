import type { QuizQuestion } from "@/types/quiz";

/**
 * Starter mock question bank: 10 easy, original, brand-neutral engineering questions
 * spanning Basic Circuits, Digital Logic, Engineering Math, and C Programming.
 *
 * Designed to exercise MCQ, MSQ, and NAT CBT question types cleanly.
 */
export const MOCK_QUESTIONS: QuizQuestion[] = [
  {
    id: "q-bc-01",
    subject: "Basic Circuits",
    topic: "Ohm's Law & Series-Parallel Equivalence",
    level: "Foundation",
    examType: "Quiz 1",
    type: "MCQ",
    prompt:
      "Two resistors of 6 Ω and 3 Ω are connected in parallel, and this combination is connected in series with a 4 Ω resistor across a 12 V DC source. What is the total current drawn from the source?",
    options: [
      { id: "A", text: "1.5 A" },
      { id: "B", text: "2.0 A" },
      { id: "C", text: "3.0 A" },
      { id: "D", text: "4.0 A" },
    ],
    correctAnswer: "B",
    explanation:
      "First find the parallel resistance: R_p = (6 × 3) / (6 + 3) = 18 / 9 = 2 Ω. Adding the 4 Ω series resistor gives R_total = 2 + 4 = 6 Ω. By Ohm's Law, I = V / R_total = 12 V / 6 Ω = 2.0 A.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "q-bc-02",
    subject: "Basic Circuits",
    topic: "Kirchhoff's Current Law (KCL)",
    level: "Foundation",
    examType: "Quiz 2",
    type: "NAT",
    prompt:
      "At a single junction node in a DC circuit, two currents of 3.5 A and 1.5 A enter the node, while a single third branch carries current I_out out of the node. Enter the magnitude of I_out (in Amperes).",
    options: [],
    correctAnswer: {
      value: 5,
      tolerance: 0.01,
      unit: "A",
    },
    explanation:
      "By Kirchhoff's Current Law (KCL), the algebraic sum of currents entering a node equals the sum of currents leaving it: I_out = 3.5 A + 1.5 A = 5.0 A.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "q-bc-03",
    subject: "Basic Circuits",
    topic: "DC Steady-State Circuit Elements",
    level: "Foundation",
    examType: "End Term",
    type: "MSQ",
    prompt:
      "Which of the following statements are ALWAYS true for an ideal linear DC circuit in steady state (constant DC excitation after all transients have decayed)?",
    options: [
      { id: "A", text: "An ideal capacitor behaves as an open circuit." },
      { id: "B", text: "An ideal inductor behaves as a short circuit." },
      {
        id: "C",
        text: "An ideal voltage source has infinite internal resistance.",
      },
      {
        id: "D",
        text: "Average real power dissipated by an ideal capacitor in DC steady state is zero.",
      },
    ],
    correctAnswer: ["A", "B", "D"],
    explanation:
      "In DC steady state, dV/dt = 0 and dI/dt = 0. Thus i_C = C(dV/dt) = 0 (open circuit, zero power) and v_L = L(dI/dt) = 0 (short circuit). Statement C is false because an ideal voltage source has zero internal resistance (an ideal current source has infinite internal resistance).",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "q-dl-01",
    subject: "Digital Logic",
    topic: "Number Systems & Two's Complement",
    level: "Foundation",
    examType: "Quiz 1",
    type: "MCQ",
    prompt:
      "What is the 8-bit signed two's complement binary representation of the decimal integer -18?",
    options: [
      { id: "A", text: "10010010" },
      { id: "B", text: "11101101" },
      { id: "C", text: "11101110" },
      { id: "D", text: "11110010" },
    ],
    correctAnswer: "C",
    explanation:
      "Write +18 in 8-bit binary: 00010010 (16 + 2). Flip all bits to get the 1's complement: 11101101. Add 1 to obtain the 2's complement: 11101110. Check: -128 + 64 + 32 + 8 + 4 + 2 = -18.",
    marks: 1,
    negativeMarks: 0.33,
  },
  {
    id: "q-dl-02",
    subject: "Digital Logic",
    topic: "Boolean Functions & Truth Tables",
    level: "Foundation",
    examType: "Quiz 2",
    type: "NAT",
    prompt:
      "How many distinct 2-input single-output Boolean functions (truth tables over two binary variables A and B) exist in total?",
    options: [],
    correctAnswer: {
      value: 16,
      tolerance: 0,
    },
    explanation:
      "A 2-variable truth table has 2^2 = 4 input combinations (00, 01, 10, 11). Each row can output either 0 or 1 independently, yielding 2^4 = 16 distinct Boolean functions.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "q-dl-03",
    subject: "Digital Logic",
    topic: "Universal Logic Gates",
    level: "Foundation",
    examType: "End Term",
    type: "MSQ",
    prompt:
      "Which of the following 2-input logic gates are functionally complete (universal), meaning any Boolean expression can be implemented using only copies of that gate?",
    options: [
      { id: "A", text: "2-input NAND gate" },
      { id: "B", text: "2-input NOR gate" },
      { id: "C", text: "2-input XOR gate" },
      { id: "D", text: "2-input AND gate" },
    ],
    correctAnswer: ["A", "B"],
    explanation:
      "Both NAND and NOR gates are universal: tying inputs together produces NOT, and combining with De Morgan's laws yields AND and OR. AND cannot invert signals, and XOR alone cannot realize non-linear gates such as AND.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "q-em-01",
    subject: "Engineering Math",
    topic: "Linear Algebra & Eigenvalues",
    level: "Foundation",
    examType: "Quiz 1",
    type: "MCQ",
    prompt:
      "Consider the 2×2 upper-triangular matrix A = [[4, 1], [0, 3]]. What are the eigenvalues of A?",
    options: [
      { id: "A", text: "1 and 12" },
      { id: "B", text: "3 and 4" },
      { id: "C", text: "0 and 7" },
      { id: "D", text: "-3 and 4" },
    ],
    correctAnswer: "B",
    explanation:
      "The characteristic equation is det(A - λI) = (4 - λ)(3 - λ) - 0 = 0, giving eigenvalues λ = 4 and λ = 3. For any triangular matrix, the eigenvalues are simply its main diagonal entries.",
    marks: 1,
    negativeMarks: 0.33,
  },
  {
    id: "q-em-02",
    subject: "Engineering Math",
    topic: "Calculus & Standard Limits",
    level: "Foundation",
    examType: "Quiz 2",
    type: "NAT",
    prompt:
      "Evaluate the limit: lim (x → 0) [ sin(4x) / (2x) ]. Enter the exact numerical value.",
    options: [],
    correctAnswer: {
      value: 2,
      tolerance: 0.01,
    },
    explanation:
      "Rewrite sin(4x) / (2x) as 2 · [sin(4x) / (4x)]. Since lim (u → 0) [sin(u) / u] = 1 with u = 4x, the limit equals 2 × 1 = 2.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "q-cp-01",
    subject: "C Programming",
    topic: "Arithmetic & Modulo Operators",
    level: "Foundation",
    examType: "Quiz 1",
    type: "MCQ",
    prompt:
      'Consider the C code snippet: `int a = 7, b = 2; printf("%d", a / b + a % b);` What integer value does it print?',
    options: [
      { id: "A", text: "3" },
      { id: "B", text: "4" },
      { id: "C", text: "5" },
      { id: "D", text: "7" },
    ],
    correctAnswer: "B",
    explanation:
      "Both `a` and `b` are `int`, so `a / b` performs truncating integer division: 7 / 2 = 3. The modulo operator `a % b` returns the remainder: 7 % 2 = 1. Adding them gives 3 + 1 = 4.",
    marks: 1,
    negativeMarks: 0.33,
  },
  {
    id: "q-cp-02",
    subject: "C Programming",
    topic: "Pointers & Array Indexing",
    level: "Foundation",
    examType: "End Term",
    type: "MSQ",
    prompt:
      "Given `int arr[4] = {10, 20, 30, 40};` and `int *p = arr;` in standard C, which of the following expressions evaluate to 30?",
    options: [
      { id: "A", text: "*(p + 2)" },
      { id: "B", text: "p[2]" },
      { id: "C", text: "*p + 2" },
      { id: "D", text: "*(arr + 3)" },
    ],
    correctAnswer: ["A", "B"],
    explanation:
      "Pointer arithmetic scales by sizeof(int), so `*(p + 2)` and `p[2]` both access `arr[2]`, which is 30. Meanwhile `*p + 2` adds 2 to the dereferenced first element (10 + 2 = 12), and `*(arr + 3)` accesses `arr[3]` (40).",
    marks: 2,
    negativeMarks: 0,
  },
];
