import type { QuizQuestion } from "@/types/quiz";

const TOPIC_HINT_NUDGES: Record<string, string> = {
  "series and parallel resistors":
    "Combine parallel branches first ($R_p = \\frac{R_1 R_2}{R_1 + R_2}$), find the shared branch voltage, and apply $P = V^2/R$.",
  "nodal analysis":
    "Write KCL at the unknown node as the sum of outgoing branch currents $\\sum \\frac{v - v_k}{R_k} = 0$.",
  "thévenin and norton equivalents":
    "Find $V_{\\text{Th}}$ as the open-circuit port voltage, $I_N$ as the short-circuit current, and $R_{\\text{Th}}$ with independent sources turned off.",
  "rc transient response":
    "Use the first-order step template $v_C(t) = v_C(\\infty) + [v_C(0) - v_C(\\infty)]e^{-t/\\tau}$ with $\\tau = R_{\\text{eq}}C$.",
  "rl natural response":
    "Compute the time constant $\\tau = L/R$ and apply exponential decay $i(t) = i(0)e^{-t/\\tau}$.",
  "ac impedance and power":
    "Use $|Z| = \\sqrt{R^2 + X^2}$ for current magnitude, then evaluate $P = I^2R$, $Q = I^2X$, and $\\text{pf} = R/|Z|$.",
  superposition:
    "Deactivate one independent source at a time (voltage $\\to$ short, current $\\to$ open) while keeping dependent sources active.",
  "maximum power transfer":
    "Maximum power transfers when $R_L = R_{\\text{Th}}$, giving $P_{\\max} = \\frac{V_{\\text{Th}}^2}{4R_{\\text{Th}}}$.",
  "ideal operational amplifiers":
    "With negative feedback in the linear region, enforce the virtual short $V_- = V_+$ and zero input current into the op-amp terminals.",
  "capacitor energy and charge sharing":
    "Total charge $Q = \\sum C_i V_i$ is conserved across parallel plates; compute energy loss from $E_{\\text{initial}} - E_{\\text{final}}$.",
  "bridge midpoint voltages":
    "An ideal voltmeter draws zero current, so evaluate each voltage divider branch independently before subtracting $V_L - V_R$.",
  "charge sharing and energy loss":
    "Equate initial and final total charge $Q_{\\text{total}} = C_{\\text{eq}} V_f$, then compare $\\frac{1}{2}CV^2$ before and after switching.",
  "average power in a resistor":
    "Average power equals $R \\cdot I_{\\text{rms}}^2$; for a linear ramp from $0$ to $I_p$, the mean of $i^2$ over that interval is $I_p^2/3$.",
  "number systems":
    "Weight each bit left of the radix point by $2^k$ ($k \\ge 0$) and each fractional bit right of the point by $2^{-k}$.",
  "boolean minimization":
    "Write out the binary minterms and check whether adjacent minterms cancel a variable or match an XOR/XNOR pattern.",
  "two’s-complement arithmetic":
    "In $n$-bit two's complement, the MSB carries weight $-2^{n-1}$; overflow occurs when two same-sign operands produce the opposite sign.",
  "two's-complement overflow":
    "Check the signed $n$-bit range $[-2^{n-1}, 2^{n-1}-1]$; overflow $V = 1$ whenever the true sum falls outside this interval.",
  "multiplexer implementation":
    "Evaluate the desired output function at $A = 0$ (wire to $D_0$) and at $A = 1$ (wire to $D_1$).",
  "synchronous timing":
    "Setup constraint requires $T_{\\text{clk}} \\ge t_{c\\text{-}q} + t_{\\text{comb,max}} + t_{\\text{setup}} + t_{\\text{margin}}$; then $f_{\\max} = 1/T_{\\text{min}}$.",
  "static timing through logic gates":
    "At each gate, propagate $\\max(\\text{input arrival times}) + t_{\\text{gate}}$ forward from inputs to output.",
  "binary counters":
    "Find the smallest integer $n$ such that the number of representable states $2^n$ is at least the modulus.",
  "static hazards":
    "Hold the non-switching variables constant and inspect whether $A + A'$ can momentarily drop to $0$ during unequal gate delays.",
  "shift registers":
    "On every clock edge, shift all existing bits one position right toward $Q_0$ and load the new serial bit into the MSB.",
  "feedback shift register":
    "Evaluate the next-state bits $(Q_2^+, Q_1^+, Q_0^+)$ strictly from the current state bits before moving to the next edge.",
  "gray code":
    "Apply $G = B \\oplus (B \\gg 1)$ bitwise; remember the inverse requires prefix-XOR starting from the MSB.",
  "ripple-carry adders":
    "Trace the worst-case carry chain through stages $0$ to $n-2$ first, then add the final stage's sum delay.",
  "eigenvalues and matrix properties":
    "Solve $\\det(M - \\lambda I) = 0$ for eigenvalues, and verify symmetry + positivity of all eigenvalues for positive definiteness.",
  "matrix recurrences":
    "Look for linear combinations like $x_k + y_k$ and $x_k - y_k$ that decouple into geometric progressions.",
  "definite integration":
    "Look for a clean $u$-substitution where the numerator matches the derivative of the inner expression.",
  "conditional probability":
    "Apply Bayes' theorem: $P(A \\mid D) = \\frac{P(D \\mid A)P(A)}{P(D \\mid A)P(A) + P(D \\mid B)P(B)}$.",
  "joint probability on a triangle":
    "Normalize the uniform density $f_{X,Y} = 1/\\text{Area}$, then integrate over the complementary variable to find marginals and moments.",
  "rank and consistency":
    "Check linear dependence among the rows of $[A \\mid b]$; free variables equal unknowns minus $\\operatorname{rank}(A)$.",
  "laplace transforms":
    "Start from $\\mathcal{L}\\{t^n\\} = n!/s^{n+1}$ and apply the $s$-shift property for $e^{-at}f(t)$.",
  "integer arithmetic":
    "In ISO C17, signed `/` truncates toward zero and `(a/b)*b + a%b == a` fixes the sign of `%` to match the dividend.",
  "arrays and pointers":
    "Remember `p[k]` is defined identically as `*(p + k)`, including negative offsets within the bounds of the same array.",
  "in-place array updates":
    "Trace the loop index in order—each iteration immediately mutates `v[i]` before the next iteration reads `v[i - 1]`.",
  "pointers to rows of a c array":
    "When `p` has type `int (*)[4]`, `p + k` advances by whole 4-int rows, so `p[r][c]` accesses row offset `r` from `p`.",
  "bitwise operations":
    "Perform the left shift first, apply the bitmask with `&`, and then flip the masked bits indicated by `^`.",
  recursion:
    "Build the small base values $f(0), f(1), f(2), \\dots$ step by step using the recurrence relation.",
  "defined and undefined behavior":
    "Check array bounds (dereferencing one-past-the-end is UB), `sizeof` on arrays (includes `\\0`), and unsequenced side effects on the same variable.",
};

/**
 * Returns a concise 1-line conceptual hint for Practice Mode without leaking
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
