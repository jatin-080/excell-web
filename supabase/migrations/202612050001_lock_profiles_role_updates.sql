-- ============================================================================
-- EXCELL — Corrective Security Migration: Lock Down public.profiles.role Updates
-- Migration: 202612050001_lock_profiles_role_updates.sql
--
-- Defense-in-depth protections on public.profiles:
--   1. Revoke table-wide UPDATE from PUBLIC, anon, and authenticated.
--   2. Grant column-level UPDATE to authenticated ONLY on safe user-editable
--      profile attributes (display_name, institution_id, preferred_stream_id),
--      explicitly excluding role, id, created_at, and updated_at.
--   3. Tighten the owner UPDATE RLS policy WITH CHECK so non-admin owners can
--      never modify role even if broader column grants are re-applied later.
--   4. Reinforce the BEFORE UPDATE trigger guard against role, id, and
--      created_at tampering.
-- ============================================================================

-- 1. Column-level UPDATE privileges
REVOKE UPDATE ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (display_name, institution_id, preferred_stream_id)
  ON public.profiles
  TO authenticated;

-- 2. Tightened owner UPDATE RLS policy (prevents role change in WITH CHECK)
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      id = auth.uid()
      AND role IS NOT DISTINCT FROM public.current_user_role()
    )
  );

-- 3. Reinforced BEFORE UPDATE guard trigger
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Profile id is immutable.';
  END IF;

  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Profile created_at is immutable.';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT public.is_admin()
     AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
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
