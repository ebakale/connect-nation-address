-- Addresses without a street name.
--
-- Most streets outside central Malabo and Bata have no name, but every address
-- and address request had to have one. Now an address gives either a street or
-- a landmark ("Behind the Ela Nguema market, blue gate"), and may also name its
-- neighbourhood (barrio). Existing rows are unchanged.

ALTER TABLE public.addresses
  ADD COLUMN IF NOT EXISTS neighbourhood text,
  ADD COLUMN IF NOT EXISTS landmark text,
  ALTER COLUMN street DROP NOT NULL;

ALTER TABLE public.address_requests
  ADD COLUMN IF NOT EXISTS neighbourhood text,
  ADD COLUMN IF NOT EXISTS landmark text,
  ALTER COLUMN street DROP NOT NULL;

COMMENT ON COLUMN public.addresses.neighbourhood IS 'Neighbourhood (barrio), optional';
COMMENT ON COLUMN public.addresses.landmark IS 'How to find the place when the street has no name: landmarks and directions';
COMMENT ON COLUMN public.address_requests.neighbourhood IS 'Neighbourhood (barrio), optional';
COMMENT ON COLUMN public.address_requests.landmark IS 'How to find the place when the street has no name: landmarks and directions';

-- A street or a landmark. NOT VALID: checked for new and changed rows only, so
-- any old row with an empty street does not block the migration.
ALTER TABLE public.addresses DROP CONSTRAINT IF EXISTS addresses_street_or_landmark;
ALTER TABLE public.addresses ADD CONSTRAINT addresses_street_or_landmark
  CHECK (nullif(btrim(street), '') IS NOT NULL OR nullif(btrim(landmark), '') IS NOT NULL) NOT VALID;
ALTER TABLE public.address_requests DROP CONSTRAINT IF EXISTS address_requests_street_or_landmark;
ALTER TABLE public.address_requests ADD CONSTRAINT address_requests_street_or_landmark
  CHECK (nullif(btrim(street), '') IS NOT NULL OR nullif(btrim(landmark), '') IS NOT NULL) NOT VALID;

-- Approving a request copies its neighbourhood and landmark to the new address.
-- The three approval functions are patched in place: both new columns are added
-- next to "building" in their INSERT INTO addresses.
DO $$
DECLARE
  fn text;
  def text;
  patched text;
BEGIN
  FOREACH fn IN ARRAY ARRAY['approve_address_request', 'approve_address_request_with_duplicate_check', 'approve_nar_address_creation'] LOOP
    SELECT pg_get_functiondef(p.oid) INTO def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = fn;
    IF def IS NULL THEN
      RAISE EXCEPTION '% not found', fn;
    END IF;
    IF def ~ 'request_record\.landmark' THEN
      CONTINUE; -- already patched
    END IF;
    patched := regexp_replace(def,
      '(INSERT INTO (public\.)?addresses\s*\([^)]*?)(\mbuilding,)', '\1\3 neighbourhood, landmark,');
    patched := regexp_replace(patched,
      '(request_record\.building,)', '\1 request_record.neighbourhood, request_record.landmark,');
    IF patched = def
       OR (length(patched) - length(replace(patched, 'request_record.landmark', ''))) / length('request_record.landmark') <> 1
       OR patched !~ 'building, neighbourhood, landmark,' THEN
      RAISE EXCEPTION 'Could not add neighbourhood and landmark to %', fn;
    END IF;
    EXECUTE patched;
  END LOOP;
END $$;

