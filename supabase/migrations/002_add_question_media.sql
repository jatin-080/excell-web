-- ============================================================================
-- EXCELL — Question Media Support & Diagram Storage Migration
-- Migration: 002_add_question_media.sql
--
-- Changes:
--   1. Adds optional `image_url` and `image_alt` columns to `public.quiz_questions`.
--   2. Grants column-level SELECT for `image_url` and `image_alt` to `anon` and
--      `authenticated` (keeping `correct_answer` and `explanation` restricted).
--   3. Updates `public.quiz_question_catalog` (preserving `security_invoker = true`)
--      to expose `image_url` and `image_alt` for active questions.
--   4. Configures the public `question-diagrams` Supabase Storage bucket
--      (public read for `anon`/`authenticated`; write access reserved for
--      `service_role` via bulk import CLI, which bypasses RLS).
-- ============================================================================

-- 1. Add media columns to public.quiz_questions
ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS image_alt text;

-- 2. Grant column-level SELECT on the new media columns (never expose answer keys)
GRANT SELECT (image_url, image_alt)
  ON public.quiz_questions
  TO anon, authenticated;

-- 3. Update public.quiz_question_catalog while preserving security_invoker = true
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
  negative_marks,
  image_url,
  image_alt
FROM public.quiz_questions
WHERE is_active = true;

GRANT SELECT ON public.quiz_question_catalog TO anon, authenticated;

-- 4. Public Supabase Storage bucket: `question-diagrams`
--    - Public read (`anon`, `authenticated`) so diagrams render directly in CBT views.
--    - Write/upsert/delete reserved exclusively for `service_role` (e.g. scripts/import-questions.ts);
--      `service_role` bypasses RLS, so no INSERT/UPDATE/DELETE policies are granted to `anon` or `authenticated`.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'question-diagrams',
  'question-diagrams',
  true,
  5242880, -- 5 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "storage_question_diagrams_public_read" ON storage.objects;
CREATE POLICY "storage_question_diagrams_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'question-diagrams');
