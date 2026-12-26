-- Homes and premises inside a building ("units"), and a duplicate check that
-- does not flag the whole neighbourhood.
--
-- One building entrance has one address code (UAC). Each apartment, shop or
-- office inside it is a unit of that code: a floor and a door, kept as a short
-- text such as "3-B" (floor 3, door B), "0-B" (ground floor) or "5" (door 5,
-- no floors). The UAC format and every existing code stay the same.
--
-- 1. address_units: the units of each building. A resident proposes theirs by
--    declaring it as their home; a verifier or registrar of the area approves.
-- 2. A home in a unit that is not approved yet waits (SELF_DECLARED) and is
--    confirmed or refused together with the unit.
-- 3. A request for a new address that is really a home in a registered
--    building can be approved as a unit of it, without making a second code.
-- 4. Orders and incidents say which unit.
-- 5. Neighbours no longer see, or change the notices of, each other's mail.
-- 6. The duplicate check looks 20 metres around, not 110.

-- 1. Units ------------------------------------------------------------------

-- "03 - b" -> "3-B"; NULL when it is not a floor and door
CREATE OR REPLACE FUNCTION public.normalize_unit_code(p_text text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  m text[];
  door text;
BEGIN
  m := regexp_match(regexp_replace(upper(coalesce(p_text, '')), '\s', '', 'g'), '^(?:(-?[0-9]{1,2})-)?([A-Z0-9]{1,6})$');
  IF m IS NULL THEN
    RETURN NULL;
  END IF;
  -- Door 01 is door 1
  door := regexp_replace(m[2], '^0+(?=[0-9])', '');
  RETURN CASE WHEN m[1] IS NULL THEN door ELSE (m[1]::integer)::text || '-' || door END;
END;
$$;
GRANT EXECUTE ON FUNCTION public.normalize_unit_code(text) TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.address_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uac text NOT NULL REFERENCES public.addresses(uac) ON UPDATE CASCADE ON DELETE CASCADE,
  unit text NOT NULL CHECK (unit IS NOT DISTINCT FROM public.normalize_unit_code(unit)),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  proposed_by uuid,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (uac, unit)
);
CREATE INDEX IF NOT EXISTS address_units_pending ON public.address_units (created_at) WHERE status = 'pending';
COMMENT ON TABLE public.address_units IS 'Apartments, shops and offices inside a building: a floor and door under the building''s address code';

-- May this person decide units of this building?
CREATE OR REPLACE FUNCTION public.can_review_units_of(p_uac text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.addresses a
    WHERE a.uac = p_uac
      AND (public.has_role(auth.uid(), 'admin'::app_role)
           OR (public.can_approve_address_requests(auth.uid()) AND public.reviewer_covers_area(a.region, a.city)))
  )
$$;
REVOKE ALL ON FUNCTION public.can_review_units_of(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_review_units_of(text) TO authenticated;

-- Which units a building has is never public: only whoever proposed a unit and
-- the registry staff of the area can read them. Everything is written by the
-- functions below.
ALTER TABLE public.address_units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.address_units FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.address_units FROM authenticated;
GRANT SELECT ON public.address_units TO authenticated;
GRANT ALL ON public.address_units TO service_role;

DROP POLICY IF EXISTS "People see the units they proposed" ON public.address_units;
CREATE POLICY "People see the units they proposed" ON public.address_units
FOR SELECT TO authenticated USING (proposed_by = auth.uid());

DROP POLICY IF EXISTS "Registry staff see units in their area" ON public.address_units;
CREATE POLICY "Registry staff see units in their area" ON public.address_units
FOR SELECT TO authenticated USING (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  OR public.can_review_units_of(uac)
);

-- 2. Homes in a unit --------------------------------------------------------

CREATE OR REPLACE FUNCTION public.check_declared_unit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_unit text;
  v_status text;
BEGIN
  IF NEW.unit_uac IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.uac = OLD.uac AND NEW.unit_uac IS NOT DISTINCT FROM OLD.unit_uac THEN
    -- Only the status changes: a home is not confirmed before its unit is
    IF NEW.status = 'CONFIRMED' AND OLD.status IS DISTINCT FROM NEW.status AND EXISTS (
      SELECT 1 FROM public.address_units u
      WHERE u.uac = NEW.uac AND u.unit = NEW.unit_uac AND u.status <> 'approved'
    ) THEN
      RAISE EXCEPTION 'Approve the unit first' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  -- The people in someone's care keep the exact unit their guardian has, also
  -- one written before units existed
  IF NEW.dependent_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.citizen_address g
    WHERE g.person_id = NEW.guardian_person_id AND g.address_kind = 'PRIMARY' AND g.effective_to IS NULL
      AND g.uac = NEW.uac AND g.unit_uac = NEW.unit_uac
  ) THEN
    RETURN NEW;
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

  -- A new unit is proposed; one refused before can be proposed again
  INSERT INTO public.address_units AS u (uac, unit, proposed_by)
  VALUES (NEW.uac, v_unit, auth.uid())
  ON CONFLICT (uac, unit) DO UPDATE
    SET status = 'pending', rejection_reason = NULL, reviewed_by = NULL, reviewed_at = NULL,
        proposed_by = excluded.proposed_by, created_at = now()
    WHERE u.status = 'rejected';

  SELECT u.status INTO v_status FROM public.address_units u WHERE u.uac = NEW.uac AND u.unit = v_unit;
  IF v_status <> 'approved' THEN
    NEW.status := 'SELF_DECLARED';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_declared_unit() FROM PUBLIC, anon, authenticated;

