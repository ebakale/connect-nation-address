-- The emergency button of officers, firefighters and ambulance crews.
--
-- It called notify-emergency-operators without an incident, which failed, while
-- the screen said the alert was sent. officer_alert() now opens an urgent
-- incident at the person's position and writes to the people who can act, all
-- in one step: either everything is stored or the button reports a failure.
--
-- Requires 20270108120000 and 20270110120000. May be run twice.

ALTER TABLE public.emergency_incidents
  ADD COLUMN IF NOT EXISTS is_officer_down boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS officer_down_at timestamptz;

-- As in 20270108120000, and an alert from a colleague is always seen by their service
CREATE OR REPLACE FUNCTION public.set_incident_services()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v text[] := public.services_of_units(NEW.assigned_units);
BEGIN
  -- A service that has attended keeps seeing the incident
  IF TG_OP = 'UPDATE' THEN
    v := v || OLD.attended_services || public.services_of_units(OLD.assigned_units);
  END IF;
  NEW.attended_services := ARRAY(SELECT DISTINCT s FROM unnest(v) s ORDER BY s);
  IF cardinality(v) = 0 THEN
    v := public.services_for_emergency(NEW.emergency_type);
  END IF;
  IF NEW.backup_requested AND NEW.backup_service IS NOT NULL
     AND coalesce(NEW.backup_request_status, 'pending') NOT IN ('denied', 'cancelled') THEN
    v := v || NEW.backup_service;
  END IF;
  IF NEW.is_officer_down AND NEW.reporter_id IS NOT NULL THEN
    v := v || public.emergency_services_of(NEW.reporter_id);
  END IF;
  NEW.services := ARRAY(SELECT DISTINCT s FROM unnest(v) s ORDER BY s);
  RETURN NEW;
END;
$$;

-- Told: the dispatchers on duty who cover the place (all who cover it when none
-- is on duty), the supervisors of the person's service and the centre manager.
-- Pressing again within half an hour updates the same incident and tells them again.
CREATE OR REPLACE FUNCTION public.officer_alert(
  p_latitude double precision DEFAULT NULL, p_longitude double precision DEFAULT NULL,
  p_title text DEFAULT NULL)
