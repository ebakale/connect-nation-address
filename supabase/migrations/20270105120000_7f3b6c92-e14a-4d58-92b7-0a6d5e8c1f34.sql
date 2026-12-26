-- What a reviewer needs to approve a home in a building: who is waiting, a
-- field visit, and a document from the resident.
--
-- Run after 20270104120000. Safe to run twice.

-- 1. Field visits to a home ---------------------------------------------------
-- For a new home (citizen_address_id empty) or for one household that waits in
-- a home already approved. Asking again replaces the previous visit.
CREATE TABLE IF NOT EXISTS public.home_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.address_units(id) ON DELETE CASCADE,
  citizen_address_id uuid REFERENCES public.citizen_address(id) ON DELETE CASCADE,
  question text NOT NULL,
  requested_by uuid,
  requested_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'done')),
  visited_by uuid,
  visited_at timestamptz,
  result text CHECK (result IN ('matches', 'differs', 'not_found')),
  report text,
  latitude double precision,
  longitude double precision,
  photo_path text
);
CREATE INDEX IF NOT EXISTS home_visits_unit ON public.home_visits (unit_id);
CREATE INDEX IF NOT EXISTS home_visits_waiting ON public.home_visits (requested_at) WHERE status = 'requested';

ALTER TABLE public.home_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.home_visits FROM anon, authenticated;
GRANT SELECT ON public.home_visits TO authenticated;
GRANT ALL ON public.home_visits TO service_role;
DROP POLICY IF EXISTS "Reviewers see home visits in their area" ON public.home_visits;
CREATE POLICY "Reviewers see home visits in their area" ON public.home_visits
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.address_units u WHERE u.id = home_visits.unit_id AND public.can_review_units_of(u.uac))
);

-- 2. Documents asked of a resident --------------------------------------------
-- Read and written only through the functions below
CREATE TABLE IF NOT EXISTS public.home_documents (
  citizen_address_id uuid PRIMARY KEY REFERENCES public.citizen_address(id) ON DELETE CASCADE,
  message text NOT NULL,
  requested_by uuid,
  requested_at timestamptz NOT NULL DEFAULT now(),
  file_path text,
  sent_at timestamptz
);
ALTER TABLE public.home_documents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.home_documents FROM anon, authenticated;
GRANT ALL ON public.home_documents TO service_role;

-- 3. A private place for the files --------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('home-documents', 'home-documents', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- A reviewer of the area may open a file only while the home it is about waits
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
  )
