import type { QuizSubject } from "@/types/quiz";

export type StreamSlug = "electronics-engineering" | "electrical-engineering";

export type SubjectLevel = "Foundation" | "Intermediate" | "Advanced";

export type PracticeBankCoverage = "dedicated" | "related-fundamentals";

export type PyqExamType =
  | "Quiz Practice"
  | "Mid-Term Practice"
  | "End-Term Practice";

export type PyqQuestionType = "MCQ" | "MSQ" | "NAT" | "Analytical";

export interface PyqSampleQuestion {
  number: number;
  topic: string;
  questionType: PyqQuestionType;
  marks: number;
  prompt: string;
  approachHint: string;
  solutionSteps: string[];
  finalAnswer: string;
}

export interface PyqPaperItem {
  id: string;
  title: string;
  year: number;
  term: "Term 1" | "Term 2" | "Term 3";
  examType: PyqExamType;
  durationMinutes: number;
  marks: number;
  topicsCovered: string[];
  originalityNote: string;
  sampleQuestions: PyqSampleQuestion[];
}

export interface SubjectNoteFormula {
  label: string;
  expression: string;
  tip?: string;
}

export interface SubjectNoteSection {
  id: string;
  heading: string;
  body: string;
  formulaTitle?: string;
  formula?: string;
  callout?: string;
}

export interface SubjectNoteItem {
  id: string;
  unit: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  keyFormulas: string[];
  formulaSheet: SubjectNoteFormula[];
  quickPitfalls: string[];
  sections: SubjectNoteSection[];
}

export interface SubjectRecord {
  slug: string;
  code: string;
  name: string;
  streamSlug: StreamSlug;
  practiceSubject: QuizSubject;
  practiceBankCoverage: PracticeBankCoverage;
  semester: number;
  level: SubjectLevel;
  credits: number;
  overview: string;
  topics: string[];
  calculatorCourseCode?: string;
  pyqs: PyqPaperItem[];
  notes: SubjectNoteItem[];
}