RETURNS TABLE (incident_number text, notified integer, dispatchers_on_duty integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_name text;
  v_unit record;
  v_lat double precision;
  v_lng double precision;
  v_position text;
  v_message text;
  v_place text;
  v_address record;
  v_incident record;
  v_services text[];
  v_on_duty uuid[];
  v_told uuid[];
BEGIN
  IF v_me IS NULL OR NOT public.is_emergency_staff(v_me) THEN
    RAISE EXCEPTION 'Only emergency staff use this button' USING ERRCODE = '42501';
  END IF;
  -- Two presses at once must not open two incidents
  PERFORM pg_advisory_xact_lock(hashtext('officer_alert:' || v_me));

  SELECT full_name INTO v_name FROM public.profiles WHERE user_id = v_me;
  SELECT u.unit_code, u.unit_name, u.coverage_city, u.coverage_region, u.location_latitude, u.location_longitude
  INTO v_unit
  FROM public.emergency_unit_members m JOIN public.emergency_units u ON u.id = m.unit_id
  WHERE m.officer_id = v_me ORDER BY m.is_lead DESC NULLS LAST LIMIT 1;

  -- The phone's position; without one, the last one known of the unit
  IF p_latitude BETWEEN -90 AND 90 AND p_longitude BETWEEN -180 AND 180 THEN
    v_lat := p_latitude; v_lng := p_longitude; v_position := 'phone';
  ELSIF v_unit.location_latitude IS NOT NULL AND v_unit.location_longitude IS NOT NULL THEN
    v_lat := v_unit.location_latitude; v_lng := v_unit.location_longitude; v_position := 'unit';
  ELSE
    v_position := 'none';
  END IF;

  -- The registered address within some 25 metres gives the town
  SELECT a.uac, a.street, a.city, a.region INTO v_address FROM public.addresses a
  WHERE a.latitude BETWEEN v_lat - 0.00025 AND v_lat + 0.00025
    AND a.longitude BETWEEN v_lng - 0.00025 AND v_lng + 0.00025
  ORDER BY (a.latitude - v_lat) ^ 2 + (a.longitude - v_lng) ^ 2 LIMIT 1;

  v_place := 'GPS: ' || round(v_lat::numeric, 6) || ', ' || round(v_lng::numeric, 6);
  -- The mark at the front makes decrypt-incident-data read it as plain text
  v_message := '⚠: ' || concat_ws(' · ', coalesce(v_name, '?'), v_unit.unit_code || ' ' || v_unit.unit_name, v_place);

  SELECT i.* INTO v_incident FROM public.emergency_incidents i
  WHERE i.reporter_id = v_me AND i.is_officer_down AND i.status NOT IN ('resolved', 'closed')
    AND i.merged_into_id IS NULL AND i.officer_down_at >= now() - interval '30 minutes'
  ORDER BY i.officer_down_at DESC LIMIT 1;

  -- These two let the triggers accept a change made for the person, not by them
  PERFORM set_config('emergency.merging', 'on', true);
  PERFORM set_config('emergency.backup', 'on', true);
  IF v_incident.id IS NULL THEN
    INSERT INTO public.emergency_incidents (
      reporter_id, emergency_type, priority_level, status, is_officer_down, officer_down_at, encrypted_message,
      location_latitude, location_longitude, location_address, incident_uac, street, city, region, country)
    VALUES (
      v_me, 'police', 1, 'reported', true, now(), v_message,
      v_lat, v_lng, v_place, v_address.uac, v_address.street,
      coalesce(v_address.city, v_unit.coverage_city), coalesce(v_address.region, v_unit.coverage_region), 'Equatorial Guinea')
    RETURNING * INTO v_incident;
    UPDATE public.emergency_incidents SET assigned_operator_id = public.pick_dispatcher(v_incident.city, v_incident.region)
    WHERE id = v_incident.id;
  ELSE
    UPDATE public.emergency_incidents i SET
      officer_down_at = now(), updated_at = now(), encrypted_message = v_message,
      -- A position from the phone replaces the one kept; the unit's last one does not
      location_latitude = CASE WHEN v_position = 'phone' THEN v_lat ELSE i.location_latitude END,
      location_longitude = CASE WHEN v_position = 'phone' THEN v_lng ELSE i.location_longitude END,
      location_address = CASE WHEN v_position = 'phone' THEN v_place ELSE i.location_address END,
      incident_uac = CASE WHEN v_position = 'phone' THEN v_address.uac ELSE i.incident_uac END,
      street = CASE WHEN v_position = 'phone' THEN v_address.street ELSE i.street END
    WHERE i.id = v_incident.id;
  END IF;
  PERFORM set_config('emergency.merging', 'off', true);
  PERFORM set_config('emergency.backup', 'off', true);

  v_services := public.emergency_services_of(v_me);
  SELECT coalesce(array_agg(DISTINCT s.operator_id), '{}') INTO v_on_duty
  FROM public.emergency_operator_sessions s
  WHERE s.session_end IS NULL AND s.status IN ('active', 'break') AND s.updated_at >= now() - interval '5 minutes'
    AND s.operator_id <> v_me
    AND public.role_covers_place(s.operator_id, 'police_dispatcher'::app_role, v_incident.city, v_incident.region);

  SELECT coalesce(array_agg(DISTINCT ur.user_id), '{}') INTO v_told
  FROM public.user_roles ur
  WHERE ur.user_id <> v_me AND (
    ur.user_id = ANY (v_on_duty)
    OR (ur.role = 'police_dispatcher'::app_role AND cardinality(v_on_duty) = 0
        AND public.role_covers_place(ur.user_id, ur.role, v_incident.city, v_incident.region))
    OR (ur.role = 'police_supervisor'::app_role
        AND (coalesce(ur.service, 'police') = 'centre' OR coalesce(ur.service, 'police') = ANY (v_services))
        AND public.role_covers_place(ur.user_id, ur.role, v_incident.city, v_incident.region)));

  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT u, v_incident.id, coalesce(nullif(btrim(p_title), ''), 'OFFICER IN DANGER') || ' · ' || v_incident.incident_number,
         v_message, 'officer_down', 1,
         jsonb_build_object('from', v_me, 'unit', v_unit.unit_code, 'position', v_position, 'is_officer_down', true)
  FROM unnest(v_told) u;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (v_incident.id, v_me, 'officer_down_alert', jsonb_build_object(
    'unit', v_unit.unit_code, 'position', v_position, 'latitude', v_lat, 'longitude', v_lng,
    'notified', cardinality(v_told), 'dispatchers_on_duty', cardinality(v_on_duty)));

  RETURN QUERY SELECT v_incident.incident_number::text, cardinality(v_told), cardinality(v_on_duty);
END;
$$;

REVOKE ALL ON FUNCTION public.officer_alert(double precision, double precision, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.officer_alert(double precision, double precision, text) TO authenticated;

-- Notices reach open screens at once only from tables in this publication; the
-- bell's was never added, so messages and alerts waited for a page reload
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables
                     WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'emergency_notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_notifications;
  END IF;
END $$;
