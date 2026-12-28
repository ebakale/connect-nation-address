-- Correcting the registry without losing homes, publishing addresses, and
-- field visits for residency requests.
--
--   1. "Merge" and "Delete" in the registrar's quality screen deleted an
--      address together with the homes registered in it, and took every house
--      within 50 metres for a duplicate. Merging is now one step in the
--      database that moves the people, mail and businesses first, and an
--      address in use can no longer be deleted.
--   2. The registrar publishes and withdraws addresses. Homes stay private.
--   3. "Field verification" of a residency request told no field agent. A
--      reviewer now asks for a visit and the agents of the area receive it.
--   4. A residency request is not refused, nor sent back, without a reason.
--
-- Run after 20270117120000. Safe to run twice.

-- 1. Corrections --------------------------------------------------------------

-- Whether the signed-in user keeps the registry here: a registrar of the area, or an admin
CREATE OR REPLACE FUNCTION public.registrar_covers_area(p_region text, p_city text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), 'admin'::app_role) OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'registrar'::app_role
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id AND m.scope_type IN ('region', 'province', 'city', 'geographic', 'national'))
        OR EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id AND (
            m.scope_type = 'national'
            OR (m.scope_type IN ('region', 'province', 'geographic') AND public.same_place(m.scope_value, p_region))
            OR (m.scope_type IN ('city', 'geographic') AND public.same_place(m.scope_value, p_city))))
      )
  ))
$$;
REVOKE ALL ON FUNCTION public.registrar_covers_area(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_covers_area(text, text) TO authenticated;

-- What was merged or deleted, with the whole address as it was. An old code
-- still finds the address it was merged into (printed cards keep working).
CREATE TABLE IF NOT EXISTS public.address_removals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  old_uac text NOT NULL,
  merged_into text,
  address jsonb NOT NULL,
  reason text,
  removed_by uuid,
  removed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS address_removals_old_uac ON public.address_removals (old_uac);
CREATE INDEX IF NOT EXISTS address_removals_merged ON public.address_removals (merged_into);
ALTER TABLE public.address_removals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.address_removals FROM anon, authenticated;
GRANT SELECT ON public.address_removals TO authenticated;
GRANT ALL ON public.address_removals TO service_role;
DROP POLICY IF EXISTS "Admins see removed addresses" ON public.address_removals;
CREATE POLICY "Admins see removed addresses" ON public.address_removals
FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'ndaa_admin'::app_role));

-- Two neighbours a registrar has looked at and said are different places
CREATE TABLE IF NOT EXISTS public.address_pairs_checked (
  address_a uuid NOT NULL REFERENCES public.addresses(id) ON DELETE CASCADE,
  address_b uuid NOT NULL REFERENCES public.addresses(id) ON DELETE CASCADE,
  checked_by uuid,
  checked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (address_a, address_b),
  CHECK (address_a < address_b)
);
ALTER TABLE public.address_pairs_checked ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.address_pairs_checked FROM anon, authenticated;
GRANT ALL ON public.address_pairs_checked TO service_role;

CREATE INDEX IF NOT EXISTS addresses_position ON public.addresses (latitude, longitude);

