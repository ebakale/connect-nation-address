-- A short address code people can say aloud.
--
-- The full address code (UAC), e.g. GQ-BN-MAL-001A00-XY, stays the official
-- one. Every address also gets a short code, e.g. MAL-4821-7: the town's three
-- letters (as in the full code), four random digits and a check digit (Damm
-- algorithm) that catches any single wrong digit and any two swapped
-- neighbouring digits. It is said "Malabo, 48 21, 7". When a town has used two
-- thirds of the four-digit codes, new codes there get five digits.
--
-- A short code always points to the same address and is never reused, even
-- if the address is deleted. Typed into an address search (with or without
-- dashes or spaces, or with the town's name instead of its letters, e.g.
-- "Malabo 48217") it finds the address exactly like its full code does.

-- The register of short codes ------------------------------------------------

CREATE TABLE IF NOT EXISTS public.address_short_codes (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z]{3}-[0-9]{4,5}-[0-9]$'),
  uac text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Only the functions below read and write it
ALTER TABLE public.address_short_codes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.addresses ADD COLUMN IF NOT EXISTS short_code text;
CREATE UNIQUE INDEX IF NOT EXISTS addresses_short_code_key ON public.addresses (short_code);
COMMENT ON COLUMN public.addresses.short_code IS 'Short code to say aloud, e.g. MAL-4821-7; an alias of uac that never changes';

-- Check digit (Damm): appending it makes the interim value 0
CREATE OR REPLACE FUNCTION public.damm_check_digit(p_digits text)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
STRICT
AS $$
DECLARE
  t constant integer[] := ARRAY[
    0,3,1,7,5,9,8,6,4,2,
    7,0,9,2,1,5,4,8,6,3,
    4,2,0,6,8,7,1,3,5,9,
    1,7,5,0,9,8,3,4,2,6,
    6,1,2,3,0,4,5,9,7,8,
    3,6,7,4,2,0,9,5,8,1,
    5,8,6,9,7,2,0,1,3,4,
    8,9,4,5,3,6,2,0,1,7,
    9,4,3,8,6,1,7,2,0,5,
    2,5,8,1,4,3,6,7,9,0];
  interim integer := 0;
  i integer;
BEGIN
  IF p_digits !~ '^[0-9]+$' THEN
    RETURN NULL;
  END IF;
  FOR i IN 1..length(p_digits) LOOP
    interim := t[interim * 10 + substr(p_digits, i, 1)::integer + 1];
  END LOOP;
  RETURN interim;
END;
$$;

