-- Fire brigade and ambulance roles, and one shared dispatch centre.
--
-- The dispatch centre serves police, fire brigade and ambulances. Dispatchers
-- (police_dispatcher) are shared by the three. Responders (police_operator) and
-- supervisors (police_supervisor) now belong to one service, kept in
-- user_roles.service; none means police, as every existing account was. A
-- supervisor whose service is 'centre' is the manager of the dispatch centre.
-- The names of the roles in the database stay as they are, so that every rule
-- that already names them keeps working; the app shows a name per service.
--
-- What each may see and do, on top of the existing rules:
--   Dispatchers, system admins: every incident. They do not see evidence or a
--     service's own notes (system admins do).
--   Responders and supervisors: the incidents that concern their service, and
--     only their own service's units, evidence and notes.
--   Centre manager: every incident, without the caller's details, evidence or
--     services' notes. Decides backup requests nobody answered in 5 minutes.
--   Backup: decided by a supervisor of the service that would send the unit.
--     Where lives are at risk the dispatcher sends it at once and that service's
--     supervisors review it afterwards.

-- 1. The service of each responder and supervisor ---------------------------

ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS service text;
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_service_check;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_service_check CHECK (
  service IS NULL
  OR (role = 'police_operator'::app_role AND service IN ('police', 'fire', 'ambulance'))
  OR (role = 'police_supervisor'::app_role AND service IN ('police', 'fire', 'ambulance', 'centre'))
);
COMMENT ON COLUMN public.user_roles.service IS
  'Service of an emergency responder or supervisor: police (also when empty), fire, ambulance; centre = dispatch centre manager';

-- Responders whose units all belong to the fire brigade or to ambulances work for that service
UPDATE public.user_roles ur SET service = u.service
FROM (
  SELECT m.officer_id, min(eu.service) AS service
  FROM public.emergency_unit_members m JOIN public.emergency_units eu ON eu.id = m.unit_id
  GROUP BY m.officer_id
  HAVING count(DISTINCT eu.service) = 1 AND min(eu.service) IN ('fire', 'ambulance')
) u
WHERE ur.user_id = u.officer_id AND ur.role = 'police_operator'::app_role AND ur.service IS NULL;

-- The services a person works for (a centre manager works for none of them)
CREATE OR REPLACE FUNCTION public.emergency_services_of(p_user uuid)
RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT coalesce(array_agg(DISTINCT coalesce(service, 'police')), '{}')
  FROM public.user_roles
  WHERE user_id = p_user
    AND role IN ('police_operator'::app_role, 'police_supervisor'::app_role)
    AND coalesce(service, 'police') <> 'centre'
$$;

CREATE OR REPLACE FUNCTION public.my_emergency_services()
RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT public.emergency_services_of(auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.is_centre_manager(p_user uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = p_user AND role = 'police_supervisor'::app_role AND service = 'centre')
$$;

-- Dispatchers, the centre manager and system admins see the incidents of every service
CREATE OR REPLACE FUNCTION public.sees_every_service()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = auth.uid()
                   AND (role IN ('admin'::app_role, 'police_dispatcher'::app_role)
                        OR (role = 'police_supervisor'::app_role AND service = 'centre')))
$$;

-- Dispatchers and system admins act on the incidents of every service
CREATE OR REPLACE FUNCTION public.dispatches_every_service()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = auth.uid() AND role IN ('admin'::app_role, 'police_dispatcher'::app_role))
$$;

CREATE OR REPLACE FUNCTION public.is_emergency_staff(p_user uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = p_user
                   AND role IN ('police_operator'::app_role, 'police_dispatcher'::app_role, 'police_supervisor'::app_role))
$$;

