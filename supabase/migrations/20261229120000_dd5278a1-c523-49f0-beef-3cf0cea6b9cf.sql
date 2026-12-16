-- One spelling for each region and town.
--
-- Review and field-visit areas (migrations 20261228120000 and 20261228130000)
-- are matched against the region and city written on each request. Until now
-- the comparison ignored only case and spaces, so a verifier for "Kie-Ntem"
-- never matched a request from "Kié-Ntem", and the user screen offered towns
-- spelled differently from the address forms ("Nsonk Nsomo", "Nsork").
--
-- Now:
--   * normalize_place() drops accents, dashes, case and extra spaces;
--   * canonical_place() gives the place list's spelling of a region or town
--     (the list the app uses, src/lib/places.ts, and the address codes use),
--     including older spellings seen in lists and data;
--   * the area checks compare places through both, so spellings no longer
--     matter;
--   * address requests and role areas already stored are rewritten once with
--     the list's spelling. Places that are not on the list are left as they
--     are: the query at the end of this file lists them.
-- Requires 20261228120000 and 20261228130000 (it replaces their area checks).

CREATE OR REPLACE FUNCTION public.normalize_place(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT trim(regexp_replace(regexp_replace(
    translate(lower(coalesce(p_name, '')),
              'áàâäãåéèêëíìîïóòôöõúùûüñç',
              'aaaaaaeeeeiiiiooooouuuunc'),
    '[-_.,]+', ' ', 'g'), '\s+', ' ', 'g'));
$$;

-- The place list's spelling, or null when the name is not a region or town on it
CREATE OR REPLACE FUNCTION public.canonical_place(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT name FROM (
    SELECT c.name, 1 AS rank
    FROM (VALUES
      -- Regions
      ('Annobón'), ('Bioko Norte'), ('Bioko Sur'), ('Centro Sur'),
      ('Djibloho'), ('Kié-Ntem'), ('Litoral'), ('Wele-Nzas'),
      -- Towns
      ('San Antonio de Palé'),
      ('Malabo'), ('Rebola'), ('Baney'),
      ('Luba'), ('Riaba'), ('Moca'),
      ('Evinayong'), ('Acurenam'), ('Niefang'),
      ('Ciudad de la Paz'),
      ('Ebebiyín'), ('Mikomeseng'), ('Ncue'), ('Nsork Nsomo'),
      ('Bata'), ('Mbini'), ('Kogo'), ('Acalayong'),
      ('Mongomo'), ('Añisoc'), ('Aconibe'), ('Nsok')
    ) AS c(name)
    WHERE public.normalize_place(c.name) = public.normalize_place(p_name)
    UNION ALL
    SELECT a.name, 2
    FROM (VALUES
      ('nsonk nsomo', 'Nsork Nsomo'),
      ('nsok nsomo', 'Nsork Nsomo'),
      ('nsork', 'Nsok'),
      ('micomeseng', 'Mikomeseng'),
      ('anisok', 'Añisoc'),
      ('ciudad de la paz oyala', 'Ciudad de la Paz'),
      ('oyala', 'Ciudad de la Paz')
    ) AS a(alias, name)
    WHERE a.alias = public.normalize_place(p_name)
  ) found
  ORDER BY rank
  LIMIT 1;
$$;

-- Whether two names mean the same place
CREATE OR REPLACE FUNCTION public.same_place(p_a text, p_b text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT public.normalize_place(p_a) <> ''
     AND public.normalize_place(coalesce(public.canonical_place(p_a), p_a))
       = public.normalize_place(coalesce(public.canonical_place(p_b), p_b));
$$;

GRANT EXECUTE ON FUNCTION public.normalize_place(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.canonical_place(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.same_place(text, text) TO authenticated;

-- The area checks, comparing places through same_place
CREATE OR REPLACE FUNCTION public.reviewer_covers_area(p_region text, p_city text)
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
      AND ur.role IN ('verifier'::app_role, 'registrar'::app_role,
                      'car_verifier'::app_role, 'residency_verifier'::app_role)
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
              OR (m.scope_type IN ('region', 'province') AND public.same_place(m.scope_value, p_region))
              OR (m.scope_type = 'city' AND public.same_place(m.scope_value, p_city))
              OR (m.scope_type = 'geographic'
                  AND (public.same_place(m.scope_value, p_region) OR public.same_place(m.scope_value, p_city)))
            )
        )
      )
  );
$$;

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
              OR (m.scope_type IN ('region', 'province') AND public.same_place(m.scope_value, p_region))
              OR (m.scope_type = 'city' AND public.same_place(m.scope_value, p_city))
              OR (m.scope_type = 'geographic'
                  AND (public.same_place(m.scope_value, p_region) OR public.same_place(m.scope_value, p_city)))
            )
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Rewrite stored spellings once (only those the list knows; others stay)

UPDATE public.address_requests
SET region = public.canonical_place(region)
WHERE public.canonical_place(region) IS NOT NULL
  AND region IS DISTINCT FROM public.canonical_place(region);

UPDATE public.address_requests
SET city = public.canonical_place(city)
WHERE public.canonical_place(city) IS NOT NULL
  AND city IS DISTINCT FROM public.canonical_place(city);

UPDATE public.user_role_metadata
SET scope_value = public.canonical_place(scope_value)
WHERE scope_type IN ('region', 'province', 'city', 'geographic')
  AND public.canonical_place(scope_value) IS NOT NULL
  AND scope_value IS DISTINCT FROM public.canonical_place(scope_value);

-- ---------------------------------------------------------------------------
-- To see what is still not on the list (run separately, read-only):
--
-- SELECT 'role area' AS what, ur.role::text AS role, m.scope_type, m.scope_value AS place, count(*)
--   FROM public.user_role_metadata m JOIN public.user_roles ur ON ur.id = m.user_role_id
--  WHERE m.scope_type IN ('region', 'province', 'city', 'geographic')
--    AND public.canonical_place(m.scope_value) IS NULL
--  GROUP BY 1, 2, 3, 4
-- UNION ALL
-- SELECT 'request region', NULL, NULL, region, count(*) FROM public.address_requests
--  WHERE public.canonical_place(region) IS NULL GROUP BY region
-- UNION ALL
-- SELECT 'request town', NULL, NULL, city, count(*) FROM public.address_requests
--  WHERE public.canonical_place(city) IS NULL GROUP BY city
-- ORDER BY 1, 5 DESC;
