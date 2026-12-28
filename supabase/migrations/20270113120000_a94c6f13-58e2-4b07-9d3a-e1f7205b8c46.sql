-- Approved backup counts as sent once the dispatcher sends a unit of that service.
--
-- An approved request stayed "approved" for ever, so neither the dispatcher nor
-- the unit that asked could tell whether the backup was on its way.
--
-- Requires 20270108120000. May be run twice.

CREATE OR REPLACE FUNCTION public.mark_backup_sent()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.backup_requested AND NEW.backup_request_status = 'approved' AND OLD.backup_request_status = 'approved'
     -- One more unit, not one in place of another
     AND coalesce(cardinality(NEW.assigned_units), 0) > coalesce(cardinality(OLD.assigned_units), 0)
     AND EXISTS (
       SELECT 1 FROM public.emergency_units u
       WHERE u.unit_code = ANY (NEW.assigned_units)
         AND NOT u.unit_code = ANY (coalesce(OLD.assigned_units, '{}'))
         AND coalesce(u.service, 'police') = coalesce(NEW.backup_service, 'police')) THEN
    NEW.backup_request_status := 'fulfilled';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.mark_backup_sent() FROM PUBLIC, anon, authenticated;

-- After check_incident_service, which keeps people from setting this by hand
DROP TRIGGER IF EXISTS mark_backup_sent ON public.emergency_incidents;
CREATE TRIGGER mark_backup_sent BEFORE UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.mark_backup_sent();

NOTIFY pgrst, 'reload schema';