-- The service a country-wide supervisor leads (police, fire or ambulance), if any
CREATE OR REPLACE FUNCTION public.national_supervisor_service(p_user uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT coalesce(ur.service, 'police')
  FROM public.user_roles ur JOIN public.user_role_metadata m ON m.user_role_id = ur.id
  WHERE ur.user_id = p_user AND ur.role = 'police_supervisor'::app_role
    AND m.scope_type = 'national' AND coalesce(ur.service, 'police') <> 'centre'
  LIMIT 1
$$;

-- Police only, as its name says: police settings stay with the police
CREATE OR REPLACE FUNCTION public.is_national_police_supervisor(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT coalesce(public.national_supervisor_service(_user_id) = 'police', false) $$;

-- Who gives out emergency roles: each service's country-wide supervisor its own
-- staff; dispatchers are named by the centre manager or the police's. Only
-- system admins name a centre manager.
CREATE OR REPLACE FUNCTION public.can_manage_emergency_role(p_user uuid, p_role app_role, p_service text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT coalesce(CASE
    WHEN p_role IN ('police_operator'::app_role, 'police_supervisor'::app_role)
      THEN coalesce(p_service, 'police') = public.national_supervisor_service(p_user)
    WHEN p_role = 'police_dispatcher'::app_role
      THEN public.is_centre_manager(p_user) OR public.is_national_police_supervisor(p_user)
    ELSE false END, false)
$$;

DROP POLICY IF EXISTS "Police supervisors can manage police roles" ON public.user_roles;
DROP POLICY IF EXISTS "Emergency leads manage their staff's roles" ON public.user_roles;
CREATE POLICY "Emergency leads manage their staff's roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.can_manage_emergency_role(auth.uid(), role, service))
  WITH CHECK (public.can_manage_emergency_role(auth.uid(), role, service));

-- Every supervisor sees who works for their service, to form its units
DROP POLICY IF EXISTS "Supervisors see their service's staff" ON public.user_roles;
CREATE POLICY "Supervisors see their service's staff" ON public.user_roles
  FOR SELECT TO authenticated
  USING (role IN ('police_operator'::app_role, 'police_supervisor'::app_role)
         AND public.has_role(auth.uid(), 'police_supervisor'::app_role)
         AND coalesce(service, 'police') = ANY ((SELECT public.my_emergency_services())::text[]));

DROP POLICY IF EXISTS "Police supervisors can manage police role scopes" ON public.user_role_metadata;
DROP POLICY IF EXISTS "Emergency leads manage their staff's areas" ON public.user_role_metadata;
CREATE POLICY "Emergency leads manage their staff's areas" ON public.user_role_metadata
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.id = user_role_metadata.user_role_id
                 AND public.can_manage_emergency_role(auth.uid(), ur.role, ur.service)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.id = user_role_metadata.user_role_id
                 AND public.can_manage_emergency_role(auth.uid(), ur.role, ur.service)));

-- 2. Which services an incident concerns ------------------------------------

-- The same table as src/lib/emergencyServices.ts
CREATE OR REPLACE FUNCTION public.services_for_emergency(p_type text)
RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
  SELECT CASE p_type
    WHEN 'fire' THEN ARRAY['fire', 'ambulance']
    WHEN 'medical' THEN ARRAY['ambulance']
    WHEN 'accident' THEN ARRAY['ambulance', 'police']
    WHEN 'rescue' THEN ARRAY['fire', 'ambulance']
    WHEN 'natural_disaster' THEN ARRAY['fire', 'ambulance', 'police']
    ELSE ARRAY['police'] END
$$;

-- Units are kept by code, and by id in some older incidents
CREATE OR REPLACE FUNCTION public.services_of_units(p_units text[])
RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT coalesce(array_agg(DISTINCT service), '{}') FROM public.emergency_units
  WHERE unit_code = ANY (p_units) OR id::text = ANY (p_units)
$$;

ALTER TABLE public.emergency_incidents
  ADD COLUMN IF NOT EXISTS services text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS attended_services text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS hazards text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS backup_service text;
ALTER TABLE public.emergency_incidents DROP CONSTRAINT IF EXISTS emergency_incidents_hazards_check;
ALTER TABLE public.emergency_incidents ADD CONSTRAINT emergency_incidents_hazards_check
  CHECK (hazards <@ ARRAY['weapon', 'fire', 'gas', 'contagion', 'trapped']);
ALTER TABLE public.emergency_incidents DROP CONSTRAINT IF EXISTS emergency_incidents_backup_service_check;
ALTER TABLE public.emergency_incidents ADD CONSTRAINT emergency_incidents_backup_service_check
  CHECK (backup_service IS NULL OR backup_service IN ('police', 'fire', 'ambulance'));
-- 'escalated' was missing, so passing a request on to a supervisor was refused
ALTER TABLE public.emergency_incidents DROP CONSTRAINT IF EXISTS emergency_incidents_backup_request_status_check;
ALTER TABLE public.emergency_incidents ADD CONSTRAINT emergency_incidents_backup_request_status_check
  CHECK (backup_request_status IN ('pending', 'acknowledged', 'escalated', 'approved', 'denied', 'fulfilled', 'cancelled'));

COMMENT ON COLUMN public.emergency_incidents.services IS
  'Services that see this incident: those of the units sent, or those its type calls for until a unit is sent, and the one asked for backup. Kept by a trigger.';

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
  NEW.services := ARRAY(SELECT DISTINCT s FROM unnest(v) s ORDER BY s);
  RETURN NEW;
END;
$$;

-- What the person signed in may change on an incident
CREATE OR REPLACE FUNCTION public.check_incident_service()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_mine text[];
  v_changed text[];
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;

  -- Backup is decided through decide_backup(), which checks who may
  IF current_setting('emergency.backup', true) IS DISTINCT FROM 'on'
     AND NOT public.has_role(auth.uid(), 'admin'::app_role)
     AND (NEW.backup_approved_by IS DISTINCT FROM OLD.backup_approved_by
          OR NEW.backup_service IS DISTINCT FROM OLD.backup_service
          OR (NEW.backup_request_status IS DISTINCT FROM OLD.backup_request_status
              AND NEW.backup_request_status IN ('approved', 'denied', 'escalated', 'fulfilled'))) THEN
    RAISE EXCEPTION 'Backup is decided by a supervisor of the service that sends it' USING ERRCODE = '42501';
  END IF;

  IF public.dispatches_every_service() OR current_setting('emergency.backup', true) = 'on' THEN
    RETURN NEW;
  END IF;

  v_mine := public.my_emergency_services();
  IF NOT OLD.services && v_mine THEN
    RAISE EXCEPTION 'This incident belongs to another service' USING ERRCODE = '42501';
  END IF;

  -- A service moves its own units only (merging reports moves them all together)
  IF NEW.assigned_units IS DISTINCT FROM OLD.assigned_units
     AND current_setting('emergency.merging', true) IS DISTINCT FROM 'on' THEN
    v_changed := ARRAY(
      (SELECT unnest(NEW.assigned_units) EXCEPT SELECT unnest(OLD.assigned_units))
      UNION
      (SELECT unnest(OLD.assigned_units) EXCEPT SELECT unnest(NEW.assigned_units)));
    IF NOT public.services_of_units(v_changed) <@ v_mine THEN
      RAISE EXCEPTION 'You can only move units of your own service' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_incident_service ON public.emergency_incidents;
CREATE TRIGGER check_incident_service BEFORE UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.check_incident_service();
-- Triggers run in name order: this one last, after the others have set the units
DROP TRIGGER IF EXISTS zz_set_incident_services ON public.emergency_incidents;
CREATE TRIGGER zz_set_incident_services BEFORE INSERT OR UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.set_incident_services();

-- Work out the services of existing incidents
UPDATE public.emergency_incidents i SET
  services = CASE WHEN cardinality(public.services_of_units(i.assigned_units)) > 0
                  THEN public.services_of_units(i.assigned_units)
                  ELSE public.services_for_emergency(i.emergency_type) END,
  backup_service = CASE WHEN i.backup_requested THEN coalesce(
    (SELECT service FROM public.emergency_units WHERE unit_code = i.backup_requesting_unit LIMIT 1), 'police') END
WHERE i.services = '{}';
CREATE INDEX IF NOT EXISTS emergency_incidents_services_idx ON public.emergency_incidents USING gin (services);

-- A unit moved to another service takes its open incidents with it
CREATE OR REPLACE FUNCTION public.refresh_incident_services()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  PERFORM set_config('emergency.backup', 'on', true);
  UPDATE public.emergency_incidents SET updated_at = now()
  WHERE NEW.unit_code = ANY (assigned_units) AND status NOT IN ('resolved', 'closed');
  PERFORM set_config('emergency.backup', 'off', true);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS refresh_incident_services ON public.emergency_units;
CREATE TRIGGER refresh_incident_services AFTER UPDATE OF service ON public.emergency_units
  FOR EACH ROW WHEN (NEW.service IS DISTINCT FROM OLD.service)
  EXECUTE FUNCTION public.refresh_incident_services();

-- 3. Who sees what -----------------------------------------------------------
-- Restrictive policies narrow the existing ones; they give nobody new access.

DROP POLICY IF EXISTS "Each service sees its incidents" ON public.emergency_incidents;
CREATE POLICY "Each service sees its incidents" ON public.emergency_incidents
  AS RESTRICTIVE FOR SELECT USING (
    (SELECT public.sees_every_service()) OR services && (SELECT public.my_emergency_services())::text[]);
DROP POLICY IF EXISTS "Each service changes its incidents" ON public.emergency_incidents;
CREATE POLICY "Each service changes its incidents" ON public.emergency_incidents
  AS RESTRICTIVE FOR UPDATE USING (
    (SELECT public.dispatches_every_service()) OR services && (SELECT public.my_emergency_services())::text[])
  WITH CHECK (true);

-- Whether the person signed in may see this incident
CREATE OR REPLACE FUNCTION public.can_see_incident(p_incident uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.sees_every_service() OR EXISTS (
    SELECT 1 FROM public.emergency_incidents WHERE id = p_incident AND services && public.my_emergency_services())
$$;

-- For the server functions, which act with the service key: what a person may
-- read of each incident. The caller's name and phone are for dispatchers, and
-- for the services attending while the incident is open.
CREATE OR REPLACE FUNCTION public.incident_access(p_user uuid, p_incidents uuid[])
RETURNS TABLE (id uuid, can_read boolean, can_read_details boolean, can_read_caller boolean, can_work boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH who AS (
    SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user
                   AND role IN ('admin'::app_role, 'police_dispatcher'::app_role)) AS centre,
           public.is_centre_manager(p_user) AS manager,
           public.emergency_services_of(p_user) AS services
  )
  SELECT i.id,
         w.centre OR w.manager OR i.services && w.services,
         w.centre OR i.services && w.services,
         w.centre OR (i.services && w.services AND i.status NOT IN ('resolved', 'closed')),
         w.centre OR i.services && w.services
  FROM public.emergency_incidents i, who w
  WHERE i.id = ANY (p_incidents)
$$;

-- Notes and evidence belong to the service that made them
ALTER TABLE public.emergency_incident_logs ADD COLUMN IF NOT EXISTS service text;
ALTER TABLE public.incident_evidence ADD COLUMN IF NOT EXISTS service text;
COMMENT ON COLUMN public.emergency_incident_logs.service IS 'Only this service sees the entry; empty = everyone attending';

CREATE OR REPLACE FUNCTION public.set_log_service()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.action IN ('field_note_added', 'evidence_uploaded') THEN
    NEW.service := coalesce((public.emergency_services_of(NEW.user_id))[1], 'police');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS set_log_service ON public.emergency_incident_logs;
CREATE TRIGGER set_log_service BEFORE INSERT ON public.emergency_incident_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_log_service();

CREATE OR REPLACE FUNCTION public.set_evidence_service()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  NEW.service := coalesce((public.emergency_services_of(NEW.officer_id))[1], 'police');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS set_evidence_service ON public.incident_evidence;
CREATE TRIGGER set_evidence_service BEFORE INSERT ON public.incident_evidence
  FOR EACH ROW EXECUTE FUNCTION public.set_evidence_service();

UPDATE public.incident_evidence e SET service = coalesce((public.emergency_services_of(e.officer_id))[1], 'police')
WHERE e.service IS NULL;
UPDATE public.emergency_incident_logs l SET service = coalesce((public.emergency_services_of(l.user_id))[1], 'police')
WHERE l.service IS NULL AND l.action IN ('field_note_added', 'evidence_uploaded');

-- emergency_incidents.field_notes held the latest field note where every service
-- would read it. The activity log has every note; keep any that is only there.
INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
SELECT i.id, a.user_id, 'field_note_added', jsonb_build_object('notes', i.field_notes, 'note_type', 'field')
FROM public.emergency_incidents i
CROSS JOIN LATERAL (SELECT l.user_id FROM public.emergency_incident_logs l
                    WHERE l.incident_id = i.id AND l.user_id IS NOT NULL ORDER BY l.timestamp DESC LIMIT 1) a
WHERE i.field_notes IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM public.emergency_incident_logs l
  WHERE l.incident_id = i.id AND l.details ->> 'notes' = i.field_notes);
UPDATE public.emergency_incidents i SET field_notes = NULL
WHERE i.field_notes IS NOT NULL AND EXISTS (
  SELECT 1 FROM public.emergency_incident_logs l
  WHERE l.incident_id = i.id AND l.details ->> 'notes' = i.field_notes);

DROP POLICY IF EXISTS "Each service sees its own notes" ON public.emergency_incident_logs;
CREATE POLICY "Each service sees its own notes" ON public.emergency_incident_logs
  AS RESTRICTIVE FOR SELECT USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR (public.can_see_incident(incident_id)
        AND (service IS NULL OR service = ANY ((SELECT public.my_emergency_services())::text[]))));
