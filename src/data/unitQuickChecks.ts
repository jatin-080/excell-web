import type { SubjectNoteItem, SubjectRecord } from "@/data/subjects";

export interface UnitQuickCheckQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface UnitExamTrap {
  title: string;
  detail: string;
}

/**
 * Curated 3-question conceptual Quick Checks per unit note ID (100% original, brand-neutral).
 */
export const UNIT_QUICK_CHECKS: Record<string, UnitQuickCheckQuestion[]> = {
  "ee1101-note-1": [
    {
      id: "qc-ee1101-u1-1",
      prompt:
        "When computing the Thévenin resistance $R_{\\text{Th}}$ of a linear network that contains both independent sources and a voltage-controlled current source, how must you treat the sources?",
      options: [
        "Deactivate both independent and dependent sources",
        "Deactivate independent sources only, keep dependent sources active, and apply a test source",
        "Short all current sources and open all voltage sources including dependent ones",
        "Compute $R_{\\text{Th}}$ directly by combining resistors without any test source",
      ],
      correctIndex: 1,
      explanation:
        "Dependent sources couple port voltage and current, so they must stay active while independent sources are zeroed and a $1\\,\\text{V}$ or $1\\,\\text{A}$ test source measures $V_{\\text{test}}/I_{\\text{test}}$.",
    },
    {
      id: "qc-ee1101-u1-2",
      prompt:
        "An ideal inverting op-amp stage with $R_{\\text{in}} = 2\\,\\text{k}\\Omega$ and $R_f = 10\\,\\text{k}\\Omega$ receives $V_{\\text{in}} = +0.5\\,\\text{V}$ (rails $\\pm 12\\,\\text{V}$). What is $V_{\\text{out}}$?",
      options: ["$+2.5\\,\\text{V}$", "$-2.5\\,\\text{V}$", "$+3.0\\,\\text{V}$", "$-0.1\\,\\text{V}$"],
      correctIndex: 1,
      explanation:
        "Inverting closed-loop gain is $A_v = -R_f / R_{\\text{in}} = -10/2 = -5$, so $V_{\\text{out}} = -5 \\times 0.5 = -2.5\\,\\text{V}$. Watch the inverting minus sign!",
    },
    {
      id: "qc-ee1101-u1-3",
      prompt:
        "At maximum power transfer from a fixed Thévenin source ($R_L = R_{\\text{Th}}$), what is the power transfer efficiency $\\eta$ delivered to the load?",
      options: ["$25\\%$", "$50\\%$", "$75\\%$", "$100\\%$"],
      correctIndex: 1,
      explanation:
        "When $R_L = R_{\\text{Th}}$, equal power is dissipated in $R_{\\text{Th}}$ and $R_L$, giving $\\eta = R_L / (R_L + R_{\\text{Th}}) = 50\\%$.",
    },
  ],
  "ee1101-note-2": [
    {
      id: "qc-ee1101-u2-1",
      prompt:
        "Immediately after a switch closes at $t = 0$ in a finite-energy circuit without impulse sources, which pair of variables must remain continuous ($x(0^+) = x(0^-)$)?",
      options: [
        "Resistor voltage and resistor current",
        "Capacitor current and inductor voltage",
        "Capacitor voltage $v_C$ and inductor current $i_L$",
        "Capacitor voltage $v_C$ and resistor current",
      ],
      correctIndex: 2,
      explanation:
        "Stored energy $W_C = \\frac{1}{2}Cv_C^2$ and $W_L = \\frac{1}{2}Li_L^2$ cannot jump instantaneously with finite power, keeping $v_C$ and $i_L$ continuous across $t=0$.",
    },
    {
      id: "qc-ee1101-u2-2",
      prompt:
        "A $5\\,\\text{V}$ step charges an initially uncharged RC circuit with time constant $\\tau = 10\\,\\text{ms}$. Roughly what percentage of the final $5\\,\\text{V}$ value is reached at $t = 10\\,\\text{ms}$?",
      options: ["$36.8\\%$", "$50.0\\%$", "$63.2\\%$", "$86.5\\%$"],
      correctIndex: 2,
      explanation:
        "At $t = \\tau$, $v_C(\\tau) = V_{\\infty}(1 - e^{-1}) \\approx 0.632\\,V_{\\infty}$, meaning $63.2\\%$ of the step transition has completed.",
    },
    {
      id: "qc-ee1101-u2-3",
      prompt:
        "To calculate the transient time constant $\\tau$ of a switched RL network for $t > 0$, which resistance $R_{\\text{Th}}$ should you compute?",
      options: [
        "The pre-switching resistance seen at $t = 0^-$",
        "The post-switching Thévenin resistance seen across the inductor terminals for $t > 0$",
        "The sum of all resistors in the circuit",
        "Only the resistor directly in parallel with the DC source",
      ],
      correctIndex: 1,
      explanation:
        "The natural decay rate for $t > 0$ depends solely on the post-switching circuit topology seen by the storage element: $\\tau_{RL} = L / R_{\\text{Th}}(t > 0)$.",
    },
  ],
  "ee1102-note-1": [
    {
      id: "qc-ee1102-u1-1",
      prompt:
        "In a 4-variable Karnaugh map with columns labeled in Gray code (`00, 01, 11, 10`), which set of minterms forms a valid single wrap-around quad of size $4$?",
      options: [
        "$m_0, m_1, m_4, m_5$ only",
        "The four corners $m_0, m_2, m_8, m_{10}$",
        "The diagonal cells $m_0, m_5, m_{15}, m_{10}$",
        "$m_0, m_3, m_4, m_7$ in binary order",
      ],
      correctIndex: 1,
      explanation:
        "Because both top/bottom edges and left/right edges wrap adjacently in Gray code order, the four corner cells $m_0, m_2, m_8, m_{10}$ are logically adjacent and simplify to $\\overline{B}\\,\\overline{D}$.",
    },
    {
      id: "qc-ee1102-u1-2",
      prompt:
        "How many literals remain in a product term formed by grouping $8$ adjacent `1` cells inside a $4$-variable Karnaugh map?",
      options: ["$1$ literal", "$2$ literals", "$3$ literals", "$4$ literals"],
      correctIndex: 0,
      explanation:
        "A power-of-two group of $2^k$ cells eliminates $k$ variables. For $8 = 2^3$ cells in $n=4$ variables, $4 - 3 = 1$ literal remains.",
    },
    {
      id: "qc-ee1102-u1-3",
      prompt:
        "Which Boolean addition to $F = AB + \\overline{A}C$ removes a static-1 hazard when $B = C = 1$ and $A$ transitions?",
      options: ["$A + \\overline{A}$", "$BC$", "$\\overline{B}\\,\\overline{C}$", "$ABC$"],
      correctIndex: 1,
      explanation:
        "By the Consensus Theorem, $AB + \\overline{A}C + BC = AB + \\overline{A}C$. The consensus term $BC$ stays `1` during the transition of $A$, preventing a momentary `0` glitch.",
    },
  ],
  "ee1102-note-2": [
    {
      id: "qc-ee1102-u2-1",
      prompt:
        "A synchronous path fails a **hold-time** check ($t_{c\\text{-}q,\\min} + t_{\\text{comb},\\min} < t_{\\text{hold}} + t_{\\text{skew}}$). Which fix actually resolves the hold violation?",
      options: [
        "Halving the system clock frequency",
        "Doubling the clock period $T_{\\text{clk}}$",
        "Adding delay buffers to increase $t_{\\text{comb},\\min}$ (or reducing positive skew)",
        "Increasing the setup margin at the capture flip-flop",
      ],
      correctIndex: 2,
      explanation:
        "Hold time is checked on the SAME active clock edge and is completely independent of clock period $T_{\\text{clk}}$, so slowing the clock never fixes a hold violation.",
    },
    {
      id: "qc-ee1102-u2-2",
      prompt:
        "How does a Moore Finite State Machine differ from a Mealy FSM regarding output timing?",
      options: [
        "Moore outputs depend on both present state and raw asynchronous inputs",
        "Moore outputs depend solely on the present state flip-flops, preventing combinational input glitches",
        "Mealy machines always require more states than equivalent Moore machines",
        "Mealy outputs change only on the falling edge of the clock",
      ],
      correctIndex: 1,
      explanation:
        "Moore outputs are functions of present state alone, making them glitch-free and synchronous (often with 1 cycle latency), while Mealy outputs respond immediately to input changes.",
    },
    {
      id: "qc-ee1102-u2-3",
      prompt:
        "What is the minimum number of flip-flops required to encode a modulo-12 synchronous counter in standard binary?",
      options: ["$3$", "$4$", "$6$", "$12$"],
      correctIndex: 1,
      explanation:
        "With $n$ flip-flops, $2^n$ states are available. Since $2^3 = 8 < 12 \\le 16 = 2^4$, at least $4$ flip-flops are required.",
    },
  ],
  "ee2101-note-1": [
    {
      id: "qc-ee2101-u1-1",
      prompt:
        "A real continuous signal $x(t) = \\cos(200\\pi t) + \\sin(600\\pi t)$ is sampled uniformly. What is the minimum Nyquist sampling rate $f_{\\text{Nyq}}$ in $\\text{Hz}$ (watch $\\text{rad/s}$ vs $\\text{Hz}$)?",
      options: ["$300\\,\\text{Hz}$", "$600\\,\\text{Hz}$", "$1200\\pi\\,\\text{Hz}$", "$200\\,\\text{Hz}$"],
      correctIndex: 1,
      explanation:
        "Convert angular frequencies $\\omega = 2\\pi f$: $200\\pi \\to 100\\,\\text{Hz}$ and $600\\pi \\to 300\\,\\text{Hz}$. Thus $f_{\\max} = 300\\,\\text{Hz}$ and $f_{\\text{Nyq}} = 2 f_{\\max} = 600\\,\\text{Hz}$.",
    },
    {
      id: "qc-ee2101-u1-2",
      prompt:
        "When can you validly apply the Laplace Final Value Theorem $\\lim_{t\\to\\infty} x(t) = \\lim_{s\\to 0} s X(s)$?",
      options: [
        "For any rational $X(s)$ regardless of pole locations",
        "Only when all poles of $s X(s)$ lie strictly in the open left-half $s$-plane ($\\operatorname{Re}(s) < 0$)",
        "Only when $X(s)$ has at least one pole on the $j\\omega$-axis",
        "Whenever the system is non-causal",
      ],
      correctIndex: 1,
      explanation:
        "If $sX(s)$ has poles on the $j\\omega$-axis (like sustained sinusoids) or in the RHP (growing exponentials), $x(t)$ does not converge as $t \\to \\infty$ and FVT gives false results.",
    },
    {
      id: "qc-ee2101-u1-3",
      prompt:
        "A causal discrete-time LTI system has $H(z)$ with poles at $z = 0.4$ and $z = -0.8$. Which statement about its ROC and BIBO stability holds?",
      options: [
        "ROC is $|z| < 0.4$; unstable",
        "ROC is $0.4 < |z| < 0.8$; stable",
        "ROC is $|z| > 0.8$; BIBO stable because $|z| = 1$ lies inside the ROC",
        "ROC is $|z| > 0.4$; unstable",
      ],
      correctIndex: 2,
      explanation:
        "Causal systems have right-sided ROCs outside the outermost pole ($|z| > 0.8$). Since the unit circle $|z| = 1$ lies inside $|z| > 0.8$, the system is BIBO stable.",
    },
  ],
  "ee2102-note-1": [
    {
      id: "qc-ee2102-u1-1",
      prompt:
        "Before applying the quadratic current law $I_D = \\frac{1}{2}k'_n\\frac{W}{L}(V_{GS} - V_{\\text{th}})^2$ to an enhancement NMOS device ($V_{\\text{th}} = 0.7\\,\\text{V}$), which terminal condition MUST hold for saturation?",
      options: [
        "$V_{GS} < V_{\\text{th}}$",
        "$V_{DS} < V_{GS} - V_{\\text{th}}$",
        "$V_{GS} > V_{\\text{th}}$ and $V_{DS} \\ge V_{GS} - V_{\\text{th}}$",
        "$V_{DS} = 0\\,\\text{V}$",
      ],
      correctIndex: 2,
      explanation:
        "If $V_{DS} < V_{GS} - V_{\\text{th}}$, the MOSFET operates in the triode (linear) region rather than saturation, invalidating the quadratic saturation formula.",
    },
    {
      id: "qc-ee2102-u1-2",
      prompt:
        "Which single-transistor MOSFET topology provides near-unity non-inverting voltage gain with low output impedance ($\\approx 1/g_m$), making it ideal as an output voltage buffer?",
      options: [
        "Common-Source (CS)",
        "Common-Drain (Source Follower)",
        "Common-Gate (CG)",
        "Cascode CS–CG",
      ],
      correctIndex: 1,
      explanation:
        "The Common-Drain (Source Follower) exhibits high input impedance, gain $A_v \\approx g_m R_L / (1 + g_m R_L) \\lesssim 1$, and low output resistance $\\approx 1/g_m$.",
    },
    {
      id: "qc-ee2102-u1-3",
      prompt:
        "An inverting amplifier with voltage gain $A_v = -25$ has a feedback capacitance $C_{gd} = 0.4\\,\\text{pF}$ between input and output. What is the Miller input capacitance $C_{M,\\text{in}}$?",
      options: ["$9.6\\,\\text{pF}$", "$10.0\\,\\text{pF}$", "$10.4\\,\\text{pF}$", "$0.4\\,\\text{pF}$"],
      correctIndex: 2,
      explanation:
        "Miller input capacitance is $C_{M,\\text{in}} = C_f(1 - A_v) = 0.4\\,(1 - (-25)) = 0.4 \\times 26 = 10.4\\,\\text{pF}$.",
    },
  ],
  "ee3101-note-1": [
    {
      id: "qc-ee3101-u1-1",
      prompt:
        "To compute the exact linear convolution of two finite sequences of lengths $L = 12$ and $M = 9$ via an $N$-point DFT product, what is the minimum DFT length $N$ to avoid time-domain aliasing?",
      options: ["$N = 12$", "$N = 20$", "$N = 21$", "$N = 22$"],
      correctIndex: 1,
      explanation:
        "Linear convolution length is $L + M - 1 = 12 + 9 - 1 = 20$. Zero-padding both sequences to $N \\ge 20$ prevents circular wrap-around.",
    },
    {
      id: "qc-ee3101-u1-2",
      prompt:
        "In IIR filter synthesis using the bilinear transform $s = \\frac{2}{T_s}\\frac{1-z^{-1}}{1+z^{-1}}$, why is frequency pre-warping $\\Omega = \\frac{2}{T_s}\\tan(\\omega/2)$ applied?",
      options: [
        "To convert an unstable analog pole into a stable digital pole",
        "To compensate for the nonlinear $\\tan(\\omega/2)$ compression of the $j\\Omega$-axis onto the unit circle",
        "To enforce exact linear phase across all frequencies",
        "To reduce the filter order by half",
      ],
      correctIndex: 1,
      explanation:
        "Bilinear mapping maps $\\Omega \\in (-\\infty, \\infty)$ nonlinearly onto $\\omega \\in (-\\pi, \\pi)$; pre-warping aligns critical analog cutoff edges with exact digital targets.",
    },
    {
      id: "qc-ee3101-u1-3",
      prompt:
        "Approximately how many complex multiplications does a $512$-point radix-2 FFT require compared to direct DFT ($512^2$)?",
      options: ["$512$", "$2{,}304$", "$4{,}608$", "$65{,}536$"],
      correctIndex: 1,
      explanation:
        "Radix-2 FFT uses $\\frac{N}{2}\\log_2(N) = 256 \\times 9 = 2{,}304$ complex multiplications—over $113\\times$ fewer than $512^2 = 262{,}144$.",
    },
  ],
  "ee4102-note-1": [
    {
      id: "qc-ee4102-u1-1",
      prompt:
        "Why is a multi-input static CMOS NAND gate inherently faster than an equal-drive static CMOS NOR gate of the same fan-in $k$?",
      options: [
        "NAND puts slower PMOS devices in parallel instead of series, lowering input capacitance $g_{\\text{NAND}} = (k+2)/3 < (2k+1)/3$",
        "NOR gates always draw zero dynamic switching current",
        "NAND gates eliminate short-channel leakage completely",
        "Electron mobility is lower than hole mobility in silicon",
      ],
      correctIndex: 0,
      explanation:
        "Since hole mobility $\\mu_p \\approx \\mu_n / 2$, stacking $k$ PMOS transistors in series inside a NOR gate demands $2k$ width per input, pushing $g_{\\text{NOR}} = (2k+1)/3$.",
    },
    {
      id: "qc-ee4102-u1-2",
      prompt:
        "Reducing supply voltage $V_{DD}$ by $20\\%$ (from $1.0\\,\\text{V}$ to $0.8\\,\\text{V}$) at constant clock frequency $f$ and activity $\\alpha$ reduces dynamic switching power $P_{\\text{dyn}}$ by what factor?",
      options: ["$20\\%$", "$36\\%$", "$50\\%$", "$64\\%$"],
      correctIndex: 1,
      explanation:
        "Because $P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$, scaling $V_{DD}$ by $0.8$ scales power to $0.8^2 = 0.64$ of original—a $36\\%$ reduction.",
    },
    {
      id: "qc-ee4102-u1-3",
      prompt:
        "In Logical Effort path delay optimization ($F = GBH$), when is total delay along an $N$-stage chain minimized?",
      options: [
        "When the first stage takes $90\\%$ of the total electrical effort",
        "When every stage carries equal stage effort $\\hat{f} = F^{1/N}$",
        "When all transistors are sized to minimum width",
        "When branching effort $B$ exceeds electrical effort $H$",
      ],
      correctIndex: 1,
      explanation:
        "Equalizing stage effort across all $N$ stages ($f_i = \\hat{f} = (GBH)^{1/N}$) minimizes the sum of stage delays $D = \\sum f_i + P$.",
    },
  ],
  "cs1101-unit1": [
    {
      id: "qc-cs1101-u1-1",
      prompt:
        "Under ISO C17, what does `-19 / 5` evaluate to, and what is the sign of `-19 % 5`?",
      options: [
        "`-4` and positive (`+1`)",
        "`-3` (truncated toward zero) and negative (`-4`)",
        "`-3` and positive (`+4`)",
        "Implementation-defined",
      ],
      correctIndex: 1,
      explanation:
        "ISO C17 mandates truncation toward zero (`-19 / 5 == -3`), so the remainder identity `(a/b)*b + a%b == a` fixes `-19 % 5 == -4`.",
    },
    {
      id: "qc-cs1101-u1-2",
      prompt:
        "Given `char s[] = \"EXCELL\";` inside a function, what are `sizeof(s)` and `strlen(s)` respectively?",
      options: [
        "`6` and `6`",
        "`7` and `6`",
        "`sizeof(char *)` and `6`",
        "`7` and `7`",
      ],
      correctIndex: 1,
      explanation:
        "`s` is an array (not a pointer parameter), so `sizeof(s)` counts all $6$ characters plus the trailing `'\\0'` byte (`7`), while `strlen(s)` returns `6`.",
    },
    {
      id: "qc-cs1101-u1-3",
      prompt:
        "Given `int a[4] = {10, 20, 30, 40};`, which action triggers Undefined Behavior (UB) in ISO C17?",
      options: [
        "Forming pointer `int *end = a + 4;` without dereferencing",
        "Evaluating `*(a + 3)`",
        "Evaluating `a[4]` (dereferencing one-past-the-end)",
        "Computing `&a[4] - a`",
      ],
      correctIndex: 2,
      explanation:
        "C17 permits forming the one-past-the-end pointer `a + 4` for bounds comparison or pointer subtraction, but dereferencing `*(a + 4)` (`a[4]`) is strictly undefined.",
    },
  ],
  "ee1103-note-1": [
    {
      id: "qc-ee1103-u1-1",
      prompt:
        "When computing complex power $S = P + jQ$ from RMS phasors $\\mathbf{V}$ and $\\mathbf{I}$, why must you write $S = \\mathbf{V}\\mathbf{I}^*$ rather than $\\mathbf{V}\\mathbf{I}$?",
      options: [
        "Conjugating $\\mathbf{I}$ ensures lagging inductive loads ($\theta_I < \\theta_V$) yield positive reactive power $+Q > 0$",
        "Multiplying without conjugation doubles real power $P$",
        "Phasor angles only add under conjugation when frequency is $60\\,\\text{Hz}$",
        "$\\mathbf{V}\\mathbf{I}$ gives apparent power magnitude $|S|$ directly",
      ],
      correctIndex: 0,
      explanation:
        "With $S = \\mathbf{V}\\mathbf{I}^*$, the phase angle is $\\theta_V - \\theta_I$, making $Q = |V||I|\\sin(\\theta_V - \\theta_I) > 0$ for lagging (inductive) power factors.",
    },
    {
      id: "qc-ee1103-u1-2",
      prompt:
        "A balanced delta-connected three-phase load has per-phase impedance $Z_\\Delta = (12 + j9)\\,\\Omega$. What is the equivalent per-phase star (Y) impedance $Z_Y$?",
      options: [
        "$(36 + j27)\\,\\Omega$",
        "$(4 + j3)\\,\\Omega$",
        "$(12 + j9)\\,\\Omega$",
        "$(6 + j4.5)\\,\\Omega$",
      ],
      correctIndex: 1,
      explanation:
        "For balanced three-phase impedances, $Z_Y = Z_\\Delta / 3 = (12 + j9)/3 = (4 + j3)\\,\\Omega$.",
    },
    {
      id: "qc-ee1103-u1-3",
      prompt:
        "In a series RLC circuit at resonance ($\\omega = \\omega_0 = 1/\\sqrt{LC}$), what is the net input impedance $Z_{\\text{in}}(j\\omega_0)$?",
      options: [
        "Purely capacitive",
        "Purely inductive",
        "Purely resistive ($Z_{\\text{in}} = R$)",
        "Infinite (open circuit)",
      ],
      correctIndex: 2,
      explanation:
        "At $\\omega_0$, inductive reactance $+j\\omega_0 L$ and capacitive reactance $-j/(\\omega_0 C)$ cancel identically, leaving $Z_{\\text{in}} = R$ with unity power factor.",
    },
  ],
  "ee2201-note-1": [
    {
      id: "qc-ee2201-u1-1",
      prompt:
        "How should two-port networks be characterized when connected in **cascade** (output port of stage 1 feeding input port of stage 2)?",
      options: [
        "Add their $[Z]$ matrices",
        "Add their $[Y]$ matrices",
        "Multiply their $[ABCD]$ transmission matrices in order",
        "Add their $[h]$ matrices",
      ],
      correctIndex: 2,
      explanation:
        "Because $ABCD$ expresses $(V_1, I_1)$ in terms of $(V_2, -I_2)$, cascading two stages corresponds directly to matrix multiplication $[T]_{\\text{eq}} = [T_1][T_2]$.",
    },
    {
      id: "qc-ee2201-u1-2",
      prompt:
        "Which sign convention distinguishes transmission ($ABCD$) parameters from $Z$, $Y$, and $h$ parameters at port 2?",
      options: [
        "Port 2 voltage $V_2$ is reversed",
        "Port 2 current $I_2$ is defined leaving port 2 rather than entering port 2",
        "Port 1 current $I_1$ is defined leaving port 1",
        "All matrix entries have negative units",
      ],
      correctIndex: 1,
      explanation:
        "$Z$, $Y$, and $h$ define $I_2$ entering port 2, whereas $ABCD$ defines output current leaving port 2 so cascaded matrices multiply cleanly.",
    },
    {
      id: "qc-ee2201-u1-3",
      prompt:
        "For any passive, linear, reciprocal two-port network, what must the determinant $AD - BC$ equal?",
      options: ["$0$", "$1$", "$-1$", "$Z_{11}Z_{22}$"],
      correctIndex: 1,
      explanation:
        "Reciprocity in transmission parameters requires $\\det([ABCD]) = AD - BC = 1$ (and symmetry adds $A = D$).",
    },
  ],
  "ee2202-note-1": [
    {
      id: "qc-ee2202-u1-1",
      prompt:
        "During standard laboratory transformer testing, which winding side holds the measurement instruments in the Open-Circuit (OC) and Short-Circuit (SC) tests?",
      options: [
        "OC on HV side, SC on LV side",
        "OC on LV side (at rated LV voltage), SC on HV side (with LV shorted at rated HV current)",
        "Both OC and SC always on the HV side",
        "Both OC and SC always on the LV side",
      ],
      correctIndex: 1,
      explanation:
        "Keeping OC meters on the LV side avoids high-voltage danger, while keeping SC meters on the HV side measures smaller rated currents at low (~5–10%) applied voltage.",
    },
    {
      id: "qc-ee2202-u1-2",
      prompt:
        "A transformer has core loss $P_i = 200\\,\\text{W}$ and full-load copper loss $P_{cu,\\text{fl}} = 800\\,\\text{W}$. At what per-unit load fraction $x$ does efficiency reach its maximum?",
      options: ["$x = 0.25$", "$x = 0.50$", "$x = 0.75$", "$x = 1.00$"],
      correctIndex: 1,
      explanation:
        "Maximum efficiency occurs when variable copper loss equals constant core loss: $x = \\sqrt{P_i / P_{cu,\\text{fl}}} = \\sqrt{200/800} = 0.50$.",
    },
    {
      id: "qc-ee2202-u1-3",
      prompt:
        "For a three-phase induction motor running at slip $s$, what fraction of the air-gap power $P_{\\text{ag}}$ is lost as rotor copper heating $P_{cu,r}$?",
      options: ["$(1 - s) P_{\\text{ag}}$", "$s \\cdot P_{\\text{ag}}$", "$s^2 P_{\\text{ag}}$", "$P_{\\text{ag}} / s$"],
      correctIndex: 1,
      explanation:
        "The rotor power ratio is $P_{\\text{ag}} : P_{cu,r} : P_{\\text{mech}} = 1 : s : (1 - s)$, so rotor copper loss equals $s P_{\\text{ag}}$ directly.",
    },
  ],
  "ee3102-note-1": [
    {
      id: "qc-ee3102-u1-1",
      prompt:
        "For a canonical underdamped second-order system with damping ratio $\\zeta = 0.5$ and natural frequency $\\omega_n = 8\\,\\text{rad/s}$, what is the approximate $2\\%$ settling time $T_s$?",
      options: ["$0.5\\,\\text{s}$", "$1.0\\,\\text{s}$", "$2.0\\,\\text{s}$", "$4.0\\,\\text{s}$"],
      correctIndex: 1,
      explanation:
        "Using $T_s(2\\%) \\approx \\frac{4}{\\zeta \\omega_n} = \\frac{4}{0.5 \\times 8} = 1.0\\,\\text{s}$.",
    },
    {
      id: "qc-ee3102-u1-2",
      prompt:
        "In a Routh-Hurwitz table, what does an entire row of zeros indicate?",
      options: [
        "All closed-loop poles are strictly in the open left-half plane",
        "Symmetric roots about the origin (such as $j\\omega$-axis pairs or symmetric RHP/LHP pairs) given by the auxiliary polynomial",
        "The open-loop transfer function has zero DC gain",
        "The system is guaranteed Type 2",
      ],
      correctIndex: 1,
      explanation:
        "An all-zero row arises from an even auxiliary polynomial $A(s)$ whose roots come in symmetric $\\pm s_0$ pairs; differentiate $A(s)$ to continue the array.",
    },
    {
      id: "qc-ee3102-u1-3",
      prompt:
        "At the gain crossover frequency $\\omega_{gc}$ where $|G(j\\omega_{gc})| = 1$, a minimum-phase plant has phase $\\angle G(j\\omega_{gc}) = -140^\\circ$. What is its Phase Margin (PM)?",
      options: ["$-40^\\circ$", "$+40^\\circ$", "$+140^\\circ$", "$+50^\\circ$"],
      correctIndex: 1,
      explanation:
        "Phase margin is $\\text{PM} = 180^\\circ + \\angle G(j\\omega_{gc}) = 180^\\circ + (-140^\\circ) = +40^\\circ$ (positive margin indicates stability).",
    },
  ],
  "ee3201-note-1": [
    {
      id: "qc-ee3201-u1-1",
      prompt:
        "When a synchronous generator neutral is grounded through impedance $Z_n$, how does $Z_n$ appear inside the zero-sequence equivalent network?",
      options: ["$Z_n / 3$", "$Z_n$", "$3 Z_n$", "$0$ (ignored)"],
      correctIndex: 2,
      explanation:
        "Neutral current equals $I_n = I_a + I_b + I_c = 3 I_{a0}$, producing a zero-sequence voltage drop $I_n Z_n = 3 I_{a0} Z_n$, equivalent to impedance $3Z_n$.",
    },
    {
      id: "qc-ee3201-u1-2",
      prompt:
        "How do the positive-, negative-, and zero-sequence networks interconnect for a solid Single Line-to-Ground (SLG) fault?",
      options: [
        "All three in parallel",
        "Positive and negative in parallel; zero sequence open",
        "All three connected in series ($I_{a1} = I_{a2} = I_{a0}$)",
        "Positive and zero in parallel only",
      ],
      correctIndex: 2,
      explanation:
        "For an SLG fault on phase $a$ ($I_b = I_c = 0$), symmetrical components satisfy $I_{a1} = I_{a2} = I_{a0} = I_f / 3$, placing all three sequence networks in series.",
    },
    {
      id: "qc-ee3201-u1-3",
      prompt:
        "If an impedance is $0.20\\,\\text{p.u.}$ on a $50\\,\\text{MVA}$ base, what is its per-unit value on a $100\\,\\text{MVA}$ base at the same voltage base?",
      options: ["$0.10\\,\\text{p.u.}$", "$0.20\\,\\text{p.u.}$", "$0.40\\,\\text{p.u.}$", "$0.80\\,\\text{p.u.}$"],
      correctIndex: 2,
      explanation:
        "Using $Z_{\\text{pu,new}} = Z_{\\text{pu,old}}(S_{\\text{new}}/S_{\\text{old}})(V_{\\text{old}}/V_{\\text{new}})^2$, doubling the MVA base doubles per-unit impedance to $0.40\\,\\text{p.u.}$",
    },
  ],
  "ee3104-note-1": [
    {
      id: "qc-ee3104-u1-1",
      prompt:
        "A $50\\,\\Omega$ lossless transmission line is terminated in a purely real $150\\,\\Omega$ load. What is the VSWR on the line?",
      options: ["$1.5$", "$2.0$", "$3.0$", "$4.0$"],
      correctIndex: 2,
      explanation:
        "Reflection coefficient $\\Gamma = (150-50)/(150+50) = 0.5$, giving $\\text{VSWR} = (1 + 0.5)/(1 - 0.5) = 3.0$ (or simply $Z_L / Z_0$ for $Z_L > Z_0$ real).",
    },
    {
      id: "qc-ee3104-u1-2",
      prompt:
        "When can a single $\\lambda/4$ lossless transformer section with $Z_q = \\sqrt{Z_0 Z_L}$ match a load directly to a real transmission line $Z_0$?",
      options: [
        "For any complex load $Z_L = R_L + jX_L$",
        "Only when the load at the transformer output is purely real ($Z_L = R_L$)",
        "Only when the load is a pure short circuit",
        "At DC ($f = 0\\,\\text{Hz}$) across all bandwidths",
      ],
      correctIndex: 1,
      explanation:
        "$Z_q = \\sqrt{Z_0 Z_L}$ yields a real characteristic impedance only if $Z_L$ is purely resistive; reactive loads must first be transformed along the line to a real-impedance point.",
    },
    {
      id: "qc-ee3104-u1-3",
      prompt:
        "In a good conductor ($\\sigma \\gg \\omega\\epsilon$), how does skin depth $\\delta$ scale when signal frequency $f$ increases by $4\\times$?",
      options: [
        "Skin depth doubles ($2\\delta$)",
        "Skin depth halves ($\\delta / 2$)",
        "Skin depth quarters ($\\delta / 4$)",
        "Skin depth stays constant",
      ],
      correctIndex: 1,
      explanation:
        "Because $\\delta = 1/\\sqrt{\\pi f \\mu \\sigma}$, quadrupling $f$ reduces skin depth by $\\sqrt{4} = 2\\times$ (and doubles AC surface resistance).",
    },
  ],
};

