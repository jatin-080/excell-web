-- ============================================================================
-- EXCELL — Brand-Neutral Initial Taxonomy Seed Data
-- Run after applying migrations 202612010001 and 202612010002.
-- ============================================================================

-- 1. Brand-Neutral Curriculum / Institution Profiles
INSERT INTO public.institutions (slug, name, short_code, institution_type, region_state, is_active)
VALUES
  (
    'standard-national-technical-curriculum',
    'Standard Technical Curriculum (All-India)',
    'STD-IN',
    'open_curriculum',
    'All India',
    true
  ),
  (
    'autonomous-engineering-curriculum',
    'Autonomous Technical Institute Track',
    'AUTO-IN',
    'autonomous_institute',
    'All India',
    true
  ),
  (
    'state-technical-curriculum',
    'Regional Technical Curriculum Track',
    'REG-IN',
    'technical_university',
    'Regional',
    true
  )
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  short_code = EXCLUDED.short_code,
  institution_type = EXCLUDED.institution_type,
  region_state = EXCLUDED.region_state,
  is_active = EXCLUDED.is_active;

-- 2. Active Engineering Streams (mirrors src/data/categories.ts)
INSERT INTO public.streams (slug, name, icon_code, description, sort_order, is_active)
VALUES
  (
    'electronics-engineering',
    'Electronics Engineering',
    'ECE',
    'Circuit theory, analog & digital electronics, signals & systems, VLSI, communication systems, and more.',
    1,
    true
  ),
  (
    'electrical-engineering',
    'Electrical Engineering',
    'EEE',
    'Electric machines, power systems, control systems, electromagnetics, power electronics, and more.',
    2,
    true
  )
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  icon_code = EXCLUDED.icon_code,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

-- 3. Core Subjects (mirrors src/data/subjects.ts)
WITH
  ece AS (SELECT id FROM public.streams WHERE slug = 'electronics-engineering'),
  eee AS (SELECT id FROM public.streams WHERE slug = 'electrical-engineering'),
  std_inst AS (SELECT id FROM public.institutions WHERE slug = 'standard-national-technical-curriculum')
INSERT INTO public.subjects (
  stream_id,
  institution_id,
  slug,
  code,
  name,
  semester,
  level,
  credits,
  overview,
  syllabus_topics,
  is_active
)
SELECT
  ece.id,
  std_inst.id,
  v.slug,
  v.code,
  v.name,
  v.semester,
  v.level::public.subject_level,
  v.credits,
  v.overview,
  v.syllabus_topics,
  true
FROM ece, std_inst, (
  VALUES
    (
      'electronic-systems-circuits',
      'EE1101',
      'Electronic Systems Thinking and Circuits',
      1,
      'foundation',
      4.0,
      'Core resistive and reactive circuit laws, node/mesh formulations, Thevenin/Norton equivalents, first-order transient responses, and basic op-amp topologies.',
      ARRAY['KCL, KVL & Dependent Sources', 'Thevenin & Norton Equivalents', 'First-Order RC / RL Transients', 'Ideal Op-Amp Stages']
    ),
    (
      'digital-systems',
      'EE1102',
      'Digital Systems',
      2,
      'foundation',
      4.0,
      'Number systems, Boolean simplification, Karnaugh maps, combinational MSI blocks, flip-flops, synchronous counters, and finite state machine synthesis.',
      ARRAY['Boolean Algebra & K-Map Minimization', 'Multiplexers & Decoders', 'Flip-Flops & Timing', 'Finite State Machines']
    ),
    (
      'signals-and-systems',
      'EE2101',
      'Signals and Systems',
      3,
      'intermediate',
      5.0,
      'Continuous- and discrete-time system properties, convolution, Fourier series and transforms, Laplace and Z-transforms, and sampling theory.',
      ARRAY['LTI System Properties', 'Convolution', 'Fourier & Laplace Transforms', 'Z-Transform ROC']
    ),
    (
      'analog-electronic-systems',
      'EE2102',
      'Analog Electronic Systems',
      4,
      'intermediate',
      4.0,
      'Diode circuits, BJT/MOSFET biasing and small-signal models, multistage amplifiers, frequency response, feedback topologies, and oscillators.',
      ARRAY['Diode Circuits', 'MOSFET & BJT Amplifiers', 'Frequency Response', 'Feedback & Stability']
    ),
    (
      'digital-signal-processing',
      'EE3101',
      'Digital Signal Processing',
      5,
      'intermediate',
      5.0,
      'DFT and radix-2 FFT algorithms, circular convolution, FIR linear-phase filter design via windows, and IIR filter synthesis via bilinear transformation.',
      ARRAY['DFT & Circular Convolution', 'Radix-2 FFT', 'FIR Window Design', 'Bilinear IIR Filters']
    ),
    (
      'vlsi-and-cmos-design',
      'EE4102',
      'VLSI & CMOS Circuit Design',
      6,
      'advanced',
      4.0,
      'CMOS inverter VTC, noise margins, Elmore delay & logical effort sizing, dynamic power scaling, and SRAM/datapath building blocks.',
      ARRAY['CMOS Inverter VTC', 'Logical Effort Sizing', 'Dynamic & Leakage Power', 'Static CMOS Logic']
    )
) AS v(slug, code, name, semester, level, credits, overview, syllabus_topics)
ON CONFLICT (stream_id, slug) DO UPDATE
SET
  name = EXCLUDED.name,
  semester = EXCLUDED.semester,
  level = EXCLUDED.level,
  credits = EXCLUDED.credits,
  overview = EXCLUDED.overview,
  syllabus_topics = EXCLUDED.syllabus_topics;

