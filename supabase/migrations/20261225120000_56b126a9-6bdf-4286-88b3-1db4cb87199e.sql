-- Only staff can approve address requests.
--
-- approve_address_request, approve_address_request_with_duplicate_check and
-- approve_business_address_request checked nothing about the caller, and all
-- are SECURITY DEFINER: any signed-in user, a citizen included, could approve
-- any pending request (their own too) and so create an official address. All
-- four approval functions also took the approver from a parameter the caller
-- chooses.
--
-- Now:
--  * a signed-in caller must be a verifier, registrar, admin or NDAA admin
--    (can_approve_address_requests), and is always recorded as the approver,
--    whatever p_approved_by says;
--  * a caller who is not signed in is refused, unless it is the backend with
--    the service key, whose approver parameter is kept as it is;
--  * nobody but signed-in users and the backend can call the functions.
-- approve_nar_address_creation keeps its own authority check; it now runs it
-- on the real caller.

CREATE OR REPLACE FUNCTION public.can_approve_address_requests(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _user_id IS NOT NULL AND (
    public.has_role(_user_id, 'verifier'::app_role)
    OR public.has_role(_user_id, 'registrar'::app_role)
    OR public.has_role(_user_id, 'admin'::app_role)
    OR public.has_role(_user_id, 'ndaa_admin'::app_role)
  );
$$;
COMMENT ON FUNCTION public.can_approve_address_requests(uuid) IS
  'Whether this user may approve address requests: verifier, registrar, admin or NDAA admin';
REVOKE EXECUTE ON FUNCTION public.can_approve_address_requests(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_approve_address_requests(uuid) TO authenticated;

-- The four functions, every version of each, are patched in place: a guard
-- goes in right after their first BEGIN. The marker makes the migration safe to run again.
DO $$
DECLARE
  fn text;
  def text;
  patched text;
  guard text;
  found boolean;
  staff_guard constant text := $g$
  -- approval-guard: only staff, and the approver is the real caller
  IF auth.uid() IS NOT NULL THEN
    IF NOT public.can_approve_address_requests(auth.uid()) THEN
      RAISE EXCEPTION 'Only verifiers, registrars and administrators can approve address requests'
        USING ERRCODE = '42501';
    END IF;
    p_approved_by := auth.uid();
  ELSIF coalesce(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Sign in to approve address requests' USING ERRCODE = '42501';
  END IF;
$g$;
  nar_guard constant text := $g$
  -- approval-guard: the authority check below runs on the real caller
  IF auth.uid() IS NOT NULL THEN
    p_approved_by := auth.uid();
  ELSIF coalesce(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Sign in to approve address requests' USING ERRCODE = '42501';
  END IF;
$g$;
BEGIN
  FOREACH fn IN ARRAY ARRAY['approve_address_request', 'approve_address_request_with_duplicate_check', 'approve_business_address_request', 'approve_nar_address_creation'] LOOP
    -- Every version of the function: a database can hold an older one with
    -- other parameters next to the current one.
    found := false;
    FOR def IN
      SELECT pg_get_functiondef(p.oid)
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = fn
    LOOP
      found := true;
      IF def ~ 'approval-guard' THEN
        CONTINUE; -- already patched
      END IF;
      guard := CASE WHEN fn = 'approve_nar_address_creation' THEN nar_guard ELSE staff_guard END;
      -- first BEGIN only (no 'g' flag)
      patched := regexp_replace(def, '\mBEGIN\M', 'BEGIN' || replace(guard, '\', '\\'));
      IF patched = def OR patched !~ 'approval-guard' THEN
        RAISE EXCEPTION 'Could not add the approval guard to %', fn;
      END IF;
      EXECUTE patched;
    END LOOP;
    IF NOT found THEN
      -- Not every database has all four (approve_nar_address_creation may be missing)
      RAISE NOTICE '% not found, skipped', fn;
    END IF;
  END LOOP;
END $$;

-- Who may call them: signed-in users and the backend, not anonymous visitors.
-- Functions this database does not have are skipped.
DO $$
DECLARE
  sig text;
BEGIN
  FOREACH sig IN ARRAY ARRAY[
    'public.approve_address_request(uuid, uuid)',
    'public.approve_address_request_with_duplicate_check(uuid, uuid, boolean)',
    'public.approve_business_address_request(uuid, uuid, boolean)',
    'public.approve_nar_address_creation(uuid, uuid)'
  ] LOOP
    IF to_regprocedure(sig) IS NULL THEN
      RAISE NOTICE '% not found, skipped', sig;
      CONTINUE;
    END IF;
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', sig);
  END LOOP;
END $$;
