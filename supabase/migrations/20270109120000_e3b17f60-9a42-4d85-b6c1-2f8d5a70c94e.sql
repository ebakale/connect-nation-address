-- Every emergency unit belongs to a city.
--
-- Dispatchers are offered the units of the incident's city, so a unit without
-- one could never be sent. Units were created without asking: they took the
-- creator's city, or none for regional and national supervisors.
--
--   * a new unit needs a city from the place list; its region follows from it;
--   * a supervisor places units only within the area of their supervisor role;
--   * supervisors see the units of their area however the place is spelled.
--
-- Units already stored without a city are left as they are: the query at the
-- end of this file lists them. Requires 20261229120000 and 20270108120000.

-- The region of a town on the place list (src/lib/places.ts), or null
CREATE OR REPLACE FUNCTION public.region_of_city(p_city text)
RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
  SELECT r.region
  FROM (VALUES
    ('Annobón', ARRAY['San Antonio de Palé']),
    ('Bioko Norte', ARRAY['Malabo', 'Rebola', 'Baney']),
    ('Bioko Sur', ARRAY['Luba', 'Riaba', 'Moca']),
    ('Centro Sur', ARRAY['Evinayong', 'Acurenam', 'Niefang']),
    ('Djibloho', ARRAY['Ciudad de la Paz']),
    ('Kié-Ntem', ARRAY['Ebebiyín', 'Mikomeseng', 'Ncue', 'Nsork Nsomo']),
    ('Litoral', ARRAY['Bata', 'Mbini', 'Kogo', 'Acalayong']),
    ('Wele-Nzas', ARRAY['Mongomo', 'Añisoc', 'Aconibe', 'Nsok'])
  ) AS r(region, towns)
  WHERE public.canonical_place(p_city) = ANY (r.towns)
$$;

-- Whether the signed-in person supervises emergencies in this place
CREATE OR REPLACE FUNCTION public.supervises_emergency_place(p_city text, p_region text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur JOIN public.user_role_metadata m ON m.user_role_id = ur.id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'police_supervisor'::app_role
      AND (m.scope_type = 'national'
        OR (m.scope_type IN ('geographic', 'city') AND public.same_place(m.scope_value, p_city))
        OR (m.scope_type IN ('geographic', 'region', 'province') AND public.same_place(m.scope_value, p_region)))
  )
$$;

CREATE OR REPLACE FUNCTION public.check_unit_place()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.coverage_city IS NOT DISTINCT FROM OLD.coverage_city
     AND NEW.coverage_region IS NOT DISTINCT FROM OLD.coverage_region THEN
    RETURN NEW;
  END IF;
  IF public.region_of_city(NEW.coverage_city) IS NULL THEN
    RAISE EXCEPTION 'UNIT_CITY_REQUIRED: choose the city this unit serves, from the list of cities'
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.coverage_city := public.canonical_place(NEW.coverage_city);
  NEW.coverage_region := public.region_of_city(NEW.coverage_city);
  -- No signed-in person: the SQL editor and server functions
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role)
     AND NOT public.supervises_emergency_place(NEW.coverage_city, NEW.coverage_region) THEN
    RAISE EXCEPTION 'UNIT_OUTSIDE_AREA: this city is outside the area you supervise'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

-- Units that have a city but no region, or spell them another way
UPDATE public.emergency_units
SET coverage_city = public.canonical_place(coverage_city),
    coverage_region = public.region_of_city(coverage_city)
WHERE public.region_of_city(coverage_city) IS NOT NULL
  AND (coverage_city IS DISTINCT FROM public.canonical_place(coverage_city)
    OR coverage_region IS DISTINCT FROM public.region_of_city(coverage_city));

DROP TRIGGER IF EXISTS check_unit_place ON public.emergency_units;
CREATE TRIGGER check_unit_place BEFORE INSERT OR UPDATE OF coverage_city, coverage_region ON public.emergency_units
  FOR EACH ROW EXECUTE FUNCTION public.check_unit_place();

DROP POLICY IF EXISTS "Supervisors can view units in geographic scope" ON public.emergency_units;
CREATE POLICY "Supervisors can view units in geographic scope" ON public.emergency_units
  FOR SELECT USING (public.supervises_emergency_place(coverage_city, coverage_region));

REVOKE ALL ON FUNCTION public.check_unit_place() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.supervises_emergency_place(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.supervises_emergency_place(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.region_of_city(text) TO authenticated;

-- Units still without a city: give each one its city under Units & staff
SELECT unit_code, unit_name, service, coverage_city
FROM public.emergency_units
WHERE public.region_of_city(coverage_city) IS NULL
ORDER BY unit_code;