-- Letters and accents as people type them: "Kié-Ntem" -> "KIENTEM"
CREATE OR REPLACE FUNCTION public.address_code_letters(p text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT regexp_replace(translate(upper(coalesce(p, '')), 'ÁÀÂÄÉÈÊËÍÌÎÏÓÒÔÖÚÙÛÜÑÇ', 'AAAAEEEEIIIIOOOOUUUUNC'), '[^A-Z]', '', 'g')
$$;

-- The town letters for an address: those of its full code, else of its town name
CREATE OR REPLACE FUNCTION public.address_town_letters(p_uac text, p_city text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN split_part(upper(coalesce(p_uac, '')), '-', 3) ~ '^[A-Z]{3}$' THEN split_part(upper(p_uac), '-', 3)
    WHEN length(public.address_code_letters(p_city)) >= 3 THEN left(public.address_code_letters(p_city), 3)
    ELSE 'GQX'
  END
$$;

-- A new, unused short code for an address
CREATE OR REPLACE FUNCTION public.new_address_short_code(p_uac text, p_city text)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  town text := public.address_town_letters(p_uac, p_city);
  used integer;
  width integer;
  n text;
  v_code text;
  tries integer := 0;
BEGIN
  SELECT count(*) INTO used FROM public.address_short_codes s WHERE s.code LIKE town || '-%';
  width := CASE WHEN used < 6000 THEN 4 ELSE 5 END;
  LOOP
    tries := tries + 1;
    -- No leading zero, so the number reads the same however it is said
    n := (floor(random() * 9 * power(10, width - 1)) + power(10, width - 1))::bigint::text;
    v_code := town || '-' || n || '-' || public.damm_check_digit(n);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.address_short_codes s WHERE s.code = v_code);
    IF tries >= 200 THEN
      -- Nearly full at this width: go one digit wider
      width := width + 1;
      IF width > 5 THEN
        RAISE EXCEPTION 'No short code left for town %', town;
      END IF;
      tries := 0;
    END IF;
  END LOOP;
  RETURN v_code;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.new_address_short_code(text, text) FROM PUBLIC, anon, authenticated;

-- Every address gets its short code with its full code; it follows the full
-- code if that is ever corrected, and is never given to another address
CREATE OR REPLACE FUNCTION public.addresses_short_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  existing text;
BEGIN
  IF NEW.uac IS NULL OR NEW.uac = '' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.short_code IS NOT NULL THEN
    NEW.short_code := OLD.short_code;   -- a short code never changes
    IF NEW.uac IS DISTINCT FROM OLD.uac THEN
      UPDATE public.address_short_codes SET uac = NEW.uac WHERE code = OLD.short_code;
    END IF;
    RETURN NEW;
  END IF;
  SELECT code INTO existing FROM public.address_short_codes WHERE uac = NEW.uac;
  IF existing IS NULL THEN
    existing := public.new_address_short_code(NEW.uac, NEW.city);
    INSERT INTO public.address_short_codes (code, uac) VALUES (existing, NEW.uac);
  END IF;
  NEW.short_code := existing;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS addresses_short_code ON public.addresses;
CREATE TRIGGER addresses_short_code
  BEFORE INSERT OR UPDATE OF uac, short_code ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.addresses_short_code();

-- Existing addresses get theirs now
DO $$
DECLARE
  r record;
  c text;
BEGIN
  FOR r IN SELECT id, uac, city FROM public.addresses WHERE short_code IS NULL AND coalesce(uac, '') <> '' ORDER BY created_at LOOP
    SELECT code INTO c FROM public.address_short_codes WHERE uac = r.uac;
    IF c IS NULL THEN
      c := public.new_address_short_code(r.uac, r.city);
      INSERT INTO public.address_short_codes (code, uac) VALUES (c, r.uac);
    END IF;
    UPDATE public.addresses SET short_code = c WHERE id = r.id;
  END LOOP;
END $$;

-- Reading a code ---------------------------------------------------------------

-- A short code as typed or heard, written the standard way (MAL-4821-7);
-- null if it is not one or its check digit is wrong
CREATE OR REPLACE FUNCTION public.normalize_address_short_code(p_text text)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  compact text := translate(upper(coalesce(p_text, '')), 'ÁÀÂÄÉÈÊËÍÌÎÏÓÒÔÖÚÙÛÜÑÇ', 'AAAAEEEEIIIIOOOOUUUUNC');
  m text[];
  town text;
  digits text;
BEGIN
  compact := regexp_replace(compact, '[^A-Z0-9]', '', 'g');
  m := regexp_match(compact, '^([A-Z]{3,})([0-9]{5,6})$');
  IF m IS NULL THEN
    RETURN NULL;
  END IF;
  digits := m[2];
  IF public.damm_check_digit(digits) <> 0 THEN
    RETURN NULL;
  END IF;
  town := m[1];
  IF length(town) > 3 THEN
    -- A town's name: use the letters its addresses carry
    SELECT public.address_town_letters(a.uac, a.city) INTO town
    FROM public.addresses a
    WHERE public.address_code_letters(a.city) = m[1]
    GROUP BY 1 ORDER BY count(*) DESC LIMIT 1;
    IF town IS NULL THEN
      RETURN NULL;
    END IF;
  END IF;
  RETURN town || '-' || left(digits, length(digits) - 1) || '-' || right(digits, 1);
END;
$$;

-- The full code for what someone typed: a full code or a short one
CREATE OR REPLACE FUNCTION public.resolve_address_code(p_text text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce(
    (SELECT s.uac FROM public.address_short_codes s WHERE s.code = public.normalize_address_short_code(p_text)),
    nullif(upper(btrim(coalesce(p_text, ''))), '')
  )
$$;

GRANT EXECUTE ON FUNCTION public.damm_check_digit(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_address_short_code(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_address_code(text) TO anon, authenticated;

-- The short codes of addresses whose full codes you have (people's addresses
-- and other records keep only the full code). The full code already gives
-- the exact place, so its short code reveals nothing more.
CREATE OR REPLACE FUNCTION public.address_short_codes_for(p_uacs text[])
RETURNS TABLE(uac text, short_code text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT s.uac, s.code
  FROM public.address_short_codes s
  WHERE s.uac = ANY (SELECT upper(btrim(u)) FROM unnest(coalesce(p_uacs, '{}'::text[])) AS u LIMIT 500)
$$;
GRANT EXECUTE ON FUNCTION public.address_short_codes_for(text[]) TO anon, authenticated;

-- Address search: a short code finds its address like the full code does -------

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
  landmark text,
  short_code text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH q AS (SELECT public.resolve_address_code(search_query) AS code)
  SELECT
    a.uac,
    a.country,
    a.region,
    a.city,
    a.street,
    a.building,
    -- Exact code (full or short) => exact coordinates; public => exact; private partial => approximate
    CASE
      WHEN UPPER(a.uac) = q.code THEN a.latitude
      WHEN a.public = true THEN a.latitude
      ELSE ROUND(a.latitude::numeric, 3)::decimal(10,8)
    END as latitude,
    CASE
      WHEN UPPER(a.uac) = q.code THEN a.longitude
      WHEN a.public = true THEN a.longitude
      ELSE ROUND(a.longitude::numeric, 3)::decimal(11,8)
    END as longitude,
    a.address_type,
    CASE
      WHEN a.public = true OR UPPER(a.uac) = q.code THEN a.description
      ELSE NULL
    END as description,
    a.verified,
    a.public,
    a.created_at,
    a.completeness_score,
    CASE
      WHEN a.public = true OR UPPER(a.uac) = q.code THEN a.neighbourhood
      ELSE NULL
    END as neighbourhood,
    CASE
      WHEN a.public = true OR UPPER(a.uac) = q.code THEN a.landmark
      ELSE NULL
    END as landmark,
    a.short_code
  FROM addresses a, q
  WHERE
    a.verified = true
    AND (
      -- Exact code: return both public and private
      (UPPER(a.uac) = q.code) OR
      -- Otherwise only public addresses matching text fields
      (a.public = true AND (
        a.street ILIKE '%' || search_query || '%' OR
        a.city ILIKE '%' || search_query || '%' OR
        a.building ILIKE '%' || search_query || '%' OR
        a.neighbourhood ILIKE '%' || search_query || '%' OR
        a.landmark ILIKE '%' || search_query || '%'
      ))
    )
  ORDER BY (UPPER(a.uac) = q.code) DESC, a.created_at DESC;
$function$;

GRANT EXECUTE ON FUNCTION public.search_addresses_safely(text) TO anon, authenticated;
