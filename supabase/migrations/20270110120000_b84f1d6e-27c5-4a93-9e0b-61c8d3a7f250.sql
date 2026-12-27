-- The dispatch centre manager's screen: who is on duty, moving cases between
-- dispatchers, messages, the centre's own figures and who opened call details.
--
-- Shifts: a session was opened for whoever entered the emergency pages and never
-- closed, so nobody could tell who was at their desk, and new incidents went to
-- dispatchers who had gone home. Staff pages now give a sign of life every
-- minute (duty_heartbeat); signing out ends the shift (end_duty), and 5 minutes
-- without a sign of life count as off duty.
--
-- Requires 20261229120000, 20270108120000 and 20270109120000. May be run twice.

-- 1. Shifts --------------------------------------------------------------------

-- Shifts left open: they ended at their last sign of life
UPDATE public.emergency_operator_sessions
SET session_end = updated_at, status = 'offline'
WHERE session_end IS NULL AND updated_at < now() - interval '30 minutes';

-- A sign of life from the person signed in; opens their shift if they have none
CREATE OR REPLACE FUNCTION public.duty_heartbeat()
RETURNS SETOF public.emergency_operator_sessions
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.is_emergency_staff(auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RETURN;
  END IF;
  -- Two open pages must not open two shifts
  PERFORM pg_advisory_xact_lock(hashtext('duty:' || auth.uid()));

  SELECT id INTO v_id FROM public.emergency_operator_sessions
  WHERE operator_id = auth.uid() AND session_end IS NULL AND updated_at >= now() - interval '30 minutes'
  ORDER BY updated_at DESC LIMIT 1;

  -- Half an hour away ends a shift; so does having another one open
  UPDATE public.emergency_operator_sessions
  SET session_end = greatest(session_start, updated_at), status = 'offline'
  WHERE operator_id = auth.uid() AND session_end IS NULL AND id IS DISTINCT FROM v_id;

  IF v_id IS NULL THEN
    RETURN QUERY INSERT INTO public.emergency_operator_sessions (operator_id, status)
      VALUES (auth.uid(), 'active') RETURNING *;
  ELSE
    RETURN QUERY UPDATE public.emergency_operator_sessions SET updated_at = now() WHERE id = v_id RETURNING *;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.end_duty()
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $$
  UPDATE public.emergency_operator_sessions SET session_end = now(), status = 'offline'
  WHERE operator_id = auth.uid() AND session_end IS NULL
$$;

-- 2. Areas ---------------------------------------------------------------------

-- Whether a person's role covers a place. Without an area, or with the whole
-- country, it covers everything; an incident without a city concerns everyone.
CREATE OR REPLACE FUNCTION public.role_covers_place(p_user uuid, p_role app_role, p_city text, p_region text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = p_user AND ur.role = p_role
      AND (nullif(btrim(p_city), '') IS NULL
        OR NOT EXISTS (SELECT 1 FROM public.user_role_metadata m WHERE m.user_role_id = ur.id)
        OR EXISTS (SELECT 1 FROM public.user_role_metadata m WHERE m.user_role_id = ur.id
                   AND (m.scope_type = 'national'
                     OR public.same_place(m.scope_value, p_city)
                     OR public.same_place(m.scope_value, coalesce(public.region_of_city(p_city), p_region))))))
$$;

-- Whether the centre manager signed in answers for this place (admins, for all)
CREATE OR REPLACE FUNCTION public.manages_centre_place(p_city text, p_region text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'admin'::app_role)
    OR (public.is_centre_manager(auth.uid())
        AND public.role_covers_place(auth.uid(), 'police_supervisor'::app_role, p_city, p_region))
$$;

-- The dispatchers the person signed in leads: those whose area meets theirs
CREATE OR REPLACE FUNCTION public.my_dispatchers()
RETURNS TABLE (user_id uuid, places text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH mine AS (
    SELECT m.scope_type, m.scope_value
    FROM public.user_roles ur JOIN public.user_role_metadata m ON m.user_role_id = ur.id
    WHERE ur.user_id = auth.uid() AND ur.role = 'police_supervisor'::app_role
  ), theirs AS (
    SELECT ur.user_id,
           -- Empty: the whole country
           CASE WHEN bool_or(m.scope_type = 'national') THEN '{}'::text[]
                ELSE coalesce(array_agg(DISTINCT public.canonical_place(m.scope_value)) FILTER (WHERE m.scope_value IS NOT NULL), '{}') END AS places
    FROM public.user_roles ur LEFT JOIN public.user_role_metadata m ON m.user_role_id = ur.id
    WHERE ur.role = 'police_dispatcher'::app_role
    GROUP BY ur.user_id
  )
  SELECT d.user_id, d.places FROM theirs d
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
     OR (public.is_centre_manager(auth.uid())
         AND (d.places = '{}'
           OR NOT EXISTS (SELECT 1 FROM mine)
           OR EXISTS (SELECT 1 FROM mine WHERE scope_type = 'national')
           OR EXISTS (SELECT 1 FROM mine, unnest(d.places) p
                      WHERE public.same_place(p, mine.scope_value)
                         OR public.same_place(public.region_of_city(p), mine.scope_value)
                         OR public.same_place(public.region_of_city(mine.scope_value), p))))
$$;

-- 3. Dispatchers and their cases -------------------------------------------------

CREATE OR REPLACE FUNCTION public.centre_dispatchers()
RETURNS TABLE (user_id uuid, full_name text, places text[], duty text, since timestamptz, last_seen timestamptz, open_incidents integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT d.user_id, p.full_name, d.places,
         CASE WHEN s.session_end IS NULL AND s.updated_at >= now() - interval '5 minutes' AND s.status IN ('active', 'break')
              THEN s.status ELSE 'off' END,
         s.session_start, s.updated_at,
         (SELECT count(*)::int FROM public.emergency_incidents i
          WHERE i.assigned_operator_id = d.user_id AND i.status NOT IN ('resolved', 'closed') AND i.merged_into_id IS NULL)
  FROM public.my_dispatchers() d
  LEFT JOIN public.profiles p ON p.user_id = d.user_id
  LEFT JOIN LATERAL (SELECT * FROM public.emergency_operator_sessions o
                     WHERE o.operator_id = d.user_id ORDER BY o.updated_at DESC LIMIT 1) s ON true
  ORDER BY p.full_name
$$;

-- Passes open incidents to a dispatcher. Units and status stay as they are.
CREATE OR REPLACE FUNCTION public.reassign_incidents(
  p_incidents uuid[], p_dispatcher uuid, p_title text DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i record;
  n integer := 0;
  v_last uuid;
  v_numbers text[] := '{}';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.my_dispatchers() d WHERE d.user_id = p_dispatcher) THEN
    RAISE EXCEPTION 'NOT_YOUR_DISPATCHER: only the centre manager moves cases, between the dispatchers they lead' USING ERRCODE = '42501';
  END IF;
  PERFORM set_config('emergency.backup', 'on', true);
  FOR i IN SELECT * FROM public.emergency_incidents
           WHERE id = ANY (p_incidents) AND status NOT IN ('resolved', 'closed') AND merged_into_id IS NULL
             AND assigned_operator_id IS DISTINCT FROM p_dispatcher
           ORDER BY id FOR UPDATE
  LOOP
    IF NOT public.manages_centre_place(i.city, i.region) THEN
      RAISE EXCEPTION 'This incident is outside your area' USING ERRCODE = '42501';
    END IF;
    IF NOT public.role_covers_place(p_dispatcher, 'police_dispatcher'::app_role, i.city, i.region) THEN
      RAISE EXCEPTION 'DISPATCHER_OUTSIDE_AREA: this dispatcher does not cover %', i.city USING ERRCODE = '42501';
    END IF;
    UPDATE public.emergency_incidents SET assigned_operator_id = p_dispatcher, updated_at = now() WHERE id = i.id;
    INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
    VALUES (i.id, auth.uid(), 'operator_assigned',
            jsonb_build_object('operator_id', p_dispatcher, 'previous_operator_id', i.assigned_operator_id, 'by', 'centre_manager'));
    n := n + 1; v_last := i.id; v_numbers := v_numbers || i.incident_number;
  END LOOP;
  PERFORM set_config('emergency.backup', 'off', true);

  IF n > 0 THEN
    INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
    VALUES (p_dispatcher, v_last, coalesce(p_title, 'Cases passed to you'),
            concat_ws(' ', p_message, array_to_string(v_numbers, ', ')), 'incident_assigned', 2,
            jsonb_build_object('from', auth.uid(), 'incidents', p_incidents));
  END IF;
  RETURN n;
END;
$$;

-- For notify-emergency-operators: the dispatcher at their desk who covers the
-- place and has the fewest open cases, or nobody
CREATE OR REPLACE FUNCTION public.pick_dispatcher(p_city text, p_region text)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT ur.user_id FROM public.user_roles ur
  WHERE ur.role = 'police_dispatcher'::app_role
    AND EXISTS (SELECT 1 FROM public.emergency_operator_sessions s
                WHERE s.operator_id = ur.user_id AND s.session_end IS NULL AND s.status = 'active'
                  AND s.updated_at >= now() - interval '5 minutes')
    AND public.role_covers_place(ur.user_id, ur.role, p_city, p_region)
  ORDER BY (SELECT count(*) FROM public.emergency_incidents i
            WHERE i.assigned_operator_id = ur.user_id AND i.status NOT IN ('resolved', 'closed')), random()
  LIMIT 1
$$;

-- 4. Messages to dispatchers -------------------------------------------------------
-- Kept as notifications, so they arrive in the bell; message_id joins the copies.

CREATE OR REPLACE FUNCTION public.send_dispatcher_message(p_message text, p_dispatcher uuid DEFAULT NULL, p_title text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_id uuid := gen_random_uuid();
  n integer;
BEGIN
  IF NOT (public.is_centre_manager(auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Only the centre manager writes to the dispatchers' USING ERRCODE = '42501';
  END IF;
  IF length(btrim(coalesce(p_message, ''))) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'A message has between 1 and 500 characters' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.emergency_notifications (user_id, title, message, type, priority_level, metadata)
  SELECT d.user_id, coalesce(p_title, 'Message from the centre manager'), btrim(p_message), 'centre_message', 2,
         jsonb_build_object('message_id', v_id, 'from', auth.uid(), 'to_all', p_dispatcher IS NULL)
  FROM public.my_dispatchers() d
  WHERE (p_dispatcher IS NULL OR d.user_id = p_dispatcher) AND d.user_id <> auth.uid();
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n = 0 THEN
    RAISE EXCEPTION 'NOT_YOUR_DISPATCHER: there is nobody to send this message to' USING ERRCODE = '42501';
  END IF;
  RETURN n;
END;
$$;

-- The messages the person signed in sent, and who has read them
CREATE OR REPLACE FUNCTION public.centre_messages()
RETURNS TABLE (message_id text, message text, sent_at timestamptz, to_all boolean, recipients text[], unread text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT n.metadata ->> 'message_id', min(n.message), min(n.created_at), bool_or((n.metadata ->> 'to_all')::boolean),
         array_agg(coalesce(p.full_name, '?') ORDER BY p.full_name),
         coalesce(array_agg(coalesce(p.full_name, '?') ORDER BY p.full_name) FILTER (WHERE NOT coalesce(n.read, false)), '{}')
  FROM public.emergency_notifications n LEFT JOIN public.profiles p ON p.user_id = n.user_id
  WHERE n.type = 'centre_message' AND n.metadata ->> 'from' = auth.uid()::text
  GROUP BY n.metadata ->> 'message_id'
  ORDER BY min(n.created_at) DESC
  LIMIT 20
$$;

-- 5. Figures ---------------------------------------------------------------------

-- The time of the first unit sent. It was overwritten each time the units
-- changed, and set for incidents nobody had been sent to.
CREATE OR REPLACE FUNCTION public.keep_dispatch_time()
RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
  IF coalesce(cardinality(NEW.assigned_units), 0) = 0 THEN
    NEW.dispatched_at := OLD.dispatched_at;
  ELSIF coalesce(cardinality(OLD.assigned_units), 0) > 0 AND OLD.dispatched_at IS NOT NULL THEN
    NEW.dispatched_at := OLD.dispatched_at;
  END IF;
  RETURN NEW;
END;
$$;
-- Triggers run in name order: after trigger_auto_update_incident_status
DROP TRIGGER IF EXISTS zz_keep_dispatch_time ON public.emergency_incidents;
CREATE TRIGGER zz_keep_dispatch_time BEFORE UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.keep_dispatch_time();

-- What the centre itself answers for: from the call to the first unit sent
CREATE OR REPLACE FUNCTION public.centre_figures(p_from timestamptz)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH base AS (
    SELECT i.*, CASE WHEN coalesce(cardinality(i.assigned_units), 0) > 0 AND i.dispatched_at >= i.reported_at
                     THEN extract(epoch FROM i.dispatched_at - i.reported_at) / 60 END AS minutes
    FROM public.emergency_incidents i
    WHERE i.reported_at >= p_from AND i.merged_into_id IS NULL AND public.manages_centre_place(i.city, i.region)
  ), asked AS (
    SELECT b.id, b.backup_requested_at AS at,
           (SELECT min(l.timestamp) FROM public.emergency_incident_logs l
            WHERE l.incident_id = b.id AND l.timestamp >= b.backup_requested_at
              AND l.action IN ('backup_approved', 'backup_denied', 'backup_sent_lives_at_risk')) AS answered
    FROM base b WHERE b.backup_requested_at IS NOT NULL
  )
  SELECT jsonb_build_object(
    'incidents', (SELECT count(*) FROM base),
    'sent', (SELECT count(minutes) FROM base),
    'median_minutes', (SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY minutes)::numeric, 1) FROM base),
    'over_5', (SELECT count(*) FROM base WHERE minutes > 5),
    'by_dispatcher', coalesce((SELECT jsonb_agg(x ORDER BY x.incidents DESC) FROM (
        SELECT p.full_name AS name, count(*) AS incidents, count(*) FILTER (WHERE b.status IN ('resolved', 'closed')) AS closed,
               round(percentile_cont(0.5) WITHIN GROUP (ORDER BY b.minutes)::numeric, 1) AS median_minutes
        FROM base b LEFT JOIN public.profiles p ON p.user_id = b.assigned_operator_id
        GROUP BY b.assigned_operator_id, p.full_name) x), '[]'),
    'by_city', coalesce((SELECT jsonb_agg(x ORDER BY x.incidents DESC) FROM (
        SELECT public.canonical_place(b.city) AS name, count(*) AS incidents, count(*) FILTER (WHERE b.status IN ('resolved', 'closed')) AS closed,
               round(percentile_cont(0.5) WITHIN GROUP (ORDER BY b.minutes)::numeric, 1) AS median_minutes
        FROM base b GROUP BY public.canonical_place(b.city)) x), '[]'),
    -- An incident two services attend counts for each of them
    'by_service', coalesce((SELECT jsonb_agg(x ORDER BY x.incidents DESC) FROM (
        SELECT s AS name, count(*) AS incidents, count(*) FILTER (WHERE b.status IN ('resolved', 'closed')) AS closed,
               round(percentile_cont(0.5) WITHIN GROUP (ORDER BY b.minutes)::numeric, 1) AS median_minutes
        FROM base b, unnest(b.services) s GROUP BY s) x), '[]'),
    'backup', (SELECT jsonb_build_object('requests', count(*),
        'late', count(*) FILTER (WHERE coalesce(answered, now()) - at > interval '5 minutes'),
        'median_minutes', round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM answered - at) / 60))::numeric, 1)) FROM asked))
  WHERE public.is_centre_manager(auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role)
$$;

-- 6. Who opened the details of a call ---------------------------------------------

-- One line per person, incident and day
CREATE OR REPLACE FUNCTION public.centre_access_log(p_from timestamptz)
RETURNS TABLE (user_id uuid, full_name text, role text, service text, incident_id uuid, incident_number text, city text,
               last_at timestamptz, times integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT l.user_id, p.full_name, r.role, r.service, i.id, i.incident_number, i.city, max(l.timestamp), count(*)::int
  FROM public.emergency_incident_logs l
  JOIN public.emergency_incidents i ON i.id = l.incident_id
  LEFT JOIN public.profiles p ON p.user_id = l.user_id
  LEFT JOIN LATERAL (
    SELECT ur.role::text AS role, ur.service FROM public.user_roles ur
    WHERE ur.user_id = l.user_id AND ur.role::text IN ('admin', 'police_dispatcher', 'police_supervisor', 'police_operator')
    ORDER BY array_position(ARRAY['admin', 'police_dispatcher', 'police_supervisor', 'police_operator'], ur.role::text)
    LIMIT 1) r ON true
  WHERE l.action = 'data_accessed' AND l.timestamp >= p_from
    AND (public.is_centre_manager(auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role))
    AND public.manages_centre_place(i.city, i.region)
  GROUP BY l.user_id, p.full_name, r.role, r.service, i.id, i.incident_number, i.city, date_trunc('day', l.timestamp)
  ORDER BY max(l.timestamp) DESC
  LIMIT 500
$$;

-- 7. Who may call these functions ----------------------------------------------------

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'duty_heartbeat()', 'end_duty()', 'centre_dispatchers()', 'reassign_incidents(uuid[], uuid, text, text)',
    'send_dispatcher_message(text, uuid, text)', 'centre_messages()', 'centre_figures(timestamptz)', 'centre_access_log(timestamptz)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
  FOREACH f IN ARRAY ARRAY[
    'role_covers_place(uuid, app_role, text, text)', 'manages_centre_place(text, text)', 'my_dispatchers()',
    'pick_dispatcher(text, text)', 'keep_dispatch_time()'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END $$;
