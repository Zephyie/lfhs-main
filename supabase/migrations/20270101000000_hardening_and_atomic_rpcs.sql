-- Defense-in-depth least privilege on public.kv (RLS remains enabled with 0 policies).
REVOKE ALL ON TABLE public.kv FROM PUBLIC, anon, authenticated;

-- Indexes matching actual query patterns.
CREATE INDEX IF NOT EXISTS kv_expires_at_idx
  ON public.kv (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS kv_key_prefix_idx
  ON public.kv (key text_pattern_ops);

-- Remove existing expired bloat immediately.
DELETE FROM public.kv
WHERE expires_at IS NOT NULL AND expires_at < now();

-- Atomic expired-row purge RPC.
CREATE OR REPLACE FUNCTION public.kv_purge_expired()
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_deleted bigint;
BEGIN
  DELETE FROM public.kv
  WHERE expires_at IS NOT NULL AND expires_at < now();
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Atomic fixed-window counter increment RPC (race-free rate limiting & lockouts).
CREATE OR REPLACE FUNCTION public.kv_rate_hit(p_key text, p_ttl_seconds integer)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_ttl integer := GREATEST(1, LEAST(COALESCE(p_ttl_seconds, 60), 86400 * 30));
  v_count bigint;
BEGIN
  INSERT INTO public.kv (key, value, expires_at)
  VALUES (p_key, '1', now() + make_interval(secs => v_ttl))
  ON CONFLICT (key) DO UPDATE SET
    value = CASE
      WHEN public.kv.expires_at IS NOT NULL AND public.kv.expires_at <= now() THEN '1'
      WHEN public.kv.value ~ '^[0-9]+$' THEN (public.kv.value::bigint + 1)::text
      ELSE '1'
    END,
    expires_at = CASE
      WHEN public.kv.expires_at IS NOT NULL AND public.kv.expires_at <= now()
        THEN now() + make_interval(secs => v_ttl)
      WHEN public.kv.expires_at IS NULL
        THEN now() + make_interval(secs => v_ttl)
      ELSE public.kv.expires_at
    END
  RETURNING (value)::bigint INTO v_count;
  RETURN v_count;
END;
$$;

-- Atomic account study-data CAS save (never touches hash, role, ver, creatorGrantedBy, classAccount).
CREATE OR REPLACE FUNCTION public.account_save_data(
  p_user_key text,
  p_expected_rev integer,
  p_new_data jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_raw text;
  v_user jsonb;
  v_cur_rev integer;
  v_next jsonb;
BEGIN
  SELECT value INTO v_raw
  FROM public.kv
  WHERE key = p_user_key
  FOR UPDATE;

  IF v_raw IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  v_user := v_raw::jsonb;
  IF v_user IS NULL OR jsonb_typeof(v_user) <> 'object' OR NOT (v_user ? 'hash') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  v_cur_rev := CASE
    WHEN (v_user->>'dataRev') ~ '^[0-9]+$' THEN (v_user->>'dataRev')::integer
    ELSE 0
  END;

  IF p_expected_rev IS NOT NULL AND p_expected_rev <> v_cur_rev THEN
    RETURN jsonb_build_object('ok', false, 'conflict', true, 'rev', v_cur_rev);
  END IF;

  v_next := v_user || jsonb_build_object(
    'data', COALESCE(p_new_data, '{}'::jsonb),
    'dataRev', v_cur_rev + 1
  );

  UPDATE public.kv
  SET value = v_next::text, expires_at = NULL
  WHERE key = p_user_key;

  RETURN jsonb_build_object(
    'ok', true,
    'rev', v_cur_rev + 1,
    'updatedAt', v_next->'data'->>'updatedAt'
  );
END;
$$;

-- Atomic content + content:meta save (locks both rows in deterministic order).
CREATE OR REPLACE FUNCTION public.content_save_atomic(
  p_base_rev integer,
  p_has_sections boolean,
  p_touched text[],
  p_next_content jsonb,
  p_is_owner boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_content_raw text;
  v_meta_raw text;
  v_old_content jsonb;
  v_meta jsonb;
  v_cur_rev integer;
  v_cur_srev jsonb;
  v_next_srev jsonb;
  v_merged jsonb;
  v_conflicts text[] := ARRAY[]::text[];
  v_sections text[] := ARRAY['notices', 'countdown', 'featured', 'contacts', 'updates'];
  v_k text;
  v_sec_rev integer;
  v_changed boolean;
  v_new_rev integer;
BEGIN
  SELECT value INTO v_content_raw FROM public.kv WHERE key = 'content' FOR UPDATE;
  SELECT value INTO v_meta_raw FROM public.kv WHERE key = 'content:meta' FOR UPDATE;

  v_old_content := CASE
    WHEN v_content_raw IS NOT NULL AND left(btrim(v_content_raw), 1) = '{' THEN v_content_raw::jsonb
    ELSE jsonb_build_object('notices','[]'::jsonb,'countdown','[]'::jsonb,'featured','[]'::jsonb,'contacts','[]'::jsonb,'updates','[]'::jsonb)
  END;
  v_meta := CASE
    WHEN v_meta_raw IS NOT NULL AND left(btrim(v_meta_raw), 1) = '{' THEN v_meta_raw::jsonb
    ELSE '{}'::jsonb
  END;

  v_cur_rev := CASE
    WHEN (v_meta->>'rev') ~ '^[0-9]+$' THEN (v_meta->>'rev')::integer
    WHEN (v_old_content->>'_rev') ~ '^[0-9]+$' THEN (v_old_content->>'_rev')::integer
    WHEN v_content_raw IS NOT NULL THEN 1
    ELSE 0
  END;

  v_cur_srev := CASE
    WHEN jsonb_typeof(v_meta->'srev') = 'object' THEN v_meta->'srev'
    ELSE '{}'::jsonb
  END;

  v_merged := COALESCE(p_next_content, '{}'::jsonb);
  IF NOT COALESCE(p_is_owner, false) THEN
    v_merged := jsonb_set(v_merged, '{contacts}', COALESCE(v_old_content->'contacts', '[]'::jsonb));
  END IF;

  IF p_base_rev > v_cur_rev THEN
    RETURN jsonb_build_object(
      'ok', false, 'conflict', true, 'rev', v_cur_rev,
      'content', v_old_content, 'conflicts', COALESCE(p_touched, v_sections)
    );
  END IF;

  IF v_cur_rev > p_base_rev THEN
    FOREACH v_k IN ARRAY COALESCE(p_touched, ARRAY[]::text[]) LOOP
      v_sec_rev := CASE
        WHEN (v_cur_srev->>v_k) ~ '^[0-9]+$' THEN (v_cur_srev->>v_k)::integer
        ELSE v_cur_rev
      END;
      v_changed := COALESCE(v_merged->v_k, 'null'::jsonb) IS DISTINCT FROM COALESCE(v_old_content->v_k, 'null'::jsonb);
      IF (COALESCE(p_has_sections, false) AND v_sec_rev > p_base_rev AND v_changed)
         OR (NOT COALESCE(p_has_sections, false) AND v_changed) THEN
        v_conflicts := array_append(v_conflicts, v_k);
      END IF;
    END LOOP;

    IF cardinality(v_conflicts) > 0 THEN
      RETURN jsonb_build_object(
        'ok', false, 'conflict', true, 'rev', v_cur_rev,
        'content', v_old_content, 'conflicts', to_jsonb(v_conflicts)
      );
    END IF;
  END IF;

  v_new_rev := v_cur_rev + 1;
  v_next_srev := '{}'::jsonb;
  FOREACH v_k IN ARRAY v_sections LOOP
    v_sec_rev := CASE
      WHEN (v_cur_srev->>v_k) ~ '^[0-9]+$' THEN (v_cur_srev->>v_k)::integer
      ELSE v_cur_rev
    END;
    v_changed := (v_k = ANY(COALESCE(p_touched, ARRAY[]::text[])))
      AND (COALESCE(v_merged->v_k, 'null'::jsonb) IS DISTINCT FROM COALESCE(v_old_content->v_k, 'null'::jsonb));
    v_next_srev := jsonb_set(v_next_srev, ARRAY[v_k], to_jsonb(CASE WHEN v_changed THEN v_new_rev ELSE v_sec_rev END));
  END LOOP;

  INSERT INTO public.kv (key, value, expires_at)
  VALUES ('content', v_merged::text, NULL)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = NULL;

  INSERT INTO public.kv (key, value, expires_at)
  VALUES ('content:meta', jsonb_build_object('rev', v_new_rev, 'srev', v_next_srev)::text, NULL)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = NULL;

  RETURN jsonb_build_object('ok', true, 'rev', v_new_rev, 'content', v_merged);
END;
$$;

-- Atomic feedback queue prepend & resolve RPCs.
CREATE OR REPLACE FUNCTION public.feedback_enqueue(p_item jsonb, p_cap integer DEFAULT 100)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_raw text;
  v_arr jsonb;
  v_cap integer := GREATEST(1, LEAST(COALESCE(p_cap, 100), 200));
  v_next jsonb;
BEGIN
  SELECT value INTO v_raw FROM public.kv WHERE key = 'feedback:queue' FOR UPDATE;
  v_arr := CASE
    WHEN v_raw IS NOT NULL AND left(btrim(v_raw), 1) = '[' THEN v_raw::jsonb
    ELSE '[]'::jsonb
  END;

  SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb) INTO v_next
  FROM (
    SELECT elem, ord
    FROM jsonb_array_elements(jsonb_build_array(p_item) || v_arr) WITH ORDINALITY AS t(elem, ord)
    WHERE ord <= v_cap
  ) sub;

  INSERT INTO public.kv (key, value, expires_at)
  VALUES ('feedback:queue', v_next::text, NULL)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = NULL;

  RETURN jsonb_build_object('ok', true, 'count', jsonb_array_length(v_next));
END;
$$;

CREATE OR REPLACE FUNCTION public.feedback_resolve(p_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_raw text;
  v_arr jsonb;
  v_next jsonb;
  v_before integer;
  v_after integer;
BEGIN
  SELECT value INTO v_raw FROM public.kv WHERE key = 'feedback:queue' FOR UPDATE;
  v_arr := CASE
    WHEN v_raw IS NOT NULL AND left(btrim(v_raw), 1) = '[' THEN v_raw::jsonb
    ELSE '[]'::jsonb
  END;
  v_before := jsonb_array_length(v_arr);

  SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb) INTO v_next
  FROM jsonb_array_elements(v_arr) WITH ORDINALITY AS t(elem, ord)
  WHERE COALESCE(elem->>'id', '') <> COALESCE(p_id, '');

  v_after := jsonb_array_length(v_next);
  IF v_after = v_before THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  INSERT INTO public.kv (key, value, expires_at)
  VALUES ('feedback:queue', v_next::text, NULL)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = NULL;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.kv_purge_expired() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kv_rate_hit(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.account_save_data(text, integer, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.content_save_atomic(integer, boolean, text[], jsonb, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.feedback_enqueue(jsonb, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.feedback_resolve(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.kv_purge_expired() TO service_role;
GRANT EXECUTE ON FUNCTION public.kv_rate_hit(text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.account_save_data(text, integer, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.content_save_atomic(integer, boolean, text[], jsonb, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.feedback_enqueue(jsonb, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.feedback_resolve(text) TO service_role;
