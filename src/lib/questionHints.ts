import type { PyqSampleQuestion } from "@/data/subjects";
import type { QuizQuestion } from "@/types/quiz";

const TOPIC_HINT_NUDGES: Record<string, string> = {
  "series and parallel resistors":
    "Combine parallel branches first, find the shared branch voltage, and apply resistive power dissipation.",
  "nodal analysis":
    "Write KCL at the unknown node as the algebraic sum of outgoing branch currents equal to zero.",
  "thévenin and norton equivalents":
    "Determine open-circuit terminal voltage for V_Th, deactivate independent sources for R_Th, and keep dependent sources active.",
  "thevenin equivalent":
    "Disconnect the load branch first to find the open-circuit port voltage, then zero independent sources to evaluate input resistance.",
  "rc transient response":
    "Identify initial capacitor voltage at t = 0+ (continuous across switching), final steady state as t → ∞, and equivalent time constant τ.",
  "rc step response":
    "Evaluate initial voltage v_C(0+), steady-state voltage v_C(∞), and the charging path resistance seen by the capacitor.",
  "rl natural response":
    "Continuity forces inductor current i_L(0+) = i_L(0−); find the Thévenin resistance across the inductor terminals.",
  "ac impedance and power":
    "Convert series/parallel reactance elements into complex impedance Z = R + jX before computing current phasor magnitude.",
  superposition:
    "Activate one independent source at a time (short ideal voltage sources, open ideal current sources) while leaving dependent sources active.",
  "maximum power transfer":
    "Match the load resistance to the Thévenin source resistance looking back from the load port.",
  "ideal operational amplifiers":
    "With negative feedback in the linear region, enforce equal terminal voltages (virtual short) and zero op-amp input current.",
  "capacitor energy and charge sharing":
    "Total charge across isolated top plates is conserved when capacitors are switched in parallel; mechanical/resistive losses explain energy drop.",
  "bridge midpoint voltages":
    "An ideal voltmeter draws zero current, so treat each bridge leg as an independent voltage divider.",
  "charge sharing and energy loss":
    "Equate initial and final total charge to obtain the common final voltage, then compare stored electrostatic energies.",
  "average power in a resistor":
    "Average power depends on the mean-square current over one full period.",
  "number systems":
    "Weight integer bits by positive powers of the radix and fractional bits by negative powers of the radix.",
  "boolean minimization":
    "List binary minterms or form a Karnaugh map to check which adjacent terms cancel a literal or match XOR/XNOR.",
  "two’s-complement arithmetic":
    "In n-bit two's complement, the MSB carries negative weight −2^(n−1); check whether adding two same-sign operands flips the sign bit.",
  "two's-complement overflow":
    "Verify whether the true signed sum stays inside [−2^(n−1), 2^(n−1) − 1].",
  "multiplexer implementation":
    "Evaluate the target function at each select-line assignment to find what input (0, 1, D, or D') connects to each MUX data pin.",
  "synchronous timing":
    "Sum the launch flip-flop clock-to-Q delay, longest combinational path, and capture flip-flop setup requirement.",
  "static timing through logic gates":
    "Propagate the worst-case (maximum) arrival time forward stage by stage from primary inputs to the output.",
  "binary counters":
    "Count how many distinct states M the modulus requires and choose the smallest n with 2^n ≥ M.",
  "static hazards":
    "Hold non-switching inputs fixed and check if complementary literals X and X' can briefly produce a 0-glitch during gate skew.",
  "shift registers":
    "On each active clock edge, every bit advances one position simultaneously while the serial input feeds the first stage.",
  "feedback shift register":
    "Compute the next-state vector strictly from the current state bits before updating for the next clock tick.",
  "gray code":
    "Adjacent binary values convert via XOR with a 1-bit right-shifted copy so only one bit changes per step.",
  "ripple-carry adders":
    "Identify the longest carry propagation chain from bit 0 carry-in through intermediate stages to the final sum/carry.",
  "eigenvalues and matrix properties":
    "Compute trace and determinant first to cross-check eigenvalue sums and products before checking definiteness.",
  "matrix recurrences":
    "Inspect decoupled linear combinations (such as sum and difference of state entries) or matrix eigenvalues.",
  "definite integration":
    "Check symmetry on [-a, a] or test an inner u-substitution matching the numerator derivative.",
  "conditional probability":
    "Condition on mutually exclusive hypotheses and normalize using the law of total probability.",
  "joint probability on a triangle":
    "Normalize the uniform joint density over the geometric area first, then integrate over the valid region bounds.",
  "rank and consistency":
    "Row-reduce [A | b] and compare rank(A) against rank([A | b]) and the number of unknowns.",
  "laplace transforms":
    "Start with basic polynomial/exponential transform pairs and apply frequency shifting or time differentiation.",
  "integer arithmetic":
    "In ISO C17, signed division truncates toward zero and the remainder matches the dividend sign.",
  "arrays and pointers":
    "Convert bracket indexing p[k] to pointer arithmetic *(p + k) relative to the array element type.",
  "in-place array updates":
    "Trace loop iterations sequentially because each write to v[i] affects subsequent reads of v[i − 1].",
  "pointers to rows of a c array":
    "Check pointer stride size: incrementing int (*p)[C] advances by C integers per step.",
  "bitwise operations":
    "Apply shift precedence before bitwise AND (&), XOR (^), and OR (|) while tracking integer width.",
  recursion:
    "Evaluate the small base cases first and expand the recurrence bottom-up to avoid arithmetic slips.",
  "defined and undefined behavior":
    "Check array bounds (dereferencing one-past-the-end is UB), sizeof on arrays (includes '\\0'), and unsequenced side effects.",
};

