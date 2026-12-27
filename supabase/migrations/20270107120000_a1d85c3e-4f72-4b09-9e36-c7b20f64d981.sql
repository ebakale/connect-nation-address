-- Registered buildings on the "Pick on map" screen, so that people choose the
-- building they live or work in instead of asking for a second address for it.
--  * Shown: verified public addresses, and buildings with several homes.
--  * Not shown: private addresses with no homes registered by floor and door.
--  * Only the building's name, place and code: never residents, floors or doors.

CREATE OR REPLACE FUNCTION public.buildings_on_map(p_south numeric, p_west numeric, p_north numeric, p_east numeric)
RETURNS TABLE(uac text, building text, street text, neighbourhood text, landmark text, city text, region text, latitude numeric, longitude numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT a.uac, a.building, a.street, a.neighbourhood, a.landmark, a.city, a.region, a.latitude::numeric, a.longitude::numeric
  FROM public.addresses a
  WHERE auth.uid() IS NOT NULL
    -- A neighbourhood or a town at a time, never the whole register (the app asks people to zoom in)
    AND p_north - p_south BETWEEN 0 AND 0.15 AND p_east - p_west BETWEEN 0 AND 0.15
    AND a.latitude BETWEEN p_south AND p_north AND a.longitude BETWEEN p_west AND p_east
    AND a.verified
    AND (a.public OR EXISTS (SELECT 1 FROM public.address_units u WHERE u.uac = a.uac AND u.status = 'approved'))
  -- The middle of the map first, when there are too many to draw
  ORDER BY abs(a.latitude - (p_south + p_north) / 2) + abs(a.longitude - (p_west + p_east) / 2), a.uac
  LIMIT 300
$$;
REVOKE ALL ON FUNCTION public.buildings_on_map(numeric, numeric, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buildings_on_map(numeric, numeric, numeric, numeric) TO authenticated, service_role;