DROP POLICY IF EXISTS "Entries only on incidents one sees" ON public.emergency_incident_logs;
CREATE POLICY "Entries only on incidents one sees" ON public.emergency_incident_logs
  AS RESTRICTIVE FOR INSERT WITH CHECK (public.can_see_incident(incident_id));

DROP POLICY IF EXISTS "Each service sees its own evidence" ON public.incident_evidence;
CREATE POLICY "Each service sees its own evidence" ON public.incident_evidence
  AS RESTRICTIVE FOR ALL USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR service = ANY ((SELECT public.my_emergency_services())::text[]))
  WITH CHECK (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR (service = ANY ((SELECT public.my_emergency_services())::text[]) AND public.can_see_incident(incident_id)));
DROP POLICY IF EXISTS "Police admins can delete evidence" ON public.incident_evidence;
CREATE POLICY "Police admins can delete evidence" ON public.incident_evidence
  FOR DELETE USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR service = public.national_supervisor_service(auth.uid()));

-- The photos themselves: whoever may see the record, and whoever has just uploaded one
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Police can view evidence files" ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS "Each service sees its own evidence files" ON storage.objects';
    EXECUTE $p$CREATE POLICY "Each service sees its own evidence files" ON storage.objects FOR SELECT USING (
      bucket_id = 'incident-evidence' AND (
        public.has_role(auth.uid(), 'admin'::app_role)
        OR (public.is_emergency_staff(auth.uid()) AND owner = auth.uid())
        OR EXISTS (SELECT 1 FROM public.incident_evidence e WHERE e.file_path = storage.objects.name)))$p$;
  END IF;
