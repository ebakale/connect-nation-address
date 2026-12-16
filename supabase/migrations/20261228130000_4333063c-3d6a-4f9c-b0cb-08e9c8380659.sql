-- Field visits: a reviewer asks a field agent to check an address request on
-- site, and the agent records what they found.
--
-- Most requests can be checked at the desk: the position comes from the
-- applicant's phone, the rules check (auto-verify-address) places it in the
-- right part of the country, and the reviewer looks at it on the map. A visit
-- is for the doubtful ones: the description and the position disagree, the
-- place cannot be seen on the map, or two people claim it. Until now nothing
-- sent such work to field agents; they could only capture new addresses.
--
-- A field agent's area is the scope of their field_agent role (region,
-- province or city); without one, or with a national one, the whole country.
-- Agents see a request only once a visit is asked for, in their area, and
-- record the visit through record_field_visit; they cannot change requests
-- otherwise. The visit never decides the request: the reviewer still does.

ALTER TABLE public.address_requests
  ADD COLUMN IF NOT EXISTS field_visit_status text
    CHECK (field_visit_status IN ('requested', 'done')),
  ADD COLUMN IF NOT EXISTS field_visit_requested_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS field_visit_requested_at timestamptz,
  -- What the reviewer wants checked
  ADD COLUMN IF NOT EXISTS field_visit_question text,
  ADD COLUMN IF NOT EXISTS field_visit_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS field_visit_at timestamptz,
  ADD COLUMN IF NOT EXISTS field_visit_result text
    CHECK (field_visit_result IN ('matches', 'differs', 'not_found')),
  ADD COLUMN IF NOT EXISTS field_visit_report text,
  -- Where the agent stood when recording the visit
  ADD COLUMN IF NOT EXISTS field_visit_latitude double precision,
  ADD COLUMN IF NOT EXISTS field_visit_longitude double precision,
  ADD COLUMN IF NOT EXISTS field_visit_photo_url text;

CREATE INDEX IF NOT EXISTS idx_address_requests_field_visit
  ON public.address_requests(field_visit_status) WHERE field_visit_status IS NOT NULL;

-- Whether the signed-in user is a field agent for this area
CREATE OR REPLACE FUNCTION public.field_agent_covers_area(p_region text, p_city text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'field_agent'::app_role
      AND (
        NOT EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id
            AND m.scope_type IN ('region', 'province', 'city', 'geographic', 'national')
        )
        OR EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id
            AND (
              m.scope_type = 'national'
              OR (m.scope_type IN ('region', 'province')
                  AND lower(trim(m.scope_value)) = lower(trim(coalesce(p_region, ''))))
              OR (m.scope_type = 'city'
                  AND lower(trim(m.scope_value)) = lower(trim(coalesce(p_city, ''))))
              OR (m.scope_type = 'geographic'
                  AND lower(trim(m.scope_value)) IN (lower(trim(coalesce(p_region, ''))),
                                                     lower(trim(coalesce(p_city, '')))))
            )
        )
      )
  );
$$;
REVOKE ALL ON FUNCTION public.field_agent_covers_area(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.field_agent_covers_area(text, text) TO authenticated;

-- Field agents see the requests they are asked to visit in their area, and the
-- visits they made
DROP POLICY IF EXISTS "Field agents see visits in their area" ON public.address_requests;
CREATE POLICY "Field agents see visits in their area"
ON public.address_requests
FOR SELECT
USING (
  (field_visit_status = 'requested' AND public.field_agent_covers_area(region, city))
  OR field_visit_by = auth.uid()
);

-- A reviewer of the request's area (or an admin) asks for a visit
CREATE OR REPLACE FUNCTION public.request_field_visit(p_request_id uuid, p_question text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  r public.address_requests%ROWTYPE;
BEGIN
  SELECT * INTO r FROM public.address_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Address request not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT (public.has_role(v_uid, 'admin'::app_role) OR public.reviewer_covers_area(r.region, r.city)) THEN
    RAISE EXCEPTION 'Only a reviewer of this area may ask for a field visit' USING ERRCODE = '42501';
  END IF;
  IF r.status <> 'pending' THEN
    RAISE EXCEPTION 'This request has already been decided' USING ERRCODE = '22023';
  END IF;
  IF coalesce(trim(p_question), '') = '' THEN
    RAISE EXCEPTION 'Say what the field agent should check' USING ERRCODE = '22023';
  END IF;

  -- Asking again starts a new visit; the previous result is replaced
  UPDATE public.address_requests SET
    field_visit_status = 'requested',
    field_visit_requested_by = v_uid,
    field_visit_requested_at = now(),
    field_visit_question = left(trim(p_question), 1000),
    field_visit_by = NULL,
    field_visit_at = NULL,
    field_visit_result = NULL,
    field_visit_report = NULL,
    field_visit_latitude = NULL,
    field_visit_longitude = NULL,
    field_visit_photo_url = NULL
  WHERE id = p_request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.request_field_visit(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_field_visit(uuid, text) TO authenticated;

-- A field agent of the request's area records the visit
CREATE OR REPLACE FUNCTION public.record_field_visit(
  p_request_id uuid,
  p_result text,
  p_report text,
  p_latitude double precision,
  p_longitude double precision,
  p_photo_url text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  r public.address_requests%ROWTYPE;
BEGIN
  SELECT * INTO r FROM public.address_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Address request not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT public.field_agent_covers_area(r.region, r.city) THEN
    RAISE EXCEPTION 'Only a field agent of this area may record this visit' USING ERRCODE = '42501';
  END IF;
  IF r.field_visit_status IS DISTINCT FROM 'requested' THEN
    RAISE EXCEPTION 'No field visit is waiting for this request' USING ERRCODE = '22023';
  END IF;
  IF p_result NOT IN ('matches', 'differs', 'not_found') THEN
    RAISE EXCEPTION 'Unknown visit result' USING ERRCODE = '22023';
  END IF;
  IF p_latitude IS NOT NULL AND (p_latitude NOT BETWEEN -90 AND 90 OR p_longitude NOT BETWEEN -180 AND 180) THEN
    RAISE EXCEPTION 'Position out of range' USING ERRCODE = '22023';
  END IF;
  -- Photos are stored in the address-photos bucket
  IF p_photo_url IS NOT NULL AND p_photo_url !~ '/storage/v1/object/public/address-photos/' THEN
    RAISE EXCEPTION 'The photo must be uploaded to ConEG' USING ERRCODE = '22023';
  END IF;

  UPDATE public.address_requests SET
    field_visit_status = 'done',
    field_visit_by = v_uid,
    field_visit_at = now(),
    field_visit_result = p_result,
    field_visit_report = nullif(left(trim(coalesce(p_report, '')), 2000), ''),
    field_visit_latitude = p_latitude,
    field_visit_longitude = p_longitude,
    field_visit_photo_url = p_photo_url
  WHERE id = p_request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.record_field_visit(uuid, text, text, double precision, double precision, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_field_visit(uuid, text, text, double precision, double precision, text) TO authenticated;
