-- The whole list of accounts, for the system administrator only: page by page on
-- the Accounts page, or as a file. Every download is recorded with its reason.
-- Never returns identity documents, dates of birth or homes.
-- Also finds people with the same name before an account is created.
-- Safe to run more than once.

-- 1. Who downloaded the list ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.account_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  downloaded_at timestamptz NOT NULL DEFAULT now(),
  downloaded_by uuid NOT NULL,
  -- As it was then: the account may be renamed or deleted later
  downloaded_by_name text,
  list text NOT NULL,
  people integer NOT NULL,
  reason text NOT NULL
);
CREATE INDEX IF NOT EXISTS account_downloads_when ON public.account_downloads (downloaded_at DESC);
ALTER TABLE public.account_downloads ENABLE ROW LEVEL SECURITY;
-- Written only by download_accounts(); nobody changes or deletes a line from the app
REVOKE ALL ON public.account_downloads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.account_downloads TO authenticated;
DROP POLICY IF EXISTS "Admins see account downloads" ON public.account_downloads;
CREATE POLICY "Admins see account downloads" ON public.account_downloads
FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2. The accounts, not callable from the app -------------------------------------
-- p_show: everyone, citizens (no staff role), staff, or roles (any of p_roles)
CREATE OR REPLACE FUNCTION public.accounts_shown(p_show text, p_roles text[])
RETURNS SETOF public.profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.* FROM public.profiles p
   WHERE CASE p_show
     WHEN 'everyone' THEN true
     WHEN 'citizens' THEN NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.user_id AND r.role::text NOT IN ('citizen', 'user'))
     WHEN 'staff' THEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.user_id AND r.role::text NOT IN ('citizen', 'user'))
     WHEN 'roles' THEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.user_id AND r.role::text = ANY (p_roles))
     ELSE false END
$$;

CREATE OR REPLACE FUNCTION public.account_as_json(p public.profiles)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT jsonb_build_object(
    'user_id', p.user_id, 'full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'organization', p.organization, 'created_at', p.created_at,
    'roles', coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', r.id, 'user_id', r.user_id, 'role', r.role, 'service', r.service,
               'user_role_metadata', coalesce((
                 SELECT jsonb_agg(jsonb_build_object('id', m.id, 'scope_type', m.scope_type, 'scope_value', m.scope_value))
                   FROM public.user_role_metadata m WHERE m.user_role_id = r.id), '[]'::jsonb)) ORDER BY r.role::text)
        FROM public.user_roles r WHERE r.user_id = p.user_id AND r.role::text NOT IN ('citizen', 'user')), '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.accounts_shown(text, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.account_as_json(public.profiles) FROM PUBLIC, anon, authenticated;

-- 3. Page by page -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_accounts(p_show text, p_search text DEFAULT '', p_limit integer DEFAULT 50)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  -- What the person typed, with nothing in it that means "any letters"
  v_like text := '%' || regexp_replace(btrim(coalesce(p_search, '')), '([\\%_])', '\\\1', 'g') || '%';
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only the system administrator sees every account' USING ERRCODE = '42501';
  END IF;
  IF p_show NOT IN ('everyone', 'citizens') THEN
    RAISE EXCEPTION 'Unknown list' USING ERRCODE = '22023';
  END IF;
  RETURN (
    WITH found AS MATERIALIZED (
      SELECT s AS person, s.user_id, lower(coalesce(nullif(btrim(s.full_name), ''), s.email, '')) AS name
        FROM public.accounts_shown(p_show, NULL) s
       WHERE btrim(coalesce(p_search, '')) = '' OR s.full_name ILIKE v_like OR s.email ILIKE v_like OR s.phone ILIKE v_like
    ), page AS (
      SELECT * FROM found ORDER BY name, user_id LIMIT least(greatest(coalesce(p_limit, 50), 1), 1000)
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM found),
      'everyone', (SELECT count(*) FROM public.accounts_shown('everyone', NULL)),
      'citizens', (SELECT count(*) FROM public.accounts_shown('citizens', NULL)),
      'accounts', coalesce((SELECT jsonb_agg(public.account_as_json(person) ORDER BY name, user_id) FROM page), '[]'::jsonb)));
END;
$$;
REVOKE ALL ON FUNCTION public.list_accounts(text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_accounts(text, text, integer) TO authenticated;

-- 4. As a file: the line in the record and the list go together --------------------
CREATE OR REPLACE FUNCTION public.download_accounts(p_show text, p_roles text[], p_list text, p_reason text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_reason text := btrim(coalesce(p_reason, ''));
  v_list jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only the system administrator downloads the accounts' USING ERRCODE = '42501';
  END IF;
  IF p_show NOT IN ('everyone', 'citizens', 'staff', 'roles') OR (p_show = 'roles' AND coalesce(cardinality(p_roles), 0) = 0) THEN
    RAISE EXCEPTION 'Unknown list' USING ERRCODE = '22023';
  END IF;
  IF length(v_reason) < 5 OR length(v_reason) > 300 THEN
    RAISE EXCEPTION 'Say why the list is needed' USING ERRCODE = '22023';
  END IF;
  SELECT coalesce(jsonb_agg(public.account_as_json(s) ORDER BY lower(coalesce(nullif(btrim(s.full_name), ''), s.email, '')), s.user_id), '[]'::jsonb)
    INTO v_list FROM public.accounts_shown(p_show, p_roles) s;
  INSERT INTO public.account_downloads (downloaded_by, downloaded_by_name, list, people, reason)
  VALUES (auth.uid(), (SELECT coalesce(nullif(btrim(full_name), ''), email) FROM public.profiles WHERE user_id = auth.uid()),
          -- Which roles, as the database knows them: not only the name the screen gave
          left(coalesce(nullif(btrim(p_list), ''), p_show), 100) || ' [' || CASE p_show WHEN 'roles' THEN array_to_string(p_roles, ', ') ELSE p_show END || ']',
          jsonb_array_length(v_list), v_reason);
  RETURN v_list;
END;
$$;
REVOKE ALL ON FUNCTION public.download_accounts(text, text[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.download_accounts(text, text[], text, text) TO authenticated;

-- 5. People with the same name -----------------------------------------------------
-- Not a security definer: each person only finds the profiles they may already see.
-- Accents, capitals and extra spaces do not count
CREATE OR REPLACE FUNCTION public.name_key(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT translate(lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g')), 'áàâäãéèêëíìîïóòôöõúùûüñç', 'aaaaaeeeeiiiiooooouuuunc')
$$;
CREATE INDEX IF NOT EXISTS profiles_name_key ON public.profiles (public.name_key(full_name));

CREATE OR REPLACE FUNCTION public.accounts_with_name(p_name text)
RETURNS TABLE (user_id uuid, full_name text, email text, phone text)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT p.user_id, p.full_name, p.email, p.phone FROM public.profiles p
   WHERE public.name_key(p_name) <> '' AND public.name_key(p.full_name) = public.name_key(p_name)
   ORDER BY p.created_at LIMIT 10
$$;
REVOKE ALL ON FUNCTION public.accounts_with_name(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accounts_with_name(text) TO authenticated;