-- Resubmitting a rejected request carries its neighbourhood and landmark. The
-- function also now checks who is calling: it used to file a request in the
-- name of whichever user id it was given. Now the new request always belongs
-- to the original requester, and only they or registry staff can file it.
DROP FUNCTION IF EXISTS public.resubmit_address_request(uuid, uuid, numeric, numeric, text, text, text, text, text, text, text, text, text);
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
    resubmission_of, resubmission_count
  ) VALUES (
    original.requester_id, p_latitude, p_longitude,
    nullif(btrim(p_street), ''), nullif(btrim(p_neighbourhood), ''), nullif(btrim(p_landmark), ''),
    p_city, p_region, p_country,
    p_building, p_address_type, p_description, p_photo_url, p_justification, 'pending',
    p_original_request_id, COALESCE(original.resubmission_count, 0) + 1
  ) RETURNING id INTO new_request_id;

  RETURN new_request_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.resubmit_address_request(uuid, uuid, numeric, numeric, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resubmit_address_request(uuid, uuid, numeric, numeric, text, text, text, text, text, text, text, text, text, text, text) TO authenticated;

-- A landmark counts as fully as a street towards an address's completeness
CREATE OR REPLACE FUNCTION public.update_completeness_score()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.completeness_score := calculate_completeness_score(
    coalesce(nullif(btrim(NEW.street), ''), NEW.landmark),
    NEW.city,
    NEW.region,
    NEW.country,
    NEW.building,
    NEW.description,
    NEW.photo_url,
    NEW.latitude,
    NEW.longitude
  );
  RETURN NEW;
END;
$$;

-- Public search also finds addresses by neighbourhood and landmark, and returns
-- them. Like the description, they are shown only for public addresses or an
-- exact address code.
DROP FUNCTION IF EXISTS public.search_addresses_safely(text);
CREATE FUNCTION public.search_addresses_safely(search_query text)
RETURNS TABLE(
  uac text,
  country text,
  region text,
  city text,
  street text,
  building text,
  latitude numeric,
  longitude numeric,
  address_type text,
  description text,
  verified boolean,
  public boolean,
  created_at timestamp with time zone,
  completeness_score numeric,
  neighbourhood text,
  landmark text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    a.uac,
    a.country,
    a.region,
    a.city,
    a.street,
    a.building,
    -- Exact UAC => exact coordinates; public => exact; private partial => approximate
    CASE 
      WHEN UPPER(a.uac) = UPPER(search_query) THEN a.latitude
      WHEN a.public = true THEN a.latitude
      ELSE ROUND(a.latitude::numeric, 3)::decimal(10,8)
    END as latitude,
    CASE 
      WHEN UPPER(a.uac) = UPPER(search_query) THEN a.longitude
      WHEN a.public = true THEN a.longitude
      ELSE ROUND(a.longitude::numeric, 3)::decimal(11,8)
    END as longitude,
    a.address_type,
    CASE 
      WHEN a.public = true OR UPPER(a.uac) = UPPER(search_query) THEN a.description
      ELSE NULL
    END as description,
    a.verified,
    a.public,
    a.created_at,
    a.completeness_score,
    CASE 
      WHEN a.public = true OR UPPER(a.uac) = UPPER(search_query) THEN a.neighbourhood
      ELSE NULL
    END as neighbourhood,
    CASE 
      WHEN a.public = true OR UPPER(a.uac) = UPPER(search_query) THEN a.landmark
      ELSE NULL
    END as landmark
  FROM addresses a
  WHERE 
    a.verified = true 
    AND (
      -- Exact UAC: return both public and private
      (UPPER(a.uac) = UPPER(search_query)) OR
      -- Otherwise only public addresses matching text fields
      (a.public = true AND (
        a.street ILIKE '%' || search_query || '%' OR
        a.city ILIKE '%' || search_query || '%' OR
        a.building ILIKE '%' || search_query || '%' OR
        a.neighbourhood ILIKE '%' || search_query || '%' OR
        a.landmark ILIKE '%' || search_query || '%'
      ))
    )
  ORDER BY a.created_at DESC;
$function$;

GRANT EXECUTE ON FUNCTION public.search_addresses_safely(text) TO anon, authenticated;

-- People's addresses (CAR) show the neighbourhood and landmark of the address
-- they point at. Same view, two columns added at the end; it keeps reading
-- with the caller's own permissions.
CREATE OR REPLACE VIEW public.citizen_address_with_details
WITH (security_invoker = true) AS
SELECT 
    ca.id,
    ca.person_id,
    ca.address_kind,
    ca.scope,
    ca.uac,
    ca.unit_uac,
    ca.occupant,
    ca.status,
    ca.effective_from,
    ca.effective_to,
    ca.source,
    ca.notes,
    ca.created_at,
    ca.updated_at,
    ca.created_by,
    -- NAR address details
    a.street,
    a.city,
    a.region,
    a.country,
    a.building,
    a.address_type,
    a.description as address_description,
    a.latitude,
    a.longitude,
    a.verified as nar_verified,
    a.public as nar_public,
    a.neighbourhood,
    a.landmark
FROM public.citizen_address ca
LEFT JOIN public.addresses a ON ca.uac = a.uac
WHERE ca.effective_to IS NULL; -- Only current addresses