-- How much depends on an address
CREATE OR REPLACE FUNCTION public.address_uses(p_id uuid, p_uac text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT jsonb_build_object(
    'people', (SELECT count(*) FROM public.citizen_address c WHERE c.uac = p_uac AND c.effective_to IS NULL),
    'homes', (SELECT count(*) FROM public.address_units u WHERE u.uac = p_uac AND u.status <> 'rejected'),
    'businesses', (SELECT count(*) FROM public.organization_addresses o WHERE o.address_id = p_id),
    'parcels', (SELECT count(*) FROM public.delivery_orders d WHERE p_uac IN (d.recipient_address_uac, d.sender_address_uac))
  )
$$;
REVOKE ALL ON FUNCTION public.address_uses(uuid, text) FROM PUBLIC, anon, authenticated;

-- Pairs that may be the same place, by the same rule as approving a request:
-- within 20 metres, or on the same street within 50
CREATE OR REPLACE FUNCTION public.possible_duplicate_addresses()
RETURNS TABLE (first jsonb, second jsonb, metres numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH pairs AS (
    SELECT a, b, sqrt(power((a.longitude - b.longitude) * 111320 * cos(radians(a.latitude)), 2)
                      + power((a.latitude - b.latitude) * 110574, 2)) AS m
    FROM public.addresses a
    JOIN public.addresses b ON a.id < b.id
      AND b.latitude BETWEEN a.latitude - 0.0005 AND a.latitude + 0.0005
      AND b.longitude BETWEEN a.longitude - 0.0005 AND a.longitude + 0.0005
    WHERE NOT EXISTS (SELECT 1 FROM public.address_pairs_checked k WHERE k.address_a = a.id AND k.address_b = b.id)
  ), found AS (
    SELECT * FROM pairs
    WHERE (m <= 20 OR (m <= 50 AND nullif(lower(btrim((a).street)), '') = lower(btrim((b).street))
                       AND public.same_place((a).city, (b).city)))
      AND public.registrar_covers_area((a).region, (a).city) AND public.registrar_covers_area((b).region, (b).city)
    ORDER BY m LIMIT 100
  )
  SELECT to_jsonb(a) || jsonb_build_object('uses', public.address_uses((a).id, (a).uac)),
         to_jsonb(b) || jsonb_build_object('uses', public.address_uses((b).id, (b).uac)),
         round(m::numeric, 1)
  FROM found ORDER BY m
$$;
REVOKE ALL ON FUNCTION public.possible_duplicate_addresses() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.possible_duplicate_addresses() TO authenticated;

CREATE OR REPLACE FUNCTION public.addresses_are_different(p_first uuid, p_second uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF (SELECT count(*) FROM public.addresses a WHERE a.id IN (p_first, p_second)
        AND public.registrar_covers_area(a.region, a.city)) <> 2 THEN
    RAISE EXCEPTION 'Only a registrar of this area may correct its addresses' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.address_pairs_checked (address_a, address_b, checked_by)
  VALUES (least(p_first, p_second), greatest(p_first, p_second), auth.uid()) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.addresses_are_different(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.addresses_are_different(uuid, uuid) TO authenticated;

-- Two codes for one place: everything of the second goes to the first, and the
-- second is removed. All of it happens, or none.
CREATE OR REPLACE FUNCTION public.merge_addresses(p_keep uuid, p_remove uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  k public.addresses%ROWTYPE;
  r public.addresses%ROWTYPE;
  v_user uuid := auth.uid();
  v_sub text := current_setting('request.jwt.claim.sub', true);
  v_claims text := current_setting('request.jwt.claims', true);
  v_confirmed uuid[];
  v_uses jsonb;
BEGIN
  -- Always locked in the same order, so two registrars cannot block each other
  PERFORM 1 FROM public.addresses WHERE id IN (p_keep, p_remove) ORDER BY id FOR UPDATE;
  SELECT * INTO k FROM public.addresses WHERE id = p_keep;
  SELECT * INTO r FROM public.addresses WHERE id = p_remove;
  IF k.id IS NULL OR r.id IS NULL OR k.id = r.id THEN
    RAISE EXCEPTION 'Choose two addresses' USING ERRCODE = '22023';
  END IF;
  IF NOT public.registrar_covers_area(k.region, k.city) OR NOT public.registrar_covers_area(r.region, r.city) THEN
    RAISE EXCEPTION 'Only a registrar of this area may correct its addresses' USING ERRCODE = '42501';
  END IF;
  IF NOT k.verified THEN
    RAISE EXCEPTION 'Keep the address that is verified' USING ERRCODE = '22023';
  END IF;
  v_uses := public.address_uses(r.id, r.uac);

  -- Homes the kept building does not have yet move with their visits; one both
  -- have keeps the better status
  UPDATE public.address_units u SET status = 'approved', reviewed_by = o.reviewed_by, reviewed_at = o.reviewed_at, rejection_reason = NULL
    FROM public.address_units o
   WHERE u.uac = k.uac AND o.uac = r.uac AND o.unit = u.unit AND o.status = 'approved' AND u.status <> 'approved';
  UPDATE public.home_visits v SET unit_id = u.id
    FROM public.address_units o JOIN public.address_units u ON u.uac = k.uac AND u.unit = o.unit
   WHERE v.unit_id = o.id AND o.uac = r.uac;
  -- People in a home that both have: who else lives there has to be checked
  SELECT array_agg(c.id) INTO v_confirmed FROM public.citizen_address c
   WHERE c.uac = r.uac AND c.status = 'CONFIRMED'
     AND NOT EXISTS (
       SELECT 1 FROM public.citizen_address x
       WHERE x.uac = k.uac AND x.unit_uac = c.unit_uac AND x.effective_to IS NULL AND x.status IN ('CONFIRMED', 'SELF_DECLARED')
         AND public.home_household(x.person_id, x.dependent_id) IS DISTINCT FROM public.home_household(c.person_id, c.dependent_id));
  UPDATE public.address_units u SET uac = k.uac
   WHERE u.uac = r.uac AND NOT EXISTS (SELECT 1 FROM public.address_units x WHERE x.uac = k.uac AND x.unit = u.unit);

  -- The people did not move house: their dates stay. The rules for new
  -- declarations do not apply to maintenance, which has no signed-in person.
  PERFORM set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);
  UPDATE public.citizen_address SET uac = k.uac WHERE uac = r.uac;
  UPDATE public.delivery_orders SET recipient_address_uac = k.uac WHERE recipient_address_uac = r.uac;
  UPDATE public.delivery_orders SET sender_address_uac = k.uac WHERE sender_address_uac = r.uac;
  UPDATE public.pickup_requests SET pickup_address_uac = k.uac WHERE pickup_address_uac = r.uac;
  DELETE FROM public.delivery_preferences p WHERE p.address_uac = r.uac
     AND EXISTS (SELECT 1 FROM public.delivery_preferences x WHERE x.user_id = p.user_id AND x.address_uac = k.uac);
  UPDATE public.delivery_preferences SET address_uac = k.uac WHERE address_uac = r.uac;
  UPDATE public.household_groups SET primary_uac = k.uac WHERE primary_uac = r.uac;
  UPDATE public.saved_locations SET uac = k.uac WHERE uac = r.uac;
  UPDATE public.post_offices SET address_uac = k.uac WHERE address_uac = r.uac;
  UPDATE public.organization_addresses SET address_id = k.id WHERE address_id = r.id;
  UPDATE public.organization_addresses SET relocation_address_id = k.id WHERE relocation_address_id = r.id;
  PERFORM set_config('request.jwt.claim.sub', coalesce(v_sub, ''), true), set_config('request.jwt.claims', coalesce(v_claims, ''), true);
  UPDATE public.citizen_address SET status = 'CONFIRMED' WHERE id = ANY(v_confirmed) AND status <> 'CONFIRMED';

  UPDATE public.address_requests SET approved_address_id = k.id WHERE approved_address_id = r.id;
  UPDATE public.address_requests SET approved_building_uac = k.uac WHERE approved_building_uac = r.uac;
  UPDATE public.address_requests SET requested_building_uac = k.uac WHERE requested_building_uac = r.uac;
  UPDATE public.address_audit_log SET address_id = k.id WHERE address_id = r.id;
  UPDATE public.nar_creation_log SET address_id = k.id WHERE address_id = r.id;

  INSERT INTO public.address_removals (old_uac, merged_into, address, removed_by) VALUES (r.uac, k.uac, to_jsonb(r), v_user);
  -- Addresses merged into this one before follow it
  UPDATE public.address_removals SET merged_into = k.uac WHERE merged_into = r.uac;
  DELETE FROM public.address_units WHERE uac = r.uac; -- those both had; their people and visits moved above
  DELETE FROM public.addresses WHERE id = r.id;
  RETURN jsonb_build_object('uac', k.uac, 'moved', v_uses);
END;
$$;
REVOKE ALL ON FUNCTION public.merge_addresses(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_addresses(uuid, uuid) TO authenticated;

-- An address registered by mistake, which nobody uses
CREATE OR REPLACE FUNCTION public.delete_unused_address(p_id uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  a public.addresses%ROWTYPE;
BEGIN
  SELECT * INTO a FROM public.addresses WHERE id = p_id FOR UPDATE;
  IF a.id IS NULL OR NOT public.registrar_covers_area(a.region, a.city) THEN
    RAISE EXCEPTION 'Only a registrar of this area may correct its addresses' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Say why' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.address_removals (old_uac, address, reason, removed_by) VALUES (a.uac, to_jsonb(a), left(btrim(p_reason), 500), auth.uid());
  DELETE FROM public.addresses WHERE id = a.id; -- refused below when it is in use
END;
$$;
REVOKE ALL ON FUNCTION public.delete_unused_address(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_unused_address(uuid, text) TO authenticated;

-- Whatever screen asks for it
CREATE OR REPLACE FUNCTION public.keep_addresses_in_use()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (
       EXISTS (SELECT 1 FROM public.citizen_address WHERE uac = OLD.uac)
    OR EXISTS (SELECT 1 FROM public.address_units WHERE uac = OLD.uac AND status <> 'rejected')
    OR EXISTS (SELECT 1 FROM public.organization_addresses WHERE address_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.post_offices WHERE address_uac = OLD.uac)
    OR EXISTS (SELECT 1 FROM public.delivery_orders WHERE OLD.uac IN (recipient_address_uac, sender_address_uac))) THEN
    RAISE EXCEPTION 'This address is in use' USING ERRCODE = '55006';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.keep_addresses_in_use() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS keep_addresses_in_use ON public.addresses;
CREATE TRIGGER keep_addresses_in_use BEFORE DELETE ON public.addresses
FOR EACH ROW EXECUTE FUNCTION public.keep_addresses_in_use();

-- The full code for what someone typed: a full code, a short one, or either of
-- an address since merged into another
CREATE OR REPLACE FUNCTION public.resolve_address_code(p_text text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH typed AS (
    SELECT coalesce(
      (SELECT s.uac FROM public.address_short_codes s WHERE s.code = public.normalize_address_short_code(p_text)),
      nullif(upper(btrim(coalesce(p_text, ''))), '')) AS code
  )
  SELECT CASE WHEN EXISTS (SELECT 1 FROM public.addresses a WHERE a.uac = t.code) THEN t.code
              ELSE coalesce((SELECT r.merged_into FROM public.address_removals r
                              WHERE r.old_uac = t.code AND r.merged_into IS NOT NULL ORDER BY r.removed_at DESC LIMIT 1), t.code) END
  FROM typed t
$$;

-- 2. Publishing ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_address_public(p_id uuid, p_public boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  a public.addresses%ROWTYPE;
BEGIN
  SELECT * INTO a FROM public.addresses WHERE id = p_id FOR UPDATE;
  IF a.id IS NULL OR NOT public.registrar_covers_area(a.region, a.city) THEN
    RAISE EXCEPTION 'Only a registrar of this area may publish its addresses' USING ERRCODE = '42501';
  END IF;
  IF p_public AND (NOT a.verified OR a.address_type IN ('residential', 'mixed')) THEN
    RAISE EXCEPTION 'Homes are not published' USING ERRCODE = '22023';
  END IF;
  UPDATE public.addresses SET public = p_public WHERE id = p_id;
END;
$$;
REVOKE ALL ON FUNCTION public.set_address_public(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_address_public(uuid, boolean) TO authenticated;

-- 3. Field visits for residency requests ---------------------------------------
-- The same table and functions as visits to a home, so agents have one list
ALTER TABLE public.home_visits ALTER COLUMN unit_id DROP NOT NULL;
ALTER TABLE public.home_visits ADD COLUMN IF NOT EXISTS verification_id uuid
  REFERENCES public.residency_ownership_verifications(id) ON DELETE CASCADE;
ALTER TABLE public.home_visits DROP CONSTRAINT IF EXISTS home_visits_about_one;
ALTER TABLE public.home_visits ADD CONSTRAINT home_visits_about_one CHECK ((unit_id IS NULL) <> (verification_id IS NULL));
CREATE UNIQUE INDEX IF NOT EXISTS home_visits_verification ON public.home_visits (verification_id) WHERE verification_id IS NOT NULL;

DROP POLICY IF EXISTS "Reviewers see residency visits in their area" ON public.home_visits;
CREATE POLICY "Reviewers see residency visits in their area" ON public.home_visits
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.residency_ownership_verifications v WHERE v.id = home_visits.verification_id
    AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'ndaa_admin'::app_role)
         OR public.reviewer_covers_verification(v.citizen_address_id, v.address_request_id)))
);

-- The place a residency request is about
CREATE OR REPLACE FUNCTION public.place_of_verification(p_id uuid)
RETURNS TABLE (uac text, unit text, building text, street text, neighbourhood text, landmark text, city text, region text,
               latitude double precision, longitude double precision)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.* FROM public.residency_ownership_verifications v
  CROSS JOIN LATERAL (
    SELECT a.uac, ca.unit_uac, a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region,
           a.latitude::double precision, a.longitude::double precision
      FROM public.citizen_address ca JOIN public.addresses a ON a.uac = ca.uac WHERE ca.id = v.citizen_address_id
    UNION ALL
    SELECT NULL, r.requested_unit, r.building, r.street, r.neighbourhood, r.landmark, r.city, r.region,
           r.latitude::double precision, r.longitude::double precision
      FROM public.address_requests r WHERE r.id = v.address_request_id
    LIMIT 1
  ) p
  WHERE v.id = p_id
$$;
REVOKE ALL ON FUNCTION public.place_of_verification(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.request_residency_visit(p_verification_id uuid, p_question text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v public.residency_ownership_verifications%ROWTYPE;
BEGIN
  SELECT * INTO v FROM public.residency_ownership_verifications WHERE id = p_verification_id FOR UPDATE;
  IF v.id IS NULL OR auth.uid() IS NULL
     OR NOT (public.has_role(auth.uid(), 'admin'::app_role) OR public.reviewer_covers_verification(v.citizen_address_id, v.address_request_id)) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may ask for a field visit' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(p_question), '') IS NULL THEN
    RAISE EXCEPTION 'Say what the field agent should check' USING ERRCODE = '22023';
  END IF;
  IF v.status::text IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'This request was already decided' USING ERRCODE = '55000';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.place_of_verification(v.id)) THEN
    RAISE EXCEPTION 'The place of this request is not known' USING ERRCODE = '55000';
  END IF;
  DELETE FROM public.home_visits WHERE verification_id = v.id;
  INSERT INTO public.home_visits (verification_id, question, requested_by) VALUES (v.id, left(btrim(p_question), 1000), auth.uid());
  UPDATE public.residency_ownership_verifications SET status = 'field_verification' WHERE id = v.id;
END;
$$;
REVOKE ALL ON FUNCTION public.request_residency_visit(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_residency_visit(uuid, text) TO authenticated;

-- As before, plus the visits of residency requests
CREATE OR REPLACE FUNCTION public.home_visits_for_agent(p_team boolean DEFAULT false)
RETURNS TABLE (
  id uuid, uac text, unit text, question text, requested_at timestamptz, people text,
  building text, street text, neighbourhood text, landmark text, city text, region text,
  latitude double precision, longitude double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT * FROM (
    SELECT v.id, u.uac, u.unit, v.question, v.requested_at,
           (SELECT string_agg(DISTINCT n.name, ', ')
              FROM public.citizen_address ca
              CROSS JOIN LATERAL (
                SELECT coalesce(
                  (SELECT hd.full_name FROM public.household_dependents hd WHERE hd.id = ca.dependent_id),
                  (SELECT nullif(btrim(pr.full_name), '') FROM public.person p
                     JOIN public.profiles pr ON pr.user_id = p.auth_user_id WHERE p.id = ca.person_id LIMIT 1)) AS name
              ) n
             WHERE ca.uac = u.uac AND ca.unit_uac = u.unit AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL
               AND (v.citizen_address_id IS NULL OR ca.id = v.citizen_address_id)) AS people,
           a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region,
           a.latitude::double precision, a.longitude::double precision
    FROM public.home_visits v
    JOIN public.address_units u ON u.id = v.unit_id
    JOIN public.addresses a ON a.uac = u.uac
    LEFT JOIN public.citizen_address c ON c.id = v.citizen_address_id
    WHERE v.status = 'requested'
      AND CASE WHEN p_team THEN public.can_review_units_of(u.uac) OR public.has_role(auth.uid(), 'ndaa_admin'::app_role)
               ELSE public.field_agent_covers_area(a.region, a.city) END
      -- Not once the home was decided
      AND CASE WHEN v.citizen_address_id IS NULL THEN u.status = 'pending' AND v.requested_at >= u.created_at
               ELSE c.status = 'SELF_DECLARED' AND c.effective_to IS NULL END
    UNION ALL
    SELECT v.id, p.uac, p.unit, v.question, v.requested_at,
           (SELECT nullif(btrim(pr.full_name), '') FROM public.profiles pr WHERE pr.user_id = r.user_id LIMIT 1),
           p.building, p.street, p.neighbourhood, p.landmark, p.city, p.region, p.latitude, p.longitude
    FROM public.home_visits v
    JOIN public.residency_ownership_verifications r ON r.id = v.verification_id
    CROSS JOIN LATERAL public.place_of_verification(r.id) p
    WHERE v.status = 'requested' AND r.status::text NOT IN ('approved', 'rejected')
      AND CASE WHEN p_team THEN public.reviewer_covers_area(p.region, p.city) OR public.has_role(auth.uid(), 'admin'::app_role)
                                OR public.has_role(auth.uid(), 'ndaa_admin'::app_role)
               ELSE public.field_agent_covers_area(p.region, p.city) END
  ) all_visits
  ORDER BY requested_at
  LIMIT 500
$$;

CREATE OR REPLACE FUNCTION public.record_home_visit(
  p_visit_id uuid, p_result text, p_report text DEFAULT NULL,
  p_latitude double precision DEFAULT NULL, p_longitude double precision DEFAULT NULL, p_photo_path text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v public.home_visits%ROWTYPE;
  v_region text;
  v_city text;
BEGIN
  SELECT * INTO v FROM public.home_visits WHERE id = p_visit_id FOR UPDATE;
  IF v.unit_id IS NOT NULL THEN
    SELECT a.region, a.city INTO v_region, v_city
      FROM public.address_units u JOIN public.addresses a ON a.uac = u.uac WHERE u.id = v.unit_id;
  ELSIF v.verification_id IS NOT NULL THEN
    SELECT p.region, p.city INTO v_region, v_city FROM public.place_of_verification(v.verification_id) p;
  END IF;
  IF v.id IS NULL OR NOT public.field_agent_covers_area(v_region, v_city) THEN
    RAISE EXCEPTION 'Only a field agent of this area may record this visit' USING ERRCODE = '42501';
  END IF;
  IF v.status <> 'requested' THEN
    RAISE EXCEPTION 'This visit was already recorded' USING ERRCODE = '55000';
  END IF;
  IF p_result IS NULL OR p_result NOT IN ('matches', 'differs', 'not_found') THEN
    RAISE EXCEPTION 'Unknown visit result' USING ERRCODE = '22023';
  END IF;
  IF p_result <> 'matches' AND nullif(btrim(p_report), '') IS NULL THEN
    RAISE EXCEPTION 'Say what differs' USING ERRCODE = '22023';
  END IF;
  IF (p_latitude IS NULL) <> (p_longitude IS NULL)
     OR p_latitude NOT BETWEEN -90 AND 90 OR p_longitude NOT BETWEEN -180 AND 180 THEN
    RAISE EXCEPTION 'Position out of range' USING ERRCODE = '22023';
  END IF;
  IF p_photo_path IS NOT NULL AND split_part(p_photo_path, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Not your photo' USING ERRCODE = '42501';
  END IF;

  UPDATE public.home_visits
     SET status = 'done', visited_by = auth.uid(), visited_at = now(), result = p_result,
         report = nullif(left(btrim(p_report), 2000), ''),
         latitude = p_latitude, longitude = p_longitude, photo_path = p_photo_path
   WHERE id = p_visit_id;
END;
$$;

-- As before, plus the photo of a residency visit while the request is open
CREATE OR REPLACE FUNCTION public.can_open_home_file(p_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.home_documents d
    JOIN public.citizen_address ca ON ca.id = d.citizen_address_id
    WHERE d.file_path = p_name AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL
      AND public.can_review_units_of(ca.uac)
  ) OR EXISTS (
    SELECT 1 FROM public.home_visits v
    JOIN public.address_units u ON u.id = v.unit_id
    WHERE v.photo_path = p_name AND public.can_review_units_of(u.uac)
  ) OR EXISTS (
    SELECT 1 FROM public.home_visits v
    JOIN public.residency_ownership_verifications r ON r.id = v.verification_id
    WHERE v.photo_path = p_name AND r.status::text NOT IN ('approved', 'rejected')
      AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.reviewer_covers_verification(r.citizen_address_id, r.address_request_id))
  )
$$;

-- 4. A reason ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.residency_needs_reason()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status::text IN ('rejected', 'requires_additional_documents')
     AND nullif(btrim(NEW.verification_notes), '') IS NULL THEN
    RAISE EXCEPTION 'Say why: the person reads it' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS residency_needs_reason ON public.residency_ownership_verifications;
CREATE TRIGGER residency_needs_reason BEFORE UPDATE OF status ON public.residency_ownership_verifications
FOR EACH ROW EXECUTE FUNCTION public.residency_needs_reason();