/**
 * Curated high-frequency "Common Exam Traps" per note ID for collapsible callouts.
 */
export const UNIT_EXAM_TRAPS: Record<string, UnitExamTrap[]> = {
  "ee1101-note-1": [
    {
      title: "Inverting Op-Amp Sign Error",
      detail:
        "Inverting stages carry a mandatory negative sign ($A_v = -R_f / R_{\\text{in}}$), whereas non-inverting stages yield $1 + R_f / R_1$. Also check that output does not saturate past supply rails $\\pm V_{\\text{CC}}$.",
    },
    {
      title: "Dependent Sources During $R_{\\text{Th}}$",
      detail:
        "Never deactivate controlled sources when evaluating $R_{\\text{Th}}$. Zero independent sources only and inject a $1\\,\\text{V}$ or $1\\,\\text{A}$ test source.",
    },
    {
      title: "Power Does Not Superpose",
      detail:
        "Superposition applies strictly to voltages and currents ($P \\propto v^2$). Always sum branch voltage or current first, then compute $I^2 R$.",
    },
  ],
  "ee1101-note-2": [
    {
      title: "Pre- vs Post-Switching $R_{\\text{Th}}$",
      detail:
        "Initial values $v_C(0^-)$ and $i_L(0^-)$ come from the $t < 0$ circuit, whereas $\\tau$ and final value $x(\\infty)$ come strictly from the $t > 0$ post-switching topology.",
    },
    {
      title: "Resistor Jumps at $t = 0^+$",
      detail:
        "Only $v_C$ and $i_L$ are continuous across switching. Capacitor current $i_C$ and inductor voltage $v_L$ can jump discontinuously at $t = 0^+$.",
    },
  ],
  "ee1102-note-1": [
    {
      title: "K-Map Wrap-Around & Gray Code Misses",
      detail:
        "Columns/rows follow `00, 01, 11, 10` (not `00, 01, 10, 11`), and opposite edges plus all 4 corners wrap around adjacently.",
    },
    {
      title: "Don't Care (`X`) Only Groups",
      detail:
        "Use `X` cells solely to enlarge prime implicants covering at least one `1`—never form a group made purely of `X` cells.",
    },
  ],
  "ee1102-note-2": [
    {
      title: "Slowing Clock Won't Fix Hold Violations",
      detail:
        "Hold time depends on $t_{c\\text{-}q,\\min} + t_{\\text{comb},\\min} \\ge t_{\\text{hold}} + t_{\\text{skew}}$—completely independent of $T_{\\text{clk}}$.",
    },
    {
      title: "Clock Skew Sign Flip",
      detail:
        "Positive clock skew ($T_{\\text{capture}} > T_{\\text{launch}}$) helps setup slack ($-t_{\\text{skew}}$) but tightens hold slack ($+t_{\\text{skew}}$).",
    },
  ],
  "ee2101-note-1": [
    {
      title: "$\\text{rad/s}$ vs $\\text{Hz}$ Conversion",
      detail:
        "When signals are written as $\\cos(\\omega_0 t)$ (e.g., $\\cos(200\\pi t)$), divide $\\omega_0$ by $2\\pi$ before computing Nyquist $f_{\\text{Nyq}} = 2 f_{\\max}$ in $\\text{Hz}$.",
    },
    {
      title: "Power/Product Bandwidth Expansion",
      detail:
        "Terms like $\\sin^2(\\omega t)$ or $x(t)\\cos(\\omega_0 t)$ shift/double bandwidth—expand trig identities before taking $f_{\\max}$.",
    },
    {
      title: "Final Value Theorem Pole Trap",
      detail:
        "Never apply $\\lim_{s\\to 0} sX(s)$ if $sX(s)$ has poles on the $j\\omega$-axis (like $\\cos\\omega_0 t$) or in the right-half plane.",
    },
  ],
  "ee2102-note-1": [
    {
      title: "Saturation vs Triode Boundary Condition",
      detail:
        "Always check $V_{DS} \\ge V_{GS} - V_{\\text{th}}$ (for NMOS) from the DC operating point before applying saturation $g_m$ and $I_D$ equations.",
    },
    {
      title: "Miller Sign Mistake",
      detail:
        "For inverting gain $A_v = -40$, $C_{M,\\text{in}} = C_{gd}(1 - A_v) = C_{gd}(1 + |A_v|) = 41\\,C_{gd}$—don't plug $|A_v|$ as positive into $1 - A_v$.",
    },
  ],
  "ee3101-note-1": [
    {
      title: "Circular vs Linear Aliasing",
      detail:
        "Multiplying $N$-point DFTs performs circular convolution. You must pad to $N \\ge L + M - 1$ to match linear convolution.",
    },
    {
      title: "Digital $\\omega$ vs Analog $\\Omega$ Warping",
      detail:
        "Do not substitute $\\omega_c / T_s$ directly into the analog prototype—pre-warp via $\\Omega_c = \\frac{2}{T_s}\\tan(\\omega_c / 2)$.",
    },
  ],
  "ee4102-note-1": [
    {
      title: "Path vs Stage Electrical Effort",
      detail:
        "Compute path electrical effort $H = C_{\\text{out,last}} / C_{\\text{in,first}}$ from endpoints and include branching effort $B = \\prod b_i$ for off-path loads.",
    },
    {
      title: "CMOS Inverter Input Capacitance Baseline",
      detail:
        "For equal rise/fall strength ($\\mu_n / \\mu_p \\approx 2$), a unit inverter has total input capacitance $1 + 2 = 3$ units, not $2$.",
    },
  ],
  "cs1101-unit1": [
    {
      title: "Array Decay Inside `sizeof` vs Parameters",
      detail:
        "`sizeof(arr)` gives total array bytes in its declaring block, but `sizeof(param)` inside `void f(int param[])` returns pointer size (`sizeof(int *)`).",
    },
    {
      title: "Operator Precedence: Bitwise `&` vs `==`",
      detail:
        "`x & 1 == 0` parses as `x & (1 == 0)` because `==` binds tighter than `&`. Always write `(x & 1) == 0`.",
    },
    {
      title: "Signed Left-Shift & Unsequenced Side Effects",
      detail:
        "Left-shifting negative integers or writing `i++ + ++i` triggers undefined behavior in ISO C17.",
    },
  ],
  "ee1103-note-1": [
    {
      title: "Missing Conjugate in Complex Power",
      detail:
        "Always use $S = \\mathbf{V}_{\\text{rms}}\\mathbf{I}_{\\text{rms}}^*$ so inductive lagging loads give positive reactive power $+Q$ and capacitive leading loads give $-Q$.",
    },
    {
      title: "Delta vs Star $\\sqrt{3}$ Confusion",
      detail:
        "In Star (Y), $V_L = \\sqrt{3}V_\\phi$ and $I_L = I_\\phi$; in Delta ($\\Delta$), $V_L = V_\\phi$ and $I_L = \\sqrt{3}I_\\phi$.",
    },
  ],
  "ee2201-note-1": [
    {
      title: "Port-2 Current Sign in $ABCD$ vs $Z/Y$",
      detail:
        "$ABCD$ defines $I_2$ **leaving** port 2, whereas $Z$, $Y$, and $h$ define $I_2$ **entering** port 2.",
    },
    {
      title: "Order Matters in Matrix Cascade",
      detail:
        "Transmission matrix multiplication is non-commutative: multiply $[T_1][T_2]$ left-to-right from input stage to output stage.",
    },
  ],
  "ee2202-note-1": [
    {
      title: "OC/SC Winding Side Mix-up",
      detail:
        "OC test excites the LV winding (HV open) to extract core loss $P_i$; SC test excites the HV winding (LV shorted) to extract full-load copper loss.",
    },
    {
      title: "Leading vs Lagging Voltage Regulation Sign",
      detail:
        "Use $+$ in $\\%\\text{VR} \\propto R_{e2}\\cos\\phi_2 \\pm X_{e2}\\sin\\phi_2$ for lagging pf and $-$ for leading pf (where regulation can turn negative).",
    },
  ],
  "ee3102-note-1": [
    {
      title: "Steady-State Error Without Stability Check",
      detail:
        "Never use $K_p, K_v, K_a$ final-value formulas before confirming with Routh-Hurwitz that all closed-loop poles lie strictly in the LHP.",
    },
    {
      title: "$\\text{rad/s}$ vs $\\text{Hz}$ in Bode Margins",
      detail:
        "Phase margin formulas evaluate $\\omega_{gc}$ in $\\text{rad/s}$ from $G(j\\omega)$; convert $f$ via $\\omega = 2\\pi f$ before substituting into transfer functions.",
    },
  ],
  "ee3201-note-1": [
    {
      title: "Factor of $3$ on Neutral & Fault Ground Impedance",
      detail:
        "Both neutral grounding $Z_n$ and fault ground path $Z_f$ enter the zero-sequence / SLG loop multiplied by $3$ ($3Z_n$, $3Z_f$).",
    },
    {
      title: "Voltage Base Ratio Squared",
      detail:
        "In per-unit impedance conversion, MVA base scales linearly $(S_{\\text{new}}/S_{\\text{old}})$ while kV base scales quadratically $(V_{\\text{old}}/V_{\\text{new}})^2$.",
    },
  ],
  "ee3104-note-1": [
    {
      title: "Complex Load on Quarter-Wave Transformer",
      detail:
        "$Z_q = \\sqrt{Z_0 Z_L}$ applies directly ONLY to purely resistive loads. Move reactive loads along the line to a voltage max/min first.",
    },
    {
      title: "Reflection Coefficient Phase vs Magnitude",
      detail:
        "VSWR depends only on $|\\Gamma|$, whereas input impedance $Z_{\\text{in}}(l)$ depends on the complex phase of $\\Gamma_L e^{-j2\\beta l}$.",
    },
  ],
};

