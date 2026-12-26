-- A second household in the same home waits for a verifier.
--
-- Until now, once a unit (floor and door) was approved, anyone who declared it
-- was confirmed at once and could see the mail sent to it. From here on only
-- the first household is confirmed without a check. Whoever declares a home
-- where someone else is, or was, confirmed or is waiting stays SELF_DECLARED
-- until a verifier or registrar of the area decides.
--
-- Run after 20270102120000. Safe to run twice. Homes confirmed before stay so.

-- Which household a declaration belongs to: the person, or for someone in
-- their care, the guardian
CREATE OR REPLACE FUNCTION public.home_household(p_person uuid, p_dependent uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce(p_person, (SELECT hd.guardian_person_id FROM public.household_dependents hd WHERE hd.id = p_dependent))
$$;
REVOKE ALL ON FUNCTION public.home_household(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Must this household wait for a verifier before the home counts as theirs?
CREATE OR REPLACE FUNCTION public.home_must_wait(p_uac text, p_unit text, p_household uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH homes AS (
    SELECT ca.status, ca.effective_to,
           public.home_household(ca.person_id, ca.dependent_id) IS NOT DISTINCT FROM p_household AS own
    FROM public.citizen_address ca
    WHERE ca.uac = p_uac AND ca.unit_uac = p_unit
  )
  SELECT
    -- Already confirmed here, also when the same home is being declared anew
    NOT EXISTS (SELECT 1 FROM homes WHERE own AND status = 'CONFIRMED'
                  AND (effective_to IS NULL OR effective_to >= CURRENT_DATE - 1))
    AND EXISTS (SELECT 1 FROM homes WHERE
          (NOT own AND status = 'CONFIRMED')                              -- someone else lives or lived here
          OR (NOT own AND status = 'SELF_DECLARED' AND effective_to IS NULL) -- or says so
          OR (own AND status = 'REJECTED'))                               -- or it was refused before
$$;
REVOKE ALL ON FUNCTION public.home_must_wait(text, text, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_declared_unit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_unit text;
  v_status text;
  v_guardian address_status;
BEGIN
  IF NEW.unit_uac IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.uac = OLD.uac AND NEW.unit_uac IS NOT DISTINCT FROM OLD.unit_uac
     -- not a home that had ended and is opened again
     AND NOT (OLD.effective_to IS NOT NULL AND (NEW.effective_to IS NULL OR NEW.effective_to > OLD.effective_to)) THEN
    IF NEW.status = 'CONFIRMED' AND OLD.status IS DISTINCT FROM NEW.status THEN
      SELECT u.status INTO v_status FROM public.address_units u
       WHERE u.uac = NEW.uac AND u.unit = NEW.unit_uac FOR UPDATE;
      -- A home is not confirmed before its unit is
      IF v_status <> 'approved' THEN
        RAISE EXCEPTION 'Approve the unit first' USING ERRCODE = '23514';
      END IF;
      -- nor a second household, except by a verifier or registrar of the area
      IF v_status = 'approved' AND NOT public.can_review_units_of(NEW.uac)
         AND (OLD.status = 'REJECTED'
              OR public.home_must_wait(NEW.uac, NEW.unit_uac, public.home_household(NEW.person_id, NEW.dependent_id))) THEN
        RAISE EXCEPTION 'A verifier or registrar of this area must confirm this home' USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- The people in someone's care keep the exact unit their guardian has, also
  -- one written before units existed, and wait as long as their guardian does
  IF NEW.dependent_id IS NOT NULL THEN
    SELECT g.status INTO v_guardian FROM public.citizen_address g
     WHERE g.person_id = NEW.guardian_person_id AND g.address_kind = 'PRIMARY' AND g.effective_to IS NULL
       AND g.uac = NEW.uac AND g.unit_uac = NEW.unit_uac;
    IF FOUND THEN
      NEW.status := v_guardian;
      RETURN NEW;
    END IF;
  END IF;

  v_unit := public.normalize_unit_code(NEW.unit_uac);
  IF v_unit IS NULL THEN
    RAISE EXCEPTION 'Not a floor and door: %', NEW.unit_uac USING ERRCODE = '22023';
  END IF;
  NEW.unit_uac := v_unit;

  -- The building itself is unknown or unverified: the declaration is refused as before
  IF NOT EXISTS (SELECT 1 FROM public.addresses a WHERE a.uac = NEW.uac AND a.verified) THEN
    RETURN NEW;
  END IF;

  -- A new unit is proposed; one refused before can be proposed again. This also
  -- locks the unit, so two households cannot both be the first.
  INSERT INTO public.address_units AS u (uac, unit, proposed_by)
  VALUES (NEW.uac, v_unit, auth.uid())
  ON CONFLICT (uac, unit) DO UPDATE
    SET status = 'pending', rejection_reason = NULL, reviewed_by = NULL, reviewed_at = NULL,
        proposed_by = excluded.proposed_by, created_at = now()
    WHERE u.status = 'rejected';

  SELECT u.status INTO v_status FROM public.address_units u WHERE u.uac = NEW.uac AND u.unit = v_unit;
  IF v_status <> 'approved'
     OR public.home_must_wait(NEW.uac, v_unit, public.home_household(NEW.person_id, NEW.dependent_id)) THEN
    NEW.status := 'SELF_DECLARED';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_declared_unit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS check_declared_unit ON public.citizen_address;
CREATE TRIGGER check_declared_unit
  BEFORE INSERT OR UPDATE OF uac, unit_uac, status, effective_to ON public.citizen_address
  FOR EACH ROW EXECUTE FUNCTION public.check_declared_unit();

-- "Confirm all" leaves homes that wait for a verifier
CREATE OR REPLACE FUNCTION public.auto_approve_verified_citizen_addresses()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  address_record RECORD;
BEGIN
  FOR address_record IN
    SELECT ca.id, coalesce(ca.person_id, ca.guardian_person_id) AS person_id, ca.uac
    FROM public.citizen_address ca
    WHERE ca.status = 'SELF_DECLARED'
      AND EXISTS (SELECT 1 FROM public.addresses a WHERE a.uac = ca.uac AND a.verified = true)
      AND NOT EXISTS (SELECT 1 FROM public.address_units u
                      WHERE u.uac = ca.uac AND u.unit = ca.unit_uac
                        AND (u.status <> 'approved'
                             OR public.home_must_wait(ca.uac, ca.unit_uac, public.home_household(ca.person_id, ca.dependent_id))))
  LOOP
    UPDATE public.citizen_address SET status = 'CONFIRMED' WHERE id = address_record.id;
    IF address_record.person_id IS NOT NULL THEN
      INSERT INTO public.citizen_address_event (person_id, citizen_address_id, event_type, actor_id, payload)
      VALUES (
        address_record.person_id, address_record.id, 'AUTO_VERIFY', NULL,
        jsonb_build_object(
          'uac', address_record.uac,
          'reason', 'Auto-approved: UAC references verified address',
          'verification_source', 'NAR_verified_address'
        )
      );
    END IF;
  END LOOP;
END;
$$;

-- Approves or refuses a unit. Approving confirms the household that waited for
-- it; when several did, each is then decided on its own (decide_home).
CREATE OR REPLACE FUNCTION public.decide_address_unit(p_unit_id uuid, p_approve boolean, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  u public.address_units%ROWTYPE;
  h record;
  v_households integer;
BEGIN
  SELECT * INTO u FROM public.address_units WHERE id = p_unit_id FOR UPDATE;
  IF u.id IS NULL OR NOT public.can_review_units_of(u.uac) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may decide this unit' USING ERRCODE = '42501';
  END IF;
  IF u.status <> 'pending' THEN
    RAISE EXCEPTION 'This unit was already decided' USING ERRCODE = '55000';
  END IF;
  IF p_approve IS NULL OR (NOT p_approve AND nullif(btrim(p_reason), '') IS NULL) THEN
    RAISE EXCEPTION 'Say why the unit is refused' USING ERRCODE = '22023';
  END IF;

  UPDATE public.address_units
     SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
         rejection_reason = CASE WHEN p_approve THEN NULL ELSE btrim(p_reason) END,
         reviewed_by = auth.uid(), reviewed_at = now()
   WHERE id = u.id;

  SELECT count(DISTINCT public.home_household(person_id, dependent_id)) INTO v_households
    FROM public.citizen_address
   WHERE uac = u.uac AND unit_uac = u.unit AND effective_to IS NULL AND status IN ('SELF_DECLARED', 'CONFIRMED');
  IF p_approve AND v_households > 1 THEN
    RETURN;
  END IF;

  FOR h IN
    UPDATE public.citizen_address
       SET status = CASE WHEN p_approve THEN 'CONFIRMED' ELSE 'REJECTED' END::address_status
     WHERE uac = u.uac AND unit_uac = u.unit AND status = 'SELF_DECLARED' AND effective_to IS NULL
    RETURNING id, coalesce(person_id, guardian_person_id) AS person
  LOOP
    IF h.person IS NOT NULL THEN
      INSERT INTO public.citizen_address_event (person_id, citizen_address_id, event_type, actor_id, payload)
      VALUES (h.person, h.id, CASE WHEN p_approve THEN 'VERIFY' ELSE 'REJECT' END, auth.uid(),
              jsonb_strip_nulls(jsonb_build_object('uac', u.uac, 'unit', u.unit, 'reason', nullif(btrim(p_reason), ''))));
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.decide_address_unit(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_address_unit(uuid, boolean, text) TO authenticated;

-- For reviewers: the households waiting in an approved home of their area, one
-- row each, with how many others are confirmed or waiting there
CREATE OR REPLACE FUNCTION public.homes_waiting_for_staff()
RETURNS TABLE (
  id uuid, uac text, unit text, created_at timestamptz, person_name text,
  living_there integer, others_waiting integer,
  building text, street text, neighbourhood text, landmark text, city text, region text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH waiting AS (
    SELECT DISTINCT ON (ca.uac, ca.unit_uac, h.household)
           ca.id, ca.uac, ca.unit_uac, ca.created_at, h.household
    FROM public.citizen_address ca
    JOIN public.address_units u ON u.uac = ca.uac AND u.unit = ca.unit_uac AND u.status = 'approved'
    CROSS JOIN LATERAL (SELECT public.home_household(ca.person_id, ca.dependent_id) AS household) h
    WHERE ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL
      AND public.can_review_units_of(ca.uac)
    ORDER BY ca.uac, ca.unit_uac, h.household, ca.person_id NULLS LAST, ca.created_at
  )
  SELECT w.id, w.uac, w.unit_uac, w.created_at,
         (SELECT nullif(btrim(pr.full_name), '') FROM public.person p
            JOIN public.profiles pr ON pr.user_id = p.auth_user_id WHERE p.id = w.household LIMIT 1),
         o.living, o.waiting,
         a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region
  FROM waiting w
  JOIN public.addresses a ON a.uac = w.uac
  CROSS JOIN LATERAL (
    SELECT (count(DISTINCT x.household) FILTER (WHERE x.status = 'CONFIRMED'))::integer AS living,
           (count(DISTINCT x.household) FILTER (WHERE x.status = 'SELF_DECLARED'))::integer AS waiting
    FROM (SELECT ca.status, public.home_household(ca.person_id, ca.dependent_id) AS household
            FROM public.citizen_address ca
           WHERE ca.uac = w.uac AND ca.unit_uac = w.unit_uac AND ca.effective_to IS NULL) x
    WHERE x.household IS DISTINCT FROM w.household
  ) o
  ORDER BY w.created_at
  LIMIT 500
$$;
REVOKE ALL ON FUNCTION public.homes_waiting_for_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.homes_waiting_for_staff() TO authenticated;

-- Confirms or refuses one waiting household, with the people in its care there
CREATE OR REPLACE FUNCTION public.decide_home(p_address_id uuid, p_approve boolean, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  c record;
  h record;
BEGIN
  SELECT ca.uac, ca.unit_uac, public.home_household(ca.person_id, ca.dependent_id) AS household INTO c
    FROM public.citizen_address ca WHERE ca.id = p_address_id;
  IF c.uac IS NULL OR NOT public.can_review_units_of(c.uac) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may decide this home' USING ERRCODE = '42501';
  END IF;
  IF p_approve IS NULL OR (NOT p_approve AND nullif(btrim(p_reason), '') IS NULL) THEN
    RAISE EXCEPTION 'Say why the home is refused' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.address_units u
    WHERE u.uac = c.uac AND u.unit = c.unit_uac AND u.status = 'approved' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approve the unit first' USING ERRCODE = '55000';
  END IF;
  PERFORM 1 FROM public.citizen_address
    WHERE id = p_address_id AND status = 'SELF_DECLARED' AND effective_to IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This home was already decided' USING ERRCODE = '55000';
  END IF;

  FOR h IN
    UPDATE public.citizen_address
       SET status = CASE WHEN p_approve THEN 'CONFIRMED' ELSE 'REJECTED' END::address_status
     WHERE uac = c.uac AND unit_uac = c.unit_uac AND status = 'SELF_DECLARED' AND effective_to IS NULL
       AND public.home_household(person_id, dependent_id) IS NOT DISTINCT FROM c.household
    RETURNING id, coalesce(person_id, guardian_person_id) AS person
  LOOP
    IF h.person IS NOT NULL THEN
      INSERT INTO public.citizen_address_event (person_id, citizen_address_id, event_type, actor_id, payload)
      VALUES (h.person, h.id, CASE WHEN p_approve THEN 'VERIFY' ELSE 'REJECT' END, auth.uid(),
              jsonb_strip_nulls(jsonb_build_object('uac', c.uac, 'unit', c.unit_uac, 'reason', nullif(btrim(p_reason), ''))));
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.decide_home(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_home(uuid, boolean, text) TO authenticated;
