-- Units keep their own status, and each emergency moves forward step by step.
--
-- Only supervisors could change a unit, so the status, shift and position that
-- crews saved in the app changed nothing, without an error. And nothing marked
-- a unit busy when it was sent, or free when it finished.
--
-- Requires 20270108120000 and 20270111120000. May be run twice.

-- 1. Crews change the status and position of their own unit, nothing else --------

CREATE OR REPLACE FUNCTION public.is_member_of_unit(p_unit uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.emergency_unit_members WHERE unit_id = p_unit AND officer_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.is_member_of_unit(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_member_of_unit(uuid) TO authenticated;

DROP POLICY IF EXISTS "Crews update their own unit" ON public.emergency_units;
CREATE POLICY "Crews update their own unit" ON public.emergency_units
  FOR UPDATE TO authenticated
  USING (public.is_member_of_unit(id)) WITH CHECK (public.is_member_of_unit(id));

CREATE OR REPLACE FUNCTION public.limit_crew_unit_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  -- What a crew may change; the rest is for supervisors
  v_free text[] := ARRAY['status', 'current_location', 'location_latitude', 'location_longitude',
                         'location_accuracy', 'location_updated_at', 'heading', 'updated_at'];
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'::app_role)
     OR public.has_role(auth.uid(), 'police_supervisor'::app_role) THEN
    RETURN NEW;
  END IF;
  IF to_jsonb(NEW) - v_free IS DISTINCT FROM to_jsonb(OLD) - v_free THEN
    RAISE EXCEPTION 'Only a supervisor changes the unit itself' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
-- Changing a row also needs seeing it, whatever area the person's role has
DROP POLICY IF EXISTS "Crews see their own unit" ON public.emergency_units;
CREATE POLICY "Crews see their own unit" ON public.emergency_units
  FOR SELECT TO authenticated USING (public.is_member_of_unit(id));

DROP TRIGGER IF EXISTS limit_crew_unit_changes ON public.emergency_units;
CREATE TRIGGER limit_crew_unit_changes BEFORE UPDATE ON public.emergency_units
  FOR EACH ROW EXECUTE FUNCTION public.limit_crew_unit_changes();

-- 2. How far each unit is with an incident ----------------------------------------

ALTER TABLE public.emergency_incidents
  ADD COLUMN IF NOT EXISTS unit_progress jsonb NOT NULL DEFAULT '{}';
COMMENT ON COLUMN public.emergency_incidents.unit_progress IS
  'When each unit reached each step: {"P1": {"responding": time, "on_scene": time, "resolved": time}}. Written by unit_step().';

-- A reopened incident, or a unit sent again, starts over
CREATE OR REPLACE FUNCTION public.keep_unit_progress()
RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.status IN ('resolved', 'closed') AND NEW.status NOT IN ('resolved', 'closed') THEN
    NEW.unit_progress := '{}';
  ELSIF NEW.assigned_units IS DISTINCT FROM OLD.assigned_units THEN
    NEW.unit_progress := coalesce((
      SELECT jsonb_object_agg(key, value) FROM jsonb_each(NEW.unit_progress)
      WHERE key = ANY (coalesce(NEW.assigned_units, '{}'))), '{}');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS zz_keep_unit_progress ON public.emergency_incidents;
CREATE TRIGGER zz_keep_unit_progress BEFORE UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.keep_unit_progress();

-- 3. The unit's status follows its incidents ---------------------------------------

-- What a unit is doing, from its open incidents. A unit off duty or out of
-- service stays so when an incident ends.
CREATE OR REPLACE FUNCTION public.refresh_unit_status(p_units text[])
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  u record;
  v_work text;
BEGIN
  FOR u IN SELECT id, unit_code, status FROM public.emergency_units
           WHERE unit_code = ANY (p_units) OR id::text = ANY (p_units) ORDER BY id LOOP
    -- The furthest step among the incidents it has not finished
    SELECT CASE max(CASE
        WHEN i.unit_progress -> k.key ? 'on_scene' THEN 3
        WHEN i.unit_progress -> k.key ? 'responding' THEN 2
        -- A status set for the whole incident counts when this is its only unit
        WHEN cardinality(i.assigned_units) = 1 AND i.status = 'on_scene' THEN 3
        WHEN cardinality(i.assigned_units) = 1 AND i.status = 'responding' THEN 2
        ELSE 1 END)
      WHEN 3 THEN 'on_scene' WHEN 2 THEN 'en_route' WHEN 1 THEN 'dispatched' END
    INTO v_work
    FROM public.emergency_incidents i
    CROSS JOIN LATERAL (SELECT CASE WHEN u.unit_code = ANY (i.assigned_units) THEN u.unit_code ELSE u.id::text END AS key) k
    WHERE (u.unit_code = ANY (i.assigned_units) OR u.id::text = ANY (i.assigned_units))
      AND i.status NOT IN ('resolved', 'closed')
      AND NOT coalesce(i.unit_progress -> k.key ? 'resolved', false);

    IF v_work IS NULL AND u.status IN ('dispatched', 'en_route', 'on_scene', 'busy') THEN
      v_work := 'available';
    END IF;
    IF v_work IS NOT NULL AND v_work IS DISTINCT FROM u.status THEN
      UPDATE public.emergency_units SET status = v_work, updated_at = now() WHERE id = u.id;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_unit_status(text[]) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.units_follow_incident()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.refresh_unit_status(NEW.assigned_units);
  ELSIF NEW.status IS DISTINCT FROM OLD.status OR NEW.assigned_units IS DISTINCT FROM OLD.assigned_units
     OR NEW.unit_progress IS DISTINCT FROM OLD.unit_progress THEN
    PERFORM public.refresh_unit_status(coalesce(OLD.assigned_units, '{}') || coalesce(NEW.assigned_units, '{}'));
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS units_follow_incident ON public.emergency_incidents;
CREATE TRIGGER units_follow_incident AFTER INSERT OR UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.units_follow_incident();

-- 4. The one button: on the way, at the scene, finished ----------------------------

-- For the unit's crew, and for dispatchers when the crew reports by radio. The
-- incident ends when its last unit finishes, so one service leaving does not
-- close it for the others. Sending the same step twice changes nothing.
CREATE OR REPLACE FUNCTION public.unit_step(
  p_incident uuid, p_unit text, p_step text, p_note text DEFAULT NULL, p_at timestamptz DEFAULT now())
RETURNS TABLE (applied boolean, incident_status text, previous_status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i record;
  u record;
  v_key text;
  v_mine jsonb;
  v_progress jsonb;
  v_status text;
  v_at timestamptz;
  v_steps text[] := ARRAY['responding', 'on_scene', 'resolved'];
BEGIN
  IF p_step IS NULL OR NOT p_step = ANY (v_steps) THEN
    RAISE EXCEPTION 'Unknown step' USING ERRCODE = '22023';
  END IF;
  SELECT id, unit_code, unit_name INTO u FROM public.emergency_units WHERE unit_code = p_unit OR id::text = p_unit LIMIT 1;
  IF u.id IS NULL OR NOT (public.is_member_of_unit(u.id) OR public.dispatches_every_service()) THEN
    RAISE EXCEPTION 'Only the unit''s crew or a dispatcher does this' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO i FROM public.emergency_incidents WHERE id = p_incident FOR UPDATE;
  v_key := CASE WHEN u.unit_code = ANY (i.assigned_units) THEN u.unit_code
                WHEN u.id::text = ANY (i.assigned_units) THEN u.id::text END;
  -- Taken off the incident, or joined to another one, meanwhile
  IF i.id IS NULL OR v_key IS NULL OR i.merged_into_id IS NOT NULL THEN
    RETURN QUERY SELECT false, i.status::text, i.status::text;
    RETURN;
  END IF;
  v_mine := coalesce(i.unit_progress -> v_key, '{}');
  -- Already there, or further on
  IF v_mine ?| v_steps[array_position(v_steps, p_step):] THEN
    RETURN QUERY SELECT true, i.status::text, i.status::text;
    RETURN;
  END IF;
  IF i.status IN ('resolved', 'closed') THEN
    RETURN QUERY SELECT p_step = 'resolved', i.status::text, i.status::text;
    RETURN;
  END IF;

  -- The time the crew pressed, also when it was sent later; never outside the incident
  v_at := greatest(least(coalesce(p_at, now()), now()), coalesce(i.dispatched_at, i.reported_at, now()));
  v_progress := i.unit_progress || jsonb_build_object(v_key, v_mine || jsonb_build_object(p_step, v_at));
  IF p_step = 'resolved' THEN
    v_status := CASE WHEN (SELECT bool_and(coalesce(v_progress -> a ? 'resolved', false)) FROM unnest(i.assigned_units) a)
                     THEN 'resolved' ELSE i.status END;
  ELSIF p_step = 'on_scene' THEN
    v_status := 'on_scene';
  ELSE
    v_status := CASE WHEN i.status = 'on_scene' THEN i.status ELSE 'responding' END;
  END IF;

  UPDATE public.emergency_incidents e SET
    unit_progress = v_progress,
    status = v_status,
    responded_at = CASE WHEN p_step = 'responding' THEN e.responded_at ELSE coalesce(e.responded_at, v_at) END,
    resolved_at = CASE WHEN v_status = 'resolved' THEN v_at ELSE e.resolved_at END,
    updated_at = now()
  WHERE e.id = i.id;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (i.id, auth.uid(), CASE p_step WHEN 'resolved' THEN 'complete_incident' WHEN 'on_scene' THEN 'on_scene' ELSE 'en_route' END,
    jsonb_strip_nulls(jsonb_build_object('unit_code', u.unit_code, 'unit_name', u.unit_name, 'notes', nullif(btrim(p_note), ''),
      'timestamp', v_at, 'by_dispatcher', CASE WHEN public.is_member_of_unit(u.id) THEN NULL ELSE true END)));

  RETURN QUERY SELECT true, v_status, i.status::text;
END;
$$;
REVOKE ALL ON FUNCTION public.unit_step(uuid, text, text, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unit_step(uuid, text, text, text, timestamptz) TO authenticated;

-- 5. Put the units right today: busy with an open incident, free without one -------
SELECT public.refresh_unit_status(ARRAY(SELECT unit_code FROM public.emergency_units));