const TOPIC_FORMULA_CUES: Record<string, string> = {
  "series and parallel resistors":
    "$$R_p = \\frac{R_1 R_2}{R_1 + R_2}, \\qquad P = \\frac{V^2}{R} = I^2 R$$",
  "nodal analysis":
    "$$\\sum_{k} \\frac{V_{\\text{node}} - V_k}{R_k} + I_{\\text{out}} = 0$$",
  "thévenin and norton equivalents":
    "$$V_{\\text{Th}} = V_{\\text{oc}}, \\qquad R_{\\text{Th}} = \\frac{V_{\\text{oc}}}{I_{\\text{sc}}}, \\qquad I_N = \\frac{V_{\\text{Th}}}{R_{\\text{Th}}}$$",
  "thevenin equivalent":
    "$$V_{\\text{Th}} = V_{\\text{oc}}, \\qquad R_{\\text{Th}} = R_{\\text{in}}(\\text{sources off})$$",
  "rc transient response":
    "$$v_C(t) = v_C(\\infty) + \\left[v_C(0^+) - v_C(\\infty)\\right] e^{-t/\\tau}, \\qquad \\tau = R_{\\text{Th}} C$$",
  "rc step response":
    "$$v_C(t) = V_{\\infty} + (V_0 - V_{\\infty})e^{-t/\\tau}, \\qquad \\tau = R_{\\text{eq}}C$$",
  "rl natural response":
    "$$i_L(t) = i_L(\\infty) + \\left[i_L(0^+) - i_L(\\infty)\\right] e^{-t/\\tau}, \\qquad \\tau = \\frac{L}{R_{\\text{Th}}}$$",
  "ac impedance and power":
    "$$|Z| = \\sqrt{R^2 + X^2}, \\qquad P = I_{\\text{rms}}^2 R, \\qquad \\text{pf} = \\cos\\theta = \\frac{R}{|Z|}$$",
  superposition:
    "$$y_{\\text{total}} = \\sum_{k=1}^{m} y_k \\quad (\\text{voltage source} \\to \\text{short},\\; \\text{current source} \\to \\text{open})$$",
  "maximum power transfer":
    "$$R_L = R_{\\text{Th}}, \\qquad P_{\\max} = \\frac{V_{\\text{Th}}^2}{4 R_{\\text{Th}}}$$",
  "ideal operational amplifiers":
    "$$V_+ = V_-, \\quad I_+ = I_- = 0 \\implies A_{v,\\text{inv}} = -\\frac{R_f}{R_1}, \\quad A_{v,\\text{non-inv}} = 1 + \\frac{R_f}{R_1}$$",
  "capacitor energy and charge sharing":
    "$$Q_{\\text{total}} = \\sum C_i V_i = C_{\\text{eq}} V_f, \\qquad E = \\frac{1}{2} C V^2$$",
  "bridge midpoint voltages":
    "$$V_{\\text{mid}} = V_S \\frac{R_{\\text{lower}}}{R_{\\text{upper}} + R_{\\text{lower}}}, \\qquad V_{AB} = V_A - V_B$$",
  "charge sharing and energy loss":
    "$$V_f = \\frac{C_1 V_1 + C_2 V_2}{C_1 + C_2}, \\qquad \\Delta E = E_i - E_f = \\frac{1}{2}\\frac{C_1 C_2}{C_1 + C_2}(V_1 - V_2)^2$$",
  "average power in a resistor":
    "$$P_{\\text{avg}} = \\frac{1}{T}\\int_0^T i^2(t) R\\,dt = I_{\\text{rms}}^2 R$$",
  "number systems":
    "$$(d_k \\dots d_0 . d_{-1} \\dots)_r = \\sum_i d_i \\cdot r^i$$",
  "boolean minimization":
    "$$X + X'Y = X + Y, \\qquad XY + X'Z + YZ = XY + X'Z$$",
  "two’s-complement arithmetic":
    "$$\\text{Value} = -b_{n-1} 2^{n-1} + \\sum_{i=0}^{n-2} b_i 2^i, \\qquad V = c_{n-1} \\oplus c_n$$",
  "two's-complement overflow":
    "$$\\text{Signed range} = [-2^{n-1},\\; 2^{n-1} - 1], \\qquad V = A_{n-1}B_{n-1}\\overline{S}_{n-1} + \\overline{A}_{n-1}\\overline{B}_{n-1}S_{n-1}$$",
  "multiplexer implementation":
    "$$Y = \\sum_{k=0}^{2^s - 1} m_k(\\text{select}) \\cdot D_k$$",
  "synchronous timing":
    "$$T_{\\text{clk}} \\ge t_{c\\text{-}q} + t_{\\text{comb,max}} + t_{\\text{setup}} - t_{\\text{skew}}, \\qquad f_{\\max} = \\frac{1}{T_{\\text{clk,min}}}$$",
  "static timing through logic gates":
    "$$t_{\\text{arr,out}} = \\max_i(t_{\\text{arr},i}) + t_{\\text{pd,gate}}$$",
  "binary counters":
    "$$N_{\\text{states}} \\le 2^n \\implies n = \\lceil \\log_2(\\text{Modulus}) \\rceil$$",
  "static hazards":
    "$$F = AB + A'C \\xrightarrow{\\text{add consensus}} AB + A'C + BC$$",
  "shift registers":
    "$$Q_k^+ = Q_{k+1} \\;(\\text{right shift}), \\qquad Q_{n-1}^+ = D_{\\text{in}}$$",
  "feedback shift register":
    "$$Q^+ = f_{\\text{next}}(Q_{n-1}, \\dots, Q_0)$$",
  "gray code":
    "$$G = B \\oplus (B \\gg 1), \\qquad B_k = B_{k+1} \\oplus G_k$$",
  "ripple-carry adders":
    "$$t_{\\text{RCA}} = (n - 1)\\,t_{\\text{carry}} + \\max(t_{\\text{carry}},\\, t_{\\text{sum}})$$",
  "eigenvalues and matrix properties":
    "$$\\det(M - \\lambda I) = 0, \\qquad \\operatorname{tr}(M) = \\sum \\lambda_i, \\qquad \\det(M) = \\prod \\lambda_i$$",
  "matrix recurrences":
    "$$\\mathbf{x}_{k+1} = A\\mathbf{x}_k \\implies \\mathbf{x}_k = A^k \\mathbf{x}_0$$",
  "definite integration":
    "$$\\int_a^b f(g(x))g'(x)\\,dx = \\int_{g(a)}^{g(b)} f(u)\\,du$$",
  "conditional probability":
    "$$P(A \\mid D) = \\frac{P(D \\mid A)P(A)}{\\sum_i P(D \\mid H_i)P(H_i)}$$",
  "joint probability on a triangle":
    "$$\\iint_R f_{X,Y}(x,y)\\,dx\\,dy = 1, \\qquad E[X] = \\iint_R x f_{X,Y}(x,y)\\,dx\\,dy$$",
  "rank and consistency":
    "$$\\text{Consistent} \\iff \\operatorname{rank}(A) = \\operatorname{rank}([A \\mid b]), \\qquad \\text{nullity} = n - \\operatorname{rank}(A)$$",
  "laplace transforms":
    "$$\\mathcal{L}\\{e^{-at}t^n\\} = \\frac{n!}{(s+a)^{n+1}}, \\qquad \\mathcal{L}\\{f'(t)\\} = sF(s) - f(0^-)$$",
  "integer arithmetic":
    "$$\\text{C17: } (a / b) \\cdot b + (a \\% b) = a \\quad (\\text{truncation toward zero})$$",
  "arrays and pointers":
    "$$p[k] \\equiv *(p + k), \\qquad \\text{byte offset} = k \\times \\texttt{sizeof}(*p)$$",
  "in-place array updates":
    "$$v[i]_{\\text{new}} = f\\big(v[i]_{\\text{old}},\\; v[i-1]_{\\text{new}}\\big)$$",
  "pointers to rows of a c array":
    "$$(\\texttt{int (*p)[C]}): \\; p[r][c] \\equiv *(*(p + r) + c)$$",
  "bitwise operations":
    "$$\\text{Mask } k\\text{-th bit: } (x \\& (1 \\ll k)), \\quad \\text{Toggle: } x \\oplus (1 \\ll k)$$",
  recursion:
    "$$f(n) = g(f(n-1), f(n-2), \\dots) \\quad \\text{from base cases } f(0), f(1)$$",
  "defined and undefined behavior":
    "$$\\texttt{sizeof}(\\text{char } s[]) = \\text{len} + 1 \\;(\\text{includes } \\backslash 0)$$",
};

