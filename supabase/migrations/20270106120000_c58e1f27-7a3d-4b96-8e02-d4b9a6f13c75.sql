-- Address requests and organisations.
--
--  * Ownership documents become private. They were in the public photo bucket.
--    The move-ownership-documents function moves the ones already there.
--  * A business or institution can ask to be registered in a building that
--    already has a code, with its floor and door.
--  * A home is declared with its floor and door when the building has several.
--
-- Run after 20270105120000. Safe to run twice.

-- 1. What a request carries ---------------------------------------------------
ALTER TABLE public.address_requests
  ADD COLUMN IF NOT EXISTS proof_path text,
  ADD COLUMN IF NOT EXISTS requested_building_uac text,
  ADD COLUMN IF NOT EXISTS requested_unit text;
COMMENT ON COLUMN public.address_requests.proof_path IS 'Ownership document or authorisation, in the private ownership-documents bucket';
COMMENT ON COLUMN public.address_requests.requested_building_uac IS 'The registered building an organisation says it is in';
COMMENT ON COLUMN public.address_requests.requested_unit IS 'Floor and door the organisation gave, e.g. 3-B';
ALTER TABLE public.address_requests DROP CONSTRAINT IF EXISTS address_requests_own_proof;
ALTER TABLE public.address_requests ADD CONSTRAINT address_requests_own_proof
  CHECK (proof_path IS NULL OR split_part(proof_path, '/', 1) = requester_id::text);
ALTER TABLE public.address_requests DROP CONSTRAINT IF EXISTS address_requests_requested_unit_check;
ALTER TABLE public.address_requests ADD CONSTRAINT address_requests_requested_unit_check
  CHECK (requested_unit IS NULL OR requested_unit IS NOT DISTINCT FROM public.normalize_unit_code(requested_unit));

-- 2. Private ownership documents ------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('ownership-documents', 'ownership-documents', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- A reviewer of the area opens the document while the request is undecided;
-- administrators also afterwards
CREATE OR REPLACE FUNCTION public.can_open_ownership_document(p_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.address_requests r
    WHERE r.proof_path = p_name
      AND (public.has_role(auth.uid(), 'admin'::app_role)
           OR (r.status NOT IN ('approved', 'rejected')
               AND public.can_approve_address_requests(auth.uid())
               AND public.reviewer_covers_area(r.region, r.city)))
  )
$$;
REVOKE ALL ON FUNCTION public.can_open_ownership_document(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_open_ownership_document(text) TO authenticated;

DROP POLICY IF EXISTS "People add their own ownership documents" ON storage.objects;
CREATE POLICY "People add their own ownership documents" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'ownership-documents' AND auth.uid()::text = (storage.foldername(name))[1]
);
DROP POLICY IF EXISTS "Ownership documents are read by their owner and the reviewer" ON storage.objects;
CREATE POLICY "Ownership documents are read by their owner and the reviewer" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'ownership-documents'
  AND (auth.uid()::text = (storage.foldername(name))[1] OR public.can_open_ownership_document(name))
);

-- No more documents in the public photo bucket
DROP POLICY IF EXISTS "Users can upload address photos" ON storage.objects;
CREATE POLICY "Users can upload address photos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'address-photos' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 3. Approving ------------------------------------------------------------------
-- As before, and now also for an organisation that takes a whole building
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
  IF v_unit IS NULL AND nullif(btrim(p_unit), '') IS NOT NULL THEN
    RAISE EXCEPTION 'Not a floor and door' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_request FROM public.address_requests WHERE id = p_request_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or not pending' USING ERRCODE = 'P0002';
  END IF;
  -- Only an organisation that asked for this building may take all of it
  IF v_unit IS NULL AND (v_request.address_type <> 'business' OR v_request.requested_building_uac IS DISTINCT FROM v_uac) THEN
    RAISE EXCEPTION 'Not a floor and door' USING ERRCODE = '22023';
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

  IF v_unit IS NOT NULL THEN
    PERFORM public.add_address_unit(v_uac, v_unit);
  END IF;
  UPDATE public.address_requests
     SET status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(),
         approved_address_id = v_building, approved_building_uac = v_uac, approved_unit = v_unit
   WHERE id = p_request_id;
  RETURN jsonb_build_object('success', true, 'uac', v_uac, 'unit', v_unit);
