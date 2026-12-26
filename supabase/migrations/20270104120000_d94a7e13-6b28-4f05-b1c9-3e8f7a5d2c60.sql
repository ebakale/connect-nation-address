-- New residents do not see older mail.
--
-- Mail that names a unit (floor and door) shows only to the people confirmed
-- there, and now only if it was sent on or after the day they declared the
-- home. Before, a new resident also saw what a previous one had received.
--
-- Run after 20270103120000. Safe to run twice. Mail without a unit is as before.

-- The day a home was declared is the system's, not the resident's to choose
CREATE OR REPLACE FUNCTION public.keep_declared_date()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- maintenance, not a person using the app
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
  ELSIF NEW.unit_uac IS DISTINCT FROM OLD.unit_uac
     -- another building; not the same one whose code was changed
     OR (NEW.uac <> OLD.uac AND EXISTS (SELECT 1 FROM public.addresses a WHERE a.uac = OLD.uac))
     -- a home that had ended and is opened again
     OR (OLD.effective_to IS NOT NULL AND (NEW.effective_to IS NULL OR NEW.effective_to > OLD.effective_to)) THEN
    NEW.created_at := now();
  ELSE
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.keep_declared_date() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS keep_declared_date ON public.citizen_address;
CREATE TRIGGER keep_declared_date
  BEFORE INSERT OR UPDATE OF created_at, uac, unit_uac, effective_to ON public.citizen_address
  FOR EACH ROW EXECUTE FUNCTION public.keep_declared_date();

CREATE OR REPLACE FUNCTION public.mail_is_for_household(p_user uuid, p_uac text, p_unit text, p_sent date)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.citizen_address ca
    LEFT JOIN public.person p ON p.id = ca.person_id
    LEFT JOIN public.household_dependents hd ON hd.id = ca.dependent_id
    WHERE ca.uac = p_uac
      AND (p.auth_user_id = p_user OR hd.guardian_user_id = p_user)
      AND (ca.effective_to IS NULL OR ca.effective_to >= p_sent)
      AND (p_unit IS NULL
           OR (ca.unit_uac = p_unit AND ca.status = 'CONFIRMED'
               AND p_sent >= greatest(ca.created_at::date, ca.effective_from)))
  )
$$;
REVOKE ALL ON FUNCTION public.mail_is_for_household(uuid, text, text, date) FROM PUBLIC, anon, authenticated;
