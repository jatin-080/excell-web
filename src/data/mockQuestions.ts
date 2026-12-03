import type { MockQuestion } from "@/types/quiz";

export type {
  ExamType,
  Level,
  MockQuestion,
  OptionId,
  Subject,
} from "@/types/quiz";

/**
 * Original 30-question engineering bank for excell-web.
 *
 * Used for database seeding and Offline / Missing Env Vars / Guest fallback mode.
 * When signed in online, client questions come from `public.quiz_question_catalog`
 * and grading is executed server-side via `public.submit_quiz_attempt`.
 *
 * A–D correspond to options[0]–options[3]. NAT options are always [].
 * MCQ: exactly one answer ("A" | "B" | "C" | "D");
 * MSQ: exact set of distinct "A".."D" strings (order-independent);
 * NAT: numeric equality (number).
 * Scoring: 1 or 2 marks; MCQ penalty = 25% of marks;
 * MSQ/NAT no negative marks. Unanswered = 0, no partial credit.
 * Keep published IDs immutable; use a new ID for a revised question.
 */
export const mockQuestions: MockQuestion[] = [
  // ── Basic Circuits (10) ──────────────────────────────────────────────
  {
    id: "bc-001",
    subject: "Basic Circuits",
    topic: "Series and parallel resistors",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "An ideal 12 V DC source drives a 4 Ω resistor in series with a parallel combination of 6 Ω and 3 Ω resistors. What is the power dissipated in the 3 Ω resistor?",
    hint: "First reduce 6 Ω || 3 Ω to find total current, then use the parallel node voltage in P = V²/R.",
    options: ["4 W", "8/3 W", "16/3 W", "12 W"],
    correctAnswer: "C",
    explanation:
      "The parallel resistance is (6 × 3)/(6 + 3) = 2 Ω. The total current is 12/(4 + 2) = 2 A, so the voltage across the parallel branch is 4 V. The 3 Ω resistor dissipates 4²/3 = 16/3 W.",
    marks: 1,
    negativeMarks: 0.25,
  },
  {
    id: "bc-002",
    subject: "Basic Circuits",
    topic: "Nodal analysis",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "A node v is connected through a 2 kΩ resistor to a fixed +10 V node, through a 4 kΩ resistor to a fixed +4 V node, and through another 4 kΩ resistor to ground. No other branch touches v. Find v in volts.",
    options: [],
    correctAnswer: 6,
    explanation:
      "KCL gives (v − 10)/2 + (v − 4)/4 + v/4 = 0 when resistances are in kΩ. Multiplying by 4 yields 4v − 24 = 0, so v = 6 V.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "bc-003",
    subject: "Basic Circuits",
    topic: "Thévenin and Norton equivalents",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "An ideal +18 V source is connected through a 3 kΩ resistor to output terminal a. A 6 kΩ resistor connects a to ground b. The external load is removed. Select all true statements about the circuit seen from a–b.",
    options: [
      "The equivalent resistance is 9 kΩ.",
      "The open-circuit voltage V_ab is 12 V.",
      "The short-circuit current from a to b is 6 mA.",
      "The equivalent Norton current-source arrow points from b to a.",
    ],
    correctAnswer: ["B", "C", "D"],
    explanation:
      "V_Th = 18 × 6/(3 + 6) = 12 V. Shorting a to b bypasses 6 kΩ, giving 18/3 kΩ = 6 mA through the short from a to b. With the source shorted, R_Th = 3 kΩ || 6 kΩ = 2 kΩ. The Norton current source points into a to produce positive open-circuit V_ab.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "bc-004",
    subject: "Basic Circuits",
    topic: "RC transient response",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "A capacitor initially at +2 V is connected at t = 0 to an ideal +10 V DC source through a 20 kΩ resistor. Its capacitance is 0.1 µF and its other plate is grounded. Find the capacitor voltage in volts at t = (2 ln 2) ms.",
    imageUrl: "/diagrams/rc-lowpass-filter.svg",
    imageAlt:
      "Schematic of a +10 V DC source feeding a 20 kΩ resistor and grounded 0.1 µF capacitor through an ideal switch closing at t = 0",
    options: [],
    correctAnswer: 6,
    explanation:
      "RC = 20,000 × 0.1 × 10⁻⁶ = 0.002 s = 2 ms. The voltage is 10 + (2 − 10)e^(−t/RC). At t = 2 ln(2) ms, the exponential is 1/2, giving 10 − 4 = 6 V.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "bc-005",
    subject: "Basic Circuits",
    topic: "RL natural response",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "After a source is disconnected, an ideal 40 mH inductor discharges through a 20 Ω resistor in a closed loop. The inductor current at t = 0 is 8 mA. At what time does it first reach 2 mA?",
    options: ["(ln 2) ms", "(2 ln 4) ms", "4 ms", "(2 ln 2) ms"],
    correctAnswer: "B",
    explanation:
      "The time constant is L/R = 0.04/20 = 2 ms. With i(t) = 8e^(−t/2 ms) mA, setting i = 2 gives e^(−t/2 ms) = 1/4. Thus t = (2 ln 4) ms. Option D is only 2 ln 2 ms.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "bc-006",
    subject: "Basic Circuits",
    topic: "AC impedance and power",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "A sinusoidal source of 10 V RMS drives a series circuit with R = 3 Ω and inductive reactance X_L = 4 Ω at the source frequency. Select all correct statements for sinusoidal steady state.",
    options: [
      "The RMS current is 2 A.",
      "The reactive power is +16 var (inductive).",
      "The power factor is 0.6 lagging.",
      "The average real power is 20 W.",
    ],
    correctAnswer: ["A", "B", "C"],
    explanation:
      "|Z| = √(3² + 4²) = 5 Ω, so I_rms = 2 A. P = I²R = 12 W, Q = I²X_L = +16 var and S = 20 VA. The power factor is P/S = 0.6; the current lags due to positive inductive reactance.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "bc-007",
    subject: "Basic Circuits",
    topic: "Superposition",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "A linear DC resistive network contains independent ideal voltage and current sources and a linear dependent source. Which rules are valid when applying superposition?",
    options: [
      "An inactive independent ideal voltage source is replaced by a short circuit.",
      "An inactive independent ideal current source is replaced by an open circuit.",
      "All dependent sources must also be suppressed.",
      "The power dissipated in one resistor can always be found by adding its powers with each independent source acting alone.",
    ],
    correctAnswer: ["A", "B"],
    explanation:
      "Suppress an independent voltage source by setting its voltage to zero (short), and an independent current source by setting its current to zero (open). Dependent sources remain active. Linearity permits algebraic addition of voltage/current responses; power itself is not generally superposed.",
    marks: 1,
    negativeMarks: 0,
  },
  {
    id: "bc-008",
    subject: "Basic Circuits",
    topic: "Maximum power transfer",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "A linear DC network has a Thévenin equivalent of 12 V in series with 4 Ω. A variable positive resistor is connected as the load. Find the maximum load power in watts.",
    options: [],
    correctAnswer: 9,
    explanation:
      "For load R, P = 12²R/(4 + R)². Its maximum occurs at R = R_Th = 4 Ω. The load current is 12/(4 + 4) = 1.5 A, so P_max = 1.5² × 4 = 9 W.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "bc-009",
    subject: "Basic Circuits",
    topic: "Ideal operational amplifiers",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "An ideal op-amp operates with negative feedback and ±12 V supply rails. Its non-inverting input is held at +1 V. A 2 kΩ resistor connects a +0.5 V source to the inverting input; a 6 kΩ feedback resistor connects the output to the inverting input. Find the output voltage.",
    imageUrl: "/diagrams/inverting-opamp.svg",
    imageAlt:
      "Inverting-summing op-amp circuit powered from ±12 V rails with +1 V on the non-inverting terminal, +0.5 V through 2 kΩ to the inverting node, and 6 kΩ feedback resistor",
    options: ["+2.5 V", "+1.5 V", "−1.5 V", "+3.5 V"],
    correctAnswer: "A",
    explanation:
      "The virtual short gives V− = V+ = 1 V, and no current enters the input. KCL: (1 − 0.5)/2 + (1 − V_o)/6 = 0 (kΩ). Hence 1 − V_o = −1.5, giving V_o = 2.5 V, which lies within the supply rails.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "bc-010",
    subject: "Basic Circuits",
    topic: "Capacitor energy and charge sharing",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "A 10 µF ideal capacitor is initially charged to 6 V and then isolated from its charger. It is connected in parallel, with matching polarity, to an initially uncharged 20 µF capacitor through a small positive resistance. After steady state is reached, how much energy in µJ has been dissipated in the connecting resistance?",
    options: [],
    correctAnswer: 120,
    explanation:
      "Initial charge is 10 × 6 = 60 µC, so final voltage is 60/(10 + 20) = 2 V. Initial energy = ½ × 10 × 6² = 180 µJ. Final energy = ½ × 30 × 2² = 60 µJ. The difference, 120 µJ, is dissipated in the resistance.",
    marks: 2,
    negativeMarks: 0,
  },

  // ── Digital Logic & Systems (10) ────────────────────────────────────
  {
    id: "dls-001",
    subject: "Digital Logic & Systems",
    topic: "Number systems",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "Convert the unsigned binary number (110101.101)₂ to decimal. Enter its exact decimal value.",
    hint: "Sum powers of 2 for the integer bits (2⁵..2⁰) and negative powers of 2 (0.5, 0.25, 0.125) after the binary point.",
    options: [],
    correctAnswer: 53.625,
    explanation:
      "The integer part is 32 + 16 + 4 + 1 = 53. The fractional part is 2⁻¹ + 2⁻³ = 0.5 + 0.125 = 0.625. The total is 53.625.",
    marks: 1,
    negativeMarks: 0,
  },
  {
    id: "dls-002",
    subject: "Digital Logic & Systems",
    topic: "Boolean minimization",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "For a three-variable function F(A,B,C) = Σm(0,2,5,7), with A as the most significant bit in the minterm index, which simplified expression is equivalent to F?",
    options: ["A XOR C", "A XNOR C", "B XNOR C", "A OR C"],
    correctAnswer: "B",
    explanation:
      "The included minterms are 000, 010, 101 and 111. In each, A and C are equal; B takes both values. Thus F = A′C′ + AC = A XNOR C.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "dls-003",
    subject: "Digital Logic & Systems",
    topic: "Two’s-complement arithmetic",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "A 4-bit two’s-complement adder adds the bit patterns 0111 and 0010, retaining only the low 4 bits. Select all correct statements.",
    options: [
      "The 4-bit result is 1001.",
      "The result pattern represents −7 as a signed value.",
      "The carry out of the most significant bit is 1.",
      "Signed overflow has occurred.",
    ],
    correctAnswer: ["A", "B", "D"],
    explanation:
      "7 + 2 = 9, whose low four bits are 1001. In signed 4-bit two’s complement, 1001 = 9 − 16 = −7. The unsigned sum is below 16, so carry out is 0. Adding two positive values produced a negative pattern, indicating signed overflow.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "dls-004",
    subject: "Digital Logic & Systems",
    topic: "Multiplexer implementation",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "A 2:1 multiplexer has select input A and data inputs D0 and D1. Its output is D0 for A = 0 and D1 for A = 1. Which connections implement F = A XOR B?",
    options: [
      "D0 = B′, D1 = B",
      "D0 = 0, D1 = B",
      "D0 = B, D1 = B′",
      "D0 = B, D1 = B",
    ],
    correctAnswer: "C",
    explanation:
      "For A = 0, A XOR B = B. For A = 1, A XOR B = B′. Therefore D0 = B and D1 = B′.",
    marks: 1,
    negativeMarks: 0.25,
  },
  {
    id: "dls-005",
    subject: "Digital Logic & Systems",
    topic: "Synchronous timing",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "A synchronous register-to-register path has maximum clock-to-Q delay 1.5 ns, maximum combinational delay 5 ns, destination setup time 1 ns and an additional 0.5 ns timing margin for worst-case clock uncertainty. Assuming zero nominal skew and no other limiting paths, find the maximum clock frequency in MHz.",
    options: [],
    correctAnswer: 125,
    explanation:
      "The minimum period is 1.5 + 5 + 1 + 0.5 = 8 ns. The corresponding frequency is 1/(8 × 10⁻⁹) Hz = 125 MHz. This checks setup timing; hold-time requirements are independent.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "dls-006",
    subject: "Digital Logic & Systems",
    topic: "Binary counters",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "A modulo-13 synchronous counter must represent 13 distinct states in ordinary binary encoding. What is the minimum number of flip-flops needed to store its state?",
    options: ["3", "4", "5", "13"],
    correctAnswer: "B",
    explanation:
      "With n flip-flops there are at most 2ⁿ states. Since 2³ = 8 < 13 ≤ 16 = 2⁴, the minimum is 4 flip-flops.",
    marks: 1,
    negativeMarks: 0.25,
  },
  {
    id: "dls-007",
    subject: "Digital Logic & Systems",
    topic: "Static hazards",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "The sum-of-products circuit F = AB + A′C is implemented with separate AND gates and an OR gate, with an inverter generating A′. Assume unequal nonzero gate delays. When B = C = 1 and only A changes, select all correct statements.",
    options: [
      "A static-0 hazard is the relevant possible hazard.",
      "The ideal Boolean output remains 1.",
      "The circuit may briefly output 0 during the transition.",
      "Adding the redundant product BC removes the static-1 hazard for this single-input transition.",
    ],
    correctAnswer: ["B", "C", "D"],
    explanation:
      "For B = C = 1, F = A + A′ = 1. Unequal path delays may cause both product terms to be temporarily 0, producing a static-1 hazard. The consensus term BC = 1 bridges that transition without changing the Boolean function.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "dls-008",
    subject: "Digital Logic & Systems",
    topic: "Shift registers",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "A 4-bit right-shifting register initially contains Q3Q2Q1Q0 = 1011. At each rising edge, the incoming serial bit enters Q3, and all existing bits move one position toward Q0. The next two serial bits are 0 followed by 1. What is the register content after the second edge?",
    options: ["0010", "1101", "0101", "1010"],
    correctAnswer: "D",
    explanation:
      "The first edge inserts 0 at the left and discards the original Q0: 1011 → 0101. The next edge inserts 1: 0101 → 1010.",
    marks: 1,
    negativeMarks: 0.25,
  },
  {
    id: "dls-009",
    subject: "Digital Logic & Systems",
    topic: "Gray code",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "Consider the standard 4-bit reflected binary Gray code defined by G = B XOR (B >> 1), where B is an unsigned 4-bit binary number. Select all correct statements.",
    options: [
      "Binary 0111 maps to Gray 0100.",
      "Binary 1000 maps to Gray 1100.",
      "The Gray codes of decimal 7 and 8 differ in two bits.",
      "The inverse conversion is obtained simply by applying G XOR (G >> 1) once for any 4-bit input.",
    ],
    correctAnswer: ["A", "B"],
    explanation:
      "0111 XOR 0011 = 0100, and 1000 XOR 0100 = 1100. These two Gray words differ only in the most significant bit. Inverting the relation gives b3 = g3 and b_i = b_(i+1) XOR g_i, i.e. prefix XOR from the MSB. Applying G XOR (G >> 1) only once is insufficient: for G = 1100 it yields 1010 instead of 1000.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "dls-010",
    subject: "Digital Logic & Systems",
    topic: "Ripple-carry adders",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "An 8-bit ripple-carry adder uses identical full adders. After any stage’s carry-in becomes valid, its carry-out settles in 2 ns and its sum bit settles in 3 ns. Operand bits are stable before the initial carry-in changes at t = 0. Under the worst-case carry-propagation pattern, after how many ns is the most significant sum bit guaranteed stable?",
    options: [],
    correctAnswer: 17,
    explanation:
      "The carry-in to bit 7 passes through bits 0–6, requiring 7 × 2 = 14 ns. The bit-7 sum then requires 3 ns, giving a worst-case bound of 17 ns. The final carry-out would require 16 ns.",
    marks: 2,
    negativeMarks: 0,
  },

  // ── Engineering Math (5) ────────────────────────────────────────────
  {
    id: "em-001",
    subject: "Engineering Math",
    topic: "Eigenvalues and matrix properties",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "Let M be the real 2 × 2 matrix [[3, 1], [1, 3]]. Select all correct statements.",
    options: [
      "Its eigenvalues are 4 and 2.",
      "The vector [1, −1]ᵀ is an eigenvector with eigenvalue 2.",
      "M is positive definite.",
      "Its determinant is 6.",
    ],
    correctAnswer: ["A", "B", "C"],
    explanation:
      "det(M − λI) = (3 − λ)² − 1, giving λ = 4, 2. det(M) = 9 − 1 = 8. Multiplying [1, −1]ᵀ gives [2, −2]ᵀ. The matrix is real symmetric and both eigenvalues are positive, so it is positive definite.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "em-002",
    subject: "Engineering Math",
    topic: "Definite integration",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "Evaluate the definite integral of x/(1 + x²)² with respect to x from x = 0 to x = 1.",
    options: [],
    correctAnswer: 0.25,
    explanation:
      "Set u = 1 + x², du = 2x dx. The integral becomes ½∫₁² u⁻² du = ½[−1/u]₁² = ½(1 − 1/2) = 1/4.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "em-003",
    subject: "Engineering Math",
    topic: "Conditional probability",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "An electronics line obtains 40% of its components from supplier A and 60% from supplier B. The respective defect rates are 3% and 2%. Given that a randomly selected component is defective, what is the probability that it came from A?",
    options: ["0.03", "0.4", "0.6", "0.5"],
    correctAnswer: "D",
    explanation:
      "P(A and defect) = 0.4 × 0.03 = 0.012. P(B and defect) = 0.6 × 0.02 = 0.012. Bayes’ rule gives P(A | defect) = 0.012/(0.012 + 0.012) = 0.5.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "em-004",
    subject: "Engineering Math",
    topic: "Rank and consistency",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      "Consider the real linear system x + y + z = 2, 2x + 2y + 2z = 4, and x − y + z = 0. Select all true statements.",
    options: [
      "The coefficient matrix has rank 2.",
      "The augmented matrix has rank 3.",
      "There are infinitely many solutions parameterized by one free variable.",
      "Every solution satisfies y = 1 and x + z = 1.",
    ],
    correctAnswer: ["A", "C", "D"],
    explanation:
      "The second equation is exactly twice the first. The first and third are independent, so rank(A) = rank([A|b]) = 2. Subtracting the third equation from the first gives 2y = 2, hence y = 1 and x + z = 1. With three unknowns and rank 2, one variable is free.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "em-005",
    subject: "Engineering Math",
    topic: "Laplace transforms",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "For t ≥ 0, what is the unilateral Laplace transform of t²e^(−3t), for complex s with Re(s) > −3?",
    options: ["1/(s + 3)²", "2/(s − 3)³", "2/(s + 3)³", "6/(s + 3)⁴"],
    correctAnswer: "C",
    explanation:
      "L{t²} = 2!/s³ = 2/s³. The exponential shift rule L{e^(−3t)f(t)} = F(s + 3) gives 2/(s + 3)³ with Re(s) > −3.",
    marks: 2,
    negativeMarks: 0.5,
  },

  // ── C Programming (5) ───────────────────────────────────────────────
  // Assume ISO C17; snippets are in a function unless otherwise stated.
  {
    id: "cp-001",
    subject: "C Programming",
    topic: "Integer arithmetic",
    level: "Foundation",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "Under ISO C17, what is the value of `r` after executing the following statement?\n\n```c\nint r = (-17 / 5) * 10 + (-17 % 5);\n```",
    hint: "ISO C17 truncates signed division toward zero and ensures (a/b)*b + a%b == a.",
    options: ["−42", "−32", "−28", "−38"],
    correctAnswer: "B",
    explanation:
      "Signed integer division truncates toward zero, so −17 / 5 = −3. The remainder satisfies a = (a/b)b + a%b, yielding −17 % 5 = −2. Therefore r = (−3) × 10 − 2 = −32.",
    marks: 1,
    negativeMarks: 0.25,
  },
  {
    id: "cp-002",
    subject: "C Programming",
    topic: "Arrays and pointers",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "Under ISO C17, what is the final value of `r`?\n\n```c\nint a[] = {3, 7, 11, 15, 19};\nint *p = a + 1;\nint r = *(p + 2) - p[-1];\n```",
    options: [],
    correctAnswer: 12,
    explanation:
      "p points to a[1]. Thus *(p + 2) is a[3] = 15, and p[-1] is *(p − 1) = a[0] = 3. Both accesses are within the array. The difference is 12.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "cp-003",
    subject: "C Programming",
    topic: "Bitwise operations",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "MCQ",
    prompt:
      "Under ISO C17, what is the decimal value of `y`?\n\n```c\nunsigned int x = 0x35u;\nunsigned int y = ((x << 1) & 0x7Fu) ^ 0x0Fu;\n```",
    options: ["101", "117", "106", "120"],
    correctAnswer: "A",
    explanation:
      "0x35 = 53. Shifting left once produces 0x6A = 106. AND with 0x7F leaves 0x6A unchanged. XOR with 0x0F gives 0x65 = 101. These values and shift counts are valid even for a 16-bit unsigned int.",
    marks: 2,
    negativeMarks: 0.5,
  },
  {
    id: "cp-004",
    subject: "C Programming",
    topic: "Recursion",
    level: "Intermediate",
    examType: "Engineering Mock",
    type: "NAT",
    prompt:
      "Under ISO C17, evaluate `f(5)` for the function below.\n\n```c\nint f(int n) {\n    if (n <= 1) return n;\n    return f(n - 1) + 2 * f(n - 2);\n}\n```",
    options: [],
    correctAnswer: 11,
    explanation:
      "The recurrence gives f(0) = 0, f(1) = 1, f(2) = 1, f(3) = 3, f(4) = 5 and f(5) = 5 + 2 × 3 = 11. All operations fit within the guaranteed range of int.",
    marks: 2,
    negativeMarks: 0,
  },
  {
    id: "cp-005",
    subject: "C Programming",
    topic: "Defined and undefined behavior",
    level: "Advanced",
    examType: "Engineering Mock",
    type: "MSQ",
    prompt:
      'Assume ISO C17 and declarations int a[3] = {1, 2, 3}; int i = 1; char s[] = "abc";. Each option is evaluated independently from that initial state. Which expressions have fully defined behavior?',
    options: ["*(a + 2)", "a[3]", "sizeof s", "i++ + ++i"],
    correctAnswer: ["A", "C"],
    explanation:
      "A reads a[2], yielding 3. B dereferences the one-past-the-end pointer, which is undefined. C is sizeof the four-element char array (including the terminating null), yielding 4 because sizeof(char) is 1. D modifies i twice without sequencing between those modifications, causing undefined behavior.",
    marks: 2,
    negativeMarks: 0,
  },
];

export const MOCK_QUESTIONS = mockQuestions;

export default mockQuestions;
