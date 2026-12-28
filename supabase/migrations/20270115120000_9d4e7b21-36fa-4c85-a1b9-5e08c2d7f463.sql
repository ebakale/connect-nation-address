-- Emergencies reported from the app or the website reach the right dispatch
-- centre, are announced to the dispatcher, and show the reporter what is
-- really happening. Before this, a report more than 25 metres from a registered
-- address had no town, so any dispatcher in the country could be given it, and
-- nobody was told of it unless its priority was 1 or 2.
-- Requires 20270110120000. Used by process-emergency-alert.

-- 1. The place a report is dealt with from ------------------------------------
-- The report's own town when a dispatcher covers it; otherwise the nearest town
-- that has one, so no report waits where nobody looks. `town` is the real one.
-- Town centres as in src/lib/places.ts.
CREATE OR REPLACE FUNCTION public.dispatch_place(
  p_latitude double precision, p_longitude double precision,
  p_city text DEFAULT NULL, p_region text DEFAULT NULL)
RETURNS TABLE (city text, region text, town text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH towns(name, lat, lng) AS (VALUES
    ('San Antonio de Palé', -1.407, 5.632), ('Malabo', 3.752, 8.774), ('Rebola', 3.716, 8.835),
    ('Baney', 3.700, 8.913), ('Luba', 3.457, 8.553), ('Riaba', 3.392, 8.766), ('Moca', 3.344, 8.661),
    ('Evinayong', 1.437, 10.567), ('Acurenam', 1.033, 10.650), ('Niefang', 1.833, 10.233),
    ('Ciudad de la Paz', 1.583, 10.817), ('Ebebiyín', 2.151, 11.335), ('Mikomeseng', 2.136, 10.613),
    ('Ncue', 2.033, 10.917), ('Nsork Nsomo', 1.950, 11.117), ('Bata', 1.863, 9.767), ('Mbini', 1.574, 9.614),
    ('Kogo', 1.083, 9.700), ('Acalayong', 1.083, 10.033), ('Mongomo', 1.627, 11.317), ('Añisoc', 1.866, 10.766),
    ('Aconibe', 1.300, 10.933), ('Nsok', 1.133, 11.267)),
  given AS (SELECT coalesce(public.canonical_place(p_city), nullif(btrim(p_city), '')) AS name),
  -- Where to measure from: the position, or the centre of the town given
  origin AS (
    SELECT coalesce(p_latitude, t.lat::double precision) AS lat, coalesce(p_longitude, t.lng::double precision) AS lng
    FROM given g LEFT JOIN towns t ON t.name = g.name),
  ranked AS (
    SELECT t.name, public.region_of_city(t.name) AS region,
           (t.lat - o.lat) ^ 2 + (t.lng - o.lng) ^ 2 AS far,
           EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.role = 'police_dispatcher'::app_role
                   AND public.role_covers_place(ur.user_id, ur.role, t.name, public.region_of_city(t.name))) AS covered
    FROM towns t, origin o WHERE o.lat IS NOT NULL AND o.lng IS NOT NULL),
  own AS (
    SELECT coalesce(g.name, (SELECT r.name FROM ranked r ORDER BY r.far LIMIT 1)) AS name FROM given g),
  own_place AS (
    SELECT o.name, coalesce(public.region_of_city(o.name), nullif(btrim(p_region), '')) AS region FROM own o),
  chosen AS (
    SELECT p.name, p.region, 0 AS rank, 0::double precision AS far FROM own_place p
    WHERE p.name IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.role = 'police_dispatcher'::app_role
      AND public.role_covers_place(ur.user_id, ur.role, p.name, p.region))
    UNION ALL
    SELECT r.name, r.region, 1, r.far FROM ranked r WHERE r.covered
    UNION ALL
    SELECT p.name, p.region, 2, 0 FROM own_place p)
  SELECT c.name, c.region, p.name FROM chosen c, own_place p ORDER BY c.rank, c.far LIMIT 1
$$;

-- 2. Telling the dispatchers --------------------------------------------------
-- The one given the report; with nobody on duty, every dispatcher who covers the
-- town and its centre managers. Says how many dispatchers are at their desks.
CREATE OR REPLACE FUNCTION public.announce_incident(p_incident uuid, p_title text, p_message text)
RETURNS TABLE (notified integer, dispatchers_on_duty integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i record;
  v_told uuid[];
BEGIN
  SELECT e.id, e.city, e.region, e.assigned_operator_id, e.priority_level INTO i
  FROM public.emergency_incidents e WHERE e.id = p_incident;
  IF i.id IS NULL THEN
    RAISE EXCEPTION 'Incident not found';
  END IF;
  IF i.assigned_operator_id IS NOT NULL THEN
    v_told := ARRAY[i.assigned_operator_id];
  ELSE
    SELECT coalesce(array_agg(DISTINCT ur.user_id), '{}') INTO v_told
    FROM public.user_roles ur
    WHERE (ur.role = 'police_dispatcher'::app_role
           OR (ur.role = 'police_supervisor'::app_role AND ur.service = 'centre'))
      AND public.role_covers_place(ur.user_id, ur.role, i.city, i.region);
  END IF;

  -- The bell shows notices of this type on the screen at once
  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT u, i.id, p_title, p_message, 'incident_assigned', coalesce(i.priority_level, 3), jsonb_build_object('source', 'citizen_app')
  FROM unnest(v_told) u;

  RETURN QUERY SELECT cardinality(v_told), (
    SELECT count(DISTINCT s.operator_id)::integer FROM public.emergency_operator_sessions s
    WHERE s.session_end IS NULL AND s.status = 'active' AND s.updated_at >= now() - interval '5 minutes'
      AND public.role_covers_place(s.operator_id, 'police_dispatcher'::app_role, i.city, i.region));
END;
$$;

-- 3. What the reporter sees ----------------------------------------------------
-- People report without an account, so the report's own id, known only to the
-- phone that sent it, is what opens this. It gives the step and nothing else:
-- no place, no units, no names. A joined report follows the main one.
CREATE OR REPLACE FUNCTION public.report_progress(p_report uuid)
RETURNS TABLE (incident_number text, step text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT r.incident_number::text,
         CASE WHEN m.status IN ('resolved', 'closed') THEN 'finished'
              WHEN m.status = 'on_scene' THEN 'on_scene'
              WHEN m.status = 'responding' THEN 'on_the_way'
              WHEN m.status = 'dispatched' OR coalesce(cardinality(m.assigned_units), 0) > 0 THEN 'unit_sent'
              ELSE 'received' END
  FROM public.emergency_incidents r
  JOIN public.emergency_incidents m ON m.id = coalesce(r.merged_into_id, r.id)
  WHERE r.id = p_report AND r.reported_at >= now() - interval '2 days'
$$;

REVOKE ALL ON FUNCTION public.dispatch_place(double precision, double precision, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.announce_incident(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_place(double precision, double precision, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.announce_incident(uuid, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.report_progress(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.report_progress(uuid) TO anon, authenticated;