export function getUnitQuickCheckQuestions(
  subject: SubjectRecord,
  note: SubjectNoteItem
): UnitQuickCheckQuestion[] {
  const direct = UNIT_QUICK_CHECKS[note.id];
  if (direct && direct.length >= 2) {
    return direct;
  }

  return [
    {
      id: `qc-fallback-${note.id}-1`,
      prompt: `Which practice best verifies results when solving problems in ${subject.name} (${note.unit})?`,
      options: [
        "Checking boundary limits, dimensional consistency, and sign conventions",
        "Ignoring initial conditions and steady-state limits",
        "Assuming linear superposition applies directly to dissipated power",
        "Omitting unit conversions between kΩ, mA, and base SI units",
      ],
      correctIndex: 0,
      explanation:
        "Validating boundary limits, units, and sign conventions catches most high-frequency exam errors immediately.",
    },
    {
      id: `qc-fallback-${note.id}-2`,
      prompt: `Where should you look first if a quick derivation in ${note.title} appears inconsistent?`,
      options: [
        "Double-check the domain/operating assumptions and reference polarities",
        "Replace every independent source with an open circuit",
        "Skip checking whether the system is stable or within linear bounds",
        "Discard all frequency-dependent reactances",
      ],
      correctIndex: 0,
      explanation:
        "Most derivation mismatches trace back to violated operating-region assumptions or flipped reference polarities.",
    },
  ];
}

export function getUnitExamTraps(note: SubjectNoteItem): UnitExamTrap[] {
  const specific = UNIT_EXAM_TRAPS[note.id];
  if (specific && specific.length > 0) {
    return specific;
  }
  return note.quickPitfalls.map((pitfall, idx) => ({
    title: `Exam Trap #${idx + 1}`,
    detail: pitfall,
  }));
}
