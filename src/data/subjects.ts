export type StreamSlug = "electronics-engineering" | "electrical-engineering";

export type SubjectLevel = "Foundation" | "Intermediate" | "Advanced";

export type PyqExamType = "Quiz Practice" | "Mid-Term Practice" | "End-Term Practice";

export interface PyqSampleQuestion {
  number: number;
  prompt: string;
  marks: number;
  approachHint: string;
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

export interface SubjectNoteSection {
  heading: string;
  body: string;
}

export interface SubjectNoteItem {
  id: string;
  unit: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  keyFormulas: string[];
  sections: SubjectNoteSection[];
}

export interface SubjectRecord {
  slug: string;
  code: string;
  name: string;
  streamSlug: StreamSlug;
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
    semester: 1,
    level: "Foundation",
    credits: 4,
    calculatorCourseCode: "EE1101",
    overview:
      "Core resistive and reactive circuit laws, node/mesh formulations, Thevenin/Norton equivalents, first-order transient responses, and basic op-amp topologies.",
    topics: [
      "KCL, KVL & Dependent Sources",
      "Thevenin & Norton Equivalents",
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
        topicsCovered: ["Node Voltage", "Thevenin Equivalent", "RC Step Response"],
        originalityNote:
          "Original practice set modeled on standard circuit analysis problem patterns.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A 12 V source feeds a 4 kΩ series resistor connected to a parallel 6 kΩ and 3 kΩ divider. Determine the Thevenin equivalent seen at the 3 kΩ load terminals.",
            approachHint:
              "Remove the 3 kΩ load, compute open-circuit divider voltage (12 × 6 / 10 = 7.2 V), then short the source to find Rth = 4 kΩ || 6 kΩ = 2.4 kΩ.",
          },
          {
            number: 2,
            marks: 12,
            prompt:
              "An initially uncharged 10 µF capacitor charges through a 20 kΩ resistor from a 5 V step input at t = 0. Find the time constant τ and capacitor voltage at t = 0.2 s.",
            approachHint:
              "Compute τ = R×C = 0.2 s. Using Vc(t) = 5(1 - e^(-t/τ)), at t = τ the voltage reaches 5(1 - e^-1) ≈ 3.16 V.",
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
        topicsCovered: ["Supernode Method", "Maximum Power Transfer", "Op-Amp Summing"],
        originalityNote:
          "Modified practice questions prepared for concept reinforcement.",
        sampleQuestions: [
          {
            number: 1,
            marks: 8,
            prompt:
              "State the condition for maximum DC power transfer to a resistive load RL connected across a network with Vth = 10 V and Rth = 50 Ω, and find Pmax.",
            approachHint:
              "Set RL = Rth = 50 Ω; maximum load power is Vth² / (4 × Rth) = 100 / 200 = 0.5 W.",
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
          "Step-by-step guide to nodal equations, source transformations, superposition, and Thevenin/Norton reduction with dependent sources.",
        readTimeMinutes: 12,
        keyFormulas: [
          "Vth = Voc across open terminals",
          "Rth = Voc / Isc (with dependent sources)",
          "Pmax = Vth² / (4 · Rth)",
        ],
        sections: [
          {
            heading: "Source Transformation & Superposition",
            body: "A practical voltage source (Vs in series with Rs) converts directly to a current source (Is = Vs / Rs in parallel with Rs). When using superposition in linear circuits, turn off one independent source at a time while keeping dependent sources active.",
          },
          {
            heading: "Thevenin with Dependent Sources",
            body: "Do not zero out dependent sources when computing Rth. Apply a 1 V test source at the output port after zeroing independent sources and compute Rth = Vtest / Itest.",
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
          "τ_RC = Rth · C",
          "τ_RL = L / Rth",
          "x(t) = x(∞) + [x(0+) - x(∞)] · e^(-t/τ)",
        ],
        sections: [
          {
            heading: "Continuity Variables",
            body: "Capacitor voltage vC(t) and inductor current iL(t) cannot jump instantaneously in finite-energy circuits. Always solve vC(0-) = vC(0+) and iL(0-) = iL(0+) before evaluating post-switching currents or voltages.",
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
        topicsCovered: ["4-Variable K-Map", "4:1 MUX Synthesis", "Mod-6 Counter"],
        originalityNote:
          "Original practice problems covering core digital logic design skills.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "Minimize f(A, B, C, D) = Σm(0, 2, 5, 7, 8, 10, 13, 15) into minimal Sum-of-Products form using a Karnaugh map.",
            approachHint:
              "Group corners (0, 2, 8, 10) -> B'D' and middle quad (5, 7, 13, 15) -> BD. Minimal SOP is B'D' + BD (XNOR of B and D).",
          },
          {
            number: 2,
            marks: 10,
            prompt:
              "A synchronous circuit has flip-flop propagation delay t_cq = 2 ns, combinational logic delay t_comb = 7 ns, and setup time t_su = 1.5 ns. Find the maximum clock frequency.",
            approachHint:
              "Minimum clock period Tmin >= t_cq + t_comb + t_su = 10.5 ns, giving fmax = 1 / 10.5 ns ≈ 95.24 MHz.",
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
          "SOP/POS canonical forms, prime implicants, don't-care conditions, and implementing arbitrary functions using 4:1 and 8:1 multiplexers.",
        readTimeMinutes: 11,
        keyFormulas: [
          "A + A'B = A + B",
          "(A + B)' = A' · B'",
          "2^n-to-1 MUX implements any (n+1)-variable function",
        ],
        sections: [
          {
            heading: "Multiplexer Function Realization",
            body: "Connect the n most-significant variables to MUX select lines and fold the remaining variable into data inputs as 0, 1, X, or X'.",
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
          "Tclk >= t_cq + t_comb_max + t_su - t_skew",
          "t_cq_min + t_comb_min >= t_hold + t_skew",
        ],
        sections: [
          {
            heading: "Moore vs. Mealy State Machines",
            body: "Moore outputs depend solely on the present state (glitch-free synchronous transitions), while Mealy outputs depend on both present state and current inputs (often requiring fewer states).",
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
        topicsCovered: ["Convolution Integral", "Z-Transform ROC", "Nyquist Rate"],
        originalityNote:
          "Original analytical problems designed to test transform intuition.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A causal LTI system has impulse response h[n] = (0.5)^n u[n] - 2(0.25)^n u[n]. Determine H(z), its Region of Convergence, and whether the system is BIBO stable.",
            approachHint:
              "H(z) = 1/(1 - 0.5z^-1) - 2/(1 - 0.25z^-1). Since causal, ROC is |z| > max(0.5, 0.25) = 0.5, which includes the unit circle |z| = 1, so it is BIBO stable.",
          },
        ],
      },
    ],
    notes: [
      {
        id: "ee2101-note-1",
        unit: "Unit 1",
        title: "LTI System Characterization & Convolution",
        summary:
          "Testing linearity, time-invariance, causality, and stability directly from impulse response h(t) or h[n].",
        readTimeMinutes: 14,
        keyFormulas: [
          "y(t) = ∫ x(τ) h(t - τ) dτ",
          "BIBO Stable ⇔ ∫ |h(t)| dt < ∞",
          "Causal ⇔ h(t) = 0 for t < 0",
        ],
        sections: [
          {
            heading: "Impulse Response Shortcuts",
            body: "For any LTI system, causality and BIBO stability reduce directly to support and absolute summability/integrability checks on the impulse response.",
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
        topicsCovered: ["Common-Source Gain", "Current Mirrors", "BJT Biasing"],
        originalityNote:
          "Original design-focused practice problems on analog gain stages.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "An NMOS common-source stage is biased with gm = 4 mA/V, ro = 50 kΩ, and drain resistor RD = 10 kΩ. Calculate the midband small-signal voltage gain.",
            approachHint:
              "With unbypassed source grounded, Av = -gm × (RD || ro) = -4 mA/V × (10k || 50k) ≈ -33.3 V/V.",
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
          "DC Q-point verification in saturation, transconductance gm formulas, and input/output impedance across CS, CD, and CG configurations.",
        readTimeMinutes: 15,
        keyFormulas: [
          "ID = 0.5 · μnCox(W/L)(VGS - Vth)²",
          "gm = √(2 · μnCox(W/L) · ID)",
          "Av(CS) = -gm(RD || ro) / (1 + gm·RS)",
        ],
        sections: [
          {
            heading: "Saturation Condition First",
            body: "Always verify VDS >= VGS - Vth from the DC operating point before substituting small-signal parameters.",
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
        topicsCovered: ["4-Point DFT", "Overlap-Add", "Bilinear Pre-Warping"],
        originalityNote:
          "Original DSP implementation & frequency-mapping practice problems.",
        sampleQuestions: [
          {
            number: 1,
            marks: 8,
            prompt:
              "Compare the complex multiplication count of a direct 1024-point DFT against a radix-2 DIT FFT.",
            approachHint:
              "Direct DFT requires N² = 1,048,576 complex multiplications; radix-2 FFT needs (N/2)log2(N) = 512 × 10 = 5,120 (~205× speedup).",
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
          "FFT Multiplications = (N/2) · log2(N)",
          "Ω = (2/Ts) · tan(ω / 2)",
          "N_linear >= L + M - 1",
        ],
        sections: [
          {
            heading: "Avoiding Frequency Warping",
            body: "Before applying s = (2/Ts)(1 - z^-1)/(1 + z^-1), pre-warp critical digital cutoff frequencies ωc using Ωc = (2/Ts)tan(ωc/2).",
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
        topicsCovered: ["Path Effort", "Dynamic Power", "Pull-up/Pull-down Sizing"],
        originalityNote:
          "Original digital IC sizing and power-estimation practice questions.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A 3-input NAND gate drives a capacitive load equal to 16 unit inverters. If the NAND gate input capacitance equals 5 unit-inverter capacitances (with a unit inverter normalized to 3 units), compute its logical effort g, electrical effort h, and stage effort f.",
            approachHint:
              "For a 3-input NAND gate, logical effort g = (k + 2) / 3 = 5/3. With normalized input capacitance 5/3 of a unit inverter and load 16 unit inverters, electrical effort h = 16 / (5/3) = 9.6, giving stage effort f = g × h = 16.",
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
          "P_dyn = α · C_L · V_DD² · f",
          "g_NAND(k) = (k + 2) / 3",
          "g_NOR(k) = (2k + 1) / 3",
        ],
        sections: [
          {
            heading: "Equal Rise and Fall Strength",
            body: "Because hole mobility μp is roughly 2–2.5× lower than electron mobility μn, PMOS transistors in a balanced CMOS inverter are typically sized ~2× wider than NMOS transistors.",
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
        topicsCovered: ["Power Factor Correction", "3-Phase Delta Load", "RLC Resonance"],
        originalityNote:
          "Original AC network and three-phase power practice problems.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A balanced 400 V (line-to-line), 50 Hz three-phase delta-connected load draws 15 kW at 0.8 lagging power factor. Determine the line current.",
            approachHint:
              "Use P = √3 · VL · IL · cosφ => IL = 15000 / (1.732 × 400 × 0.8) ≈ 27.06 A.",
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
          "S = P + jQ = V_rms · I_rms*",
          "P_3φ = √3 · V_L · I_L · cos(φ)",
          "f0 = 1 / (2π√(LC))",
        ],
        sections: [
          {
            heading: "Power Factor Correction",
            body: "Adding parallel shunt capacitance supplies lagging reactive VARs locally, lowering Q_net = P(tan φ1 - tan φ2) and reducing feeder line current without altering real power P.",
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
        topicsCovered: ["ABCD Cascade", "Y-to-Z Conversion", "Poles & Zeros"],
        originalityNote:
          "Original problem set focusing on multi-port and Laplace network methods.",
        sampleQuestions: [
          {
            number: 1,
            marks: 8,
            prompt:
              "For a reciprocal two-port transmission network described by ABCD parameters, state the determinant condition.",
            approachHint:
              "A linear passive reciprocal two-port always satisfies AD - BC = 1, and symmetry adds A = D.",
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
          "Series connection → Add Z matrices",
          "Parallel connection → Add Y matrices",
          "Cascade connection → Multiply ABCD matrices",
        ],
        sections: [
          {
            heading: "Interconnection Selection Rule",
            body: "Select Z-parameters when two-ports are connected in series-series, Y-parameters for parallel-parallel, and ABCD transmission matrices for cascaded stages.",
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
        topicsCovered: ["Maximum Efficiency Load", "Induction Motor Slip", "OC/SC Tests"],
        originalityNote:
          "Original electrical machine efficiency and equivalent-circuit exercises.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A 50 kVA single-phase transformer has core loss Pi = 450 W and full-load copper loss Pcu_fl = 800 W. At what kVA load does maximum efficiency occur?",
            approachHint:
              "Maximum efficiency occurs when copper loss equals core loss: kVA_maxη = kVA_rated × √(Pi / Pcu_fl) = 50 × √(450 / 800) = 50 × 0.75 = 37.5 kVA.",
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
          "Separating core and copper losses via open-circuit and short-circuit tests, plus all-day efficiency calculations.",
        readTimeMinutes: 11,
        keyFormulas: [
          "η_max occurs when x² · Pcu_fl = Pi",
          "Ns = 120f / P (rpm)",
          "s = (Ns - N) / Ns",
        ],
        sections: [
          {
            heading: "Open-Circuit vs. Short-Circuit Test",
            body: "Perform the OC test on the LV side at rated voltage to find core loss and magnetizing branch parameters; perform the SC test on the HV side at rated current to extract equivalent series impedance.",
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
        topicsCovered: ["Routh Array", "Second-Order Damping", "Phase Margin"],
        originalityNote:
          "Original classical control analysis and stability design exercises.",
        sampleQuestions: [
          {
            number: 1,
            marks: 10,
            prompt:
              "A unity feedback system has open-loop transfer function G(s) = K / [s(s + 2)(s + 4)]. Find the range of K > 0 for closed-loop stability.",
            approachHint:
              "Characteristic equation: s³ + 6s² + 8s + K = 0. Routh s¹ row gives (48 - K)/6 > 0 => 0 < K < 48.",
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
          "Damping ratio ζ, natural frequency ωn, steady-state error constants (Kp, Kv, Ka), and reading Bode gain/phase margins.",
        readTimeMinutes: 13,
        keyFormulas: [
          "%OS = 100 · exp(-ζπ / √(1 - ζ²))",
          "Ts (2%) ≈ 4 / (ζ · ωn)",
          "ess(ramp) = 1 / Kv",
        ],
        sections: [
          {
            heading: "Phase Margin Intuition",
            body: "Phase margin is 180° + ∠G(jωgc) measured at the gain crossover frequency where |G(jωgc)| = 1 (0 dB). Positive margins in both gain and phase indicate closed-loop stability for minimum-phase plants.",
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
        topicsCovered: ["Base Conversion", "Single Line-to-Ground Fault", "Swing Equation"],
        originalityNote:
          "Original power grid calculation practice problems.",
        sampleQuestions: [
          {
            number: 1,
            marks: 8,
            prompt:
              "Convert a generator reactance of 0.18 p.u. (rated 50 MVA, 11 kV) onto a system base of 100 MVA, 11 kV.",
            approachHint:
              "X_new = X_old × (MVA_new / MVA_old) × (kV_old / kV_new)² = 0.18 × (100 / 50) × 1 = 0.36 p.u.",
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
          "Z_pu_new = Z_pu_old · (S_new / S_old) · (V_old / V_new)²",
          "SLG fault: I_a1 = I_a2 = I_a0 = Vf / (Z1 + Z2 + Z0 + 3Zf)",
        ],
        sections: [
          {
            heading: "Sequence Network Interconnection",
            body: "For a single line-to-ground fault, positive, negative, and zero sequence networks connect in series; for a line-to-line fault, positive and negative connect in parallel.",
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
        topicsCovered: ["Reflection Coefficient", "Quarter-Wave Transformer", "VSWR"],
        originalityNote:
          "Original high-frequency transmission line matching exercises.",
        sampleQuestions: [
          {
            number: 1,
            marks: 8,
            prompt:
              "A 50 Ω lossless line is terminated in a pure resistive load ZL = 150 Ω. Compute the reflection coefficient Γ and VSWR.",
            approachHint:
              "Γ = (150 - 50) / (150 + 50) = +0.5. VSWR = (1 + |Γ|) / (1 - |Γ|) = 1.5 / 0.5 = 3.0.",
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
          "Γ = (ZL - Z0) / (ZL + Z0)",
          "VSWR = (1 + |Γ|) / (1 - |Γ|)",
          "Z_qtr = √(Z0 · ZL)",
        ],
        sections: [
          {
            heading: "Quarter-Wave Transformer Rule",
            body: "A λ/4 lossless line section with characteristic impedance Zq = √(Z0·ZL) matches a real load ZL to a real source line Z0 at the design frequency.",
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
