-- ============================================================================
-- EXCELL — CBT Quiz Engine, Server Grading, Analytics & User Study State
-- Migration: 001_quiz_schema.sql
--
-- Aligned with:
--   - src/lib/supabase/types.ts
--   - src/services/quizService.ts
--   - supabase/migrations/002_add_question_media.sql
--
-- Entities:
--   1. public.quiz_questions        (immutable question bank; keys locked from client)
--   2. public.quiz_question_catalog (security_invoker view omitting answer keys)
--   3. public.quiz_attempts         (per-user timed/practice attempt headers)
--   4. public.quiz_attempt_answers  (per-question snapshots & post-submit keys)
--   5. public.quiz_topic_analytics  (security_invoker per-user topic breakdown)
--   6. public.user_study_state      (per-user synced bookmarked_ids & mistake_ids)
--   7. public.submit_quiz_attempt   (SECURITY DEFINER server-side grading RPC)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared updated_at helper (idempotent if taxonomy migration ran earlier)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Quiz Questions Bank
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id text PRIMARY KEY CHECK (
    char_length(id) BETWEEN 1 AND 64
    AND id ~ '^[a-z0-9]+(?:-[a-z0-9]+)+$'
  ),
  subject text NOT NULL CHECK (
    subject IN (
      'Basic Circuits',
      'Digital Logic & Systems',
      'Engineering Math',
      'C Programming'
    )
  ),
  topic text NOT NULL CHECK (btrim(topic) <> ''),
  level text NOT NULL CHECK (level IN ('Foundation', 'Intermediate', 'Advanced')),
  exam_type text NOT NULL DEFAULT 'Engineering Mock' CHECK (
    btrim(exam_type) <> ''
    AND exam_type <> 'Custom Practice'
  ),
  question_type text NOT NULL CHECK (question_type IN ('MCQ', 'MSQ', 'NAT')),
  prompt text NOT NULL CHECK (btrim(prompt) <> ''),
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_answer jsonb NOT NULL,
  explanation text NOT NULL CHECK (btrim(explanation) <> ''),
  marks numeric(5, 2) NOT NULL CHECK (marks IN (1, 2)),
  negative_marks numeric(5, 2) NOT NULL DEFAULT 0 CHECK (
    negative_marks >= 0
    AND negative_marks <= marks
  ),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_quiz_questions_options_shape CHECK (
    (
      question_type = 'NAT'
      AND jsonb_typeof(options) = 'array'
      AND jsonb_array_length(options) = 0
    )
    OR (
      question_type IN ('MCQ', 'MSQ')
      AND jsonb_typeof(options) = 'array'
      AND jsonb_array_length(options) = 4
    )
  ),
  CONSTRAINT chk_quiz_questions_answer_shape CHECK (
    (
      question_type = 'MCQ'
      AND jsonb_typeof(correct_answer) = 'string'
      AND (correct_answer #>> '{}') IN ('A', 'B', 'C', 'D')
    )
    OR (
      question_type = 'MSQ'
      AND jsonb_typeof(correct_answer) = 'array'
      AND jsonb_array_length(correct_answer) >= 1
      AND negative_marks = 0
    )
    OR (
      question_type = 'NAT'
      AND jsonb_typeof(correct_answer) = 'number'
      AND negative_marks = 0
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_active_facets
  ON public.quiz_questions (subject, level, exam_type)
  WHERE is_active = true;

-- Immutability guard: only `is_active` may be toggled; deletions are blocked
-- so past attempt grading and review records remain intact.
CREATE OR REPLACE FUNCTION public.enforce_quiz_question_immutability()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'quiz_questions rows are immutable and cannot be deleted; set is_active = false instead.';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.subject IS DISTINCT FROM OLD.subject
      OR NEW.topic IS DISTINCT FROM OLD.topic
      OR NEW.level IS DISTINCT FROM OLD.level
      OR NEW.exam_type IS DISTINCT FROM OLD.exam_type
      OR NEW.question_type IS DISTINCT FROM OLD.question_type
      OR NEW.prompt IS DISTINCT FROM OLD.prompt
      OR NEW.options IS DISTINCT FROM OLD.options
      OR NEW.correct_answer IS DISTINCT FROM OLD.correct_answer
      OR NEW.explanation IS DISTINCT FROM OLD.explanation
      OR NEW.marks IS DISTINCT FROM OLD.marks
      OR NEW.negative_marks IS DISTINCT FROM OLD.negative_marks
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'quiz_questions content is immutable; create a new question ID for revisions.';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_quiz_questions_immutable ON public.quiz_questions;
CREATE TRIGGER trg_quiz_questions_immutable
  BEFORE UPDATE OR DELETE ON public.quiz_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_quiz_question_immutability();

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.quiz_questions FROM PUBLIC, anon, authenticated;

-- Column-level SELECT grants: expose metadata/prompts/options ONLY; never
-- grant SELECT on `correct_answer` or `explanation` to `anon` or `authenticated`.
GRANT SELECT (
  id,
  subject,
  topic,
  level,
  exam_type,
  question_type,
  prompt,
  options,
  marks,
  negative_marks,
  is_active,
  created_at
) ON public.quiz_questions TO anon, authenticated;

DROP POLICY IF EXISTS "quiz_questions_public_read_active" ON public.quiz_questions;
CREATE POLICY "quiz_questions_public_read_active"
  ON public.quiz_questions
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- ----------------------------------------------------------------------------
-- 2. Public Question Catalog View (omits correct_answer & explanation)
--    Column order intentionally matches 002_add_question_media.sql so 002 can
--    append `image_url, image_alt` via CREATE OR REPLACE VIEW cleanly.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.quiz_question_catalog
WITH (security_invoker = true) AS
SELECT
  id,
  subject,
  topic,
  level,
  exam_type,
  question_type,
  prompt,
  options,
  marks,
  negative_marks
FROM public.quiz_questions
WHERE is_active = true;

REVOKE ALL ON public.quiz_question_catalog FROM PUBLIC;
GRANT SELECT ON public.quiz_question_catalog TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Quiz Attempts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  question_ids text[] NOT NULL CHECK (cardinality(question_ids) BETWEEN 1 AND 100),
  question_count integer NOT NULL DEFAULT 0 CHECK (question_count >= 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  max_marks numeric(7, 2) NOT NULL DEFAULT 0 CHECK (max_marks >= 0),
  score numeric(7, 2),
  correct_count integer CHECK (correct_count IS NULL OR correct_count >= 0),
  incorrect_count integer CHECK (incorrect_count IS NULL OR incorrect_count >= 0),
  unanswered_count integer CHECK (unanswered_count IS NULL OR unanswered_count >= 0)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_submitted
  ON public.quiz_attempts (user_id, submitted_at DESC)
  WHERE submitted_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.prepare_quiz_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_distinct_ids text[];
  v_found_count integer;
  v_total_marks numeric(7, 2);
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.user_id := auth.uid();
  END IF;

  IF NEW.user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to start a quiz attempt.';
  END IF;

  SELECT COALESCE(array_agg(dedup.q_id ORDER BY dedup.first_pos), ARRAY[]::text[])
  INTO v_distinct_ids
  FROM (
    SELECT q_id, MIN(pos) AS first_pos
    FROM unnest(NEW.question_ids) WITH ORDINALITY AS t(q_id, pos)
    WHERE q_id IS NOT NULL AND btrim(q_id) <> ''
    GROUP BY q_id
  ) AS dedup;

  IF cardinality(v_distinct_ids) < 1 OR cardinality(v_distinct_ids) > 100 THEN
    RAISE EXCEPTION 'A quiz attempt must contain between 1 and 100 distinct questions.';
  END IF;

  SELECT COUNT(*)::integer, COALESCE(SUM(q.marks), 0)
  INTO v_found_count, v_total_marks
  FROM public.quiz_questions q
  WHERE q.id = ANY(v_distinct_ids)
    AND q.is_active = true;

  IF v_found_count <> cardinality(v_distinct_ids) THEN
    RAISE EXCEPTION 'One or more requested questions were not found or are inactive.';
  END IF;

  NEW.id := COALESCE(NEW.id, gen_random_uuid());
  NEW.question_ids := v_distinct_ids;
  NEW.question_count := v_found_count;
  NEW.started_at := now();
  NEW.submitted_at := NULL;
  NEW.duration_seconds := NULL;
  NEW.max_marks := v_total_marks;
  NEW.score := NULL;
  NEW.correct_count := NULL;
  NEW.incorrect_count := NULL;
  NEW.unanswered_count := NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prepare_quiz_attempt ON public.quiz_attempts;
CREATE TRIGGER trg_prepare_quiz_attempt
  BEFORE INSERT ON public.quiz_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.prepare_quiz_attempt();

ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.quiz_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.quiz_attempts TO authenticated;

DROP POLICY IF EXISTS "quiz_attempts_owner_select" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_owner_select"
  ON public.quiz_attempts
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "quiz_attempts_owner_insert" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_owner_insert"
  ON public.quiz_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Quiz Attempt Answers
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quiz_attempt_answers (
  attempt_id uuid NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES public.quiz_questions(id) ON DELETE RESTRICT,
  selected_answer jsonb,
  answered_at timestamptz NOT NULL DEFAULT now(),
  subject text NOT NULL,
  topic text NOT NULL,
  level text NOT NULL,
  max_marks numeric(5, 2) NOT NULL CHECK (max_marks > 0),
  is_correct boolean,
  score_awarded numeric(6, 2),
  correct_answer jsonb,
  explanation text,
  PRIMARY KEY (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempt_answers_attempt
  ON public.quiz_attempt_answers (attempt_id);

-- Prevents direct client inserts from forging scores or leaking answer keys
-- outside the server-side submit_quiz_attempt() grading transaction.
CREATE OR REPLACE FUNCTION public.prepare_quiz_attempt_answer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('excell.grading_active', true) IS DISTINCT FROM 'on' THEN
    SELECT q.subject, q.topic, q.level, q.marks
    INTO NEW.subject, NEW.topic, NEW.level, NEW.max_marks
    FROM public.quiz_questions q
    WHERE q.id = NEW.question_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Question % does not exist.', NEW.question_id;
    END IF;

    NEW.answered_at := now();
    NEW.is_correct := NULL;
    NEW.score_awarded := NULL;
    NEW.correct_answer := NULL;
    NEW.explanation := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prepare_quiz_attempt_answer ON public.quiz_attempt_answers;
CREATE TRIGGER trg_prepare_quiz_attempt_answer
  BEFORE INSERT ON public.quiz_attempt_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.prepare_quiz_attempt_answer();

ALTER TABLE public.quiz_attempt_answers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.quiz_attempt_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.quiz_attempt_answers TO authenticated;

DROP POLICY IF EXISTS "quiz_attempt_answers_owner_select_submitted" ON public.quiz_attempt_answers;
CREATE POLICY "quiz_attempt_answers_owner_select_submitted"
  ON public.quiz_attempt_answers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.quiz_attempts a
      WHERE a.id = attempt_id
        AND a.user_id = auth.uid()
        AND a.submitted_at IS NOT NULL
    )
  );

DROP POLICY IF EXISTS "quiz_attempt_answers_owner_insert_active" ON public.quiz_attempt_answers;
CREATE POLICY "quiz_attempt_answers_owner_insert_active"
  ON public.quiz_attempt_answers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.quiz_attempts a
      WHERE a.id = attempt_id
        AND a.user_id = auth.uid()
        AND a.submitted_at IS NULL
        AND question_id = ANY(a.question_ids)
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Server-Side Grading RPC: public.submit_quiz_attempt
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_attempt_id uuid,
  p_answers jsonb DEFAULT '{}'::jsonb
)
RETURNS public.quiz_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_attempt public.quiz_attempts;
  v_q_id text;
  v_q public.quiz_questions;
  v_raw jsonb;
  v_selected jsonb;
  v_is_attempted boolean;
  v_is_correct boolean;
  v_score_awarded numeric(6, 2);
  v_user_opts text[];
  v_expected_opts text[];
  v_user_num numeric;
  v_correct_count integer := 0;
  v_incorrect_count integer := 0;
  v_unanswered_count integer := 0;
  v_total_score numeric(7, 2) := 0;
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to submit a quiz attempt.';
  END IF;

  SELECT *
  INTO v_attempt
  FROM public.quiz_attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND OR v_attempt.user_id <> v_uid THEN
    RAISE EXCEPTION 'Quiz attempt not found or access denied.';
  END IF;

  -- Idempotent return if already graded
  IF v_attempt.submitted_at IS NOT NULL THEN
    RETURN v_attempt;
  END IF;

  PERFORM set_config('excell.grading_active', 'on', true);

  FOREACH v_q_id IN ARRAY v_attempt.question_ids
  LOOP
    SELECT *
    INTO v_q
    FROM public.quiz_questions
    WHERE id = v_q_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Question % referenced by attempt is missing.', v_q_id;
    END IF;

    v_raw := CASE
      WHEN p_answers IS NOT NULL AND jsonb_typeof(p_answers) = 'object'
        THEN p_answers -> v_q_id
      ELSE NULL
    END;

    v_selected := NULL;
    v_is_attempted := false;
    v_is_correct := false;
    v_score_awarded := 0;

    IF v_raw IS NOT NULL AND v_raw <> 'null'::jsonb THEN
      IF v_q.question_type = 'MCQ' THEN
        IF jsonb_typeof(v_raw) = 'string' AND (v_raw #>> '{}') IN ('A', 'B', 'C', 'D') THEN
          v_selected := v_raw;
          v_is_attempted := true;
          v_is_correct := ((v_raw #>> '{}') = (v_q.correct_answer #>> '{}'));
        END IF;
      ELSIF v_q.question_type = 'MSQ' THEN
        IF jsonb_typeof(v_raw) = 'array' THEN
          SELECT COALESCE(array_agg(DISTINCT elem ORDER BY elem), ARRAY[]::text[])
          INTO v_user_opts
          FROM jsonb_array_elements_text(v_raw) AS t(elem)
          WHERE elem IN ('A', 'B', 'C', 'D');

          IF cardinality(v_user_opts) > 0 THEN
            v_selected := to_jsonb(v_user_opts);
            v_is_attempted := true;

            SELECT COALESCE(array_agg(DISTINCT elem ORDER BY elem), ARRAY[]::text[])
            INTO v_expected_opts
            FROM jsonb_array_elements_text(v_q.correct_answer) AS t(elem);

            v_is_correct := (v_user_opts = v_expected_opts);
          END IF;
        END IF;
      ELSIF v_q.question_type = 'NAT' THEN
        IF jsonb_typeof(v_raw) = 'number' THEN
          v_user_num := (v_raw #>> '{}')::numeric;
          v_selected := v_raw;
          v_is_attempted := true;
          v_is_correct := (v_user_num = (v_q.correct_answer #>> '{}')::numeric);
        ELSIF jsonb_typeof(v_raw) = 'string'
          AND btrim(v_raw #>> '{}') ~ '^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$'
        THEN
          v_user_num := btrim(v_raw #>> '{}')::numeric;
          v_selected := to_jsonb(v_user_num);
          v_is_attempted := true;
          v_is_correct := (v_user_num = (v_q.correct_answer #>> '{}')::numeric);
        END IF;
      END IF;
    END IF;

    IF NOT v_is_attempted THEN
      v_is_correct := false;
      v_score_awarded := 0;
      v_unanswered_count := v_unanswered_count + 1;
    ELSIF v_is_correct THEN
      v_score_awarded := v_q.marks;
      v_correct_count := v_correct_count + 1;
    ELSE
      v_score_awarded := CASE
        WHEN v_q.question_type = 'MCQ' THEN -ABS(v_q.negative_marks)
        ELSE 0
      END;
      v_incorrect_count := v_incorrect_count + 1;
    END IF;

    v_total_score := v_total_score + v_score_awarded;

    INSERT INTO public.quiz_attempt_answers (
      attempt_id,
      question_id,
      selected_answer,
      answered_at,
      subject,
      topic,
      level,
      max_marks,
      is_correct,
      score_awarded,
      correct_answer,
      explanation
    )
    VALUES (
      v_attempt.id,
      v_q.id,
      v_selected,
      v_now,
      v_q.subject,
      v_q.topic,
      v_q.level,
      v_q.marks,
      v_is_correct,
      ROUND(v_score_awarded, 2),
      v_q.correct_answer,
      v_q.explanation
    )
    ON CONFLICT (attempt_id, question_id) DO UPDATE
    SET
      selected_answer = EXCLUDED.selected_answer,
      answered_at = EXCLUDED.answered_at,
      subject = EXCLUDED.subject,
      topic = EXCLUDED.topic,
      level = EXCLUDED.level,
      max_marks = EXCLUDED.max_marks,
      is_correct = EXCLUDED.is_correct,
      score_awarded = EXCLUDED.score_awarded,
      correct_answer = EXCLUDED.correct_answer,
      explanation = EXCLUDED.explanation;
  END LOOP;

  UPDATE public.quiz_attempts
  SET
    submitted_at = v_now,
    duration_seconds = GREATEST(0, EXTRACT(EPOCH FROM (v_now - v_attempt.started_at))::integer),
    score = ROUND(v_total_score, 2),
    correct_count = v_correct_count,
    incorrect_count = v_incorrect_count,
    unanswered_count = v_unanswered_count
  WHERE id = v_attempt.id
  RETURNING * INTO v_attempt;

  RETURN v_attempt;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Per-User Topic Analytics View (security_invoker = true)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.quiz_topic_analytics
WITH (security_invoker = true) AS
SELECT
  a.user_id,
  aa.subject,
  aa.topic,
  COUNT(*)::integer AS total_questions,
  COUNT(*) FILTER (WHERE aa.selected_answer IS NOT NULL)::integer AS answered_questions,
  COUNT(*) FILTER (WHERE aa.is_correct IS TRUE)::integer AS correct_questions,
  COUNT(*) FILTER (WHERE aa.selected_answer IS NOT NULL AND aa.is_correct IS NOT TRUE)::integer AS incorrect_questions,
  COUNT(*) FILTER (WHERE aa.selected_answer IS NULL)::integer AS skipped_questions,
  ROUND(COALESCE(SUM(aa.score_awarded), 0), 2) AS score_earned,
  ROUND(COALESCE(SUM(aa.max_marks), 0), 2) AS marks_available,
  CASE
    WHEN COUNT(*) FILTER (WHERE aa.selected_answer IS NOT NULL) > 0
      THEN ROUND(
        (
          COUNT(*) FILTER (WHERE aa.is_correct IS TRUE)::numeric
          / COUNT(*) FILTER (WHERE aa.selected_answer IS NOT NULL)
        ) * 100,
        2
      )
    ELSE NULL
  END AS accuracy_pct,
  CASE
    WHEN COALESCE(SUM(aa.max_marks), 0) > 0
      THEN ROUND((COALESCE(SUM(aa.score_awarded), 0) / SUM(aa.max_marks)) * 100, 2)
    ELSE NULL
  END AS score_pct
FROM public.quiz_attempt_answers aa
JOIN public.quiz_attempts a
  ON a.id = aa.attempt_id
WHERE a.submitted_at IS NOT NULL
GROUP BY a.user_id, aa.subject, aa.topic;

REVOKE ALL ON public.quiz_topic_analytics FROM PUBLIC;
GRANT SELECT ON public.quiz_topic_analytics TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. User Study State (Bookmarks & Mistake Notebook Sync)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_study_state (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  bookmarked_ids text[] NOT NULL DEFAULT '{}',
  mistake_ids text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_study_state_updated_at ON public.user_study_state;
CREATE TRIGGER trg_user_study_state_updated_at
  BEFORE UPDATE ON public.user_study_state
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_study_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_study_state FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_study_state TO authenticated;

DROP POLICY IF EXISTS "user_study_state_owner_select" ON public.user_study_state;
CREATE POLICY "user_study_state_owner_select"
  ON public.user_study_state
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_study_state_owner_insert" ON public.user_study_state;
CREATE POLICY "user_study_state_owner_insert"
  ON public.user_study_state
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_study_state_owner_update" ON public.user_study_state;
CREATE POLICY "user_study_state_owner_update"
  ON public.user_study_state
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_study_state_owner_delete" ON public.user_study_state;
CREATE POLICY "user_study_state_owner_delete"
  ON public.user_study_state
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
