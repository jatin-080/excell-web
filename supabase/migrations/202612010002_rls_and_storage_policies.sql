-- ============================================================================
-- EXCELL — Day 3 Row-Level Security (RLS) & Storage Bucket Policies
-- Migration: 202612010002_rls_and_storage_policies.sql
--
-- Security Model:
--   1. Public read access (anon + authenticated) ONLY for active taxonomy
--      rows and resources where approval_status = 'approved' AND is_published.
--   2. Contributors/students can insert drafts or pending submissions owned by
--      auth.uid(), and cannot self-approve or publish.
--   3. Owners can update/delete their own unapproved drafts/submissions.
--   4. Moderators and admins can review, approve, reject, and manage catalog rows.
--   5. Storage buckets separate public approved PDFs from private user drafts.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper Role Functions (SECURITY DEFINER avoids recursive RLS on profiles)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_moderator_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('moderator', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', false);
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_moderator_or_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_moderator_or_admin() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- Guard against privilege escalation on public.profiles
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators may modify user roles.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- ----------------------------------------------------------------------------
-- Enable Row-Level Security on All Domain Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pyq_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Policies: institutions
-- ----------------------------------------------------------------------------
CREATE POLICY "institutions_public_read_active"
  ON public.institutions
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_moderator_or_admin());

CREATE POLICY "institutions_admin_write"
  ON public.institutions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Policies: streams
-- ----------------------------------------------------------------------------
CREATE POLICY "streams_public_read_active"
  ON public.streams
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_moderator_or_admin());

CREATE POLICY "streams_admin_write"
  ON public.streams
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Policies: profiles
-- ----------------------------------------------------------------------------
CREATE POLICY "profiles_read_own_or_moderator"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_moderator_or_admin());

CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- Policies: subjects
-- ----------------------------------------------------------------------------
CREATE POLICY "subjects_public_read_active"
  ON public.subjects
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_moderator_or_admin());

CREATE POLICY "subjects_moderator_insert"
  ON public.subjects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_moderator_or_admin());

CREATE POLICY "subjects_moderator_update"
  ON public.subjects
  FOR UPDATE
  TO authenticated
  USING (public.is_moderator_or_admin())
  WITH CHECK (public.is_moderator_or_admin());

CREATE POLICY "subjects_admin_delete"
  ON public.subjects
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- Policies: topics
-- ----------------------------------------------------------------------------
CREATE POLICY "topics_public_read_active"
  ON public.topics
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_moderator_or_admin());

CREATE POLICY "topics_moderator_manage"
  ON public.topics
  FOR ALL
  TO authenticated
  USING (public.is_moderator_or_admin())
  WITH CHECK (public.is_moderator_or_admin());

-- ----------------------------------------------------------------------------
-- Policies: pyq_papers
-- ----------------------------------------------------------------------------
CREATE POLICY "pyq_papers_public_read_approved"
  ON public.pyq_papers
  FOR SELECT
  TO anon, authenticated
  USING (
    (approval_status = 'approved' AND is_published = true)
    OR uploaded_by = auth.uid()
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "pyq_papers_owner_insert_unapproved"
  ON public.pyq_papers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      uploaded_by = auth.uid()
      AND approval_status IN ('draft', 'pending_review')
      AND is_published = false
      AND reviewed_by IS NULL
    )
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "pyq_papers_owner_update_unapproved_or_moderator"
  ON public.pyq_papers
  FOR UPDATE
  TO authenticated
  USING (
    (
      uploaded_by = auth.uid()
      AND approval_status IN ('draft', 'pending_review', 'rejected')
    )
    OR public.is_moderator_or_admin()
  )
  WITH CHECK (
    (
      uploaded_by = auth.uid()
      AND approval_status IN ('draft', 'pending_review')
      AND is_published = false
      AND reviewed_by IS NULL
    )
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "pyq_papers_owner_delete_draft_or_moderator"
  ON public.pyq_papers
  FOR DELETE
  TO authenticated
  USING (
    (
      uploaded_by = auth.uid()
      AND approval_status IN ('draft', 'rejected')
    )
    OR public.is_moderator_or_admin()
  );

-- ----------------------------------------------------------------------------
-- Policies: study_notes
-- ----------------------------------------------------------------------------
CREATE POLICY "study_notes_public_read_approved"
  ON public.study_notes
  FOR SELECT
  TO anon, authenticated
  USING (
    (approval_status = 'approved' AND is_published = true)
    OR author_id = auth.uid()
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "study_notes_owner_insert_unapproved"
  ON public.study_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      author_id = auth.uid()
      AND approval_status IN ('draft', 'pending_review')
      AND is_published = false
      AND reviewed_by IS NULL
    )
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "study_notes_owner_update_unapproved_or_moderator"
  ON public.study_notes
  FOR UPDATE
  TO authenticated
  USING (
    (
      author_id = auth.uid()
      AND approval_status IN ('draft', 'pending_review', 'rejected')
    )
    OR public.is_moderator_or_admin()
  )
  WITH CHECK (
    (
      author_id = auth.uid()
      AND approval_status IN ('draft', 'pending_review')
      AND is_published = false
      AND reviewed_by IS NULL
    )
    OR public.is_moderator_or_admin()
  );

CREATE POLICY "study_notes_owner_delete_draft_or_moderator"
  ON public.study_notes
  FOR DELETE
  TO authenticated
  USING (
    (
      author_id = auth.uid()
      AND approval_status IN ('draft', 'rejected')
    )
    OR public.is_moderator_or_admin()
  );

-- ----------------------------------------------------------------------------
-- Policies: resource_bookmarks
-- ----------------------------------------------------------------------------
CREATE POLICY "bookmarks_owner_select"
  ON public.resource_bookmarks
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "bookmarks_owner_insert"
  ON public.resource_bookmarks
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "bookmarks_owner_delete"
  ON public.resource_bookmarks
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Supabase Storage Buckets & Object RLS Policies
-- (Supports Supabase Storage alongside Cloudflare R2 configured in .env.example)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'approved-resources',
    'approved-resources',
    true,
    26214400, -- 25 MB
    ARRAY['application/pdf', 'text/markdown', 'text/plain', 'image/png', 'image/jpeg']
  ),
  (
    'user-submissions',
    'user-submissions',
    false,
    26214400, -- 25 MB
    ARRAY['application/pdf', 'text/markdown', 'text/plain', 'image/png', 'image/jpeg']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read on approved-resources bucket
CREATE POLICY "storage_approved_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'approved-resources');

-- Moderators & admins manage approved-resources bucket
CREATE POLICY "storage_approved_moderator_write"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'approved-resources' AND public.is_moderator_or_admin())
  WITH CHECK (bucket_id = 'approved-resources' AND public.is_moderator_or_admin());

-- User submissions bucket: objects must live under "{auth.uid()}/..."
CREATE POLICY "storage_submissions_owner_or_mod_read"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'user-submissions'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_moderator_or_admin()
    )
  );

CREATE POLICY "storage_submissions_owner_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'user-submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_submissions_owner_or_mod_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'user-submissions'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_moderator_or_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'user-submissions'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_moderator_or_admin()
    )
  );

CREATE POLICY "storage_submissions_owner_or_mod_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'user-submissions'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_moderator_or_admin()
    )
  );