END $$;

DROP POLICY IF EXISTS "Backup answers of incidents one sees" ON public.backup_acknowledgments;
CREATE POLICY "Backup answers of incidents one sees" ON public.backup_acknowledgments
  AS RESTRICTIVE FOR ALL USING (public.can_see_incident(incident_id)) WITH CHECK (public.can_see_incident(incident_id));
DROP POLICY IF EXISTS "Merges of incidents one sees" ON public.emergency_incident_merges;
CREATE POLICY "Merges of incidents one sees" ON public.emergency_incident_merges
  AS RESTRICTIVE FOR SELECT USING (public.can_see_incident(main_id) OR public.can_see_incident(duplicate_id));

-- Units, their members and messages
DROP POLICY IF EXISTS "Admins and dispatchers can view all units" ON public.emergency_units;
CREATE POLICY "Admins and dispatchers can view all units" ON public.emergency_units
  FOR SELECT USING (
    (SELECT public.sees_every_service()) OR service = (SELECT public.national_supervisor_service(auth.uid())));
DROP POLICY IF EXISTS "Each service sees its own units" ON public.emergency_units;
CREATE POLICY "Each service sees its own units" ON public.emergency_units
  AS RESTRICTIVE FOR SELECT USING (
    (SELECT public.sees_every_service()) OR service = ANY ((SELECT public.my_emergency_services())::text[]));
