-- A backup request is decided where it happens. Its supervisors were told by
-- area, but any supervisor of that service in the country could answer it; and
-- dispatchers given a region or the whole country were not told of it.
-- Requires 20270110120000. emergency_dispatchers is used by process-backup-request.

-- Supervisors of a service (or managers of the centre) for a place, with the
-- same rule for areas as everything else: town, its region or the whole country
CREATE OR REPLACE FUNCTION public.emergency_supervisors(p_service text, p_city text, p_region text)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT ur.user_id FROM public.user_roles ur
  WHERE ur.role = 'police_supervisor'::app_role AND coalesce(ur.service, 'police') = p_service
    AND public.role_covers_place(ur.user_id, ur.role, p_city, p_region)
$$;

-- Every dispatcher who covers a place
CREATE OR REPLACE FUNCTION public.emergency_dispatchers(p_city text, p_region text)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT ur.user_id FROM public.user_roles ur
  WHERE ur.role = 'police_dispatcher'::app_role
    AND public.role_covers_place(ur.user_id, ur.role, p_city, p_region)
$$;

-- Who may decide this request: a supervisor of the service that would send the
-- unit, for the incident's place; the centre manager of that place once it was
-- passed on or nobody answered in 5 minutes
CREATE OR REPLACE FUNCTION public.can_decide_backup(p_incident uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emergency_incidents i
    WHERE i.id = p_incident AND i.backup_requested
      AND coalesce(i.backup_request_status, 'pending') IN ('pending', 'acknowledged', 'escalated')
      AND (public.has_role(auth.uid(), 'admin'::app_role)
           OR auth.uid() IN (SELECT public.emergency_supervisors(coalesce(i.backup_service, 'police'), i.city, i.region))
           OR (auth.uid() IN (SELECT public.emergency_supervisors('centre', i.city, i.region))
               AND (i.backup_request_status = 'escalated' OR i.backup_requested_at <= now() - interval '5 minutes'))))
$$;

REVOKE ALL ON FUNCTION public.emergency_dispatchers(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.emergency_dispatchers(text, text) TO service_role;