END;
$$;
REVOKE ALL ON FUNCTION public.approve_request_as_unit(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_request_as_unit(uuid, text, text) TO authenticated;

-- An organisation in a place with no code yet: the place gets its code and, when
-- the organisation gave a floor and door, that unit is added to it
CREATE OR REPLACE FUNCTION public.approve_organization_request(p_request_id uuid, p_ignore_duplicates boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_result jsonb;
  v_request public.address_requests%ROWTYPE;
BEGIN
  SELECT * INTO v_request FROM public.address_requests WHERE id = p_request_id;
  IF NOT FOUND OR NOT public.can_approve_address_requests(auth.uid())
     OR NOT (public.has_role(auth.uid(), 'admin'::app_role) OR public.reviewer_covers_area(v_request.region, v_request.city)) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may decide this request' USING ERRCODE = '42501';
  END IF;
  IF v_request.requested_building_uac IS NOT NULL THEN
    RAISE EXCEPTION 'This organisation is in a registered building: approve it there' USING ERRCODE = '22023';
  END IF;

  v_result := public.approve_business_address_request(p_request_id => p_request_id, p_ignore_duplicates => p_ignore_duplicates);
  IF coalesce((v_result->>'success')::boolean, false) AND v_request.requested_unit IS NOT NULL THEN
    PERFORM public.add_address_unit(v_result->>'uac', v_request.requested_unit);
    UPDATE public.organization_addresses SET address_unit = v_request.requested_unit
     WHERE address_id = (v_result->>'address_id')::uuid;
    UPDATE public.address_requests
       SET approved_building_uac = v_result->>'uac', approved_unit = v_request.requested_unit
     WHERE id = p_request_id;
  END IF;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.approve_organization_request(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_organization_request(uuid, boolean) TO authenticated;

-- People live in a building of homes and shops, so it is not published on
-- approval, like a residential one
DO $$
DECLARE
  def text;
  patched text;
BEGIN
  FOR def IN
    SELECT pg_get_functiondef(p.oid)
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('approve_address_request', 'approve_address_request_with_duplicate_check')
  LOOP
    patched := replace(def, 'request_record.address_type = ''residential'' THEN false', 'request_record.address_type IN (''residential'', ''mixed'') THEN false');
    IF patched <> def THEN
      EXECUTE patched;
    ELSIF def !~ 'IN \(''residential'', ''mixed''\)' THEN
      RAISE NOTICE 'An approval function publishes addresses in another way; left as it is';
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.resubmit_address_request(
  p_original_request_id uuid,
  p_user_id uuid,
  p_latitude numeric,
  p_longitude numeric,
  p_street text,
  p_city text,
  p_region text,
  p_country text,
  p_building text DEFAULT NULL,
  p_address_type text DEFAULT 'residential',
  p_description text DEFAULT NULL,
  p_photo_url text DEFAULT NULL,
  p_justification text DEFAULT 'Resubmission after rejection feedback',
  p_neighbourhood text DEFAULT NULL,
  p_landmark text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  original public.address_requests%ROWTYPE;
  new_request_id uuid;
BEGIN
  SELECT * INTO original FROM public.address_requests WHERE id = p_original_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;
  IF p_user_id IS DISTINCT FROM original.requester_id THEN
    RAISE EXCEPTION 'A resubmission belongs to the original requester';
  END IF;
  IF auth.uid() IS DISTINCT FROM original.requester_id
     AND NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'ndaa_admin')
              OR public.has_role(auth.uid(), 'registrar') OR public.has_role(auth.uid(), 'verifier')) THEN
    RAISE EXCEPTION 'Not allowed to resubmit this request';
  END IF;

  INSERT INTO public.address_requests (
    requester_id, latitude, longitude, street, neighbourhood, landmark, city, region, country,
    building, address_type, description, photo_url, justification, status,
    resubmission_of, resubmission_count,
    -- What the organisation said about itself, its place in the building and
    -- its document go with it
    verification_analysis, requested_building_uac, requested_unit, proof_path, claimant_type
  ) VALUES (
    original.requester_id, p_latitude, p_longitude,
    nullif(btrim(p_street), ''), nullif(btrim(p_neighbourhood), ''), nullif(btrim(p_landmark), ''),
    p_city, p_region, p_country,
    p_building, CASE WHEN original.address_type = 'business' THEN 'business' ELSE p_address_type END, p_description, p_photo_url, p_justification, 'pending',
    p_original_request_id, COALESCE(original.resubmission_count, 0) + 1,
    CASE WHEN original.address_type = 'business'
         THEN jsonb_build_object('organization', coalesce(original.verification_analysis->'organization', '{}'::jsonb)) END,
    original.requested_building_uac, original.requested_unit, original.proof_path, original.claimant_type
  ) RETURNING id INTO new_request_id;

  RETURN new_request_id;
END;
$$;

-- 4. Homes in buildings with several --------------------------------------------
-- Whether this building has homes or premises registered, so a floor and door
-- are needed. Says yes or no for an exact code, never which.
CREATE OR REPLACE FUNCTION public.building_needs_unit(p_uac text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.address_units u WHERE u.uac = public.resolve_address_code(p_uac) AND u.status = 'approved')
$$;
REVOKE ALL ON FUNCTION public.building_needs_unit(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.building_needs_unit(text) TO authenticated, service_role;

-- New declarations only: homes declared before keep working
CREATE OR REPLACE FUNCTION public.require_unit_in_building()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.unit_uac IS NOT NULL OR auth.uid() IS NULL
     OR (TG_OP = 'UPDATE' AND NEW.uac = OLD.uac AND OLD.unit_uac IS NULL)
     OR NOT public.building_needs_unit(NEW.uac) THEN
    RETURN NEW;
  END IF;
  -- People in someone's care live where their guardian does
  IF NEW.dependent_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.citizen_address g
    WHERE g.person_id = NEW.guardian_person_id AND g.address_kind = 'PRIMARY' AND g.effective_to IS NULL
      AND g.uac = NEW.uac AND g.unit_uac IS NULL) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'This building has several homes: give the floor and door' USING ERRCODE = '22023';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.require_unit_in_building() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS require_unit_in_building ON public.citizen_address;
CREATE TRIGGER require_unit_in_building
  BEFORE INSERT OR UPDATE OF uac, unit_uac ON public.citizen_address
  FOR EACH ROW EXECUTE FUNCTION public.require_unit_in_building();