DROP POLICY IF EXISTS "Each service creates its own units" ON public.emergency_units;
CREATE POLICY "Each service creates its own units" ON public.emergency_units
  AS RESTRICTIVE FOR INSERT WITH CHECK (
    public.has_role(auth.uid(), 'admin'::app_role) OR service = ANY ((SELECT public.my_emergency_services())::text[]));
DROP POLICY IF EXISTS "Each service changes its own units" ON public.emergency_units;
CREATE POLICY "Each service changes its own units" ON public.emergency_units
  AS RESTRICTIVE FOR UPDATE USING (
    public.has_role(auth.uid(), 'admin'::app_role) OR service = ANY ((SELECT public.my_emergency_services())::text[]));
DROP POLICY IF EXISTS "Each service deletes its own units" ON public.emergency_units;
CREATE POLICY "Each service deletes its own units" ON public.emergency_units
  AS RESTRICTIVE FOR DELETE USING (
    public.has_role(auth.uid(), 'admin'::app_role) OR service = ANY ((SELECT public.my_emergency_services())::text[]));

CREATE OR REPLACE FUNCTION public.is_unit_of_my_service(p_unit uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.emergency_units WHERE id = p_unit AND service = ANY (public.my_emergency_services()))
$$;

DROP POLICY IF EXISTS "Each service sees its own members" ON public.emergency_unit_members;
CREATE POLICY "Each service sees its own members" ON public.emergency_unit_members
  AS RESTRICTIVE FOR SELECT USING ((SELECT public.sees_every_service()) OR public.is_unit_of_my_service(unit_id));
DROP POLICY IF EXISTS "Each service adds its own members" ON public.emergency_unit_members;
CREATE POLICY "Each service adds its own members" ON public.emergency_unit_members
  AS RESTRICTIVE FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_unit_of_my_service(unit_id));
DROP POLICY IF EXISTS "Each service changes its own members" ON public.emergency_unit_members;
CREATE POLICY "Each service changes its own members" ON public.emergency_unit_members
  AS RESTRICTIVE FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_unit_of_my_service(unit_id));
DROP POLICY IF EXISTS "Each service removes its own members" ON public.emergency_unit_members;
CREATE POLICY "Each service removes its own members" ON public.emergency_unit_members
  AS RESTRICTIVE FOR DELETE USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_unit_of_my_service(unit_id));

DROP POLICY IF EXISTS "Messages of one's own service" ON public.unit_messages;
CREATE POLICY "Messages of one's own service" ON public.unit_messages
  AS RESTRICTIVE FOR ALL
  USING ((SELECT public.dispatches_every_service()) OR sender_id = auth.uid() OR public.is_unit_of_my_service(unit_id))
  WITH CHECK ((SELECT public.dispatches_every_service()) OR public.is_unit_of_my_service(unit_id));