-- Triggers run in name order: after auto_approve_citizen_address_trigger
DROP TRIGGER IF EXISTS check_declared_unit ON public.citizen_address;
CREATE TRIGGER check_declared_unit
  BEFORE INSERT OR UPDATE OF uac, unit_uac, status ON public.citizen_address
  FOR EACH ROW EXECUTE FUNCTION public.check_declared_unit();

-- "Confirm all" leaves homes whose unit still waits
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
                      WHERE u.uac = ca.uac AND u.unit = ca.unit_uac AND u.status <> 'approved')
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

-- Approves or refuses a unit, and with it the homes that waited for it
CREATE OR REPLACE FUNCTION public.decide_address_unit(p_unit_id uuid, p_approve boolean, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  u public.address_units%ROWTYPE;
  h record;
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

-- Staff add a unit: approved at once by a verifier or registrar of the area,
-- waiting for one of them when a field agent adds it
CREATE OR REPLACE FUNCTION public.add_address_unit(p_uac text, p_unit text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uac text := public.resolve_address_code(p_uac);
  v_unit text := public.normalize_unit_code(p_unit);
  a record;
  u public.address_units%ROWTYPE;
  v_reviewer boolean;
BEGIN
  SELECT region, city INTO a FROM public.addresses WHERE uac = v_uac AND verified;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No verified building has that code' USING ERRCODE = 'P0002';
  END IF;
  v_reviewer := public.can_review_units_of(v_uac);
  IF NOT v_reviewer AND NOT public.field_agent_covers_area(a.region, a.city) THEN
    RAISE EXCEPTION 'Only registry staff of this area may add units' USING ERRCODE = '42501';
  END IF;
  IF v_unit IS NULL THEN
    RAISE EXCEPTION 'Not a floor and door' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.address_units AS x (uac, unit, proposed_by)
  VALUES (v_uac, v_unit, auth.uid())
  ON CONFLICT (uac, unit) DO UPDATE
    SET status = 'pending', rejection_reason = NULL, reviewed_by = NULL, reviewed_at = NULL,
        proposed_by = excluded.proposed_by, created_at = now()
    WHERE x.status = 'rejected';
  SELECT * INTO u FROM public.address_units WHERE uac = v_uac AND unit = v_unit;
  IF u.status = 'pending' AND v_reviewer THEN
    PERFORM public.decide_address_unit(u.id, true);
    RETURN 'approved';
  END IF;
  RETURN u.status;
END;
$$;
REVOKE ALL ON FUNCTION public.add_address_unit(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_address_unit(text, text) TO authenticated;

-- For staff: the units waiting in their area, or every unit of one building
CREATE OR REPLACE FUNCTION public.address_units_for_staff(p_uac text DEFAULT NULL)
RETURNS TABLE (
  id uuid, uac text, unit text, status text, rejection_reason text, created_at timestamptz,
  building text, street text, neighbourhood text, landmark text, city text, region text,
  latitude numeric, longitude numeric, waiting integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT u.id, u.uac, u.unit, u.status, u.rejection_reason, u.created_at,
         a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region,
         a.latitude::numeric, a.longitude::numeric,
         (SELECT count(*)::integer FROM public.citizen_address ca
           WHERE ca.uac = u.uac AND ca.unit_uac = u.unit AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL)
  FROM public.address_units u
  JOIN public.addresses a ON a.uac = u.uac
  WHERE CASE WHEN p_uac IS NULL THEN u.status = 'pending' ELSE u.uac = public.resolve_address_code(p_uac) END
    AND (public.can_review_units_of(u.uac)
         OR public.has_role(auth.uid(), 'ndaa_admin'::app_role)
         OR (p_uac IS NOT NULL AND public.field_agent_covers_area(a.region, a.city)))
  ORDER BY u.created_at
  LIMIT 500
$$;
REVOKE ALL ON FUNCTION public.address_units_for_staff(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.address_units_for_staff(text) TO authenticated;

-- 3. A request that is a home in a registered building ------------------------

ALTER TABLE public.address_requests
  ADD COLUMN IF NOT EXISTS approved_building_uac text,
  ADD COLUMN IF NOT EXISTS approved_unit text;
-- A business in a building: which shop or office. Shown wherever the business
-- itself is, as its owner chose to list it.
ALTER TABLE public.organization_addresses ADD COLUMN IF NOT EXISTS address_unit text;
COMMENT ON COLUMN public.organization_addresses.address_unit IS 'Floor and door inside the building, e.g. 3-B';
COMMENT ON COLUMN public.address_requests.approved_building_uac IS 'Set when the request was approved as a unit of this registered building';

CREATE OR REPLACE FUNCTION public.approve_request_as_unit(p_request_id uuid, p_uac text, p_unit text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uac text := public.resolve_address_code(p_uac);
  v_unit text := public.normalize_unit_code(p_unit);
  v_building uuid;
  v_request public.address_requests%ROWTYPE;
  v_org jsonb;
BEGIN
  IF NOT public.can_approve_address_requests(auth.uid()) OR NOT public.can_review_units_of(v_uac) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may decide this request' USING ERRCODE = '42501';
  END IF;
  IF v_unit IS NULL THEN
    RAISE EXCEPTION 'Not a floor and door' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_request FROM public.address_requests WHERE id = p_request_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or not pending' USING ERRCODE = 'P0002';
  END IF;
  SELECT id INTO v_building FROM public.addresses WHERE uac = v_uac AND verified;
  IF v_building IS NULL THEN
    RAISE EXCEPTION 'No verified building has that code' USING ERRCODE = 'P0002';
  END IF;

  -- A business also gets its entry in the business register, as when it has a
  -- building of its own (approve_business_address_request)
  IF v_request.address_type = 'business' THEN
    v_org := coalesce(v_request.verification_analysis->'organization', '{}'::jsonb);
    IF nullif(btrim(v_org->>'organization_name'), '') IS NULL OR nullif(btrim(v_org->>'business_category'), '') IS NULL THEN
      RAISE EXCEPTION 'The business has no name or category' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.organization_addresses (
      address_id,
      address_unit,
      organization_name,
      business_category,
      business_address_type,
      business_registration_number,
      tax_identification_number,
      primary_contact_name,
      primary_contact_phone,
      primary_contact_email,
      secondary_contact_phone,
      website_url,
      employee_count,
      customer_capacity,
      parking_available,
      parking_capacity,
      wheelchair_accessible,
      is_public_service,
      appointment_required,
      services_offered,
      languages_spoken,
      operating_hours,
      publicly_visible,
      show_on_maps,
      show_contact_info,
      created_by
    ) VALUES (
      v_building,
      v_unit,
      v_org->>'organization_name',
      UPPER(v_org->>'business_category')::business_category,
      COALESCE((v_org->>'business_address_type')::business_address_type, 'COMMERCIAL'::business_address_type),
      v_org->>'business_registration_number',
      v_org->>'tax_identification_number',
      v_org->>'primary_contact_name',
      v_org->>'primary_contact_phone',
      v_org->>'primary_contact_email',
      v_org->>'secondary_contact_phone',
      v_org->>'website_url',
      (v_org->>'employee_count')::INTEGER,
      (v_org->>'customer_capacity')::INTEGER,
      COALESCE((v_org->>'parking_available')::BOOLEAN, false),
      (v_org->>'parking_capacity')::INTEGER,
      COALESCE((v_org->>'wheelchair_accessible')::BOOLEAN, false),
      COALESCE((v_org->>'is_public_service')::BOOLEAN, false),
      COALESCE((v_org->>'appointment_required')::BOOLEAN, false),
      ARRAY(SELECT jsonb_array_elements_text(coalesce(v_org->'services_offered', '[]'))),
      CASE WHEN v_org ? 'languages_spoken' THEN ARRAY(SELECT jsonb_array_elements_text(v_org->'languages_spoken')) ELSE ARRAY['Spanish'] END,
      v_org->'operating_hours',
      COALESCE((v_org->>'publicly_visible')::BOOLEAN, true),
      COALESCE((v_org->>'show_on_maps')::BOOLEAN, true),
      COALESCE((v_org->>'show_contact_info')::BOOLEAN, true),
      v_request.requester_id
    );
  END IF;

  PERFORM public.add_address_unit(v_uac, v_unit);
  UPDATE public.address_requests
     SET status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(),
         approved_address_id = v_building, approved_building_uac = v_uac, approved_unit = v_unit
   WHERE id = p_request_id;
  RETURN jsonb_build_object('success', true, 'uac', v_uac, 'unit', v_unit);
END;
$$;
REVOKE ALL ON FUNCTION public.approve_request_as_unit(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_request_as_unit(uuid, text, text) TO authenticated;

-- 4. Orders and incidents ---------------------------------------------------

ALTER TABLE public.delivery_orders ADD COLUMN IF NOT EXISTS recipient_unit text;
ALTER TABLE public.delivery_orders DROP CONSTRAINT IF EXISTS delivery_orders_recipient_unit_check;
ALTER TABLE public.delivery_orders ADD CONSTRAINT delivery_orders_recipient_unit_check
  CHECK (recipient_unit IS NULL OR (recipient_address_uac IS NOT NULL AND recipient_unit IS NOT DISTINCT FROM public.normalize_unit_code(recipient_unit)));
COMMENT ON COLUMN public.delivery_orders.recipient_unit IS 'Floor and door inside the building, e.g. 3-B';

ALTER TABLE public.emergency_incidents ADD COLUMN IF NOT EXISTS incident_unit text;
COMMENT ON COLUMN public.emergency_incidents.incident_unit IS 'Floor and door inside the building, e.g. 3-B';

-- For the counter: does this building have units, so the order should say which?
CREATE OR REPLACE FUNCTION public.building_has_units(p_uac text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_postal_staff()
    AND EXISTS (SELECT 1 FROM public.address_units u WHERE u.uac = p_uac AND u.status = 'approved')
$$;
REVOKE ALL ON FUNCTION public.building_has_units(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.building_has_units(text) TO authenticated;

-- The clerk says which unit an order is for, when it was not known at first
-- (mail from abroad is registered without it)
CREATE OR REPLACE FUNCTION public.set_order_unit(p_order_id uuid, p_unit text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.is_postal_staff() THEN
    RAISE EXCEPTION 'Only postal staff may change an order' USING ERRCODE = '42501';
  END IF;
  IF public.normalize_unit_code(p_unit) IS NULL THEN
    RAISE EXCEPTION 'Not a floor and door' USING ERRCODE = '22023';
  END IF;
  UPDATE public.delivery_orders SET recipient_unit = public.normalize_unit_code(p_unit)
   WHERE id = p_order_id AND recipient_address_uac IS NOT NULL AND completed_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No open order to an address has that id' USING ERRCODE = 'P0002';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_order_unit(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_order_unit(uuid, text) TO authenticated;

-- 5. Neighbours and mail ------------------------------------------------------

-- Whether mail sent on a date to this address, and unit if it names one, is
-- for this user's household. Before, anyone who had ever declared the building
-- saw all of its mail. Mail that names a unit is only for those confirmed in
-- that unit; and mail sent after someone moved out is no longer theirs.
CREATE OR REPLACE FUNCTION public.mail_is_for_household(p_user uuid, p_uac text, p_unit text, p_sent date)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.citizen_address ca
    LEFT JOIN public.person p ON p.id = ca.person_id
    LEFT JOIN public.household_dependents hd ON hd.id = ca.dependent_id
    WHERE ca.uac = p_uac
      AND (p.auth_user_id = p_user OR hd.guardian_user_id = p_user)
      AND (ca.effective_to IS NULL OR ca.effective_to >= p_sent)
      AND (p_unit IS NULL OR (ca.unit_uac = p_unit AND ca.status = 'CONFIRMED'))
  )
$$;
REVOKE ALL ON FUNCTION public.mail_is_for_household(uuid, text, text, date) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mail_is_mine(p_uac text, p_unit text, p_sent date)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND public.mail_is_for_household(auth.uid(), p_uac, p_unit, p_sent)
$$;
REVOKE ALL ON FUNCTION public.mail_is_mine(text, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mail_is_mine(text, text, date) TO anon, authenticated;

DROP POLICY IF EXISTS "Recipients can view their own deliveries" ON public.delivery_orders;
CREATE POLICY "Recipients can view their own deliveries" ON public.delivery_orders
FOR SELECT USING (
  public.mail_is_mine(recipient_address_uac, recipient_unit, created_at::date)
  OR EXISTS (
    SELECT 1 FROM public.household_dependents hd
    WHERE hd.guardian_user_id = auth.uid()
      AND lower(trim(hd.full_name)) = lower(trim(delivery_orders.recipient_name))
  )
);

-- Proof and history follow the order: whoever may read it may read them
DROP POLICY IF EXISTS "Recipients can view delivery proof" ON public.delivery_proof;
DROP POLICY IF EXISTS "Recipients can view delivery proof for their deliveries" ON public.delivery_proof;
CREATE POLICY "Recipients can view delivery proof" ON public.delivery_proof
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.delivery_orders o
    WHERE o.id = delivery_proof.order_id
      AND (public.mail_is_mine(o.recipient_address_uac, o.recipient_unit, o.created_at::date)
           OR EXISTS (SELECT 1 FROM public.household_dependents hd
                      WHERE hd.guardian_user_id = auth.uid()
                        AND lower(trim(hd.full_name)) = lower(trim(o.recipient_name))))
  )
);
DROP POLICY IF EXISTS "Recipients can view status logs" ON public.delivery_status_logs;
DROP POLICY IF EXISTS "Recipients can view status logs for their deliveries" ON public.delivery_status_logs;
CREATE POLICY "Recipients can view status logs" ON public.delivery_status_logs
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.delivery_orders o
    WHERE o.id = delivery_status_logs.order_id
      AND (public.mail_is_mine(o.recipient_address_uac, o.recipient_unit, o.created_at::date)
           OR EXISTS (SELECT 1 FROM public.household_dependents hd
                      WHERE hd.guardian_user_id = auth.uid()
                        AND lower(trim(hd.full_name)) = lower(trim(o.recipient_name))))
  )
);

-- A neighbour's "hold my mail" no longer applies to other apartments
CREATE OR REPLACE FUNCTION public.order_hold_office(p_order_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.preferred_post_office_id
  FROM public.delivery_orders o
  JOIN public.delivery_preferences p ON p.address_uac = o.recipient_address_uac
  WHERE o.id = p_order_id
    AND public.is_postal_staff()
    AND p.hold_at_post_office
    AND p.preferred_post_office_id IS NOT NULL
    AND (o.recipient_unit IS NULL
         OR public.mail_is_for_household(p.user_id, o.recipient_address_uac, o.recipient_unit, o.created_at::date))
  ORDER BY p.updated_at DESC
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.order_hold_office(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.order_hold_office(uuid) TO authenticated;

-- Nor does their language, or their "no text messages". The function is changed
-- in place, so the rest of it stays exactly as this database has it.
DO $$
DECLARE
  def text;
  patched text;
  only_household constant text :=
    ' AND (o.recipient_unit IS NULL OR public.mail_is_for_household(user_id, o.recipient_address_uac, o.recipient_unit, o.created_at::date))';
BEGIN
  IF to_regprocedure('public.queue_order_sms(uuid, text)') IS NULL THEN
    RAISE NOTICE 'queue_order_sms not found, skipped';
    RETURN;
  END IF;
  def := pg_get_functiondef('public.queue_order_sms(uuid, text)'::regprocedure);
  IF def ~ 'mail_is_for_household' THEN
    RETURN; -- already changed
  END IF;
  patched := replace(def,
    'WHERE address_uac = o.recipient_address_uac ORDER BY',
    'WHERE address_uac = o.recipient_address_uac' || only_household || ' ORDER BY');
  patched := replace(patched,
    'WHERE address_uac = o.recipient_address_uac AND notification_sms = false',
    'WHERE address_uac = o.recipient_address_uac AND notification_sms = false' || only_household);
  patched := replace(patched,
    'WHERE ca.uac = o.recipient_address_uac AND p.auth_user_id IS NOT NULL',
    'WHERE ca.uac = o.recipient_address_uac AND p.auth_user_id IS NOT NULL AND (o.recipient_unit IS NULL OR (ca.unit_uac = o.recipient_unit AND ca.status = ''CONFIRMED''))');
  IF (length(patched) - length(replace(patched, 'o.recipient_unit IS NULL', ''))) / length('o.recipient_unit IS NULL') <> 3 THEN
    RAISE EXCEPTION 'queue_order_sms is not the version expected; nothing was changed';
  END IF;
  EXECUTE patched;
END $$;

-- 6. The duplicate check ------------------------------------------------------

-- Same place: within 20 metres. Same street and town: only within 50 metres,
-- as a street name alone would flag every house on it. The matches (which
-- include private homes) are only for registry staff and the backend; anyone
-- else gets the counts.
CREATE OR REPLACE FUNCTION public.check_address_duplicates(
  p_latitude numeric,
  p_longitude numeric,
  p_street text,
  p_city text,
  p_region text,
  p_country text,
  p_exclude_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_staff boolean := auth.uid() IS NULL
    OR public.can_approve_address_requests(auth.uid())
    OR public.has_role(auth.uid(), 'field_agent'::app_role)
    OR public.has_role(auth.uid(), 'ndaa_admin'::app_role);
  v_near jsonb;
  v_same jsonb;
  n_near integer;
  n_same integer;
BEGIN
  WITH around AS (
    SELECT a.*, sqrt(
        power((a.longitude - p_longitude) * 111320 * cos(radians(p_latitude)), 2)
        + power((a.latitude - p_latitude) * 110574, 2)
      ) AS metres
    FROM public.addresses a
    WHERE a.latitude BETWEEN p_latitude - 0.001 AND p_latitude + 0.001
      AND a.longitude BETWEEN p_longitude - 0.001 AND p_longitude + 0.001
      AND (p_exclude_id IS NULL OR a.id <> p_exclude_id)
  ), found AS (
    SELECT metres,
      metres <= 20 AS near,
      coalesce(metres <= 50 AND nullif(lower(trim(street)), '') = lower(trim(p_street))
        AND lower(trim(city)) = lower(trim(p_city)) AND lower(trim(region)) = lower(trim(p_region))
        AND lower(trim(country)) = lower(trim(p_country)), false) AS same,
      jsonb_build_object(
        'id', id, 'uac', uac, 'building', building, 'street', street,
        'neighbourhood', neighbourhood, 'landmark', landmark, 'city', city, 'region', region,
        'latitude', latitude, 'longitude', longitude, 'verified', verified, 'public', public,
        'distance_meters', round(metres::numeric, 1)
      ) AS match
    FROM around
  )
  SELECT count(*) FILTER (WHERE near), count(*) FILTER (WHERE same),
         coalesce(jsonb_agg(match ORDER BY metres) FILTER (WHERE near), '[]'),
         coalesce(jsonb_agg(match ORDER BY metres) FILTER (WHERE same), '[]')
    INTO n_near, n_same, v_near, v_same
  FROM found;

  RETURN jsonb_build_object(
    'has_duplicates', n_near > 0 OR n_same > 0,
    'coordinate_duplicates', jsonb_build_object('count', n_near, 'matches', CASE WHEN v_staff THEN v_near ELSE '[]' END),
    'address_duplicates', jsonb_build_object('count', n_same, 'matches', CASE WHEN v_staff THEN v_same ELSE '[]' END),
    'summary', jsonb_build_object('total_duplicates', n_near + n_same, 'coordinate_matches', n_near, 'address_matches', n_same)
  );
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.check_address_duplicates(numeric, numeric, text, text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_address_duplicates(numeric, numeric, text, text, text, text, uuid) TO authenticated, service_role;
