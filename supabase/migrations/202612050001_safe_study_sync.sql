BEGIN;

-- RLS restricts rows, not columns. A profile owner must not promote their role.
REVOKE UPDATE ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (display_name, institution_id, preferred_stream_id) ON public.profiles TO authenticated;

-- Idempotency receipts prevent a retry from replaying an old add/remove.
CREATE TABLE IF NOT EXISTS public.study_sync_operations (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, operation_id)
);
ALTER TABLE public.study_sync_operations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.study_sync_operations FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.apply_study_changes(p_changes jsonb DEFAULT '[]'::jsonb)
RETURNS public.user_study_state
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  owner_id uuid := auth.uid();
  item jsonb;
  current_state public.user_study_state;
  inserted integer;
BEGIN
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF jsonb_typeof(p_changes) IS DISTINCT FROM 'array' OR jsonb_array_length(p_changes) > 2000 THEN
    RAISE EXCEPTION 'Invalid change batch';
  END IF;
  INSERT INTO public.user_study_state(user_id) VALUES(owner_id) ON CONFLICT DO NOTHING;
  SELECT * INTO current_state FROM public.user_study_state WHERE user_id=owner_id FOR UPDATE;
  FOR item IN SELECT value FROM jsonb_array_elements(p_changes) LOOP
    IF coalesce(item->>'field','') NOT IN ('bookmarked_ids','mistake_ids') OR
       coalesce(length(item->>'id'),0) NOT BETWEEN 1 AND 200 OR
       jsonb_typeof(item->'present') IS DISTINCT FROM 'boolean' OR
       item->>'version' IS NULL THEN RAISE EXCEPTION 'Invalid change'; END IF;
    INSERT INTO public.study_sync_operations(user_id,operation_id)
      VALUES(owner_id,(item->>'version')::uuid) ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS inserted = ROW_COUNT;
    IF inserted=0 THEN CONTINUE; END IF;
    IF item->>'field'='bookmarked_ids' THEN
      current_state.bookmarked_ids := array_remove(current_state.bookmarked_ids,item->>'id');
      IF (item->>'present')::boolean THEN current_state.bookmarked_ids := array_append(current_state.bookmarked_ids,item->>'id'); END IF;
    ELSE
      current_state.mistake_ids := array_remove(current_state.mistake_ids,item->>'id');
      IF (item->>'present')::boolean THEN current_state.mistake_ids := array_append(current_state.mistake_ids,item->>'id'); END IF;
    END IF;
  END LOOP;
  UPDATE public.user_study_state SET bookmarked_ids=current_state.bookmarked_ids, mistake_ids=current_state.mistake_ids
    WHERE user_id=owner_id RETURNING * INTO current_state;
  RETURN current_state;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_study_changes(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_study_changes(jsonb) TO authenticated;
COMMIT;
