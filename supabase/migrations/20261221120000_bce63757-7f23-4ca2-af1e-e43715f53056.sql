-- Fire and ambulance units, and merging several reports of one incident.
--
-- Services: every unit now belongs to a service (police, fire or ambulance).
-- All three are dispatched from the same dispatch centre; the screens offer
-- fire units for fires and ambulances for medical calls. Existing units are
-- police units.
--
-- Merging: when several people report the same emergency, a dispatcher or
-- supervisor merges each extra report (the duplicate) into the main incident.
-- The duplicate is closed as merged and points to the main incident; its
-- units move to the main incident, which keeps the more urgent priority.
-- Its caller details, message and location stay on the duplicate, listed
-- under the main incident. A merge can be undone while the main incident is
-- still open: the report comes back as it was. Every merge and undo is
-- written to both incidents' history.

-- Services ------------------------------------------------------------------

ALTER TABLE public.emergency_units ADD COLUMN IF NOT EXISTS service text NOT NULL DEFAULT 'police';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'emergency_units_service_check') THEN
    ALTER TABLE public.emergency_units
      ADD CONSTRAINT emergency_units_service_check CHECK (service IN ('police', 'fire', 'ambulance'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS emergency_units_service_idx ON public.emergency_units (service);

-- Merging -------------------------------------------------------------------

ALTER TABLE public.emergency_incidents
  ADD COLUMN IF NOT EXISTS merged_into_id uuid REFERENCES public.emergency_incidents(id),
  ADD COLUMN IF NOT EXISTS merged_at timestamptz,
  ADD COLUMN IF NOT EXISTS merged_by uuid;
CREATE INDEX IF NOT EXISTS emergency_incidents_merged_into_idx
  ON public.emergency_incidents (merged_into_id) WHERE merged_into_id IS NOT NULL;

-- What each merge changed, so it can be undone
CREATE TABLE IF NOT EXISTS public.emergency_incident_merges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  duplicate_id uuid NOT NULL REFERENCES public.emergency_incidents(id) ON DELETE CASCADE,
  main_id uuid NOT NULL REFERENCES public.emergency_incidents(id) ON DELETE CASCADE,
  reason text,
  merged_by uuid NOT NULL,
  merged_at timestamptz NOT NULL DEFAULT now(),
  -- The duplicate as it was, and the units that were added to the main incident
  previous_status text NOT NULL,
  previous_units text[] NOT NULL DEFAULT '{}',
  moved_units text[] NOT NULL DEFAULT '{}',
  undone_by uuid,
  undone_at timestamptz,
  CHECK (duplicate_id <> main_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS emergency_incident_merges_active
  ON public.emergency_incident_merges (duplicate_id) WHERE undone_at IS NULL;
CREATE INDEX IF NOT EXISTS emergency_incident_merges_main_idx ON public.emergency_incident_merges (main_id);

ALTER TABLE public.emergency_incident_merges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Emergency staff read merges" ON public.emergency_incident_merges;
CREATE POLICY "Emergency staff read merges" ON public.emergency_incident_merges
  FOR SELECT TO authenticated USING (
    has_role(auth.uid(), 'police_operator'::app_role)
    OR has_role(auth.uid(), 'police_dispatcher'::app_role)
    OR has_role(auth.uid(), 'police_supervisor'::app_role)
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE OR REPLACE FUNCTION public.can_merge_incidents()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT has_role(auth.uid(), 'police_dispatcher'::app_role)
      OR has_role(auth.uid(), 'police_supervisor'::app_role)
      OR has_role(auth.uid(), 'admin'::app_role)
$$;

-- A merged report stays as it was merged; only merging and undoing change it
CREATE OR REPLACE FUNCTION public.emergency_incidents_merge_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('emergency.merging', true) = 'on' THEN
    RETURN NEW;
  END IF;
  IF NEW.merged_into_id IS DISTINCT FROM OLD.merged_into_id
     OR NEW.merged_at IS DISTINCT FROM OLD.merged_at
     OR NEW.merged_by IS DISTINCT FROM OLD.merged_by THEN
    RAISE EXCEPTION 'Use merge or undo merge to change this';
  END IF;
  IF OLD.merged_into_id IS NOT NULL AND (
       NEW.status IS DISTINCT FROM OLD.status
       OR NEW.assigned_units IS DISTINCT FROM OLD.assigned_units
       OR NEW.priority_level IS DISTINCT FROM OLD.priority_level) THEN
    RAISE EXCEPTION 'This report was merged into another incident: undo the merge first';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS emergency_incidents_merge_guard ON public.emergency_incidents;
CREATE TRIGGER emergency_incidents_merge_guard
  BEFORE UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.emergency_incidents_merge_guard();

-- Merge a duplicate report into the main incident
CREATE OR REPLACE FUNCTION public.merge_incidents(p_duplicate_id uuid, p_main_id uuid, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  d public.emergency_incidents%ROWTYPE;
  m public.emergency_incidents%ROWTYPE;
  v_moved text[];
BEGIN
  IF NOT public.can_merge_incidents() THEN
    RAISE EXCEPTION 'Only dispatchers and supervisors merge reports';
  END IF;
  IF p_duplicate_id = p_main_id THEN
    RAISE EXCEPTION 'A report cannot be merged into itself';
  END IF;
  -- Lock both, always in the same order
  PERFORM 1 FROM public.emergency_incidents WHERE id IN (p_duplicate_id, p_main_id) ORDER BY id FOR UPDATE;
  SELECT * INTO d FROM public.emergency_incidents WHERE id = p_duplicate_id;
  SELECT * INTO m FROM public.emergency_incidents WHERE id = p_main_id;
  IF d.id IS NULL OR m.id IS NULL THEN
    RAISE EXCEPTION 'Incident not found';
  END IF;
  IF d.merged_into_id IS NOT NULL THEN
    RAISE EXCEPTION 'This report is already merged';
  END IF;
  IF m.merged_into_id IS NOT NULL THEN
    RAISE EXCEPTION 'The main incident was itself merged: merge into the incident it was merged into';
  END IF;
  IF m.status IN ('resolved', 'closed') THEN
    RAISE EXCEPTION 'The main incident is closed';
  END IF;
  IF d.status IN ('resolved', 'closed') THEN
    RAISE EXCEPTION 'This report is already closed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.emergency_incidents WHERE merged_into_id = p_duplicate_id) THEN
    RAISE EXCEPTION 'Other reports were merged into this one: merge the other incident into it instead';
  END IF;

  v_moved := ARRAY(
    SELECT u FROM unnest(coalesce(d.assigned_units, '{}')) AS u
    WHERE NOT (u = ANY (coalesce(m.assigned_units, '{}')))
  );

  PERFORM set_config('emergency.merging', 'on', true);
  UPDATE public.emergency_incidents SET
    assigned_units = coalesce(assigned_units, '{}') || v_moved,
    priority_level = least(priority_level, d.priority_level)
  WHERE id = p_main_id;
  UPDATE public.emergency_incidents SET
    merged_into_id = p_main_id,
    merged_at = now(),
    merged_by = auth.uid(),
    status = 'closed',
    closed_at = now(),
    assigned_units = '{}'
  WHERE id = p_duplicate_id;
  PERFORM set_config('emergency.merging', 'off', true);

  INSERT INTO public.emergency_incident_merges
    (duplicate_id, main_id, reason, merged_by, previous_status, previous_units, moved_units)
  VALUES (p_duplicate_id, p_main_id, nullif(btrim(p_reason), ''), auth.uid(), d.status, coalesce(d.assigned_units, '{}'), v_moved);

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details) VALUES
    (p_duplicate_id, auth.uid(), 'merged_into',
     jsonb_build_object('main_id', p_main_id, 'main_number', m.incident_number, 'reason', nullif(btrim(p_reason), ''),
                        'previous_status', d.status, 'moved_units', to_jsonb(v_moved))),
    (p_main_id, auth.uid(), 'report_merged',
     jsonb_build_object('duplicate_id', p_duplicate_id, 'duplicate_number', d.incident_number, 'reason', nullif(btrim(p_reason), ''),
                        'moved_units', to_jsonb(v_moved)));
END;
$$;

-- Undo a merge while the main incident is still open
CREATE OR REPLACE FUNCTION public.unmerge_incident(p_duplicate_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  g public.emergency_incident_merges%ROWTYPE;
  m public.emergency_incidents%ROWTYPE;
  d public.emergency_incidents%ROWTYPE;
BEGIN
  IF NOT public.can_merge_incidents() THEN
    RAISE EXCEPTION 'Only dispatchers and supervisors undo a merge';
  END IF;
  SELECT * INTO g FROM public.emergency_incident_merges
  WHERE duplicate_id = p_duplicate_id AND undone_at IS NULL FOR UPDATE;
  IF g.id IS NULL THEN
    RAISE EXCEPTION 'This report is not merged';
  END IF;
  PERFORM 1 FROM public.emergency_incidents WHERE id IN (g.duplicate_id, g.main_id) ORDER BY id FOR UPDATE;
  SELECT * INTO m FROM public.emergency_incidents WHERE id = g.main_id;
  SELECT * INTO d FROM public.emergency_incidents WHERE id = g.duplicate_id;
  IF m.status IN ('resolved', 'closed') THEN
    RAISE EXCEPTION 'The main incident is closed: the merge can no longer be undone';
  END IF;

  PERFORM set_config('emergency.merging', 'on', true);
  -- Units that came with the report go back to it
  UPDATE public.emergency_incidents SET
    assigned_units = ARRAY(SELECT u FROM unnest(coalesce(assigned_units, '{}')) AS u WHERE NOT (u = ANY (g.moved_units)))
  WHERE id = g.main_id;
  UPDATE public.emergency_incidents SET
    merged_into_id = NULL, merged_at = NULL, merged_by = NULL,
    closed_at = NULL,
    assigned_units = g.previous_units
  WHERE id = g.duplicate_id;
  -- Separately, as giving units to an incident with none marks it dispatched
  UPDATE public.emergency_incidents SET status = g.previous_status WHERE id = g.duplicate_id;
  PERFORM set_config('emergency.merging', 'off', true);

  UPDATE public.emergency_incident_merges SET undone_at = now(), undone_by = auth.uid() WHERE id = g.id;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details) VALUES
    (g.duplicate_id, auth.uid(), 'merge_undone',
     jsonb_build_object('main_id', g.main_id, 'main_number', m.incident_number, 'restored_status', g.previous_status)),
    (g.main_id, auth.uid(), 'merged_report_removed',
     jsonb_build_object('duplicate_id', g.duplicate_id, 'duplicate_number', d.incident_number, 'returned_units', to_jsonb(g.moved_units)));
END;
$$;

-- Open reports of the same type within 500 m and 30 minutes: possibly the same emergency
CREATE OR REPLACE FUNCTION public.possible_duplicate_incidents(p_incident_id uuid)
RETURNS TABLE (
  id uuid, incident_number text, emergency_type text, status text, priority_level integer,
  reported_at timestamptz, location_address text, distance_m integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH me AS (
    SELECT * FROM public.emergency_incidents WHERE emergency_incidents.id = p_incident_id
  ), near AS (
    SELECT o.*,
      (2 * 6371000 * asin(sqrt(
        power(sin(radians((o.location_latitude - me.location_latitude)::float8) / 2), 2)
        + cos(radians(me.location_latitude::float8)) * cos(radians(o.location_latitude::float8))
          * power(sin(radians((o.location_longitude - me.location_longitude)::float8) / 2), 2)
      )))::float8 AS dist
    FROM public.emergency_incidents o, me
    WHERE public.can_merge_incidents()
      AND o.id <> me.id
      AND o.merged_into_id IS NULL
      AND me.merged_into_id IS NULL
      AND o.status NOT IN ('resolved', 'closed')
      AND o.emergency_type = me.emergency_type
      AND o.location_latitude IS NOT NULL AND me.location_latitude IS NOT NULL
      AND abs(extract(epoch FROM (o.reported_at - me.reported_at))) <= 30 * 60
  )
  SELECT near.id, near.incident_number, near.emergency_type, near.status, near.priority_level,
         near.reported_at, near.location_address, round(near.dist)::integer
  FROM near WHERE near.dist <= 500
  ORDER BY near.dist, near.reported_at
$$;

REVOKE EXECUTE ON FUNCTION public.merge_incidents(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.unmerge_incident(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.possible_duplicate_incidents(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_merge_incidents() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_incidents(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unmerge_incident(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.possible_duplicate_incidents(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_merge_incidents() TO authenticated;