DROP POLICY IF EXISTS "Communications of one's own service" ON public.unit_communications;
CREATE POLICY "Communications of one's own service" ON public.unit_communications
  AS RESTRICTIVE FOR SELECT USING (
    (SELECT public.dispatches_every_service())
    OR from_user_id = auth.uid() OR to_user_id = auth.uid()
    OR public.is_unit_of_my_service(from_unit_id)
    OR public.is_unit_of_my_service(nullif(metadata ->> 'target_unit_id', '')::uuid));

-- Text messages waiting to be sent carry callers' numbers
DROP POLICY IF EXISTS "Police staff can manage SMS fallback" ON public.sms_fallback_queue;
DROP POLICY IF EXISTS "Dispatchers manage SMS fallback" ON public.sms_fallback_queue;
CREATE POLICY "Dispatchers manage SMS fallback" ON public.sms_fallback_queue
  FOR ALL USING ((SELECT public.dispatches_every_service()));

-- Responders, supervisors and the centre manager see their colleagues' profiles,
-- not citizens': the name of a caller comes with the incident, while it is open.
DROP POLICY IF EXISTS "Police staff can view profiles" ON public.profiles;
CREATE POLICY "Police staff can view profiles" ON public.profiles
  FOR SELECT USING (
    (SELECT public.dispatches_every_service())
    OR ((SELECT public.is_emergency_staff(auth.uid())) AND public.is_emergency_staff(user_id)));

-- Unit members are responders of the unit's own service
CREATE OR REPLACE FUNCTION public.check_unit_assignment_role()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_service text := (SELECT service FROM public.emergency_units WHERE id = NEW.unit_id);
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = NEW.officer_id AND role = 'police_operator'::app_role) THEN
    RAISE EXCEPTION 'Only responders can be members of a unit; supervisors and dispatchers work with every unit';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = NEW.officer_id AND role = 'police_operator'::app_role
                   AND coalesce(service, 'police') = v_service) THEN
    RAISE EXCEPTION 'This person works for another service than the unit';
  END IF;
  RETURN NEW;
END;
$$;

-- Supervisors reopen and oversee; the centre manager only decides unanswered backup
CREATE OR REPLACE FUNCTION public.can_merge_incidents()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.dispatches_every_service() OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid()
      AND role = 'police_supervisor'::app_role AND coalesce(service, 'police') <> 'centre')
$$;

-- 4. Backup -------------------------------------------------------------------

-- Supervisors of a service (or managers of the centre) for a city
CREATE OR REPLACE FUNCTION public.emergency_supervisors(p_service text, p_city text, p_region text)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT ur.user_id FROM public.user_roles ur
  WHERE ur.role = 'police_supervisor'::app_role AND coalesce(ur.service, 'police') = p_service
    AND (NOT EXISTS (SELECT 1 FROM public.user_role_metadata m WHERE m.user_role_id = ur.id)
         OR EXISTS (SELECT 1 FROM public.user_role_metadata m WHERE m.user_role_id = ur.id
                    AND (m.scope_type = 'national'
                         OR p_city IS NULL
                         OR lower(m.scope_value) IN (lower(p_city), lower(p_region)))))
$$;

-- Who may decide this request: a supervisor of the service that would send the
-- unit; the centre manager once it was passed on or nobody answered in 5 minutes
CREATE OR REPLACE FUNCTION public.can_decide_backup(p_incident uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emergency_incidents i
    WHERE i.id = p_incident AND i.backup_requested
      AND coalesce(i.backup_request_status, 'pending') IN ('pending', 'acknowledged', 'escalated')
      AND (public.has_role(auth.uid(), 'admin'::app_role)
           OR EXISTS (SELECT 1 FROM public.user_roles ur
                      WHERE ur.user_id = auth.uid() AND ur.role = 'police_supervisor'::app_role
                        AND coalesce(ur.service, 'police') = coalesce(i.backup_service, 'police'))
           OR (public.is_centre_manager(auth.uid())
               AND (i.backup_request_status = 'escalated' OR i.backup_requested_at <= now() - interval '5 minutes'))))
$$;

