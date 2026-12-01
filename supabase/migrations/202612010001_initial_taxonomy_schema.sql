-- ============================================================================
-- EXCELL — Day 3 Supabase Schema Foundation (Brand-Neutral Academic Taxonomy)
-- Migration: 202612010001_initial_taxonomy_schema.sql
--
-- Entities:
--   - public.institutions      (brand-neutral colleges / curriculum profiles)
--   - public.streams           (engineering disciplines, e.g. ECE, EEE)
--   - public.profiles          (user roles & optional institution/stream prefs)
--   - public.subjects          (courses/subjects mapped to streams & curricula)
--   - public.topics            (granular syllabus units within each subject)
--   - public.pyq_papers        (original/modified practice question paper sets)
--   - public.study_notes       (concise topic-wise study notes)
--   - public.resource_bookmarks(user-saved PYQs and notes)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Domain Enums
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM (
      'student',
      'contributor',
      'moderator',
      'admin'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'institution_kind') THEN
    CREATE TYPE public.institution_kind AS ENUM (
      'open_curriculum',
      'autonomous_institute',
      'technical_university',
      'polytechnic',
      'regional_board'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subject_level') THEN
    CREATE TYPE public.subject_level AS ENUM (
      'foundation',
      'intermediate',
      'advanced'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE public.approval_status AS ENUM (
      'draft',
      'pending_review',
      'approved',
      'rejected',
      'archived'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pyq_exam_type') THEN
    CREATE TYPE public.pyq_exam_type AS ENUM (
      'quiz_practice',
      'mid_term_practice',
      'end_term_practice',
      'lab_assessment'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'storage_provider') THEN
    CREATE TYPE public.storage_provider AS ENUM (
      'supabase',
      'r2',
      'inline_preview'
    );
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- Shared Timestamp Trigger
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
-- 1. Institutions / Colleges (Brand-Neutral Taxonomy Profiles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  short_code text NOT NULL,
  institution_type public.institution_kind NOT NULL DEFAULT 'open_curriculum',
  region_state text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_institutions_updated_at
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Engineering Streams
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.streams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  icon_code text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_streams_updated_at
  BEFORE UPDATE ON public.streams
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. User Profiles (linked 1:1 to auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  role public.user_role NOT NULL DEFAULT 'student',
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  preferred_stream_id uuid REFERENCES public.streams(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a student profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NULL),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. Subjects
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stream_id uuid NOT NULL REFERENCES public.streams(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  slug text NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  semester smallint NOT NULL CHECK (semester BETWEEN 1 AND 8),
  level public.subject_level NOT NULL DEFAULT 'foundation',
  credits numeric(3, 1) NOT NULL DEFAULT 4.0 CHECK (credits > 0),
  overview text NOT NULL DEFAULT '',
  syllabus_topics text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (stream_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_subjects_stream_semester
  ON public.subjects (stream_id, semester)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_subjects_institution
  ON public.subjects (institution_id)
  WHERE institution_id IS NOT NULL;

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Syllabus Topics / Units
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  slug text NOT NULL,
  unit_label text NOT NULL,
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_topics_subject_order
  ON public.topics (subject_id, sort_order)
  WHERE is_active = true;

CREATE TRIGGER trg_topics_updated_at
  BEFORE UPDATE ON public.topics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. PYQ Practice Papers (Original / Adapted Exam Prep Sets)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pyq_papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title text NOT NULL,
  academic_year integer NOT NULL CHECK (academic_year BETWEEN 2000 AND 2100),
  term_label text NOT NULL,
  exam_type public.pyq_exam_type NOT NULL DEFAULT 'end_term_practice',
  duration_minutes integer NOT NULL DEFAULT 120 CHECK (duration_minutes > 0),
  max_marks integer NOT NULL DEFAULT 100 CHECK (max_marks > 0),
  topics_covered text[] NOT NULL DEFAULT '{}',
  originality_statement text NOT NULL,
  storage_provider public.storage_provider NOT NULL DEFAULT 'r2',
  storage_bucket text,
  storage_key text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
  mime_type text,
  approval_status public.approval_status NOT NULL DEFAULT 'pending_review',
  is_published boolean NOT NULL DEFAULT false,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_pyq_publish_requires_approval
    CHECK (NOT is_published OR approval_status = 'approved')
);

CREATE INDEX IF NOT EXISTS idx_pyq_papers_subject_approved
  ON public.pyq_papers (subject_id, academic_year DESC)
  WHERE approval_status = 'approved' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_pyq_papers_uploaded_by
  ON public.pyq_papers (uploaded_by, approval_status);

CREATE INDEX IF NOT EXISTS idx_pyq_papers_topics_gin
  ON public.pyq_papers USING gin (topics_covered);

CREATE TRIGGER trg_pyq_papers_updated_at
  BEFORE UPDATE ON public.pyq_papers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Study Notes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.study_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES public.topics(id) ON DELETE SET NULL,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  unit_label text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  read_time_minutes integer NOT NULL DEFAULT 10 CHECK (read_time_minutes > 0),
  key_formulas text[] NOT NULL DEFAULT '{}',
  markdown_body text,
  storage_provider public.storage_provider NOT NULL DEFAULT 'r2',
  storage_bucket text,
  storage_key text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
  mime_type text,
  approval_status public.approval_status NOT NULL DEFAULT 'pending_review',
  is_published boolean NOT NULL DEFAULT false,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_notes_publish_requires_approval
    CHECK (NOT is_published OR approval_status = 'approved')
);

CREATE INDEX IF NOT EXISTS idx_study_notes_subject_approved
  ON public.study_notes (subject_id, unit_label)
  WHERE approval_status = 'approved' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_study_notes_author
  ON public.study_notes (author_id, approval_status);

CREATE TRIGGER trg_study_notes_updated_at
  BEFORE UPDATE ON public.study_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. User Resource Bookmarks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resource_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_kind text NOT NULL CHECK (resource_kind IN ('pyq', 'note')),
  pyq_id uuid REFERENCES public.pyq_papers(id) ON DELETE CASCADE,
  note_id uuid REFERENCES public.study_notes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_bookmark_target_xor CHECK (
    (resource_kind = 'pyq' AND pyq_id IS NOT NULL AND note_id IS NULL)
    OR
    (resource_kind = 'note' AND note_id IS NOT NULL AND pyq_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmark_user_pyq
  ON public.resource_bookmarks (user_id, pyq_id)
  WHERE pyq_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmark_user_note
  ON public.resource_bookmarks (user_id, note_id)
  WHERE note_id IS NOT NULL;
