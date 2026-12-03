export type FlashcardSubject =
  | "Basic Circuits"
  | "Digital Logic & Systems"
  | "Signals & Systems"
  | "Engineering Math"
  | "C Programming";

export interface FlashcardItem {
  id: string;
  subject: FlashcardSubject;
  topic: string;
  concept: string;
  formulaRule: string;
  quickNote: string;
}

export const FLASHCARD_SUBJECTS: readonly FlashcardSubject[] = [
  "Basic Circuits",
  "Digital Logic & Systems",
  "Signals & Systems",
  "Engineering Math",
  "C Programming",
];

/**
 * 30 original high-yield engineering flashcards (6 per core subject).
 */
export const FLASHCARDS: readonly FlashcardItem[] = [
  // ── Basic Circuits (6) ────────────────────────────────────────────────────
  {
    id: "fc-bc-01",
    subject: "Basic Circuits",
    topic: "Voltage & Current Dividers",
    concept: "How do ideal series voltage division and parallel current division split a source across two resistors $R_1$ and $R_2$?",
    formulaRule:
      "Series voltage across $R_1$: $$V_1 = V_{\\text{in}} \\frac{R_1}{R_1 + R_2}$$ Parallel current through $R_1$: $$I_1 = I_{\\text{in}} \\frac{R_2}{R_1 + R_2}$$",
    quickNote: "Notice the numerator swaps to the opposite branch resistance in current division.",
  },
  {
    id: "fc-bc-02",
    subject: "Basic Circuits",
    topic: "Thévenin & Maximum Power Transfer",
    concept: "What load resistance $R_L$ maximizes power delivered by a linear DC network with Thévenin equivalent $(V_{\\text{Th}}, R_{\\text{Th}})$, and what is $P_{\\max}$?",
    formulaRule:
      "Match the load to the source output impedance: $$R_L = R_{\\text{Th}}, \\qquad P_{\\max} = \\frac{V_{\\text{Th}}^2}{4R_{\\text{Th}}}$$",
    quickNote: "At maximum power transfer, efficiency is exactly 50% because equal power dissipates in $R_{\\text{Th}}$.",
  },
  {
    id: "fc-bc-03",
    subject: "Basic Circuits",
    topic: "First-Order RC Step Response",
    concept: "Write the general capacitor voltage $v_C(t)$ for $t \\ge 0$ when switching a first-order RC network from initial $V_0$ toward final steady state $V_{\\infty}$.",
    formulaRule:
      "$$v_C(t) = V_{\\infty} + (V_0 - V_{\\infty})e^{-t/\\tau}, \\qquad \\tau = R_{\\text{Th}}C$$",
    quickNote: "After $t = \\tau$, 63.2% of the total step change is complete; after $5\\tau$, 99.3% is complete.",
  },
  {
    id: "fc-bc-04",
    subject: "Basic Circuits",
    topic: "RL Transient & Energy",
    concept: "State the inductor $v$-$i$ relation, stored magnetic energy, and first-order RL time constant.",
    formulaRule:
      "$$v_L(t) = L\\frac{di_L}{dt}, \\qquad W_L = \\frac{1}{2}Li_L^2, \\qquad \\tau = \\frac{L}{R_{\\text{Th}}}$$",
    quickNote: "Inductor current $i_L(t)$ cannot jump instantaneously without an impulse voltage.",
  },
  {
    id: "fc-bc-05",
    subject: "Basic Circuits",
    topic: "Series RLC Resonance",
    concept: "What are the resonant frequency $\\omega_0$, quality factor $Q$, and $-3\\,\\text{dB}$ bandwidth $BW$ of a series RLC circuit?",
    formulaRule:
      "$$\\omega_0 = \\frac{1}{\\sqrt{LC}}, \\qquad Q = \\frac{\\omega_0 L}{R} = \\frac{1}{R}\\sqrt{\\frac{L}{C}}, \\qquad BW = \\frac{\\omega_0}{Q} = \\frac{R}{L}$$",
    quickNote: "At resonance $\\omega = \\omega_0$, inductive and capacitive reactances cancel and input impedance is purely $R$.",
  },
  {
    id: "fc-bc-06",
    subject: "Basic Circuits",
    topic: "Ideal Op-Amp Closed-Loop Gains",
    concept: "In the linear negative-feedback region, what are the closed-loop voltage gains of ideal Inverting and Non-Inverting op-amp stages?",
    formulaRule:
      "Inverting: $$A_v = -\\frac{R_f}{R_{\\text{in}}}$$ Non-inverting: $$A_v = 1 + \\frac{R_f}{R_1}$$",
    quickNote: "Both follow directly from the virtual short $V_- = V_+$ and zero op-amp input bias current.",
  },

  // ── Digital Logic & Systems (6) ──────────────────────────────────────────
  {
    id: "fc-dl-01",
    subject: "Digital Logic & Systems",
    topic: "De Morgan & Consensus Laws",
    concept: "State De Morgan's dual identities and the Boolean Consensus (redundancy) theorem.",
    formulaRule:
      "$$\\overline{A \\cdot B} = \\overline{A} + \\overline{B}, \\qquad \\overline{A + B} = \\overline{A} \\cdot \\overline{B}$$ Consensus: $$AB + \\overline{A}C + BC = AB + \\overline{A}C$$",
    quickNote: "Adding the consensus term $BC$ eliminates static-1 hazards across transitions of $A$.",
  },
  {
    id: "fc-dl-02",
    subject: "Digital Logic & Systems",
    topic: "Two's Complement Range & Overflow",
    concept: "What is the signed integer range of an $n$-bit two's complement word, and how is signed overflow $V$ detected during addition?",
    formulaRule:
      "Range: $$\\left[-2^{n-1},\\; 2^{n-1} - 1\\right]$$ Overflow: $$V = C_{\\text{in,MSB}} \\oplus C_{\\text{out,MSB}}$$",
    quickNote: "Equivalently, overflow occurs iff two same-sign operands sum to a result of the opposite sign.",
  },
  {
    id: "fc-dl-03",
    subject: "Digital Logic & Systems",
    topic: "Karnaugh Map Grouping",
    concept: "How many literals are eliminated when grouping $2^k$ adjacent minterms in an $n$-variable Karnaugh map?",
    formulaRule:
      "A rectangular wrap-around group of $2^k$ cells eliminates $k$ variables, leaving a product term of $$n - k \\text{ literals.}$$",
    quickNote: "Always form the largest power-of-two prime implicants first, using Don't Cares ($X$) only to expand $1$-groups.",
  },
  {
    id: "fc-dl-04",
    subject: "Digital Logic & Systems",
    topic: "Shannon Expansion & Multiplexers",
    concept: "State Shannon's expansion theorem around variable $A$ and how it maps directly to a $2:1$ multiplexer.",
    formulaRule:
      "$$F(A, B, \\dots) = \\overline{A}\\,F(0, B, \\dots) + A\\,F(1, B, \\dots)$$ Wire select $S = A$, $D_0 = F(0, B, \\dots)$, and $D_1 = F(1, B, \\dots)$.",
    quickNote: "Any $n$-variable Boolean function can be realized by a $2^{n-1}:1$ MUX using at most one inverter.",
  },
  {
    id: "fc-dl-05",
    subject: "Digital Logic & Systems",
    topic: "Flip-Flop Characteristic Equations",
    concept: "Write the next-state $Q^+$ characteristic equations for D, T, and JK flip-flops.",
    formulaRule:
      "$$Q^+_D = D, \\qquad Q^+_T = T \\oplus Q, \\qquad Q^+_{JK} = J\\overline{Q} + \\overline{K}Q$$",
    quickNote: "Setting $J = K = 1$ puts a JK flip-flop into toggle mode ($Q^+ = \\overline{Q}$).",
  },
  {
    id: "fc-dl-06",
    subject: "Digital Logic & Systems",
    topic: "Synchronous Setup & Hold Constraints",
    concept: "What are the minimum clock period $T_{\\min}$ (setup) and hold-time inequality for a register-to-register synchronous path with skew $t_{\\text{skew}}$?",
    formulaRule:
      "Setup: $$T_{\\text{clk}} \\ge t_{c\\text{-}q,\\max} + t_{\\text{comb},\\max} + t_{\\text{setup}} - t_{\\text{skew}}$$ Hold: $$t_{c\\text{-}q,\\min} + t_{\\text{comb},\\min} \\ge t_{\\text{hold}} + t_{\\text{skew}}$$",
    quickNote: "Hold violations cannot be fixed by slowing down the clock frequency; they depend only on path delays and skew.",
  },

  // ── Signals & Systems (6) ────────────────────────────────────────────────
  {
    id: "fc-ss-01",
    subject: "Signals & Systems",
    topic: "LTI Convolution Integral & Sum",
    concept: "How is the output of an LTI system expressed in terms of its impulse response $h$ in continuous and discrete time?",
    formulaRule:
      "CT: $$y(t) = \\int_{-\\infty}^{\\infty} x(\\tau)h(t - \\tau)\\,d\\tau$$ DT: $$y[n] = \\sum_{k=-\\infty}^{\\infty} x[k]h[n - k]$$",
    quickNote: "Convolution is commutative, associative, and distributive over addition.",
  },
  {
    id: "fc-ss-02",
    subject: "Signals & Systems",
    topic: "Causality & BIBO Stability",
    concept: "Give the exact impulse-response conditions for an LTI system to be causal and BIBO stable.",
    formulaRule:
      "Causal: $$h(t) = 0 \\text{ for } t < 0 \\quad (h[n] = 0 \\text{ for } n < 0)$$ BIBO Stable: $$\\int_{-\\infty}^{\\infty} |h(t)|\\,dt < \\infty \\quad \\left(\\sum_{n=-\\infty}^{\\infty} |h[n]| < \\infty\\right)$$",
    quickNote: "Absolute integrability/summability of $h$ is both necessary and sufficient for BIBO stability of LTI systems.",
  },
  {
    id: "fc-ss-03",
    subject: "Signals & Systems",
    topic: "Continuous Fourier Transform & Parseval",
    concept: "State the CTFT scaling/duality energy identity (Parseval's relation) and rectangular-pulse transform pair.",
    formulaRule:
      "$$\\int_{-\\infty}^{\\infty} |x(t)|^2\\,dt = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} |X(j\\omega)|^2\\,d\\omega$$ $$\\operatorname{rect}\\!\\left(\\frac{t}{T}\\right) \\longleftrightarrow T\\,\\operatorname{sinc}\\!\\left(\\frac{\\omega T}{2\\pi}\\right)$$",
    quickNote: "Time compression by factor $a$ expands the spectrum in frequency by $a$ while scaling amplitude by $1/|a|$.",
  },
  {
    id: "fc-ss-04",
    subject: "Signals & Systems",
    topic: "Nyquist Sampling Theorem",
    concept: "For a real low-pass signal bandlimited to $|\\omega| \\le \\omega_m$ (or $|f| \\le f_m$), what sampling rate avoids aliasing?",
    formulaRule:
      "$$f_s > 2f_m \\qquad (\\omega_s > 2\\omega_m), \\qquad f_{\\text{Nyquist}} = 2f_m$$",
    quickNote: "For a sum of sinusoids, $f_m$ is the highest frequency component; for $x^2(t)$, $f_m$ doubles.",
  },
  {
    id: "fc-ss-05",
    subject: "Signals & Systems",
    topic: "Unilateral Laplace & Final Value Theorem",
    concept: "State the unilateral Laplace derivative rule and Final Value Theorem (with its validity condition).",
    formulaRule:
      "$$\\mathcal{L}\\{x'(t)\\} = sX(s) - x(0^-)$$ $$\\lim_{t\\to\\infty} x(t) = \\lim_{s\\to 0} sX(s)$$",
    quickNote: "FVT holds only if all poles of $sX(s)$ lie strictly in the open left-half $s$-plane ($\\operatorname{Re}(s) < 0$).",
  },
  {
    id: "fc-ss-06",
    subject: "Signals & Systems",
    topic: "Z-Transform ROC & Stability",
    concept: "How do causality and BIBO stability manifest in the Region of Convergence (ROC) of $H(z)$?",
    formulaRule:
      "Causal LTI: ROC is exterior to the outermost pole ($|z| > r_{\\max}$). BIBO Stable LTI: ROC includes the unit circle $$|z| = 1.$$",
    quickNote: "A causal and BIBO-stable rational LTI system has all poles strictly inside the unit circle ($|p_k| < 1$).",
  },

  // ── Engineering Math (6) ─────────────────────────────────────────────────
  {
    id: "fc-em-01",
    subject: "Engineering Math",
    topic: "Eigenvalues, Trace & Determinant",
    concept: "How do the eigenvalues $\\lambda_1, \\dots, \\lambda_n$ of an $n \\times n$ matrix $A$ relate to its trace and determinant?",
    formulaRule:
      "$$\\operatorname{tr}(A) = \\sum_{i=1}^{n} \\lambda_i, \\qquad \\det(A) = \\prod_{i=1}^{n} \\lambda_i$$",
    quickNote: "$A$ is singular iff $0$ is an eigenvalue; real symmetric matrices always have real eigenvalues and orthogonal eigenvectors.",
  },
  {
    id: "fc-em-02",
    subject: "Engineering Math",
    topic: "Rank-Nullity & Linear Consistency",
    concept: "State the Rank-Nullity theorem and Rouché–Capelli condition for $Ax = b$ ($m \\times n$ system).",
    formulaRule:
      "$$\\operatorname{rank}(A) + \\operatorname{nullity}(A) = n$$ Consistent iff $$\\operatorname{rank}(A) = \\operatorname{rank}([A \\mid b]).$$",
    quickNote: "When consistent, the number of free parameters in the solution space equals $n - \\operatorname{rank}(A)$.",
  },
  {
    id: "fc-em-03",
    subject: "Engineering Math",
    topic: "Bayes' Theorem & Total Probability",
    concept: "Write Bayes' formula for $P(A_k \\mid B)$ given a partition $\\{A_1, \\dots, A_n\\}$ of the sample space.",
    formulaRule:
      "$$P(A_k \\mid B) = \\frac{P(B \\mid A_k)\\,P(A_k)}{\\sum_{i=1}^{n} P(B \\mid A_i)\\,P(A_i)}$$",
    quickNote: "Watch out for the base-rate fallacy: always multiply likelihood $P(B \\mid A_k)$ by prior $P(A_k)$.",
  },
  {
    id: "fc-em-04",
    subject: "Engineering Math",
    topic: "Variance & Covariance Identities",
    concept: "Express $\\operatorname{Var}(X)$, $\\operatorname{Cov}(X, Y)$, and $\\operatorname{Var}(aX + bY)$ in terms of expectations.",
    formulaRule:
      "$$\\operatorname{Var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2, \\qquad \\operatorname{Cov}(X,Y) = \\mathbb{E}[XY] - \\mathbb{E}[X]\\mathbb{E}[Y]$$ $$\\operatorname{Var}(aX + bY) = a^2\\operatorname{Var}(X) + b^2\\operatorname{Var}(Y) + 2ab\\operatorname{Cov}(X,Y)$$",
    quickNote: "Independence implies $\\operatorname{Cov}(X, Y) = 0$, though zero covariance does not guarantee independence.",
  },
  {
    id: "fc-em-05",
    subject: "Engineering Math",
    topic: "First-Order Linear ODE",
    concept: "Give the integrating factor and general solution for $y'(x) + P(x)y = Q(x)$.",
    formulaRule:
      "$$\\mu(x) = e^{\\int P(x)\\,dx}, \\qquad y(x) = \\frac{1}{\\mu(x)}\\left[\\int \\mu(x)Q(x)\\,dx + C\\right]$$",
    quickNote: "Always divide the ODE by the leading coefficient of $y'$ before identifying $P(x)$.",
  },
  {
    id: "fc-em-06",
    subject: "Engineering Math",
    topic: "Leibniz Rule & Definite Integrals",
    concept: "State Newton–Leibniz differentiation under an integral sign and the symmetric interval parity rule.",
    formulaRule:
      "$$\\frac{d}{dx}\\int_{a(x)}^{b(x)} f(t)\\,dt = f(b(x))b'(x) - f(a(x))a'(x)$$ For odd $g$: $$\\int_{-L}^{L} g(x)\\,dx = 0$$",
    quickNote: "Checking odd/even symmetry around $0$ or $a/2$ simplifies many engineering integrals immediately.",
  },

  // ── C Programming (6) ────────────────────────────────────────────────────
  {
    id: "fc-cp-01",
    subject: "C Programming",
    topic: "Signed Division & Modulo (ISO C17)",
    concept: "How are `/` and `%` defined for negative integer operands in ISO C17?",
    formulaRule:
      "Integer division truncates toward zero, and remainder satisfies: $$(a / b) \\cdot b + (a \\% b) = a$$",
    quickNote: "Because `/` truncates toward zero, `a % b` always takes the sign of the dividend `a` (e.g., `-17 % 5 == -2`).",
  },
  {
    id: "fc-cp-02",
    subject: "C Programming",
    topic: "Pointer Arithmetic & Array Decay",
    concept: "What is the exact meaning of `p[k]` and how does `sizeof` behave on an array vs a pointer?",
    formulaRule:
      "Indexing identity: `p[k]` $\\equiv$ `*(p + k)` (advances by $k \\times \\texttt{sizeof}(*p)$ bytes). `sizeof(arr)` returns total array bytes; `sizeof(ptr)` returns pointer size.",
    quickNote: "An array does NOT decay to a pointer inside `sizeof(arr)` or `&arr`.",
  },
  {
    id: "fc-cp-03",
    subject: "C Programming",
    topic: "Bitwise Masks & Power-of-Two Check",
    concept: "Give the standard C bitwise idioms to set, clear, toggle bit $k$, and test whether unsigned $x > 0$ is a power of two.",
    formulaRule:
      "Set: `x |= (1u << k)` · Clear: `x &= ~(1u << k)` · Toggle: `x ^= (1u << k)` Power of 2: `x != 0 && (x & (x - 1)) == 0`",
    quickNote: "Always shift an unsigned literal (`1u`) to avoid shifting into the sign bit of signed `int`.",
  },
  {
    id: "fc-cp-04",
    subject: "C Programming",
    topic: "Precedence & Short-Circuiting",
    concept: "How do `&&`, `||`, and `?:` evaluate operands, and what is the common precedence pitfall with `==` and `&`?",
    formulaRule:
      "`&&` and `||` guarantee left-to-right evaluation and short-circuit; relational `==` binds tighter than bitwise `&` (`x & 1 == 0` parses as `x & (1 == 0)`).",
    quickNote: "Always parenthesize bitwise expressions when comparing with `==` or `!=`: `(x & 1) == 0`.",
  },
  {
    id: "fc-cp-05",
    subject: "C Programming",
    topic: "String Literals & sizeof char[]",
    concept: "Contrast `char s[] = \"abc\";` with `char *p = \"abc\";` in terms of `sizeof` and mutability.",
    formulaRule:
      "`sizeof(s) == 4` (includes `\\0`, mutable local array), whereas `sizeof(p) == sizeof(char*)` and modifying `*p` is undefined behavior.",
    quickNote: "Unlike `sizeof`, `strlen(\"abc\")` counts characters before the null terminator and returns `3`.",
  },
  {
    id: "fc-cp-06",
    subject: "C Programming",
    topic: "Sequencing & Undefined Behavior",
    concept: "Name three classic Undefined Behavior (UB) traps in C17 expressions and pointer usage.",
    formulaRule:
      "1) Modifying the same scalar twice without sequencing (`i++ + ++i`). 2) Dereferencing a one-past-the-end pointer (`a[n]`). 3) Signed integer overflow.",
    quickNote: "Forming `&a[n]` (one past the end) is valid for pointer comparison, but dereferencing `*(&a[n])` is UB.",
  },
];