$$;
REVOKE ALL ON FUNCTION public.can_open_home_file(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_open_home_file(text) TO authenticated;

DROP POLICY IF EXISTS "People add their own home files" ON storage.objects;
CREATE POLICY "People add their own home files" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'home-documents' AND auth.uid()::text = (storage.foldername(name))[1]
);
DROP POLICY IF EXISTS "Home files are read by their owner and the reviewer" ON storage.objects;
CREATE POLICY "Home files are read by their owner and the reviewer" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'home-documents'
  AND (auth.uid()::text = (storage.foldername(name))[1] OR public.can_open_home_file(name))
);
DROP POLICY IF EXISTS "People delete their own home files" ON storage.objects;
CREATE POLICY "People delete their own home files" ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id = 'home-documents' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 4. Who is waiting -----------------------------------------------------------
-- Every household waiting in the reviewer's area, one row each, also for homes
-- not approved yet, with the document asked of them. Replaces
-- homes_waiting_for_staff.
CREATE OR REPLACE FUNCTION public.home_applicants_for_staff()
RETURNS TABLE (
  id uuid, unit_id uuid, unit_status text, uac text, unit text, created_at timestamptz,
  person_name text, dependent_name text, living_there integer, others_waiting integer,
  building text, street text, neighbourhood text, landmark text, city text, region text,
  latitude double precision, longitude double precision,
  document_message text, document_requested_at timestamptz, document_path text, document_sent_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH waiting AS (
    SELECT DISTINCT ON (ca.uac, ca.unit_uac, h.household)
           ca.id, ca.uac, ca.unit_uac, ca.created_at, ca.dependent_id, h.household, u.id AS unit_id, u.status AS unit_status
    FROM public.citizen_address ca
    JOIN public.address_units u ON u.uac = ca.uac AND u.unit = ca.unit_uac AND u.status IN ('pending', 'approved')
    CROSS JOIN LATERAL (SELECT public.home_household(ca.person_id, ca.dependent_id) AS household) h
    WHERE ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL
      AND public.can_review_units_of(ca.uac)
    ORDER BY ca.uac, ca.unit_uac, h.household, ca.person_id NULLS LAST, ca.created_at
  )
  SELECT w.id, w.unit_id, w.unit_status, w.uac, w.unit_uac, w.created_at,
         (SELECT nullif(btrim(pr.full_name), '') FROM public.person p
            JOIN public.profiles pr ON pr.user_id = p.auth_user_id WHERE p.id = w.household LIMIT 1),
         (SELECT hd.full_name FROM public.household_dependents hd WHERE hd.id = w.dependent_id),
         o.living, o.waiting,
         a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region,
         a.latitude::double precision, a.longitude::double precision,
         d.message, d.requested_at, d.file_path, d.sent_at
  FROM waiting w
  JOIN public.addresses a ON a.uac = w.uac
  LEFT JOIN public.home_documents d ON d.citizen_address_id = w.id
  CROSS JOIN LATERAL (
    SELECT (count(DISTINCT x.household) FILTER (WHERE x.status = 'CONFIRMED'))::integer AS living,
           (count(DISTINCT x.household) FILTER (WHERE x.status = 'SELF_DECLARED'))::integer AS waiting
    FROM (SELECT ca.status, public.home_household(ca.person_id, ca.dependent_id) AS household
            FROM public.citizen_address ca
           WHERE ca.uac = w.uac AND ca.unit_uac = w.unit_uac AND ca.effective_to IS NULL) x
    WHERE x.household IS DISTINCT FROM w.household
  ) o
  ORDER BY w.created_at
  LIMIT 1000
$$;
REVOKE ALL ON FUNCTION public.home_applicants_for_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.home_applicants_for_staff() TO authenticated;
DROP FUNCTION IF EXISTS public.homes_waiting_for_staff();

-- 5. Asking for a visit, and recording it ---------------------------------------
CREATE OR REPLACE FUNCTION public.request_home_visit(p_unit_id uuid, p_address_id uuid, p_question text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  u public.address_units%ROWTYPE;
BEGIN
  SELECT * INTO u FROM public.address_units WHERE id = p_unit_id FOR UPDATE;
  IF u.id IS NULL OR NOT public.can_review_units_of(u.uac) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may ask for a field visit' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(p_question), '') IS NULL THEN
    RAISE EXCEPTION 'Say what the field agent should check' USING ERRCODE = '22023';
  END IF;
  IF (p_address_id IS NULL AND u.status <> 'pending')
     OR (p_address_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.citizen_address ca
       WHERE ca.id = p_address_id AND ca.uac = u.uac AND ca.unit_uac = u.unit
         AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL)) THEN
    RAISE EXCEPTION 'This home was already decided' USING ERRCODE = '55000';
  END IF;

  DELETE FROM public.home_visits WHERE unit_id = u.id AND citizen_address_id IS NOT DISTINCT FROM p_address_id;
  INSERT INTO public.home_visits (unit_id, citizen_address_id, question, requested_by)
  VALUES (u.id, p_address_id, left(btrim(p_question), 1000), auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.request_home_visit(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_home_visit(uuid, uuid, text) TO authenticated;

-- The visits waiting in the agent's area, with who says they live there; for the
-- team overview, those of the reviewer's area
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
             AND (v.citizen_address_id IS NULL OR ca.id = v.citizen_address_id)),
         a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region,
         a.latitude::double precision, a.longitude::double precision
  FROM public.home_visits v
  JOIN public.address_units u ON u.id = v.unit_id
  JOIN public.addresses a ON a.uac = u.uac
  LEFT JOIN public.citizen_address c ON c.id = v.citizen_address_id
  WHERE v.status = 'requested'
    AND CASE WHEN p_team THEN public.can_review_units_of(u.uac) ELSE public.field_agent_covers_area(a.region, a.city) END
    -- Not once the home was decided
    AND CASE WHEN v.citizen_address_id IS NULL THEN u.status = 'pending' AND v.requested_at >= u.created_at
             ELSE c.status = 'SELF_DECLARED' AND c.effective_to IS NULL END
  ORDER BY v.requested_at
  LIMIT 500
$$;
REVOKE ALL ON FUNCTION public.home_visits_for_agent(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.home_visits_for_agent(boolean) TO authenticated;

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
  v record;
BEGIN
  SELECT hv.status, a.region, a.city INTO v
    FROM public.home_visits hv
    JOIN public.address_units u ON u.id = hv.unit_id
    JOIN public.addresses a ON a.uac = u.uac
   WHERE hv.id = p_visit_id FOR UPDATE OF hv;
  IF NOT FOUND OR NOT public.field_agent_covers_area(v.region, v.city) THEN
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
REVOKE ALL ON FUNCTION public.record_home_visit(uuid, text, text, double precision, double precision, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_home_visit(uuid, text, text, double precision, double precision, text) TO authenticated;

-- 6. Asking for a document, and sending it --------------------------------------
CREATE OR REPLACE FUNCTION public.request_home_document(p_address_id uuid, p_message text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  c record;
BEGIN
  SELECT uac, unit_uac, status, effective_to INTO c FROM public.citizen_address WHERE id = p_address_id;
  IF NOT FOUND OR NOT public.can_review_units_of(c.uac) THEN
    RAISE EXCEPTION 'Only a verifier or registrar of this area may ask for a document' USING ERRCODE = '42501';
  END IF;
  IF c.unit_uac IS NULL OR c.status <> 'SELF_DECLARED' OR c.effective_to IS NOT NULL THEN
    RAISE EXCEPTION 'This home was already decided' USING ERRCODE = '55000';
  END IF;
  IF nullif(btrim(p_message), '') IS NULL THEN
    RAISE EXCEPTION 'Say which document is needed' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.home_documents AS d (citizen_address_id, message, requested_by)
  VALUES (p_address_id, left(btrim(p_message), 1000), auth.uid())
  ON CONFLICT (citizen_address_id) DO UPDATE
    SET message = excluded.message, requested_by = excluded.requested_by, requested_at = now(),
        file_path = NULL, sent_at = NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.request_home_document(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_home_document(uuid, text) TO authenticated;

-- Is this home mine, or of someone in my care?
CREATE OR REPLACE FUNCTION public.home_is_mine(p_address_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.citizen_address ca
    JOIN public.person p ON p.id = public.home_household(ca.person_id, ca.dependent_id)
    WHERE ca.id = p_address_id AND p.auth_user_id = auth.uid()
  )
$$;
REVOKE ALL ON FUNCTION public.home_is_mine(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.my_home_documents()
RETURNS TABLE (id uuid, uac text, unit text, message text, requested_at timestamptz, sent_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ca.id, ca.uac, ca.unit_uac, d.message, d.requested_at, d.sent_at
  FROM public.home_documents d
  JOIN public.citizen_address ca ON ca.id = d.citizen_address_id
  WHERE public.home_is_mine(ca.id) AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL
  ORDER BY d.requested_at
$$;
REVOKE ALL ON FUNCTION public.my_home_documents() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_home_documents() TO authenticated;

CREATE OR REPLACE FUNCTION public.send_home_document(p_address_id uuid, p_path text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.home_is_mine(p_address_id) THEN
    RAISE EXCEPTION 'Not your home' USING ERRCODE = '42501';
  END IF;
  IF p_path IS NULL OR split_part(p_path, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Not your file' USING ERRCODE = '42501';
  END IF;
  UPDATE public.home_documents d SET file_path = p_path, sent_at = now()
    FROM public.citizen_address ca
   WHERE d.citizen_address_id = p_address_id AND ca.id = d.citizen_address_id
     AND ca.status = 'SELF_DECLARED' AND ca.effective_to IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No document is asked for this home' USING ERRCODE = '55000';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.send_home_document(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_home_document(uuid, text) TO authenticated;