-- What the person signed in may do with a backup request
CREATE OR REPLACE FUNCTION public.backup_options(p_incident uuid)
RETURNS TABLE (service text, status text, requested_at timestamptz, can_decide boolean, can_send_now boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT coalesce(i.backup_service, 'police'), coalesce(i.backup_request_status, 'pending'), i.backup_requested_at,
         public.can_decide_backup(i.id),
         public.dispatches_every_service() AND i.backup_requested
           AND coalesce(i.backup_request_status, 'pending') IN ('pending', 'acknowledged', 'escalated')
  FROM public.emergency_incidents i
  WHERE i.id = p_incident AND public.can_see_incident(i.id)
$$;

CREATE OR REPLACE FUNCTION public.decide_backup(
  p_incident uuid, p_approve boolean, p_reason text DEFAULT NULL, p_title text DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i public.emergency_incidents%ROWTYPE;
  v_status text := CASE WHEN p_approve THEN 'approved' ELSE 'denied' END;
BEGIN
  SELECT * INTO i FROM public.emergency_incidents WHERE id = p_incident FOR UPDATE;
  IF i.id IS NULL OR NOT public.can_decide_backup(p_incident) THEN
    RAISE EXCEPTION 'Backup is decided by a supervisor of the service that sends it' USING ERRCODE = '42501';
  END IF;
  IF NOT p_approve AND nullif(btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Give a reason to refuse backup';
  END IF;

  PERFORM set_config('emergency.backup', 'on', true);
  UPDATE public.emergency_incidents SET
    backup_request_status = v_status,
    backup_approved_by = CASE WHEN p_approve THEN auth.uid() END,
    backup_approved_at = CASE WHEN p_approve THEN now() END,
    backup_denied_reason = CASE WHEN p_approve THEN NULL ELSE btrim(p_reason) END
  WHERE id = p_incident;
  PERFORM set_config('emergency.backup', 'off', true);

  -- The unit's leads, and the dispatcher, who sends the unit
  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT DISTINCT w.user_id, p_incident, coalesce(p_title, 'Backup ' || v_status), coalesce(p_message, i.incident_number),
         'backup_' || v_status, coalesce(i.backup_urgency_level, 2),
         jsonb_build_object('decided_by', auth.uid(), 'service', i.backup_service, 'reason', nullif(btrim(p_reason), ''))
  FROM (
    SELECT m.officer_id AS user_id FROM public.emergency_unit_members m
      JOIN public.emergency_units u ON u.id = m.unit_id
      WHERE u.unit_code = i.backup_requesting_unit AND m.is_lead
    UNION SELECT i.assigned_operator_id WHERE i.assigned_operator_id IS NOT NULL
  ) w;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (p_incident, auth.uid(), 'backup_' || v_status,
          jsonb_build_object('requesting_unit', i.backup_requesting_unit, 'service', i.backup_service, 'reason', nullif(btrim(p_reason), '')));
END;
$$;

-- A dispatcher passes a request on: that service's supervisors and the centre manager are told
CREATE OR REPLACE FUNCTION public.escalate_backup(
  p_incident uuid, p_notes text DEFAULT NULL, p_title text DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i public.emergency_incidents%ROWTYPE;
BEGIN
  IF NOT public.dispatches_every_service() THEN
    RAISE EXCEPTION 'Only dispatchers pass a backup request on' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO i FROM public.emergency_incidents WHERE id = p_incident FOR UPDATE;
  IF i.id IS NULL OR NOT coalesce(i.backup_requested, false)
     OR coalesce(i.backup_request_status, 'pending') NOT IN ('pending', 'acknowledged') THEN
    RAISE EXCEPTION 'This backup request was already answered';
  END IF;

  PERFORM set_config('emergency.backup', 'on', true);
  UPDATE public.emergency_incidents SET backup_request_status = 'escalated' WHERE id = p_incident;
  PERFORM set_config('emergency.backup', 'off', true);

  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT DISTINCT w.user_id, p_incident, coalesce(p_title, 'Backup request waiting'), coalesce(p_message, i.incident_number),
         'backup_request', greatest(0, coalesce(i.backup_urgency_level, 2) - 1),
         jsonb_build_object('escalated', true, 'requesting_unit', i.backup_requesting_unit, 'service', i.backup_service,
                            'incident_number', i.incident_number, 'reason', nullif(btrim(p_notes), ''))
  FROM (SELECT public.emergency_supervisors(coalesce(i.backup_service, 'police'), i.city, i.region) AS user_id
        UNION SELECT public.emergency_supervisors('centre', i.city, i.region)) w;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (p_incident, auth.uid(), 'backup_escalated_to_supervisor',
          jsonb_build_object('requesting_unit', i.backup_requesting_unit, 'service', i.backup_service, 'escalation_notes', nullif(btrim(p_notes), '')));
END;
$$;

-- Lives at risk: the dispatcher sends the unit now; its service's supervisors review it afterwards
CREATE OR REPLACE FUNCTION public.send_backup_now(
  p_incident uuid, p_unit_code text, p_title text DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i public.emergency_incidents%ROWTYPE;
  v_service text;
BEGIN
  IF NOT public.dispatches_every_service() THEN
    RAISE EXCEPTION 'Only dispatchers send units' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO i FROM public.emergency_incidents WHERE id = p_incident FOR UPDATE;
  IF i.id IS NULL OR i.merged_into_id IS NOT NULL OR i.status IN ('resolved', 'closed')
     OR NOT coalesce(i.backup_requested, false)
     OR coalesce(i.backup_request_status, 'pending') NOT IN ('pending', 'acknowledged', 'escalated') THEN
    RAISE EXCEPTION 'This backup request was already answered';
  END IF;
  SELECT service INTO v_service FROM public.emergency_units WHERE unit_code = p_unit_code;
  IF v_service IS NULL OR v_service <> coalesce(i.backup_service, 'police') THEN
    RAISE EXCEPTION 'Choose a unit of the service that was asked for backup';
  END IF;
  IF p_unit_code = ANY (coalesce(i.assigned_units, '{}')) THEN
    RAISE EXCEPTION 'This unit is already at the incident';
  END IF;

  PERFORM set_config('emergency.backup', 'on', true);
  UPDATE public.emergency_incidents SET
    assigned_units = coalesce(assigned_units, '{}') || p_unit_code,
    backup_request_status = 'fulfilled'
  WHERE id = p_incident;
  PERFORM set_config('emergency.backup', 'off', true);

  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT DISTINCT s, p_incident, coalesce(p_title, 'Backup sent: review'), coalesce(p_message, i.incident_number || ' · ' || p_unit_code),
         'backup_sent_for_review', 1,
         jsonb_build_object('unit', p_unit_code, 'service', v_service, 'sent_by', auth.uid())
  FROM public.emergency_supervisors(v_service, i.city, i.region) s;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (p_incident, auth.uid(), 'backup_sent_lives_at_risk',
          jsonb_build_object('unit_code', p_unit_code, 'service', v_service, 'requesting_unit', i.backup_requesting_unit));
END;
$$;

-- Requests nobody decided in 5 minutes go to the centre manager, who is told
CREATE OR REPLACE FUNCTION public.escalate_unanswered_backup()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i record;
  n integer := 0;
BEGIN
  PERFORM set_config('emergency.backup', 'on', true);
  FOR i IN
    SELECT * FROM public.emergency_incidents
    WHERE backup_requested AND coalesce(backup_request_status, 'pending') IN ('pending', 'acknowledged')
      AND status NOT IN ('resolved', 'closed')
      AND backup_requested_at BETWEEN now() - interval '1 day' AND now() - interval '5 minutes'
      AND EXISTS (SELECT 1 FROM public.emergency_supervisors('centre', city, region))
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.emergency_incidents SET backup_request_status = 'escalated' WHERE id = i.id;
    INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
    SELECT DISTINCT s, i.id, 'Refuerzos sin respuesta: ' || i.incident_number,
           'Nadie ha decidido esta petición de refuerzos en 5 minutos. Decide el centro.',
           'backup_request', 1,
           jsonb_build_object('escalated', true, 'requesting_unit', i.backup_requesting_unit, 'service', i.backup_service,
                              'incident_number', i.incident_number)
    FROM public.emergency_supervisors('centre', i.city, i.region) s;
    n := n + 1;
  END LOOP;
  PERFORM set_config('emergency.backup', 'off', true);
  RETURN n;
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'escalate-unanswered-backup';
    PERFORM cron.schedule('escalate-unanswered-backup', '* * * * *', 'SELECT public.escalate_unanswered_backup()');
  ELSE
    RAISE NOTICE 'pg_cron is not available here: unanswered backup requests are not passed on by themselves';
  END IF;
END $$;

-- 5. Who may call these functions ----------------------------------------------

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'my_emergency_services()', 'sees_every_service()', 'dispatches_every_service()',
    'is_centre_manager(uuid)', 'is_emergency_staff(uuid)', 'national_supervisor_service(uuid)',
    'can_manage_emergency_role(uuid, app_role, text)', 'can_see_incident(uuid)', 'is_unit_of_my_service(uuid)',
    'can_decide_backup(uuid)', 'backup_options(uuid)', 'decide_backup(uuid, boolean, text, text, text)',
    'escalate_backup(uuid, text, text, text)', 'send_backup_now(uuid, text, text, text)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC', f);
    -- Policies on tables that visitors may also query call the first ones
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role%s', f,
      CASE WHEN f ~ 'backup' THEN '' ELSE ', anon' END);
  END LOOP;
  FOREACH f IN ARRAY ARRAY[
    'emergency_services_of(uuid)', 'incident_access(uuid, uuid[])', 'services_of_units(text[])',
    'emergency_supervisors(text, text, text)', 'escalate_unanswered_backup()'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END $$;