const SUBJECT_DEFAULT_FORMULAS: Record<string, string> = {
  "Basic Circuits":
    "$$\\sum I_{\\text{node}} = 0, \\qquad \\sum V_{\\text{loop}} = 0, \\qquad V = I R$$",
  "Digital Logic & Systems":
    "$$F = \\sum m(\\text{minterms}), \\qquad T_{\\text{clk}} \\ge t_{c\\text{-}q} + t_{\\text{comb}} + t_{\\text{setup}}$$",
  "Engineering Math":
    "$$\\det(A - \\lambda I) = 0, \\qquad P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$$",
  "C Programming":
    "$$p[k] \\equiv *(p + k), \\qquad (a/b)b + (a\\%b) = a$$",
};

function extractFirstLatexFormula(sourceText: string | undefined): string | null {
  if (!sourceText) return null;
  const displayMatch = sourceText.match(/\$\$([\s\S]{3,180}?)\$\$/);
  if (displayMatch?.[1]) {
    return `$$${displayMatch[1].trim()}$$`;
  }
  const inlineMatches = Array.from(
    sourceText.matchAll(/\$([^$\n]{3,110}?)\$/g)
  );
  for (const m of inlineMatches) {
    const candidate = m[1]?.trim();
    if (candidate && /[=<>±+−/*^_\\]/.test(candidate)) {
      return `$$${candidate}$$`;
    }
  }
  return null;
}

/**
 * Returns a concise 1-line conceptual hint (Step 1) without leaking
 * the final answer or option key.
 */
export function getQuestionHint(question: QuizQuestion): string {
  const explicitHint = question.hint?.trim();
  if (explicitHint) {
    return explicitHint;
  }

  const normalizedTopic = question.topic.trim().toLowerCase();
  const mapped = TOPIC_HINT_NUDGES[normalizedTopic];
  if (mapped) {
    return mapped;
  }

  const typeCues: Record<QuizQuestion["type"], string> = {
    MCQ: "Eliminate options that violate units, sign conventions, or limiting boundary behavior.",
    MSQ: "Evaluate each statement independently against the governing equations—multiple options may hold.",
    NAT: "Check your unit scaling (kΩ, mA, µF, ns) and sign convention carefully before entering the numeric value.",
  };

  return `Focus on ${question.topic} (${question.subject}): ${typeCues[question.type]}`;
}

/**
 * Returns the key governing formula (Step 2) for Practice Mode & Review,
 * gracefully auto-deriving from topic mapping or question explanation.
 */
export function getQuestionFormulaCue(question: QuizQuestion): string {
  const normalizedTopic = question.topic.trim().toLowerCase();
  const mapped = TOPIC_FORMULA_CUES[normalizedTopic];
  if (mapped) {
    return mapped;
  }

  const extracted = extractFirstLatexFormula(question.explanation);
  if (extracted) {
    return extracted;
  }

  return (
    SUBJECT_DEFAULT_FORMULAS[question.subject] ??
    "Apply the governing conservation law and boundary conditions for this topic."
  );
}

/**
 * Returns Step 1 (Hint) and Step 2 (Key Formula) cues for PYQ Reader items.
 */
export function getPyqProgressiveCues(
  q: PyqSampleQuestion,
  subjectName: string
): { hint: string; formula: string } {
  const normalizedTopic = q.topic.trim().toLowerCase();
  const rawHint = q.approachHint?.trim();

  const hint =
    rawHint && rawHint.length > 0
      ? rawHint
      : TOPIC_HINT_NUDGES[normalizedTopic] ??
        `Identify the governing model in ${q.topic} (${subjectName}) and check boundary conditions before solving.`;

  let formula = TOPIC_FORMULA_CUES[normalizedTopic];
  if (!formula) {
    for (const step of q.solutionSteps) {
      const extracted = extractFirstLatexFormula(step);
      if (extracted) {
        formula = extracted;
        break;
      }
    }
  }
  if (!formula) {
    formula =
      extractFirstLatexFormula(q.approachHint) ??
      `Focus on ${q.topic} governing equations and dimensional consistency.`;
  }

  return { hint, formula };
}