WITH
  eee AS (SELECT id FROM public.streams WHERE slug = 'electrical-engineering'),
  std_inst AS (SELECT id FROM public.institutions WHERE slug = 'standard-national-technical-curriculum')
INSERT INTO public.subjects (
  stream_id,
  institution_id,
  slug,
  code,
  name,
  semester,
  level,
  credits,
  overview,
  syllabus_topics,
  is_active
)
SELECT
  eee.id,
  std_inst.id,
  v.slug,
  v.code,
  v.name,
  v.semester,
  v.level::public.subject_level,
  v.credits,
  v.overview,
  v.syllabus_topics,
  true
FROM eee, std_inst, (
  VALUES
    (
      'electrical-and-electronic-circuits',
      'EE1103',
      'Electrical and Electronic Circuits',
      1,
      'foundation',
      4.0,
      'AC steady-state phasor analysis, complex power, three-phase balanced systems, resonance, and magnetically coupled circuits.',
      ARRAY['AC Phasor Analysis', 'Complex Power', 'Three-Phase Systems', 'Series & Parallel Resonance']
    ),
    (
      'network-theory',
      'EE2201',
      'Network Theory & Two-Port Analysis',
      3,
      'intermediate',
      4.0,
      'Graph theory incidence matrices, s-domain network solutions, Z/Y/ABCD/h two-port parameters, and passive filter synthesis.',
      ARRAY['Network Topology', 's-Domain Analysis', 'Two-Port Parameters', 'Reciprocity & Symmetry']
    ),
    (
      'electric-machines',
      'EE2202',
      'Transformers & Electric Machines',
      4,
      'intermediate',
      4.0,
      'Single- and three-phase transformers, equivalent circuits, DC generators/motors, three-phase induction motors, and synchronous alternators.',
      ARRAY['Transformers & Efficiency', 'DC Machines', 'Three-Phase Induction Motors', 'Synchronous Machines']
    ),
    (
      'control-engineering',
      'EE3102',
      'Control Engineering',
      5,
      'intermediate',
      4.0,
      'Transfer functions, block diagram reduction, time-domain transient metrics, Routh-Hurwitz stability, root locus, Bode/Nyquist plots, and PID tuning.',
      ARRAY['Time-Domain Response', 'Routh-Hurwitz Stability', 'Root Locus', 'Bode Gain & Phase Margin']
    ),
    (
      'power-systems-analysis',
      'EE3201',
      'Power Systems Analysis & Protection',
      6,
      'advanced',
      4.0,
      'Per-unit modeling, Y-bus formation, Gauss-Seidel & Newton-Raphson load flow, symmetrical components, fault analysis, and swing equation stability.',
      ARRAY['Per-Unit Conversions', 'Load Flow Analysis', 'Symmetrical & Unsymmetrical Faults', 'Transient Stability']
    ),
    (
      'electromagnetic-fields',
      'EE3104',
      'Electromagnetic Fields and Transmission Lines',
      5,
      'advanced',
      4.0,
      'Vector calculus, electrostatics, magnetostatics, Maxwell equations, uniform plane wave propagation, and lossless/lossy transmission line matching.',
      ARRAY['Electrostatics & Magnetostatics', 'Maxwell Equations', 'Plane Wave Propagation', 'Transmission Line VSWR']
    )
) AS v(slug, code, name, semester, level, credits, overview, syllabus_topics)
ON CONFLICT (stream_id, slug) DO UPDATE
SET
  name = EXCLUDED.name,
  semester = EXCLUDED.semester,
  level = EXCLUDED.level,
  credits = EXCLUDED.credits,
  overview = EXCLUDED.overview,
  syllabus_topics = EXCLUDED.syllabus_topics;