export const SUBJECTS: SubjectRecord[] = [
  // ================= ELECTRONICS ENGINEERING =================
  {
    slug: "electronic-systems-circuits",
    code: "EE1101",
    name: "Electronic Systems Thinking and Circuits",
    streamSlug: "electronics-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "dedicated",
    semester: 1,
    level: "Foundation",
    credits: 4,
    calculatorCourseCode: "EE1101",
    overview:
      "Core resistive and reactive circuit laws, node/mesh formulations, Thévenin/Norton equivalents, first-order transient responses, and basic op-amp topologies.",
    topics: [
      "KCL, KVL & Dependent Sources",
      "Thévenin & Norton Equivalents",
      "First-Order RC / RL Transients",
      "Ideal Op-Amp Inverting & Non-Inverting Stages",
    ],
    pyqs: [
      {
        id: "ee1101-pyq-2025-et",
        title: "End-Term Practice Set — DC Networks & Transients",
        year: 2025,
        term: "Term 2",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Node Voltage",
          "Thévenin Equivalent",
          "RC Step Response",
        ],
        originalityNote:
          "Original practice set modeled on standard circuit analysis problem patterns.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Thévenin Equivalent",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "A $12\\,\\text{V}$ ideal DC source feeds a $4\\,\\text{k}\\Omega$ series resistor connected to a parallel combination of $6\\,\\text{k}\\Omega$ and $3\\,\\text{k}\\Omega$ resistors. Determine the Thévenin equivalent $(V_{\\text{Th}}, R_{\\text{Th}})$ seen across the $3\\,\\text{k}\\Omega$ load terminals.",
            approachHint:
              "Remove the $3\\,\\text{k}\\Omega$ load, compute the open-circuit voltage divider $V_{\\text{Th}} = 7.2\\,\\text{V}$, then deactivate the source to find $R_{\\text{Th}} = 4\\,\\text{k}\\Omega \\parallel 6\\,\\text{k}\\Omega = 2.4\\,\\text{k}\\Omega$.",
            solutionSteps: [
              "Disconnect the $3\\,\\text{k}\\Omega$ load branch so the remaining network is a simple series divider of $4\\,\\text{k}\\Omega$ and $6\\,\\text{k}\\Omega$ across $12\\,\\text{V}$.",
              "Evaluate the open-circuit voltage across the $6\\,\\text{k}\\Omega$ resistor: $$V_{\\text{Th}} = V_{\\text{oc}} = 12 \\times \\frac{6\\,\\text{k}\\Omega}{4\\,\\text{k}\\Omega + 6\\,\\text{k}\\Omega} = 7.2\\,\\text{V}$$",
              "Deactivate the independent $12\\,\\text{V}$ voltage source by replacing it with a short circuit and evaluate the equivalent resistance looking back from the load port: $$R_{\\text{Th}} = 4\\,\\text{k}\\Omega \\parallel 6\\,\\text{k}\\Omega = \\frac{4 \\times 6}{4 + 6} = 2.4\\,\\text{k}\\Omega$$",
            ],
            finalAnswer: "$V_{\\text{Th}} = 7.2\\,\\text{V},\\quad R_{\\text{Th}} = 2.4\\,\\text{k}\\Omega$",
          },
          {
            number: 2,
            topic: "RC Step Response",
            questionType: "NAT",
            marks: 12,
            prompt:
              "An initially uncharged $10\\,\\mu\\text{F}$ capacitor charges through a $20\\,\\text{k}\\Omega$ resistor from a $5\\,\\text{V}$ step input applied at $t = 0$. Find the time constant $\\tau$ and the capacitor voltage $v_C(t)$ at $t = 0.2\\,\\text{s}$.",
            approachHint:
              "Compute $\\tau = RC = 0.2\\,\\text{s}$ and apply $v_C(t) = V_{\\infty} + (V_0 - V_{\\infty})e^{-t/\\tau}$.",
            solutionSteps: [
              "Calculate the RC time constant: $$\\tau = R C = (20 \\times 10^3\\,\\Omega)(10 \\times 10^{-6}\\,\\text{F}) = 0.2\\,\\text{s}$$",
              "Identify initial and steady-state boundary values: $v_C(0^+) = v_C(0^-) = 0\\,\\text{V}$ and $v_C(\\infty) = 5\\,\\text{V}$.",
              "Substitute into the first-order step response equation at $t = 0.2\\,\\text{s} = \\tau$: $$v_C(0.2) = 5\\left(1 - e^{-0.2/0.2}\\right) = 5(1 - e^{-1}) \\approx 3.16\\,\\text{V}$$",
            ],
            finalAnswer: "$\\tau = 0.2\\,\\text{s},\\quad v_C(0.2\\,\\text{s}) \\approx 3.16\\,\\text{V}$",
          },
          {
            number: 3,
            topic: "Nodal Analysis",
            questionType: "Analytical",
            marks: 8,
            prompt:
              "A node $v_A$ is tied to a $+10\\,\\text{V}$ rail via $2\\,\\text{k}\\Omega$, to ground via $4\\,\\text{k}\\Omega$, and receives a $1.5\\,\\text{mA}$ current source entering $v_A$. Write the nodal KCL equation and solve for $v_A$.",
            approachHint:
              "Sum leaving currents at $v_A$ in $\\text{mA}$ using $\\text{k}\\Omega$ resistances: $(v_A - 10)/2 + v_A/4 - 1.5 = 0$.",
            solutionSteps: [
              "Apply Kirchhoff's Current Law at node $v_A$ (currents leaving positive, resistances in $\\text{k}\\Omega$, currents in $\\text{mA}$): $$\\frac{v_A - 10}{2} + \\frac{v_A}{4} = 1.5$$",
              "Multiply through by $4$ to clear denominators: $$2(v_A - 10) + v_A = 6 \\implies 3v_A - 20 = 6$$",
              "Solve for node potential: $$v_A = \\frac{26}{3} \\approx 8.67\\,\\text{V}$$",
            ],
            finalAnswer: "$v_A = \\frac{26}{3}\\,\\text{V} \\approx 8.67\\,\\text{V}$",
          },
        ],
      },
      {
        id: "ee1101-pyq-2024-mt",
        title: "Mid-Term Practice Set — Nodal Analysis & Op-Amps",
        year: 2024,
        term: "Term 1",
        examType: "Mid-Term Practice",
        durationMinutes: 90,
        marks: 50,
        topicsCovered: [
          "Supernode Method",
          "Maximum Power Transfer",
          "Op-Amp Summing",
        ],
        originalityNote:
          "Modified practice questions prepared for concept reinforcement.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Maximum Power Transfer",
            questionType: "NAT",
            marks: 8,
            prompt:
              "State the condition for maximum DC power transfer to a resistive load $R_L$ connected across a network with $V_{\\text{Th}} = 10\\,\\text{V}$ and $R_{\\text{Th}} = 50\\,\\Omega$, and compute $P_{\\max}$.",
            approachHint:
              "Match $R_L = R_{\\text{Th}} = 50\\,\\Omega$ and use $P_{\\max} = V_{\\text{Th}}^2 / (4R_{\\text{Th}})$.",
            solutionSteps: [
              "Set the derivative $\\frac{dP_L}{dR_L} = 0$ for $P_L = \\left(\\frac{V_{\\text{Th}}}{R_{\\text{Th}} + R_L}\\right)^2 R_L$, yielding $R_L = R_{\\text{Th}} = 50\\,\\Omega$.",
              "Compute maximum power delivered to the load: $$P_{\\max} = \\frac{V_{\\text{Th}}^2}{4 R_{\\text{Th}}} = \\frac{10^2}{4 \\times 50} = \\frac{100}{200} = 0.5\\,\\text{W}$$",
            ],
            finalAnswer: "$R_L = 50\\,\\Omega,\\quad P_{\\max} = 0.5\\,\\text{W}$",
          },
          {
            number: 2,
            topic: "Ideal Op-Amp",
            questionType: "MCQ",
            marks: 8,
            prompt:
              "An ideal inverting summing amplifier uses $R_f = 20\\,\\text{k}\\Omega$ with two input branches $R_1 = 5\\,\\text{k}\\Omega$ ($V_1 = +1.2\\,\\text{V}$) and $R_2 = 10\\,\\text{k}\\Omega$ ($V_2 = -0.8\\,\\text{V}$). Find the output voltage $V_{\\text{out}}$ assuming linear operation within $\\pm 12\\,\\text{V}$ rails.",
            approachHint:
              "Use virtual ground $V_- = 0\\,\\text{V}$ and sum currents into the inverting node.",
            solutionSteps: [
              "Because the non-inverting input is grounded and negative feedback holds the op-amp in its linear region, $V_- = V_+ = 0\\,\\text{V}$.",
              "Apply KCL at the summing junction: $$\\frac{V_1}{R_1} + \\frac{V_2}{R_2} + \\frac{V_{\\text{out}}}{R_f} = 0$$",
              "Solve for $V_{\\text{out}}$: $$V_{\\text{out}} = -\\left(\\frac{20}{5}(1.2) + \\frac{20}{10}(-0.8)\\right) = -(4.8 - 1.6) = -3.2\\,\\text{V}$$",
            ],
            finalAnswer: "$V_{\\text{out}} = -3.2\\,\\text{V}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee1101-note-1",
        unit: "Unit 1",
        title: "Network Theorems & Equivalent Circuits",
        summary:
          "Step-by-step guide to nodal equations, source transformations, superposition, and Thévenin/Norton reduction with dependent sources.",
        readTimeMinutes: 12,
        keyFormulas: [
          "$V_{\\text{Th}} = V_{\\text{oc}}$ across open output terminals",
          "$R_{\\text{Th}} = \\frac{V_{\\text{oc}}}{I_{\\text{sc}}}$ (valid even with dependent sources)",
          "$P_{\\max} = \\frac{V_{\\text{Th}}^2}{4 R_{\\text{Th}}}$ when $R_L = R_{\\text{Th}}$",
        ],
        formulaSheet: [
          {
            label: "Source Transformation",
            expression: "$$I_s = \\frac{V_s}{R_s}, \\qquad V_s = I_s R_s$$",
            tip: "Series resistor $R_s$ moves to parallel across the current source.",
          },
          {
            label: "Thévenin Resistance (Test Source)",
            expression: "$$R_{\\text{Th}} = \\frac{V_{\\text{test}}}{I_{\\text{test}}}$$",
            tip: "Deactivate independent sources only; keep dependent sources active.",
          },
          {
            label: "Norton Current & Resistance",
            expression: "$$I_N = I_{\\text{sc}} = \\frac{V_{\\text{Th}}}{R_{\\text{Th}}}, \\qquad R_N = R_{\\text{Th}}$$",
          },
          {
            label: "Maximum Power Transfer",
            expression: "$$R_L = R_{\\text{Th}} \\implies P_{\\max} = \\frac{V_{\\text{Th}}^2}{4 R_{\\text{Th}}}$$",
            tip: "Power transfer efficiency at $P_{\\max}$ is exactly $50\\%$.",
          },
        ],
        quickPitfalls: [
          "Never zero out controlled (dependent) sources when finding $R_{\\text{Th}}$.",
          "Superposition applies only to linear responses (voltage/current), never directly to power ($P \\propto v^2$).",
          "When applying a supernode around a floating voltage source, write both the KCL supernode equation and the constraint equation $v_+ - v_- = V_s$.",
        ],
        sections: [
          {
            id: "ee1101-u1-nodal",
            heading: "Nodal Analysis & Supernodes",
            body: "Choose a clear reference node (ground) and assign node voltages $v_1, v_2, \\dots, v_n$ relative to it. Write KCL at every non-reference node. Whenever an independent or dependent voltage source connects two non-reference nodes, wrap both nodes inside a supernode, write one combined KCL equation, and pair it with the branch voltage constraint.",
            formulaTitle: "Standard KCL Nodal Form",
            formula: "$$\\sum_{k \\in \\mathcal{N}(i)} \\frac{v_i - v_k}{R_{ik}} = I_{\\text{in}, i}$$",
            callout:
              "Using conductances in $\\text{mS}$ (or $\\text{k}\\Omega$ with $\\text{mA}$) prevents factor-of-1000 arithmetic slips.",
          },
          {
            id: "ee1101-u1-source-tx",
            heading: "Source Transformation & Superposition",
            body: "A practical voltage source ($V_s$ in series with $R_s$) converts directly to an equivalent current source ($I_s = V_s / R_s$ in parallel with $R_s$). Under superposition in linear networks, evaluate the contribution of one independent source at a time by shorting other independent voltage sources and opening other independent current sources.",
            formulaTitle: "Linear Superposition Principle",
            formula: "$$y_{\\text{total}} = \\sum_{k=1}^{M} y^{(k)} \\quad \\text{(for voltage or current only)}$$",
          },
          {
            id: "ee1101-u1-thevenin",
            heading: "Thévenin & Norton with Dependent Sources",
            body: "To reduce any linear one-port network containing dependent sources, compute $V_{\\text{oc}}$ with the load removed and either find $I_{\\text{sc}}$ or apply an external $1\\,\\text{V}$ test source at the port after zeroing independent sources. The ratio $V_{\\text{test}} / I_{\\text{test}}$ gives exact $R_{\\text{Th}}$, which can even be negative in active feedback networks.",
            formulaTitle: "Port Equivalence",
            formula: "$$R_{\\text{Th}} = \\frac{V_{\\text{oc}}}{I_{\\text{sc}}} = \\left.\\frac{V_{\\text{test}}}{I_{\\text{test}}}\\right|_{\\text{indep. sources} = 0}$$",
          },
          {
            id: "ee1101-u1-max-power",
            heading: "Maximum Power Transfer Criterion",
            body: "Varying a purely resistive load $R_L$ connected across a fixed Thévenin source maximizes load dissipation when $R_L = R_{\\text{Th}}$. Note that maximizing power to the load differs from maximizing efficiency, which approaches $100\\%$ only as $R_L \\gg R_{\\text{Th}}$.",
            formulaTitle: "Maximum Load Dissipation",
            formula: "$$P_{\\max} = \\frac{V_{\\text{Th}}^2}{4 R_{\\text{Th}}}, \\qquad \\eta = \\frac{R_L}{R_L + R_{\\text{Th}}}$$",
          },
        ],
      },
      {
        id: "ee1101-note-2",
        unit: "Unit 2",
        title: "First-Order RC and RL Transient Response",
        summary:
          "Natural and forced responses using initial value, final steady-state value, and time-constant inspection.",
        readTimeMinutes: 10,
        keyFormulas: [
          "$\\tau_{RC} = R_{\\text{Th}} C$",
          "$\\tau_{RL} = \\frac{L}{R_{\\text{Th}}}$",
          "$x(t) = x(\\infty) + \\left[x(0^+) - x(\\infty)\\right] e^{-t/\\tau}$",
        ],
        formulaSheet: [
          {
            label: "Universal First-Order Step Solution",
            expression: "$$x(t) = x(\\infty) + \\left[x(0^+) - x(\\infty)\\right]e^{-t/\\tau}$$",
            tip: "Valid for any voltage or current in a single-storage-element network after switching.",
          },
          {
            label: "Time Constants",
            expression: "$$\\tau_{RC} = R_{\\text{Th}}C, \\qquad \\tau_{RL} = \\frac{L}{R_{\\text{Th}}}$$",
          },
          {
            label: "Stored Energy",
            expression: "$$W_C = \\frac{1}{2}Cv_C^2, \\qquad W_L = \\frac{1}{2}Li_L^2$$",
          },
        ],
        quickPitfalls: [
          "Capacitor voltage $v_C$ and inductor current $i_L$ are continuous across $t=0$; resistor currents and voltages can jump instantaneously.",
          "Always compute $R_{\\text{Th}}$ in the post-switching circuit configuration ($t > 0$).",
        ],
        sections: [
          {
            id: "ee1101-u2-continuity",
            heading: "Continuity of State Variables",
            body: "In finite-energy networks without impulsive currents or voltages, capacitor voltage $v_C(t)$ and inductor current $i_L(t)$ remain continuous across any switching instant: $v_C(0^+) = v_C(0^-)$ and $i_L(0^+) = i_L(0^-)$. Solve DC steady state just before switching ($t = 0^-$) by treating capacitors as open circuits and inductors as short circuits.",
            formulaTitle: "Boundary Continuity",
            formula: "$$v_C(0^+) = v_C(0^-), \\qquad i_L(0^+) = i_L(0^-)$$",
          },
          {
            id: "ee1101-u2-steady",
            heading: "Post-Switching Steady State & Time Constant",
            body: "For $t > 0$, analyze the switched topology to obtain the final forced value $x(\\infty)$ and the Thévenin resistance $R_{\\text{Th}}$ seen by the energy storage element. Combine $x(0^+)$, $x(\\infty)$, and $\\tau$ into the unified exponential solution without re-integrating the differential equation each time.",
            formulaTitle: "Unified Exponential Formula",
            formula: "$$x(t) = x(\\infty) + \\left[x(0^+) - x(\\infty)\\right]e^{-t/\\tau}, \\quad t \\ge 0$$",
            callout:
              "Checkpoints: at $t = \\tau$, $63.2\\%$ of the transition occurs; at $t = 5\\tau$, $99.3\\%$ is complete.",
          },
          {
            id: "ee1101-u2-non-state",
            heading: "Finding Non-State Currents and Voltages",
            body: "Once $v_C(t)$ or $i_L(t)$ is known, find any other resistor current or terminal voltage at $t = 0^+$ by replacing the capacitor with a constant voltage source $v_C(0^+)$ (or the inductor with a current source $i_L(0^+)$) and solving a simple resistive circuit.",
          },
        ],
      },
    ],
  },
  {
    slug: "digital-systems",
    code: "EE1102",
    name: "Digital Systems",
    streamSlug: "electronics-engineering",
    practiceSubject: "Digital Logic & Systems",
    practiceBankCoverage: "dedicated",
    semester: 2,
    level: "Foundation",
    credits: 4,
    calculatorCourseCode: "EE1102",
    overview:
      "Number systems, Boolean simplification, Karnaugh maps, combinational MSI blocks, flip-flops, synchronous counters, and finite state machine synthesis.",
    topics: [
      "Boolean Algebra & K-Map Minimization",
      "Multiplexers, Decoders & Adders",
      "Latches, Flip-Flops & Timing Constraints",
      "Mealy & Moore Finite State Machines",
    ],
    pyqs: [
      {
        id: "ee1102-pyq-2025-et",
        title: "End-Term Practice Set — Combinational & Sequential Logic",
        year: 2025,
        term: "Term 1",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "4-Variable K-Map",
          "Timing Closure",
          "Bitwise C Masking",
        ],
        originalityNote:
          "Original practice problems covering core digital logic design skills.",
        sampleQuestions: [
          {
            number: 1,
            topic: "4-Variable K-Map",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "Minimize the Boolean function $f(A, B, C, D) = \\sum m(0, 2, 5, 7, 8, 10, 13, 15)$ into minimal Sum-of-Products (SOP) form using a Karnaugh map.",
            approachHint:
              "Group the four corners $(0, 2, 8, 10)$ into $\\overline{B}\\,\\overline{D}$ and the central $2 \\times 2$ quad $(5, 7, 13, 15)$ into $BD$.",
            solutionSteps: [
              "Arrange the 4-variable K-map in Gray code order ($00, 01, 11, 10$) for both $AB$ rows and $CD$ columns.",
              "Group the four wrap-around corners $m_0, m_2, m_8, m_{10}$: both $B=0$ and $D=0$ stay constant, producing the prime implicant $\\overline{B}\\,\\overline{D}$.",
              "Group the central quad $m_5, m_7, m_{13}, m_{15}$: both $B=1$ and $D=1$ stay constant, producing $BD$.",
              "Since all 8 minterms are covered by two essential prime implicants, the minimal SOP is $f = \\overline{B}\\,\\overline{D} + BD = B \\odot D$.",
            ],
            finalAnswer: "$f(A, B, C, D) = \\overline{B}\\,\\overline{D} + BD$",
          },
          {
            number: 2,
            topic: "Synchronous Timing",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A synchronous register-to-register path has flip-flop clock-to-Q delay $t_{cq} = 2\\,\\text{ns}$, combinational delay $t_{\\text{comb}} = 7\\,\\text{ns}$, and setup time $t_{\\text{su}} = 1.5\\,\\text{ns}$ (zero clock skew). Compute the maximum safe clock frequency $f_{\\max}$.",
            approachHint:
              "Sum launch delay, combinational propagation, and capture setup requirement to find $T_{\\min}$.",
            solutionSteps: [
              "Write the setup timing constraint for zero skew: $$T_{\\text{clk}} \\ge t_{cq} + t_{\\text{comb}} + t_{\\text{su}}$$",
              "Substitute the given delays: $$T_{\\min} = 2 + 7 + 1.5 = 10.5\\,\\text{ns}$$",
              "Invert to obtain the maximum clock frequency: $$f_{\\max} = \\frac{1}{10.5 \\times 10^{-9}\\,\\text{s}} \\approx 95.24\\,\\text{MHz}$$",
            ],
            finalAnswer: "$f_{\\max} \\approx 95.24\\,\\text{MHz}$",
          },
          {
            number: 3,
            topic: "Hardware Bitwise Logic",
            questionType: "NAT",
            marks: 8,
            prompt:
              "Determine the unsigned 8-bit integer value printed by the following C hardware-register check:\n\n```c\nunsigned char reg = 0x3A;\nreg = (reg & 0xF0) | ((reg & 0x0F) ^ 0x05);\nprintf(\"%u\\n\", reg);\n```",
            approachHint:
              "Split `0x3A` into upper nibble `0x30` and lower nibble `0x0A`, XOR the lower nibble with `0x05`, then recombine.",
            solutionSteps: [
              "Convert `0x3A` to binary: `0011 1010`. The upper nibble mask `reg & 0xF0` preserves `0x30` (`0011 0000`).",
              "The lower nibble `reg & 0x0F` equals `0x0A` (`1010`). Performing XOR with `0x05` (`0101`) flips all four bits: `1010 ^ 0101 = 1111` (`0x0F`).",
              "Combining via bitwise OR gives `0x30 | 0x0F = 0x3F`, which in decimal is $3 \\times 16 + 15 = 63$.",
            ],
            finalAnswer: "`63` (`0x3F`)",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee1102-note-1",
        unit: "Unit 1",
        title: "Boolean Minimization & Combinational Building Blocks",
        summary:
          "SOP/POS canonical forms, prime implicants, don't-care conditions, and implementing arbitrary functions using multiplexers and decoders.",
        readTimeMinutes: 11,
        keyFormulas: [
          "Absorption: $A + \\overline{A}B = A + B$",
          "De Morgan: $\\overline{A + B} = \\overline{A}\\cdot\\overline{B},\\quad \\overline{A\\cdot B} = \\overline{A} + \\overline{B}$",
          "A $2^n:1$ MUX realizes any $(n+1)$-variable Boolean function",
        ],
        formulaSheet: [
          {
            label: "De Morgan's Theorems",
            expression: "$$\\overline{A + B} = \\overline{A}\\cdot\\overline{B}, \\qquad \\overline{A\\cdot B} = \\overline{A} + \\overline{B}$$",
          },
          {
            label: "Consensus Theorem",
            expression: "$$AB + \\overline{A}C + BC = AB + \\overline{A}C$$",
            tip: "Retaining the consensus term $BC$ prevents static-1 hazards.",
          },
          {
            label: "Shannon Expansion",
            expression: "$$F(A, B, \\dots) = \\overline{A}\\,F(0, B, \\dots) + A\\,F(1, B, \\dots)$$",
          },
        ],
        quickPitfalls: [
          "Always verify Gray-code column/row order (`00, 01, 11, 10`) on Karnaugh maps before grouping.",
          "Include Don't Care (`X`) cells only when they enlarge a group of `1`s—never form a group made purely of `X`s.",
        ],
        sections: [
          {
            id: "ee1102-u1-canonical",
            heading: "Canonical Forms & Algebraic Identities",
            body: "Any Boolean function can be uniquely expressed as a sum of minterms ($\\sum m$) or product of maxterms ($\\prod M$). Dual conversions swap AND with OR and $0$ with $1$, while De Morgan's rules translate SOP logic directly into all-NAND networks and POS logic into all-NOR networks.",
            formulaTitle: "Complement & Minterm Duality",
            formula: "$$\\overline{\\sum m(i)} = \\prod M(i)$$",
          },
          {
            id: "ee1102-u1-kmap",
            heading: "Karnaugh Map Prime Implicant Strategy",
            body: "Every rectangular power-of-two group of size $2^k$ inside an $n$-variable Karnaugh map eliminates $k$ variables, yielding a product term with $n - k$ literals. Identify essential prime implicants (groups covering at least one minterm no other implicant covers) before picking minimal remaining terms.",
            callout:
              "Remember opposite edges and all four corners wrap around adjacently in 3- and 4-variable K-maps.",
          },
          {
            id: "ee1102-u1-mux",
            heading: "Multiplexer Function Realization",
            body: "To realize an $(n+1)$-variable function using a $2^n:1$ multiplexer, connect $n$ variables to the select lines and express each data input line in terms of the single folded variable $V$ as $0$, $1$, $V$, or $\\overline{V}$.",
            formulaTitle: "Shannon MUX Decomposition",
            formula: "$$F = \\sum_{k=0}^{2^n - 1} m_k(\\text{select}) \\cdot D_k(V)$$",
          },
          {
            id: "ee1102-u1-add",
            heading: "Carry Lookahead & Arithmetic Logic",
            body: "Ripple-carry adders suffer $O(n)$ carry delay. Carry-lookahead logic defines bit generate $G_i = A_i B_i$ and propagate $P_i = A_i \\oplus B_i$ signals so carries resolve in $O(\\log n)$ gate levels: $C_{i+1} = G_i + P_i C_i$.",
          },
        ],
      },
      {
        id: "ee1102-note-2",
        unit: "Unit 2",
        title: "Flip-Flops, Timing Margins & FSM Design",
        summary:
          "Setup/hold timing equations, excitation tables for D/JK/T flip-flops, and state reduction workflows.",
        readTimeMinutes: 13,
        keyFormulas: [
          "Setup: $T_{\\text{clk}} \\ge t_{c\\text{-}q,\\max} + t_{\\text{comb},\\max} + t_{\\text{setup}} - t_{\\text{skew}}$",
          "Hold: $t_{c\\text{-}q,\\min} + t_{\\text{comb},\\min} \\ge t_{\\text{hold}} + t_{\\text{skew}}$",
          "JK Characteristic: $Q^+ = J\\overline{Q} + \\overline{K}Q$",
        ],
        formulaSheet: [
          {
            label: "Setup Time Inequality",
            expression: "$$T_{\\text{clk}} \\ge t_{c\\text{-}q,\\max} + t_{\\text{comb},\\max} + t_{\\text{su}} - t_{\\text{skew}}$$",
            tip: "Positive skew ($T_{\\text{capture}} > T_{\\text{launch}}$) relaxes setup time.",
          },
          {
            label: "Hold Time Inequality",
            expression: "$$t_{c\\text{-}q,\\min} + t_{\\text{comb},\\min} \\ge t_{\\text{hold}} + t_{\\text{skew}}$$",
            tip: "Hold time is independent of clock period $T_{\\text{clk}}$.",
          },
          {
            label: "Flip-Flop Next States",
            expression: "$$Q^+_D = D,\\quad Q^+_T = T \\oplus Q,\\quad Q^+_{JK} = J\\overline{Q} + \\overline{K}Q$$",
          },
        ],
        quickPitfalls: [
          "Lowering clock frequency NEVER fixes a hold violation.",
          "In a Moore FSM, outputs depend only on present state, adding one cycle of latency compared to Mealy.",
        ],
        sections: [
          {
            id: "ee1102-u2-ff",
            heading: "Flip-Flop Characteristic & Excitation Tables",
            body: "D flip-flops simplify next-state synthesis ($D = Q^+$), T flip-flops toggle whenever $T = 1$ (ideal for binary counters), and JK flip-flops eliminate the invalid SR state by toggling when $J = K = 1$.",
          },
          {
            id: "ee1102-u2-timing",
            heading: "Setup & Hold Timing Closure",
            body: "Data launched by a clock edge must arrive at the next register at least $t_{\\text{setup}}$ before the subsequent edge, while the newly launched transition must not race through faster than $t_{\\text{hold}}$ after the active edge.",
            formulaTitle: "Clock Skew Impact",
            formula: "$$T_{\\min} = t_{c\\text{-}q,\\max} + t_{\\text{comb},\\max} + t_{\\text{su}} - t_{\\text{skew}}$$",
          },
          {
            id: "ee1102-u2-fsm",
            heading: "Moore vs. Mealy Finite State Machines",
            body: "Moore outputs depend exclusively on the present state flip-flops, providing synchronous glitch-free outputs. Mealy outputs depend on both present state and current inputs, enabling immediate reaction and often fewer total states.",
          },
        ],
      },
    ],
  },
  {
    slug: "signals-and-systems",
    code: "EE2101",
    name: "Signals and Systems",
    streamSlug: "electronics-engineering",
    practiceSubject: "Engineering Math",
    practiceBankCoverage: "related-fundamentals",
    semester: 3,
    level: "Intermediate",
    credits: 5,
    calculatorCourseCode: "EE2101",
    overview:
      "Continuous- and discrete-time system properties, convolution, Fourier series and transforms, Laplace and Z-transforms, and sampling theory.",
    topics: [
      "Linearity, Time-Invariance & BIBO Stability",
      "Continuous & Discrete Convolution",
      "Fourier Series, CTFT & DTFT",
      "Laplace & Z-Transform ROC Analysis",
    ],
    pyqs: [
      {
        id: "ee2101-pyq-2025-et",
        title: "End-Term Practice Set — Transforms & LTI Systems",
        year: 2025,
        term: "Term 2",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Z-Transform ROC",
          "Nyquist Sampling Rate",
          "Convolution Integral",
        ],
        originalityNote:
          "Original analytical problems designed to test transform intuition.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Z-Transform ROC",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "A causal LTI system has impulse response $h[n] = (0.5)^n u[n] - 2(0.25)^n u[n]$. Determine $H(z)$, its Region of Convergence (ROC), and whether the system is BIBO stable.",
            approachHint:
              "Transform each right-sided geometric term and take the intersection of their ROCs.",
            solutionSteps: [
              "Apply the standard Z-transform pair $a^n u[n] \\longleftrightarrow \\frac{1}{1 - a z^{-1}}$ with ROC $|z| > |a|$ to both terms: $$H(z) = \\frac{1}{1 - 0.5z^{-1}} - \\frac{2}{1 - 0.25z^{-1}}$$",
              "Combine over a common denominator: $$H(z) = \\frac{(1 - 0.25z^{-1}) - 2(1 - 0.5z^{-1})}{(1 - 0.5z^{-1})(1 - 0.25z^{-1})} = \\frac{-1 + 0.75z^{-1}}{(1 - 0.5z^{-1})(1 - 0.25z^{-1})}$$",
              "Intersect the two causal ROCs ($|z| > 0.5$ and $|z| > 0.25$), giving overall ROC $|z| > 0.5$. Because the unit circle $|z| = 1$ lies inside $|z| > 0.5$, the system is BIBO stable.",
            ],
            finalAnswer:
              "$H(z) = \\frac{-1 + 0.75z^{-1}}{(1 - 0.5z^{-1})(1 - 0.25z^{-1})},\\; \\text{ROC: } |z| > 0.5,\\; \\text{BIBO Stable}$",
          },
          {
            number: 2,
            topic: "Nyquist Sampling",
            questionType: "NAT",
            marks: 8,
            prompt:
              "A continuous signal is given by $x(t) = 3\\cos(200\\pi t) + 2\\sin^2(300\\pi t)$. Determine the minimum Nyquist sampling rate $f_{\\text{Nyq}}$ in $\\text{Hz}$ required to prevent aliasing.",
            approachHint:
              "Expand $\\sin^2(\\theta) = \\frac{1}{2}(1 - \\cos 2\\theta)$ first to identify the highest frequency component.",
            solutionSteps: [
              "Rewrite $\\sin^2(300\\pi t)$ using the double-angle identity: $$2\\sin^2(300\\pi t) = 1 - \\cos(600\\pi t)$$",
              "Identify the frequencies in $x(t)$: $f_1 = \\frac{200\\pi}{2\\pi} = 100\\,\\text{Hz}$ and $f_2 = \\frac{600\\pi}{2\\pi} = 300\\,\\text{Hz}$, so $f_{\\max} = 300\\,\\text{Hz}$.",
              "Apply the Nyquist rate formula: $$f_{\\text{Nyq}} = 2 f_{\\max} = 2 \\times 300 = 600\\,\\text{Hz}$$",
            ],
            finalAnswer: "$f_{\\text{Nyq}} = 600\\,\\text{Hz}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee2101-note-1",
        unit: "Unit 1",
        title: "LTI System Characterization & Transform Rules",
        summary:
          "Testing linearity, time-invariance, causality, and stability directly from impulse response $h(t)$ or $h[n]$ and transform ROCs.",
        readTimeMinutes: 14,
        keyFormulas: [
          "$y(t) = \\int_{-\\infty}^{\\infty} x(\\tau) h(t - \\tau)\\,d\\tau$",
          "BIBO Stable $\\iff \\int_{-\\infty}^{\\infty} |h(t)|\\,dt < \\infty$",
          "Causal $\\iff h(t) = 0$ for $t < 0$",
        ],
        formulaSheet: [
          {
            label: "Convolution Integral & Sum",
            expression: "$$y(t) = x(t)*h(t) = \\int_{-\\infty}^{\\infty} x(\\tau)h(t-\\tau)\\,d\\tau, \\qquad y[n] = \\sum_{k=-\\infty}^{\\infty} x[k]h[n-k]$$",
          },
          {
            label: "BIBO Stability Condition",
            expression: "$$\\int_{-\\infty}^{\\infty} |h(t)|\\,dt < \\infty \\quad \\text{or} \\quad \\sum_{n=-\\infty}^{\\infty} |h[n]| < \\infty$$",
            tip: "Equivalent to the $j\\omega$-axis (Laplace) or unit circle $|z|=1$ (Z-transform) lying inside the ROC.",
          },
          {
            label: "CTFT Parseval Energy",
            expression: "$$\\int_{-\\infty}^{\\infty} |x(t)|^2\\,dt = \\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty} |X(j\\omega)|^2\\,d\\omega$$",
          },
          {
            label: "Nyquist Sampling Criterion",
            expression: "$$f_s > 2 f_{\\max} \\qquad (\\omega_s > 2\\omega_{\\max})$$",
          },
        ],
        quickPitfalls: [
          "For products or powers of bandlimited signals (like $x^2(t)$ or $x(t)\\cos\\omega_0 t$), always compute the new maximum bandwidth before doubling.",
          "The Final Value Theorem holds ONLY if all poles of $sX(s)$ lie strictly in the left-half $s$-plane ($\\operatorname{Re}(s) < 0$).",
        ],
        sections: [
          {
            id: "ee2101-u1-lti",
            heading: "Linearity, Time-Invariance & Memory",
            body: "A system is linear if it satisfies additivity and homogeneity (note that a non-zero offset $y(t) = 2x(t) + 1$ fails homogeneity and is non-linear). Time-invariance requires that delaying the input by $t_0$ produces an identical shift $y(t - t_0)$ in the output without scaling time.",
          },
          {
            id: "ee2101-u1-impulse",
            heading: "Impulse Response Shortcuts",
            body: "For any LTI system, causality and BIBO stability reduce directly to support and absolute summability/integrability checks on the impulse response $h(t)$ or $h[n]$. Convolving any signal $x(t)$ with a shifted impulse $\\delta(t - t_0)$ simply shifts the signal to $x(t - t_0)$.",
            formulaTitle: "Impulse Sifting & Convolution",
            formula: "$$x(t) * \\delta(t - t_0) = x(t - t_0)$$",
          },
          {
            id: "ee2101-u1-roc",
            heading: "Laplace & Z-Transform ROC Rules",
            body: "A rational transfer function alone is ambiguous without its Region of Convergence (ROC). Causal systems take right-sided ROCs outside the rightmost pole ($\\operatorname{Re}(s) > \\sigma_{\\max}$ or $|z| > r_{\\max}$), whereas BIBO stability requires the ROC to contain the imaginary axis $\\operatorname{Re}(s) = 0$ or unit circle $|z| = 1$.",
            callout:
              "A causal AND BIBO-stable rational system must have all poles strictly inside the LHP ($\\operatorname{Re}(p_k)<0$) or unit circle ($|p_k|<1$).",
          },
          {
            id: "ee2101-u1-sampling",
            heading: "Sampling & Aliasing Prevention",
            body: "Uniform sampling replicates the continuous-time spectrum at integer multiples of the sampling frequency $f_s$. Spectral replicas remain separated without overlap only when $f_s > 2 f_{\\max}$, allowing ideal low-pass reconstruction.",
          },
        ],
      },
    ],
  },
  {
    slug: "analog-electronic-systems",
    code: "EE2102",
    name: "Analog Electronic Systems",
    streamSlug: "electronics-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "related-fundamentals",
    semester: 4,
    level: "Intermediate",
    credits: 4,
    calculatorCourseCode: "EE2102",
    overview:
      "Diode circuits, BJT/MOSFET biasing and small-signal models, multistage amplifiers, frequency response, feedback topologies, and oscillators.",
    topics: [
      "Diode Clippers, Clampers & Regulators",
      "MOSFET & BJT Small-Signal Amplifiers",
      "Miller Effect & High-Frequency Poles",
      "Negative Feedback & Stability",
    ],
    pyqs: [
      {
        id: "ee2102-pyq-2025-mt",
        title: "Mid-Term Practice Set — Small-Signal MOSFET & BJT Amplifiers",
        year: 2025,
        term: "Term 1",
        examType: "Mid-Term Practice",
        durationMinutes: 90,
        marks: 50,
        topicsCovered: [
          "Common-Source Gain",
          "Source Degeneration",
          "Miller Capacitance",
        ],
        originalityNote:
          "Original design-focused practice problems on analog gain stages.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Common-Source Gain",
            questionType: "NAT",
            marks: 10,
            prompt:
              "An NMOS common-source stage is biased in saturation with transconductance $g_m = 4\\,\\text{mA/V}$, output resistance $r_o = 50\\,\\text{k}\\Omega$, and drain resistor $R_D = 10\\,\\text{k}\\Omega$ (source grounded). Calculate the midband small-signal voltage gain $A_v$.",
            approachHint:
              "Compute parallel load $R_D \\parallel r_o$ and multiply by $-g_m$.",
            solutionSteps: [
              "Evaluate the effective small-signal drain resistance: $$R_{\\text{eff}} = R_D \\parallel r_o = \\frac{10 \\times 50}{10 + 50} = \\frac{500}{60} \\approx 8.333\\,\\text{k}\\Omega$$",
              "Compute the midband small-signal voltage gain: $$A_v = -g_m (R_D \\parallel r_o) = -(4\\,\\text{mA/V})(8.333\\,\\text{k}\\Omega) \\approx -33.33\\,\\text{V/V}$$",
            ],
            finalAnswer: "$A_v \\approx -33.33\\,\\text{V/V}$",
          },
          {
            number: 2,
            topic: "Miller Effect",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "An inverting amplifier has midband voltage gain $A_v = -40$ and a gate-drain overlap capacitance $C_{gd} = 0.5\\,\\text{pF}$. Calculate the effective Miller input capacitance $C_{M,\\text{in}}$ seen at the gate node.",
            approachHint:
              "Use Miller's theorem for an impedance bridging input to output with gain $A_v$.",
            solutionSteps: [
              "Apply the Miller input reflection formula: $$C_{M,\\text{in}} = C_{gd}(1 - A_v)$$",
              "Substitute $A_v = -40$ and $C_{gd} = 0.5\\,\\text{pF}$: $$C_{M,\\text{in}} = 0.5\\,\\text{pF} \\times (1 - (-40)) = 0.5 \\times 41 = 20.5\\,\\text{pF}$$",
            ],
            finalAnswer: "$C_{M,\\text{in}} = 20.5\\,\\text{pF}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee2102-note-1",
        unit: "Unit 1",
        title: "MOSFET Small-Signal Analysis & Gain Stages",
        summary:
          "DC Q-point verification in saturation, transconductance $g_m$ formulas, and input/output impedance across CS, CD, and CG configurations.",
        readTimeMinutes: 15,
        keyFormulas: [
          "$I_D = \\frac{1}{2}\\mu_n C_{ox}\\frac{W}{L}(V_{GS} - V_{\\text{th}})^2$",
          "$g_m = \\sqrt{2\\mu_n C_{ox}\\frac{W}{L} I_D} = \\frac{2 I_D}{V_{GS} - V_{\\text{th}}}$",
          "$A_{v,\\text{CS}} = \\frac{-g_m (R_D \\parallel r_o)}{1 + g_m R_S}$ (for $r_o \\gg R_S$)",
        ],
        formulaSheet: [
          {
            label: "Saturation Current Law",
            expression: "$$I_D = \\frac{1}{2}k'_n\\frac{W}{L}(V_{GS} - V_{\\text{th}})^2(1 + \\lambda V_{DS}), \\quad V_{DS} \\ge V_{GS} - V_{\\text{th}}$$",
          },
          {
            label: "MOSFET Transconductance Forms",
            expression: "$$g_m = k'_n\\frac{W}{L}V_{ov} = \\frac{2 I_D}{V_{ov}} = \\sqrt{2 k'_n \\frac{W}{L} I_D}$$",
            tip: "Here overdrive voltage $V_{ov} = V_{GS} - V_{\\text{th}}$.",
          },
          {
            label: "Miller Input Capacitance",
            expression: "$$C_{M,\\text{in}} = C_f(1 - A_v)$$",
          },
        ],
        quickPitfalls: [
          "Always verify saturation ($V_{DS} \\ge V_{GS} - V_{\\text{th}}$) from the DC operating point before using small-signal saturation equations.",
          "Remember $r_o = 1 / (\\lambda I_D)$ reduces gain in short-channel devices.",
        ],
        sections: [
          {
            id: "ee2102-u1-dc",
            heading: "Saturation Condition First",
            body: "Solve the DC bias network with coupling and bypass capacitors treated as open circuits. Confirm $V_{GS} > V_{\\text{th}}$ and $V_{DS} \\ge V_{GS} - V_{\\text{th}}$ before computing $g_m$ and $r_o$.",
            formulaTitle: "DC Output Resistance",
            formula: "$$r_o \\approx \\frac{1}{\\lambda I_D} = \\frac{V_A}{I_D}$$",
          },
          {
            id: "ee2102-u1-stages",
            heading: "Comparing CS, CD (Source Follower) & CG Topologies",
            body: "A Common-Source (CS) stage provides high voltage gain with $180^\\circ$ phase inversion and high gate input impedance. A Common-Drain (Source Follower) gives near-unity non-inverting gain ($A_v \\approx \\frac{g_m R_L}{1 + g_m R_L}$) with low output resistance $1/g_m$, ideal as a voltage buffer. A Common-Gate stage gives non-inverting gain with low input impedance $1/g_m$ and minimal Miller effect.",
          },
          {
            id: "ee2102-u1-feedback",
            heading: "Negative Feedback & Bandwidth Extension",
            body: "Negative feedback with loop gain $T = A\\beta$ divides closed-loop gain by $(1 + A\\beta)$ while multiplying the $-3\\,\\text{dB}$ bandwidth by $(1 + A\\beta)$, preserving a constant gain-bandwidth product.",
            formulaTitle: "Closed-Loop Gain & Bandwidth",
            formula: "$$A_{cl} = \\frac{A}{1 + A\\beta}, \\qquad f_{3\\text{dB},cl} = f_{3\\text{dB},ol}(1 + A\\beta)$$",
          },
        ],
      },
    ],
  },
  {
    slug: "digital-signal-processing",
    code: "EE3101",
    name: "Digital Signal Processing",
    streamSlug: "electronics-engineering",
    practiceSubject: "Engineering Math",
    practiceBankCoverage: "related-fundamentals",
    semester: 5,
    level: "Intermediate",
    credits: 5,
    calculatorCourseCode: "EE3101",
    overview:
      "DFT and radix-2 FFT algorithms, circular convolution, FIR linear-phase filter design via windows, and IIR filter synthesis via bilinear transformation.",
    topics: [
      "DFT Properties & Circular Convolution",
      "Decimation-in-Time Radix-2 FFT",
      "Linear-Phase FIR Window Design",
      "Butterworth & Bilinear IIR Filters",
    ],
    pyqs: [
      {
        id: "ee3101-pyq-2025-et",
        title: "End-Term Practice Set — FFT & Digital Filter Design",
        year: 2025,
        term: "Term 3",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Radix-2 FFT Complexity",
          "FIR Convolution Loop",
          "Bilinear Pre-Warping",
        ],
        originalityNote:
          "Original DSP implementation & frequency-mapping practice problems.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Radix-2 FFT Complexity",
            questionType: "NAT",
            marks: 8,
            prompt:
              "Compare the complex multiplication count of a direct $N = 1024$-point DFT against a radix-2 Decimation-in-Time (DIT) FFT.",
            approachHint:
              "Direct DFT needs $N^2$ multiplications; radix-2 FFT uses $(N/2)\\log_2(N)$ butterfly multiplications.",
            solutionSteps: [
              "Direct evaluation of $X[k] = \\sum_{n=0}^{N-1} x[n] W_N^{nk}$ for $k = 0,\\dots,N-1$ requires: $$N^2 = 1024^2 = 1{,}048{,}576 \\text{ complex multiplications}$$",
              "A radix-2 DIT FFT has $\\log_2(1024) = 10$ stages with $N/2 = 512$ butterflies per stage: $$\\frac{N}{2}\\log_2(N) = 512 \\times 10 = 5{,}120 \\text{ complex multiplications}$$",
              "Compute the speedup ratio: $$\\frac{1{,}048{,}576}{5{,}120} = 204.8\\times$$",
            ],
            finalAnswer:
              "Direct DFT: $1{,}048{,}576$, Radix-2 FFT: $5{,}120$ ($204.8\\times$ speedup)",
          },
          {
            number: 2,
            topic: "Bilinear Pre-Warping",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "An IIR low-pass digital filter with sampling interval $T_s = 1\\,\\text{ms}$ requires a digital $-3\\,\\text{dB}$ cutoff at $\\omega_c = \\frac{\\pi}{2}\\,\\text{rad/sample}$. Compute the pre-warped analog prototype cutoff frequency $\\Omega_c$ in $\\text{rad/s}$ for bilinear transformation.",
            approachHint:
              "Use $\\Omega = \\frac{2}{T_s}\\tan\\left(\\frac{\\omega}{2}\\right)$ before mapping $s \\to \\frac{2}{T_s}\\frac{1-z^{-1}}{1+z^{-1}}$.",
            solutionSteps: [
              "Apply the bilinear frequency pre-warping relation: $$\\Omega_c = \\frac{2}{T_s}\\tan\\!\\left(\\frac{\\omega_c}{2}\\right)$$",
              "Substitute $T_s = 10^{-3}\\,\\text{s}$ and $\\omega_c = \\pi / 2$: $$\\Omega_c = \\frac{2}{10^{-3}}\\tan\\!\\left(\\frac{\\pi}{4}\\right) = 2000 \\times 1 = 2000\\,\\text{rad/s}$$",
            ],
            finalAnswer: "$\\Omega_c = 2000\\,\\text{rad/s}$",
          },
          {
            number: 3,
            topic: "FIR Filter Buffer Trace",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A causal 3-tap FIR filter with coefficients `h = {0.5, 0.25, 0.25}` processes an input sequence `x = {4, 8, 0, 0}` via the C loop below. Find the final printed output `y[2]`:\n\n```c\ndouble h[3] = {0.5, 0.25, 0.25};\ndouble x[4] = {4.0, 8.0, 0.0, 0.0};\ndouble y2 = 0.0;\nfor (int k = 0; k < 3; k++) {\n    y2 += h[k] * x[2 - k];\n}\nprintf(\"%.2f\\n\", y2);\n```",
            approachHint:
              "Evaluate the sum $h[0]x[2] + h[1]x[1] + h[2]x[0]$ directly.",
            solutionSteps: [
              "Unroll the loop for $k = 0, 1, 2$: $$y[2] = h[0]x[2] + h[1]x[1] + h[2]x[0]$$",
              "Substitute the array entries: $$y[2] = (0.5)(0) + (0.25)(8.0) + (0.25)(4.0) = 0 + 2.0 + 1.0 = 3.00$$",
            ],
            finalAnswer: "`3.00`",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee3101-note-1",
        unit: "Unit 1",
        title: "DFT, FFT Complexity & Bilinear Mapping",
        summary:
          "Fast Fourier Transform butterfly operations, zero-padding for linear convolution, and frequency pre-warping in IIR filters.",
        readTimeMinutes: 12,
        keyFormulas: [
          "FFT Multiplications $\\approx \\frac{N}{2}\\log_2(N)$",
          "Pre-warping: $\\Omega = \\frac{2}{T_s}\\tan\\!\\left(\\frac{\\omega}{2}\\right)$",
          "Linear Convolution Length: $N_{\\text{DFT}} \\ge L + M - 1$",
        ],
        formulaSheet: [
          {
            label: "N-Point DFT & IDFT",
            expression: "$$X[k] = \\sum_{n=0}^{N-1} x[n]e^{-j2\\pi kn/N}, \\qquad x[n] = \\frac{1}{N}\\sum_{k=0}^{N-1} X[k]e^{+j2\\pi kn/N}$$",
          },
          {
            label: "Linear via Circular Convolution",
            expression: "$$N_{\\text{pad}} \\ge L + M - 1$$",
            tip: "Zero-pad both sequences to at least $L + M - 1$ to prevent time-domain aliasing.",
          },
          {
            label: "Bilinear Transformation",
            expression: "$$s = \\frac{2}{T_s}\\frac{1 - z^{-1}}{1 + z^{-1}}, \\qquad \\Omega = \\frac{2}{T_s}\\tan\\!\\left(\\frac{\\omega}{2}\\right)$$",
          },
        ],
        quickPitfalls: [
          "Circular convolution without zero-padding wraps samples modulo $N$, causing time-domain aliasing.",
          "Bilinear mapping preserves stability ($\\text{LHP} \\to |z|<1$) and eliminates aliasing, unlike impulse invariance, at the cost of nonlinear frequency warping.",
        ],
        sections: [
          {
            id: "ee3101-u1-dft",
            heading: "DFT Zero-Padding & Linear Convolution",
            body: "Multiplying two $N$-point DFTs performs $N$-point circular convolution in time. To match linear convolution of length-$L$ and length-$M$ sequences without overlap distortion, zero-pad both signals to $N \\ge L + M - 1$.",
          },
          {
            id: "ee3101-u1-fft",
            heading: "Radix-2 FFT Divide-and-Conquer",
            body: "Decimation-in-Time (DIT) splits an $N$-point sequence into even and odd samples recursively across $\\log_2 N$ stages. Symmetry ($W_N^{k+N/2} = -W_N^k$) cuts multiplications from $N^2$ down to $(N/2)\\log_2 N$.",
          },
          {
            id: "ee3101-u1-bilinear",
            heading: "Avoiding Frequency Warping in IIR Design",
            body: "Before applying the algebraic substitution $s = \\frac{2}{T_s}\\frac{1 - z^{-1}}{1 + z^{-1}}$, pre-warp every critical digital cutoff frequency $\\omega_c$ using $\\Omega_c = \\frac{2}{T_s}\\tan(\\omega_c / 2)$ so the analog prototype lands at the exact desired digital edge.",
            formulaTitle: "Bilinear Mapping",
            formula: "$$H(z) = H_a(s)\\Big|_{s = \\frac{2}{T_s}\\frac{1-z^{-1}}{1+z^{-1}}}$$",
          },
        ],
      },
    ],
  },
  {
    slug: "vlsi-and-cmos-design",
    code: "EE4102",
    name: "VLSI & CMOS Circuit Design",
    streamSlug: "electronics-engineering",
    practiceSubject: "Digital Logic & Systems",
    practiceBankCoverage: "related-fundamentals",
    semester: 6,
    level: "Advanced",
    credits: 4,
    calculatorCourseCode: "EE4102",
    overview:
      "CMOS inverter VTC, noise margins, Elmore delay & logical effort sizing, dynamic power scaling, and SRAM/datapath building blocks.",
    topics: [
      "CMOS Inverter VTC & Noise Margins",
      "Logical Effort & Multi-Stage Sizing",
      "Dynamic & Leakage Power Optimization",
      "Static CMOS & Transmission Gate Logic",
    ],
    pyqs: [
      {
        id: "ee4102-pyq-2024-qp",
        title: "Quiz Practice Set — Logical Effort & Power Scaling",
        year: 2024,
        term: "Term 2",
        examType: "Quiz Practice",
        durationMinutes: 60,
        marks: 40,
        topicsCovered: [
          "Logical Effort",
          "Dynamic Power Scaling",
          "CMOS Inverter Sizing",
        ],
        originalityNote:
          "Original digital IC sizing and power-estimation practice questions.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Logical Effort",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A 3-input static CMOS NAND gate drives a capacitive load equal to $16$ unit inverters. Taking a unit inverter input capacitance as $3$ units (so $C_{\\text{in,NAND3}} = 5$ units), compute its logical effort $g$, electrical effort $h$, and stage effort $f = g \\cdot h$.",
            approachHint:
              "Compute $g_{\\text{NAND}(k)} = (k + 2)/3$, then $h = C_{\\text{out}} / C_{\\text{in}}$ and $f = g h$.",
            solutionSteps: [
              "For a $k$-input NAND gate with equal pull-up and pull-down drive strength ($\\mu_n / \\mu_p \\approx 2$), the logical effort is: $$g = \\frac{k + 2}{3} = \\frac{3 + 2}{3} = \\frac{5}{3}$$",
              "Express both load and gate input capacitance in normalized inverter units ($C_{\\text{inv}} = 3$): $C_{\\text{out}} = 16 \\times 3 = 48$ units and $C_{\\text{in}} = 5$ units. Hence electrical effort is: $$h = \\frac{C_{\\text{out}}}{C_{\\text{in}}} = \\frac{48}{5} = 9.6$$",
              "Multiply to obtain stage effort: $$f = g \\cdot h = \\frac{5}{3} \\times \\frac{48}{5} = 16$$",
            ],
            finalAnswer: "$g = \\frac{5}{3},\\quad h = 9.6,\\quad f = 16$",
          },
          {
            number: 2,
            topic: "Dynamic Power Scaling",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A CMOS block consumes $40\\,\\text{mW}$ of dynamic switching power at $V_{DD} = 1.2\\,\\text{V}$ and clock $f = 500\\,\\text{MHz}$. If voltage is scaled down to $0.9\\,\\text{V}$ while frequency drops to $400\\,\\text{MHz}$ (activity and capacitance unchanged), calculate the new dynamic power.",
            approachHint:
              "Dynamic power scales quadratically with $V_{DD}$ and linearly with $f$: $P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$.",
            solutionSteps: [
              "Form the ratio using $P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$: $$\\frac{P_2}{P_1} = \\left(\\frac{V_{DD,2}}{V_{DD,1}}\\right)^2 \\left(\\frac{f_2}{f_1}\\right)$$",
              "Substitute the scaled voltage and clock frequency: $$P_2 = 40\\,\\text{mW} \\times \\left(\\frac{0.9}{1.2}\\right)^2 \\times \\left(\\frac{400}{500}\\right) = 40 \\times 0.5625 \\times 0.8 = 18\\,\\text{mW}$$",
            ],
            finalAnswer: "$P_{\\text{dyn},2} = 18\\,\\text{mW}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee4102-note-1",
        unit: "Unit 1",
        title: "CMOS Power & Logical Effort Fundamentals",
        summary:
          "Switching energy relationships, equal rise/fall mobility compensation, and minimum-delay multi-stage gate sizing.",
        readTimeMinutes: 11,
        keyFormulas: [
          "$P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$",
          "$g_{\\text{NAND}}(k) = \\frac{k + 2}{3}$",
          "$g_{\\text{NOR}}(k) = \\frac{2k + 1}{3}$",
        ],
        formulaSheet: [
          {
            label: "Dynamic Switching Power",
            expression: "$$P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$$",
            tip: "$\\alpha$ is the $0 \\to 1$ transition probability per clock cycle.",
          },
          {
            label: "Logical Effort of Basic Gates",
            expression: "$$g_{\\text{INV}} = 1,\\quad g_{\\text{NAND}(k)} = \\frac{k+2}{3},\\quad g_{\\text{NOR}(k)} = \\frac{2k+1}{3}$$",
          },
          {
            label: "Path Delay Minimization",
            expression: "$$F = G B H, \\qquad \\hat{f} = F^{1/N}, \\qquad D = N F^{1/N} + P$$",
          },
        ],
        quickPitfalls: [
          "Stacked PMOS pull-ups in NOR gates pay a $2\\times$ mobility penalty per stacked transistor, making multi-input NOR gates much slower than NAND gates.",
          "Remember $H = C_{\\text{out,path}} / C_{\\text{in,path}}$ uses path endpoints, while branching effort $B = \\prod b_i$ captures side-branch loads.",
        ],
        sections: [
          {
            id: "ee4102-u1-mobility",
            heading: "Equal Rise and Fall Strength",
            body: "Because hole mobility $\\mu_p$ in silicon is roughly $2$–$2.5\\times$ lower than electron mobility $\\mu_n$, PMOS transistors in a symmetric CMOS inverter are sized $\\beta \\approx 2\\times$ wider than NMOS transistors. For a $k$-input NAND gate, $k$ NMOS transistors sit in series (requiring width $k$) while PMOS sit in parallel (width $2$), yielding $C_{\\text{in}} = k + 2$ vs. $3$ for an inverter.",
          },
          {
            id: "ee4102-u1-le",
            heading: "Optimal Multi-Stage Sizing with Logical Effort",
            body: "To minimize total propagation delay across an $N$-stage path with path effort $F = G B H$, assign each stage equal effort $\\hat{f} = F^{1/N}$ and size backward from the load using $C_{\\text{in},i} = \\frac{g_i C_{\\text{out},i}}{\\hat{f}}$.",
            formulaTitle: "Optimal Stage Effort",
            formula: "$$\\hat{f} = (G B H)^{1/N}$$",
          },
          {
            id: "ee4102-u1-power",
            heading: "Dynamic vs. Static Power Breakdown",
            body: "Dynamic power dominates active switching via $P_{\\text{dyn}} = \\alpha C_L V_{DD}^2 f$, whereas subthreshold leakage scales exponentially as $V_{\\text{th}}$ drops ($I_{\\text{off}} \\propto e^{-V_{\\text{th}}/(n V_T)}$).",
          },
        ],
      },
    ],
  },
  {
    slug: "c-programming",
    code: "CS1101",
    name: "Introduction to C Programming",
    streamSlug: "electronics-engineering",
    practiceSubject: "C Programming",
    practiceBankCoverage: "dedicated",
    semester: 1,
    level: "Foundation",
    credits: 4,
    calculatorCourseCode: "CS1101",
    overview:
      "ISO C17 fundamentals for embedded and systems engineering: integer arithmetic, bitwise manipulation, pointers and multidimensional arrays, recursion, and avoiding undefined behavior.",
    topics: [
      "ISO C17 Integer Division & Bitwise Ops",
      "Pointers, Arrays & Pointer Arithmetic",
      "Recursion & Call-Stack Tracing",
      "Storage Classes & Undefined Behavior",
    ],
    pyqs: [
      {
        id: "cs1101-2025-t1-q1",
        title: "CS1101 Quiz Practice Set — C Pointers & Bitwise Logic",
        year: 2025,
        term: "Term 1",
        examType: "Quiz Practice",
        durationMinutes: 45,
        marks: 20,
        topicsCovered: [
          "Signed integer truncation",
          "Bitwise masks & shifts",
          "2D array row pointers",
          "Recursive recurrences",
        ],
        originalityNote:
          "Original worked C17 systems-programming problems authored for curriculum practice.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Signed Integer Remainder & Bitwise Masks",
            questionType: "NAT",
            marks: 4,
            prompt:
              "Under ISO C17, evaluate `int q = (-23 / 6) * 10 + (-23 % 6);` and give the decimal value of `q`.",
            approachHint:
              "ISO C17 truncates signed division toward zero and guarantees `(a / b) * b + (a % b) == a`.",
            solutionSteps: [
              "Division toward zero: `-23 / 6` equals `-3` (not `-4`).",
              "Remainder identity: `-23 - (-3) * 6 = -23 + 18 = -5`.",
              "Multiply and add: `(-3) * 10 + (-5) = -35`.",
            ],
            finalAnswer: "-35",
          },
          {
            number: 2,
            topic: "Row Pointers & Stride Indexing",
            questionType: "MCQ",
            marks: 4,
            prompt:
              "Given `int m[3][3] = {{2,4,6},{8,10,12},{14,16,18}};` and `int (*p)[3] = m + 1;`, what is `*(*p + 2) - p[-1][1]`?",
            approachHint:
              "`p` points to row 1 (`m[1]`), while `p[-1]` steps back by one full 3-element row to `m[0]`.",
            solutionSteps: [
              "`*p` yields row `m[1]`, so `*(*p + 2)` reads `m[1][2] = 12`.",
              "`p[-1][1]` reads `m[0][1] = 4`.",
              "Result: `12 - 4 = 8`.",
            ],
            finalAnswer: "8",
          },
        ],
      },
    ],
    notes: [
      {
        id: "cs1101-unit1",
        unit: "Unit 1",
        title: "C17 Expressions, Pointers & Undefined Behavior Guardrails",
        summary:
          "Essential mental models for predicting exact integer widths, bitwise masks, pointer strides, and sequence rules on systems exams.",
        readTimeMinutes: 7,
        keyFormulas: [
          "Signed remainder identity (C17): $(a / b) \\cdot b + (a \\bmod b) = a$",
          "2D element stride for `T a[R][C]`: `&a[i][j] - &a[0][0] = i \\cdot C + j$",
          "Mask lowest $k$ bits: `((1u << k) - 1u)`",
        ],
        formulaSheet: [
          {
            label: "Byte offset in row-major array",
            expression: "$$\\text{addr}(a[i][j]) = \\text{base} + (i \\cdot C + j) \\cdot \\text{sizeof}(T)$$",
            tip: "Incrementing `int (*p)[C]` advances by `C * sizeof(int)` bytes.",
          },
          {
            label: "Bit clear & set idioms",
            expression: "$$y = (x \\land \\neg M) \\lor V$$",
            tip: "Always use `unsigned` types before shifting left or inspecting bit patterns.",
          },
        ],
        quickPitfalls: [
          "`sizeof(arr)` returns total byte size inside the declaring scope, but inside a function parameter `int arr[]` it returns `sizeof(int *)`.",
          "Unsequenced side effects such as `i++ + ++i` or writing past one-past-the-end trigger undefined behavior — any answer assuming evaluation order is invalid.",
          "Left-shifting negative integers or shifting by >= bit-width of the promoted type is undefined in ISO C17.",
        ],
        sections: [
          {
            id: "cs1101-u1-int",
            heading: "Truncating Division & Unsigned Arithmetic",
            body: "ISO C17 mandates truncation toward zero for signed integer division (`-17 / 5 == -3`), leaving `-17 % 5 == -2`. Unsigned integers wrap modulo $2^N$ cleanly without overflow UB.",
          },
          {
            id: "cs1101-u1-ptr",
            heading: "Pointer Arithmetic & Array Decay",
            body: "Except as the operand of `sizeof` or unary `&`, an array of $N$ elements decays to a pointer to its first element. Forming `&a[N]` is permitted for loop bounds, though dereferencing `a[N]` is strictly undefined.",
            formulaTitle: "Array-to-Pointer Stride Equivalence",
            formula: "$$a[i][j] \\equiv *(*(a + i) + j)$$",
          },
        ],
      },
    ],
  },

  // ================= ELECTRICAL ENGINEERING =================
  {
    slug: "electrical-and-electronic-circuits",
    code: "EE1103",
    name: "Electrical and Electronic Circuits",
    streamSlug: "electrical-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "related-fundamentals",
    semester: 1,
    level: "Foundation",
    credits: 4,
    calculatorCourseCode: "EE1103",
    overview:
      "AC steady-state phasor analysis, complex power, three-phase balanced systems, resonance, and magnetically coupled circuits.",
    topics: [
      "Sinusoidal Steady-State & Phasors",
      "Active, Reactive & Complex Power",
      "Balanced Star-Delta Three-Phase Systems",
      "Series & Parallel Resonance",
    ],
    pyqs: [
      {
        id: "ee1103-pyq-2025-et",
        title: "End-Term Practice Set — AC Phasors & 3-Phase Power",
        year: 2025,
        term: "Term 2",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "3-Phase Delta Load",
          "Power Factor Correction",
          "Series RLC Resonance",
        ],
        originalityNote:
          "Original AC network and three-phase power practice problems.",
        sampleQuestions: [
          {
            number: 1,
            topic: "3-Phase Delta Load",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A balanced $400\\,\\text{V}$ (line-to-line), $50\\,\\text{Hz}$ three-phase delta-connected load draws $15\\,\\text{kW}$ at $0.8$ lagging power factor. Determine the line current $I_L$ and phase current $I_{\\phi}$.",
            approachHint:
              "Compute $I_L$ from $P = \\sqrt{3} V_L I_L \\cos\\phi$, then divide by $\\sqrt{3}$ for delta phase current.",
            solutionSteps: [
              "Solve for the balanced three-phase line current: $$I_L = \\frac{P}{\\sqrt{3}\\,V_L\\cos\\phi} = \\frac{15000}{\\sqrt{3} \\times 400 \\times 0.8} \\approx 27.06\\,\\text{A}$$",
              "In a balanced delta connection, phase current relates to line current by $I_{\\phi} = I_L / \\sqrt{3}$: $$I_{\\phi} = \\frac{27.06}{\\sqrt{3}} \\approx 15.63\\,\\text{A}$$",
            ],
            finalAnswer: "$I_L \\approx 27.06\\,\\text{A},\\quad I_{\\phi} \\approx 15.63\\,\\text{A}$",
          },
          {
            number: 2,
            topic: "Series RLC Resonance",
            questionType: "Analytical",
            marks: 8,
            prompt:
              "A series RLC circuit has $R = 10\\,\\Omega$, $L = 25\\,\\text{mH}$, and $C = 10\\,\\mu\\text{F}$. Calculate the resonant frequency $f_0$, quality factor $Q$, and $-3\\,\\text{dB}$ bandwidth $BW$.",
            approachHint:
              "Find $\\omega_0 = 1/\\sqrt{LC}$, $Q = \\omega_0 L / R$, and $BW = f_0 / Q$.",
            solutionSteps: [
              "Compute angular and cyclic resonant frequency: $$\\omega_0 = \\frac{1}{\\sqrt{0.025 \\times 10^{-5}}} = 2000\\,\\text{rad/s} \\implies f_0 = \\frac{2000}{2\\pi} \\approx 318.3\\,\\text{Hz}$$",
              "Compute the quality factor: $$Q = \\frac{\\omega_0 L}{R} = \\frac{2000 \\times 0.025}{10} = 5$$",
              "Determine $-3\\,\\text{dB}$ bandwidth: $$BW = \\frac{f_0}{Q} \\approx \\frac{318.3}{5} = 63.66\\,\\text{Hz}$$",
            ],
            finalAnswer:
              "$f_0 \\approx 318.3\\,\\text{Hz},\\quad Q = 5,\\quad BW \\approx 63.66\\,\\text{Hz}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee1103-note-1",
        unit: "Unit 1",
        title: "AC Complex Power & Three-Phase Relations",
        summary:
          "Phasor impedance rules, power triangle computations, capacitor bank sizing for power factor correction, and Y/Δ conversions.",
        readTimeMinutes: 12,
        keyFormulas: [
          "$S = P + jQ = V_{\\text{rms}} I_{\\text{rms}}^*$",
          "$P_{3\\phi} = \\sqrt{3}\\,V_L I_L \\cos(\\phi)$",
          "$f_0 = \\frac{1}{2\\pi\\sqrt{LC}}$",
        ],
        formulaSheet: [
          {
            label: "Complex & Apparent Power",
            expression: "$$S = P + jQ = \\mathbf{V}_{\\text{rms}}\\mathbf{I}_{\\text{rms}}^*, \\qquad |S| = \\sqrt{P^2 + Q^2}$$",
          },
          {
            label: "Power Factor Correction Capacitance",
            expression: "$$Q_C = P(\\tan\\phi_1 - \\tan\\phi_2), \\qquad C = \\frac{Q_C}{\\omega V_{\\text{rms}}^2}$$",
          },
          {
            label: "Balanced Star vs. Delta",
            expression: "$$\\text{Star (Y): } V_L = \\sqrt{3}V_\\phi,\\; I_L = I_\\phi \\qquad \\text{Delta (}\\Delta\\text{): } V_L = V_\\phi,\\; I_L = \\sqrt{3}I_\\phi$$",
          },
        ],
        quickPitfalls: [
          "Always take the complex conjugate $\\mathbf{I}_{\\text{rms}}^*$ when computing $S = \\mathbf{V}\\mathbf{I}^*$ so lagging loads yield positive $+Q$.",
          "Per-phase equivalent conversion for balanced Y-load impedance: $Z_Y = Z_\\Delta / 3$.",
        ],
        sections: [
          {
            id: "ee1103-u1-complex",
            heading: "Phasors & Complex Power Triangle",
            body: "Using RMS phasors, active power is $P = V_{\\text{rms}}I_{\\text{rms}}\\cos\\phi$ (W), reactive power is $Q = V_{\\text{rms}}I_{\\text{rms}}\\sin\\phi$ (VAR), and apparent power magnitude is $|S| = V_{\\text{rms}}I_{\\text{rms}}$ (VA). Inductive loads draw lagging current ($\\phi > 0, Q > 0$); capacitive loads draw leading current ($Q < 0$).",
            formulaTitle: "Power Factor Angle",
            formula: "$$\\text{pf} = \\cos(\\theta_V - \\theta_I) = \\frac{P}{|S|}$$",
          },
          {
            id: "ee1103-u1-pfc",
            heading: "Power Factor Correction",
            body: "Connecting shunt capacitors in parallel across an inductive load supplies reactive VARs locally, lowering net reactive demand $Q_{\\text{net}} = P(\\tan\\phi_1 - \\tan\\phi_2)$ and reducing feeder line current without altering real power $P$.",
          },
          {
            id: "ee1103-u1-3ph",
            heading: "Balanced Three-Phase Star & Delta Conversions",
            body: "Any balanced delta-connected impedance $Z_\\Delta$ converts into an equivalent star impedance $Z_Y = Z_\\Delta / 3$, allowing single-phase per-phase analysis on balanced grids.",
          },
        ],
      },
    ],
  },
  {
    slug: "network-theory",
    code: "EE2201",
    name: "Network Theory & Two-Port Analysis",
    streamSlug: "electrical-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "related-fundamentals",
    semester: 3,
    level: "Intermediate",
    credits: 4,
    overview:
      "Graph theory incidence matrices, s-domain network solutions, Z/Y/ABCD/h two-port parameters, and passive filter synthesis.",
    topics: [
      "Network Topology & Cut-Set/Tie-Set",
      "s-Domain Transient & Network Functions",
      "Two-Port Z, Y, h & ABCD Parameters",
      "Reciprocity & Symmetry Conditions",
    ],
    pyqs: [
      {
        id: "ee2201-pyq-2025-mt",
        title: "Mid-Term Practice Set — Two-Port Parameters & s-Domain",
        year: 2025,
        term: "Term 1",
        examType: "Mid-Term Practice",
        durationMinutes: 90,
        marks: 50,
        topicsCovered: [
          "ABCD Cascade",
          "Reciprocity & Symmetry",
          "s-Domain Transfer Function",
        ],
        originalityNote:
          "Original problem set focusing on multi-port and Laplace network methods.",
        sampleQuestions: [
          {
            number: 1,
            topic: "ABCD Cascade",
            questionType: "Analytical",
            marks: 8,
            prompt:
              "Two identical symmetric, reciprocal two-port T-sections each have $A = 2$, $B = 3\\,\\Omega$, $C = 1\\,\\text{S}$, $D = 2$. Compute the overall transmission matrix when the two sections are connected in cascade, and verify reciprocity.",
            approachHint:
              "Multiply the two ABCD matrices in order and verify $A_{\\text{eq}}D_{\\text{eq}} - B_{\\text{eq}}C_{\\text{eq}} = 1$.",
            solutionSteps: [
              "For cascaded two-ports, the overall transmission matrix equals the matrix product: $$\\begin{bmatrix} A & B \\\\ C & D \\end{bmatrix}_{\\text{eq}} = \\begin{bmatrix} 2 & 3 \\\\ 1 & 2 \\end{bmatrix} \\begin{bmatrix} 2 & 3 \\\\ 1 & 2 \\end{bmatrix}$$",
              "Evaluate the matrix entries: $$\\begin{bmatrix} 2(2)+3(1) & 2(3)+3(2) \\\\ 1(2)+2(1) & 1(3)+2(2) \\end{bmatrix} = \\begin{bmatrix} 7 & 12 \\\\ 4 & 7 \\end{bmatrix}$$",
              "Verify determinant reciprocity: $$A_{\\text{eq}}D_{\\text{eq}} - B_{\\text{eq}}C_{\\text{eq}} = 7(7) - 12(4) = 49 - 48 = 1$$",
            ],
            finalAnswer: "$A=7,\\; B=12\\,\\Omega,\\; C=4\\,\\text{S},\\; D=7$ (Reciprocal & Symmetric)",
          },
          {
            number: 2,
            topic: "s-Domain Network",
            questionType: "Analytical",
            marks: 8,
            prompt:
              "Determine the driving-point impedance $Z(s)$ of a parallel $1\\,\\text{H}$ inductor and $1\\,\\text{F}$ capacitor in series with a $2\\,\\Omega$ resistor, and locate its poles and zeros.",
            approachHint:
              "Combine $sL \\parallel (1/(sC))$ first, then add $R$.",
            solutionSteps: [
              "Compute parallel tank impedance: $$Z_{\\text{tank}}(s) = s \\parallel \\frac{1}{s} = \\frac{s}{s^2 + 1}$$",
              "Add series $2\\,\\Omega$ resistor: $$Z(s) = 2 + \\frac{s}{s^2 + 1} = \\frac{2s^2 + s + 2}{s^2 + 1}$$",
              "Zeros solve $2s^2 + s + 2 = 0 \\implies s = \\frac{-1 \\pm j\\sqrt{15}}{4}$; poles lie on the imaginary axis at $s = \\pm j1$.",
            ],
            finalAnswer: "$Z(s) = \\frac{2s^2 + s + 2}{s^2 + 1}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee2201-note-1",
        unit: "Unit 1",
        title: "Two-Port Parameter Matrix Cheat Sheet",
        summary:
          "Choosing the right representation for series, parallel, or cascade network interconnections.",
        readTimeMinutes: 9,
        keyFormulas: [
          "Series-series interconnection $\\to$ Add $Z$ matrices",
          "Parallel-parallel interconnection $\\to$ Add $Y$ matrices",
          "Cascade interconnection $\\to$ Multiply $ABCD$ matrices",
        ],
        formulaSheet: [
          {
            label: "Z & Y Parameter Relations",
            expression: "$$\\begin{bmatrix} V_1 \\\\ V_2 \\end{bmatrix} = \\begin{bmatrix} Z_{11} & Z_{12} \\\\ Z_{21} & Z_{22} \\end{bmatrix} \\begin{bmatrix} I_1 \\\\ I_2 \\end{bmatrix}, \\qquad [Y] = [Z]^{-1}$$",
          },
          {
            label: "Reciprocity & Symmetry",
            expression: "$$Z_{12}=Z_{21},\\quad Y_{12}=Y_{21},\\quad AD-BC=1,\\quad h_{12}=-h_{21}$$",
            tip: "Symmetry adds $Z_{11}=Z_{22}$, $Y_{11}=Y_{22}$, $A=D$, and $\\Delta h = 1$.",
          },
        ],
        quickPitfalls: [
          "In transmission ($ABCD$) parameters, $I_2$ is defined leaving port 2, whereas $Z$, $Y$, and $h$ define $I_2$ entering port 2.",
          "Check Brune's test before adding $Z$ or $Y$ matrices of interconnected two-ports with common grounds.",
        ],
        sections: [
          {
            id: "ee2201-u1-select",
            heading: "Interconnection Selection Rule",
            body: "Select $Z$-parameters when two-ports are connected in series-series, $Y$-parameters for parallel-parallel, $h$-parameters for series-parallel, and $ABCD$ transmission matrices for cascaded stages.",
          },
          {
            id: "ee2201-u1-reciprocity",
            heading: "Reciprocity & Symmetry Verification",
            body: "Any linear network built solely from passive R, L, C, and mutual-inductance elements is reciprocal ($Z_{12} = Z_{21}$, $AD - BC = 1$). Dependent sources can break reciprocity.",
          },
          {
            id: "ee2201-u1-sdomain",
            heading: "s-Domain Initial Condition Equivalent Sources",
            body: "Replace an initial capacitor voltage $v_C(0^-)$ with a series voltage source $v_C(0^-)/s$ or parallel current source $C v_C(0^-)$, and an initial inductor current $i_L(0^-)$ with a parallel current source $i_L(0^-)/s$ or series voltage source $L i_L(0^-)$.",
          },
        ],
      },
    ],
  },
  {
    slug: "electric-machines",
    code: "EE2202",
    name: "Transformers & Electric Machines",
    streamSlug: "electrical-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "related-fundamentals",
    semester: 4,
    level: "Intermediate",
    credits: 4,
    overview:
      "Single- and three-phase transformers, equivalent circuits, DC generators/motors, three-phase induction motors, and synchronous alternators.",
    topics: [
      "Transformer Equivalent Circuit & Efficiency",
      "DC Machine Torque-Speed Control",
      "Three-Phase Induction Motor Slip & Torque",
      "Synchronous Alternator Voltage Regulation",
    ],
    pyqs: [
      {
        id: "ee2202-pyq-2025-et",
        title: "End-Term Practice Set — Transformers & Induction Machines",
        year: 2025,
        term: "Term 2",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Maximum Efficiency Load",
          "Induction Motor Slip",
          "OC/SC Tests",
        ],
        originalityNote:
          "Original electrical machine efficiency and equivalent-circuit exercises.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Maximum Efficiency Load",
            questionType: "NAT",
            marks: 10,
            prompt:
              "A $50\\,\\text{kVA}$ single-phase transformer has core loss $P_i = 450\\,\\text{W}$ and full-load copper loss $P_{cu,\\text{fl}} = 800\\,\\text{W}$. At what kVA load $S_{\\max\\eta}$ does maximum efficiency occur, and what is $\\eta_{\\max}$ at $0.8$ lagging power factor?",
            approachHint:
              "Maximum efficiency occurs when variable copper loss $x^2 P_{cu,\\text{fl}}$ equals constant core loss $P_i$.",
            solutionSteps: [
              "Find load fraction $x$ where $x^2 P_{cu,\\text{fl}} = P_i$: $$x = \\sqrt{\\frac{P_i}{P_{cu,\\text{fl}}}} = \\sqrt{\\frac{450}{800}} = \\sqrt{0.5625} = 0.75$$",
              "Compute optimal kVA load: $$S_{\\max\\eta} = x \\cdot S_{\\text{rated}} = 0.75 \\times 50 = 37.5\\,\\text{kVA}$$",
              "Evaluate output power and total losses ($P_i + P_{cu} = 450 + 450 = 900\\,\\text{W}$): $$\\eta_{\\max} = \\frac{37500 \\times 0.8}{(37500 \\times 0.8) + 900} = \\frac{30000}{30900} \\approx 97.09\\%$$",
            ],
            finalAnswer: "$S_{\\max\\eta} = 37.5\\,\\text{kVA},\\quad \\eta_{\\max} \\approx 97.09\\%$",
          },
          {
            number: 2,
            topic: "Induction Motor Slip",
            questionType: "NAT",
            marks: 8,
            prompt:
              "A 4-pole, $50\\,\\text{Hz}$ three-phase induction motor runs at $N = 1440\\,\\text{rpm}$ at rated shaft load. Calculate synchronous speed $N_s$, slip $s$, and rotor frequency $f_r$.",
            approachHint:
              "Compute $N_s = 120f/P$, $s = (N_s - N)/N_s$, and $f_r = s f$.",
            solutionSteps: [
              "Synchronous speed of the rotating magnetic field: $$N_s = \\frac{120 f}{P} = \\frac{120 \\times 50}{4} = 1500\\,\\text{rpm}$$",
              "Per-unit slip and rotor induced frequency: $$s = \\frac{1500 - 1440}{1500} = 0.04\\;(4\\%), \\qquad f_r = s f = 0.04 \\times 50 = 2\\,\\text{Hz}$$",
            ],
            finalAnswer: "$N_s = 1500\\,\\text{rpm},\\quad s = 4\\%,\\quad f_r = 2\\,\\text{Hz}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee2202-note-1",
        unit: "Unit 1",
        title: "Transformer Testing & Efficiency Analysis",
        summary:
          "Separating core and copper losses via open-circuit and short-circuit tests, plus all-day efficiency and induction motor power-flow relations.",
        readTimeMinutes: 11,
        keyFormulas: [
          "$\\eta_{\\max}$ occurs when $x^2 P_{cu,\\text{fl}} = P_i$",
          "$N_s = \\frac{120 f}{P}\\,\\text{rpm}$",
          "$s = \\frac{N_s - N}{N_s}$",
        ],
        formulaSheet: [
          {
            label: "Transformer Efficiency",
            expression: "$$\\eta = \\frac{x S \\cos\\phi}{x S \\cos\\phi + P_i + x^2 P_{cu,\\text{fl}}}$$",
          },
          {
            label: "Induction Motor Rotor Power Split",
            expression: "$$P_{\\text{ag}} : P_{cu,r} : P_{\\text{mech}} = 1 : s : (1 - s)$$",
            tip: "Rotor copper loss equals $s \\cdot P_{\\text{ag}}$ directly.",
          },
          {
            label: "Voltage Regulation",
            expression: "$$\\text{\\%VR} = \\frac{I_2(R_{e2}\\cos\\phi_2 \\pm X_{e2}\\sin\\phi_2)}{E_2} \\times 100\\%$$",
            tip: "Use $+$ for lagging power factor and $-$ for leading power factor.",
          },
        ],
        quickPitfalls: [
          "In the OC test, meters stay on the LV side (HV open); in the SC test, meters stay on the HV side (LV shorted).",
          "All-day efficiency integrates energy ($\text{kWh}$) over 24 hours rather than instantaneous power.",
        ],
        sections: [
          {
            id: "ee2202-u1-tests",
            heading: "Open-Circuit vs. Short-Circuit Test",
            body: "Perform the Open-Circuit (OC) test on the low-voltage winding at rated voltage and frequency to extract constant core loss $P_i$ and shunt magnetizing branch ($R_c, X_m$). Perform the Short-Circuit (SC) test on the high-voltage winding at reduced voltage (~5–10% rated) and rated current to extract full-load copper loss and series impedance ($R_{eq}, X_{eq}$).",
          },
          {
            id: "ee2202-u1-eff",
            heading: "Maximum Efficiency & Zero-Regulation Condition",
            body: "Efficiency peaks at load fraction $x = \\sqrt{P_i / P_{cu,\\text{fl}}}$. Zero voltage regulation occurs at leading power factor when $\\tan\\phi_2 = R_{e2} / X_{e2}$.",
          },
          {
            id: "ee2202-u1-ind",
            heading: "Induction Motor Power Flow",
            body: "Air-gap power crossing from stator to rotor splits cleanly by slip $s$: rotor ohmic copper loss equals $s P_{\\text{ag}}$ while gross mechanical power converted equals $(1 - s)P_{\\text{ag}}$.",
          },
        ],
      },
    ],
  },
  {
    slug: "control-engineering",
    code: "EE3102",
    name: "Control Engineering",
    streamSlug: "electrical-engineering",
    practiceSubject: "Engineering Math",
    practiceBankCoverage: "related-fundamentals",
    semester: 5,
    level: "Intermediate",
    credits: 4,
    calculatorCourseCode: "EE3102",
    overview:
      "Transfer functions, block diagram reduction, time-domain transient metrics, Routh-Hurwitz stability, root locus, Bode/Nyquist plots, and PID tuning.",
    topics: [
      "Time-Domain Overshoot & Steady-State Error",
      "Routh-Hurwitz Stability Criterion",
      "Root Locus Construction Rules",
      "Bode Gain/Phase Margin & Compensators",
    ],
    pyqs: [
      {
        id: "ee3102-pyq-2025-et",
        title: "End-Term Practice Set — Stability & Frequency Response",
        year: 2025,
        term: "Term 2",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Routh Array",
          "Second-Order Damping",
          "Phase Margin",
        ],
        originalityNote:
          "Original classical control analysis and stability design exercises.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Routh Array",
            questionType: "Analytical",
            marks: 10,
            prompt:
              "A unity-feedback control system has open-loop transfer function $G(s) = \\frac{K}{s(s + 2)(s + 4)}$. Find the range of $K > 0$ for closed-loop stability and the frequency of sustained oscillation at marginal stability.",
            approachHint:
              "Form the characteristic polynomial $1 + G(s) = 0$ and enforce strictly positive entries in the first column of the Routh array.",
            solutionSteps: [
              "Write the closed-loop characteristic equation: $$s(s + 2)(s + 4) + K = s^3 + 6s^2 + 8s + K = 0$$",
              "Construct the Routh table:\n$s^3$: $1$, $8$\n$s^2$: $6$, $K$\n$s^1$: $\\frac{48 - K}{6}$, $0$\n$s^0$: $K$",
              "For all roots to lie strictly in the open LHP, require $K > 0$ and $\\frac{48 - K}{6} > 0$, yielding $0 < K < 48$.",
              "At $K = 48$, solve the auxiliary equation $6s^2 + 48 = 0 \\implies s = \\pm j\\sqrt{8}$, so oscillation frequency $\\omega = 2\\sqrt{2}\\,\\text{rad/s}$.",
            ],
            finalAnswer: "$0 < K < 48$, marginal oscillation $\\omega = 2\\sqrt{2}\\,\\text{rad/s}$",
          },
          {
            number: 2,
            topic: "Second-Order Transient",
            questionType: "NAT",
            marks: 8,
            prompt:
              "A canonical underdamped second-order plant has $\\omega_n = 5\\,\\text{rad/s}$ and damping ratio $\\zeta = 0.4$. Calculate its $2\\%$ settling time $T_s$ and peak overshoot $\\text{\\%OS}$.",
            approachHint:
              "Use $T_s(2\\%) \\approx 4 / (\\zeta\\omega_n)$ and $\\text{\\%OS} = 100\\exp(-\\zeta\\pi / \\sqrt{1-\\zeta^2})$.",
            solutionSteps: [
              "Compute $2\\%$ settling time: $$T_s = \\frac{4}{\\zeta\\omega_n} = \\frac{4}{0.4 \\times 5} = 2.0\\,\\text{s}$$",
              "Compute percentage overshoot: $$\\text{\\%OS} = 100 \\cdot \\exp\\!\\left(-\\frac{0.4\\pi}{\\sqrt{1 - 0.16}}\\right) = 100\\,e^{-1.370} \\approx 25.4\\%$$",
            ],
            finalAnswer: "$T_s = 2.0\\,\\text{s},\\quad \\text{\\%OS} \\approx 25.4\\%$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee3102-note-1",
        unit: "Unit 1",
        title: "Time Response & Stability Margins",
        summary:
          "Damping ratio $\\zeta$, natural frequency $\\omega_n$, steady-state error constants ($K_p, K_v, K_a$), and reading Bode gain/phase margins.",
        readTimeMinutes: 13,
        keyFormulas: [
          "$\\%\\text{OS} = 100\\cdot\\exp\\!\\left(\\frac{-\\zeta\\pi}{\\sqrt{1 - \\zeta^2}}\\right)$",
          "$T_s(2\\%) \\approx \\frac{4}{\\zeta \\omega_n}$",
          "$e_{\\text{ss}}(\\text{ramp}) = \\frac{1}{K_v}$",
        ],
        formulaSheet: [
          {
            label: "Second-Order Canonical Poles",
            expression: "$$T(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}, \\qquad \\omega_d = \\omega_n\\sqrt{1 - \\zeta^2}$$",
          },
          {
            label: "Steady-State Error Constants",
            expression: "$$K_p = \\lim_{s\\to 0} G(s),\\quad K_v = \\lim_{s\\to 0} sG(s),\\quad K_a = \\lim_{s\\to 0} s^2G(s)$$",
          },
          {
            label: "Phase & Gain Margins",
            expression: "$$\\text{PM} = 180^\\circ + \\angle G(j\\omega_{gc}), \\qquad \\text{GM} = \\frac{1}{|G(j\\omega_{pc})|}$$",
          },
        ],
        quickPitfalls: [
          "Never use $K_p, K_v, K_a$ formulas without first confirming the closed-loop system is stable.",
          "Type-0 systems have finite step error, Type-1 zero step error & finite ramp error, and Type-2 zero ramp error.",
        ],
        sections: [
          {
            id: "ee3102-u1-time",
            heading: "Underdamped Step Specifications",
            body: "Moving closed-loop poles left increases $\\zeta\\omega_n$, speeding up $2\\%$ settling time $T_s \\approx 4/(\\zeta\\omega_n)$, while keeping the pole angle $\\theta = \\cos^{-1}(\\zeta)$ constant preserves peak percentage overshoot.",
          },
          {
            id: "ee3102-u1-routh",
            heading: "Routh-Hurwitz Special Cases",
            body: "If a single element in column 1 becomes zero while other elements in that row are non-zero, replace $0$ with $\\epsilon > 0$ and take $\\epsilon \\to 0^+$. If an entire row vanishes, differentiate the previous auxiliary polynomial $A(s)$ to fill the zero row—roots of $A(s)$ identify symmetric $j\\omega$ or RHP/LHP pairs.",
          },
          {
            id: "ee3102-u1-pm",
            heading: "Phase Margin Intuition",
            body: "Phase margin is $180^\\circ + \\angle G(j\\omega_{gc})$ measured at the gain crossover frequency where $|G(j\\omega_{gc})| = 1$ ($0\\,\\text{dB}$). Positive margins in both gain and phase indicate closed-loop stability for minimum-phase plants.",
            formulaTitle: "Damping Approximation",
            formula: "$$\\zeta \\approx \\frac{\\text{PM}^\\circ}{100} \\quad (\\text{for } \\text{PM} < 65^\\circ)$$",
          },
        ],
      },
    ],
  },
  {
    slug: "power-systems-analysis",
    code: "EE3201",
    name: "Power Systems Analysis & Protection",
    streamSlug: "electrical-engineering",
    practiceSubject: "Basic Circuits",
    practiceBankCoverage: "related-fundamentals",
    semester: 6,
    level: "Advanced",
    credits: 4,
    overview:
      "Per-unit modeling, Y-bus formation, Gauss-Seidel & Newton-Raphson load flow, symmetrical components, fault analysis, and swing equation stability.",
    topics: [
      "Per-Unit Impedance Base Conversions",
      "Load Flow Equations & Bus Classification",
      "Symmetrical & Unsymmetrical Faults",
      "Equal-Area Transient Stability Criterion",
    ],
    pyqs: [
      {
        id: "ee3201-pyq-2024-et",
        title: "End-Term Practice Set — Per-Unit Systems & Fault Calculations",
        year: 2024,
        term: "Term 3",
        examType: "End-Term Practice",
        durationMinutes: 120,
        marks: 100,
        topicsCovered: [
          "Per-Unit Base Conversion",
          "SLG Fault Current",
          "Swing Equation",
        ],
        originalityNote: "Original power grid calculation practice problems.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Per-Unit Base Conversion",
            questionType: "NAT",
            marks: 8,
            prompt:
              "Convert a synchronous generator subtransient reactance of $0.18\\,\\text{p.u.}$ (rated $50\\,\\text{MVA},\\; 11\\,\\text{kV}$) onto a common system base of $100\\,\\text{MVA},\\; 11\\,\\text{kV}$.",
            approachHint:
              "Scale reactance proportionally to MVA base and inversely to the square of the kV base.",
            solutionSteps: [
              "Apply the standard per-unit impedance base-change formula: $$Z_{\\text{pu,new}} = Z_{\\text{pu,old}} \\left(\\frac{S_{\\text{new}}}{S_{\\text{old}}}\\right) \\left(\\frac{V_{\\text{old}}}{V_{\\text{new}}}\\right)^2$$",
              "Substitute $S_{\\text{new}} = 100\\,\\text{MVA}$, $S_{\\text{old}} = 50\\,\\text{MVA}$, and $V_{\\text{old}} = V_{\\text{new}} = 11\\,\\text{kV}$: $$X_{\\text{pu,new}} = 0.18 \\times \\frac{100}{50} \\times 1^2 = 0.36\\,\\text{p.u.}$$",
            ],
            finalAnswer: "$X_{\\text{pu,new}} = 0.36\\,\\text{p.u.}$",
          },
          {
            number: 2,
            topic: "SLG Fault Current",
            questionType: "NAT",
            marks: 10,
            prompt:
              "An unloaded generator with pre-fault voltage $E_a = 1.0\\angle 0^\\circ\\,\\text{p.u.}$ has sequence reactances $X_1 = 0.25\\,\\text{p.u.}$, $X_2 = 0.25\\,\\text{p.u.}$, and $X_0 = 0.10\\,\\text{p.u.}$ with a solidly grounded neutral. Compute the single line-to-ground (SLG) fault current in per-unit.",
            approachHint:
              "For a solid SLG fault, sequence networks connect in series: $I_{a1} = I_{a2} = I_{a0}$ and $I_f = 3 I_{a1}$.",
            solutionSteps: [
              "Sum positive, negative, and zero sequence impedances: $$X_{\\text{total}} = X_1 + X_2 + X_0 = 0.25 + 0.25 + 0.10 = 0.60\\,\\text{p.u.}$$",
              "Find sequence current magnitude: $$|I_{a1}| = \\frac{1.0}{0.60} = 1.667\\,\\text{p.u.}$$",
              "Total fault current on phase $a$: $$|I_f| = 3 |I_{a1}| = 3 \\times 1.667 = 5.0\\,\\text{p.u.}$$",
            ],
            finalAnswer: "$|I_f| = 5.0\\,\\text{p.u.}$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee3201-note-1",
        unit: "Unit 1",
        title: "Per-Unit Scaling & Symmetrical Fault Sequence Networks",
        summary:
          "How positive, negative, and zero sequence networks connect for SLG, LL, and DLG faults.",
        readTimeMinutes: 14,
        keyFormulas: [
          "$Z_{\\text{pu,new}} = Z_{\\text{pu,old}} \\left(\\frac{S_{\\text{new}}}{S_{\\text{old}}}\\right)\\left(\\frac{V_{\\text{old}}}{V_{\\text{new}}}\\right)^2$",
          "SLG Fault: $I_{a1} = I_{a2} = I_{a0} = \\frac{V_f}{Z_1 + Z_2 + Z_0 + 3Z_f}$",
        ],
        formulaSheet: [
          {
            label: "Per-Unit Base Impedance",
            expression: "$$Z_{\\text{base}} = \\frac{kV_{\\text{base}}^2}{\\text{MVA}_{\\text{base}}}$$",
          },
          {
            label: "Unsymmetrical Fault Currents",
            expression: "$$I_{f,\\text{SLG}} = \\frac{3V_f}{Z_1 + Z_2 + Z_0 + 3Z_f}, \\qquad |I_{f,\\text{LL}}| = \\frac{\\sqrt{3}|V_f|}{|Z_1 + Z_2 + Z_f|}$$",
          },
        ],
        quickPitfalls: [
          "Remember neutral impedance $Z_n$ enters the zero-sequence network multiplied by $3$ ($3Z_n$).",
          "For delta-connected transformer windings, zero-sequence currents circulate inside the delta and do not flow into the connected line.",
        ],
        sections: [
          {
            id: "ee3201-u1-pu",
            heading: "Per-Unit Voltage Base Propagation",
            body: "Choose one global $\\text{MVA}_{\\text{base}}$ across the entire grid, then propagate line-to-line $\\text{kV}_{\\text{base}}$ across transformers according to nominal turns ratios.",
          },
          {
            id: "ee3201-u1-seq",
            heading: "Sequence Network Interconnection",
            body: "For a single line-to-ground (SLG) fault, positive, negative, and zero sequence networks connect in series. For a line-to-line (LL) fault, positive and negative networks connect in parallel with zero sequence absent. For a double line-to-ground (DLG) fault, all three connect in parallel.",
          },
          {
            id: "ee3201-u1-swing",
            heading: "Equal-Area Transient Stability",
            body: "A synchronous generator stays transiently stable after a fault clearance provided the accelerating area $A_1$ during fault is matched by available decelerating area $A_2$ before rotor angle $\\delta$ crosses $\\delta_{\\max} = \\pi - \\delta_0$.",
          },
        ],
      },
    ],
  },
  {
    slug: "electromagnetic-fields",
    code: "EE3104",
    name: "Electromagnetic Fields and Transmission Lines",
    streamSlug: "electrical-engineering",
    practiceSubject: "Engineering Math",
    practiceBankCoverage: "related-fundamentals",
    semester: 5,
    level: "Advanced",
    credits: 4,
    calculatorCourseCode: "EE3104",
    overview:
      "Vector calculus, electrostatics, magnetostatics, Maxwell's equations, uniform plane wave propagation, and lossless/lossy transmission line matching.",
    topics: [
      "Gauss's Law & Boundary Conditions",
      "Maxwell's Equations & Poynting Vector",
      "Wave Propagation & Skin Depth",
      "Transmission Line VSWR & Smith Chart",
    ],
    pyqs: [
      {
        id: "ee3104-pyq-2025-qp",
        title: "Quiz Practice Set — Transmission Line Reflection & VSWR",
        year: 2025,
        term: "Term 2",
        examType: "Quiz Practice",
        durationMinutes: 60,
        marks: 40,
        topicsCovered: [
          "Reflection Coefficient",
          "Quarter-Wave Transformer",
          "VSWR",
        ],
        originalityNote:
          "Original high-frequency transmission line matching exercises.",
        sampleQuestions: [
          {
            number: 1,
            topic: "Reflection Coefficient & VSWR",
            questionType: "NAT",
            marks: 8,
            prompt:
              "A $50\\,\\Omega$ lossless transmission line is terminated in a pure resistive load $Z_L = 150\\,\\Omega$. Compute the voltage reflection coefficient $\\Gamma_L$ and standing wave ratio $\\text{VSWR}$.",
            approachHint:
              "Apply $\\Gamma_L = (Z_L - Z_0)/(Z_L + Z_0)$ and $\\text{VSWR} = (1 + |\\Gamma_L|)/(1 - |\\Gamma_L|)$.",
            solutionSteps: [
              "Evaluate the load reflection coefficient: $$\\Gamma_L = \\frac{Z_L - Z_0}{Z_L + Z_0} = \\frac{150 - 50}{150 + 50} = \\frac{100}{200} = +0.5$$",
              "Evaluate the voltage standing wave ratio: $$\\text{VSWR} = \\frac{1 + |\\Gamma_L|}{1 - |\\Gamma_L|} = \\frac{1 + 0.5}{1 - 0.5} = 3.0$$",
            ],
            finalAnswer: "$\\Gamma_L = +0.5,\\quad \\text{VSWR} = 3.0$",
          },
          {
            number: 2,
            topic: "Quarter-Wave Transformer",
            questionType: "NAT",
            marks: 8,
            prompt:
              "To eliminate reflections between a $50\\,\\Omega$ main feeder and a $200\\,\\Omega$ resistive antenna load at $2.4\\,\\text{GHz}$, a $\\lambda/4$ lossless matching section is inserted. Find the required characteristic impedance $Z_q$.",
            approachHint:
              "Use the geometric mean impedance rule for a quarter-wave section.",
            solutionSteps: [
              "For a lossless $\\lambda/4$ line, $Z_{\\text{in}} = \\frac{Z_q^2}{Z_L}$. Matching $Z_{\\text{in}} = Z_0$ yields: $$Z_q = \\sqrt{Z_0 Z_L}$$",
              "Substitute $Z_0 = 50\\,\\Omega$ and $Z_L = 200\\,\\Omega$: $$Z_q = \\sqrt{50 \\times 200} = \\sqrt{10000} = 100\\,\\Omega$$",
            ],
            finalAnswer: "$Z_q = 100\\,\\Omega$",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee3104-note-1",
        unit: "Unit 1",
        title: "Transmission Line Impedance Matching Essentials",
        summary:
          "Voltage reflection coefficient, standing wave ratios, and quarter-wave impedance matching.",
        readTimeMinutes: 10,
        keyFormulas: [
          "$\\Gamma = \\frac{Z_L - Z_0}{Z_L + Z_0}$",
          "$\\text{VSWR} = \\frac{1 + |\\Gamma|}{1 - |\\Gamma|}$",
          "$Z_q = \\sqrt{Z_0 Z_L}$",
        ],
        formulaSheet: [
          {
            label: "Reflection & Standing Wave Ratio",
            expression: "$$\\Gamma = \\frac{Z_L - Z_0}{Z_L + Z_0}, \\qquad S = \\frac{1 + |\\Gamma|}{1 - |\\Gamma|}$$",
          },
          {
            label: "Lossless Input Impedance",
            expression: "$$Z_{\\text{in}}(l) = Z_0 \\frac{Z_L + j Z_0 \\tan(\\beta l)}{Z_0 + j Z_L \\tan(\\beta l)}$$",
            tip: "Repeats every half wavelength ($\text{l} = \\lambda/2$); inverts normalized impedance at $\\lambda/4$.",
          },
          {
            label: "Skin Depth in Good Conductors",
            expression: "$$\\delta = \\frac{1}{\\sqrt{\\pi f \\mu \\sigma}}$$",
          },
        ],
        quickPitfalls: [
          "A quarter-wave transformer matches purely real loads directly; reactive loads require moving along the line to a real-impedance point first.",
          "Maximum input impedance along a lossless line equals $S\\cdot Z_0$ and minimum equals $Z_0 / S$.",
        ],
        sections: [
          {
            id: "ee3104-u1-gamma",
            heading: "Reflection Coefficient & Power Transfer",
            body: "Fraction of incident wave power reflected at a mismatch equals $|\\Gamma|^2$, so transmitted load power is $(1 - |\\Gamma|^2) P_{\\text{inc}}$. For an open or short load, $|\\Gamma| = 1$ and $\\text{VSWR} \\to \\infty$.",
          },
          {
            id: "ee3104-u1-qtr",
            heading: "Quarter-Wave Transformer Rule",
            body: "A $\\lambda/4$ lossless line section with characteristic impedance $Z_q = \\sqrt{Z_0 Z_L}$ matches a real load $Z_L$ to a real source line $Z_0$ at the design frequency.",
            formulaTitle: "Quarter-Wave Inversion",
            formula: "$$Z_{\\text{in}}(\\lambda/4) = \\frac{Z_q^2}{Z_L}$$",
          },
          {
            id: "ee3104-u1-skin",
            heading: "Plane Waves & Skin Depth",
            body: "In good conductors ($\\sigma \\gg \\omega\\epsilon$), high-frequency fields decay exponentially within skin depth $\\delta = (\\pi f \\mu \\sigma)^{-1/2}$, increasing effective AC surface resistance proportionally to $\\sqrt{f}$.",
          },
        ],
      },
    ],
  },
];

export function getSubjectsByStream(streamSlug: StreamSlug): SubjectRecord[] {
  return SUBJECTS.filter((s) => s.streamSlug === streamSlug);
}

export function getSubjectBySlug(
  streamSlug: StreamSlug,
  subjectSlug: string
): SubjectRecord | undefined {
  return SUBJECTS.find(
    (s) => s.streamSlug === streamSlug && s.slug === subjectSlug
  );
}

export interface PyqPaperLookup {
  subject: SubjectRecord;
  paper: PyqPaperItem;
}

export function findPyqPaperById(paperId: string): PyqPaperLookup | undefined {
  for (const subject of SUBJECTS) {
    const paper = subject.pyqs.find((p) => p.id === paperId);
    if (paper) return { subject, paper };
  }
  return undefined;
}

export interface SubjectNoteLookup {
  subject: SubjectRecord;
  note: SubjectNoteItem;
}

export function hasDedicatedPracticeBank(
  subject: Pick<SubjectRecord, "practiceBankCoverage">
): boolean {
  return subject.practiceBankCoverage === "dedicated";
}

export function buildSubjectPracticeHref(
  subject: Pick<
    SubjectRecord,
    "slug" | "name" | "practiceSubject" | "practiceBankCoverage"
  >,
  options?: { isQuickDrill?: boolean }
): string {
  const params = new URLSearchParams({
    subject: subject.practiceSubject,
    mode: "exam",
  });

  if (hasDedicatedPracticeBank(subject)) {
    params.set("subjectSlug", subject.slug);
    params.set(
      "title",
      options?.isQuickDrill
        ? `10-Min Drill: ${subject.name}`
        : `Timed Test: ${subject.name}`
    );
  } else {
    params.set("title", `Related Fundamentals: ${subject.practiceSubject}`);
  }

  if (options?.isQuickDrill) {
    params.set("count", "10");
    params.set("timer", "15");
    params.set("drill", "1");
  }

  return `/practice?${params.toString()}`;
}

export function findSubjectNoteById(
  noteId: string
): SubjectNoteLookup | undefined {
  for (const subject of SUBJECTS) {
    const note = subject.notes.find((n) => n.id === noteId);
    if (note) return { subject, note };
  }
  return undefined;
}
