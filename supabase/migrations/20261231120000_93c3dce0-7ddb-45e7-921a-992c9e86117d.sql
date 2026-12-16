-- "Lives with me" and the other addresses of people in someone's care failed.
--
-- When a citizen address is saved, log_auto_approval_event writes a line to
-- the address history (citizen_address_event), whose person_id is required.
-- The address of a person in care has no person_id: it belongs to the
-- dependant (dependent_id) and was declared by their guardian. The history
-- line could not be written, so the address could not be saved: "Lives with
-- me", adding a person in care with one's home, and moving people in care
-- with their guardian (migration 20261224120000) all failed.
--
-- Now the line is written under the guardian, with the dependant in its
-- details, and an address with neither person never stops the save.

CREATE OR REPLACE FUNCTION public.log_auto_approval_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  nar_address_exists boolean;
  rejection_reason text;
  -- Whose history: the person, or for a person in care their guardian
  v_person uuid := coalesce(NEW.person_id, NEW.guardian_person_id);
  v_for jsonb := CASE WHEN NEW.dependent_id IS NOT NULL
                      THEN jsonb_build_object('dependent_id', NEW.dependent_id) ELSE '{}'::jsonb END;
BEGIN
  IF v_person IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.addresses WHERE uac = NEW.uac AND verified = true)
    INTO nar_address_exists;

  IF NEW.status = 'CONFIRMED' AND nar_address_exists THEN
    INSERT INTO public.citizen_address_event (person_id, citizen_address_id, event_type, actor_id, payload)
    VALUES (
      v_person, NEW.id, 'AUTO_VERIFY', NULL,
      jsonb_build_object(
        'uac', NEW.uac,
        'reason', 'Auto-approved: UAC references verified NAR address',
        'verification_source', 'NAR_verified_address',
        'auto_approved_at', now()
      ) || v_for
    );
  END IF;

  IF NEW.status = 'REJECTED' THEN
    IF NOT EXISTS (SELECT 1 FROM public.addresses WHERE uac = NEW.uac) THEN
      rejection_reason := 'UAC not found in National Address Registry';
    ELSE
      rejection_reason := 'UAC exists in NAR but is not verified';
    END IF;

    INSERT INTO public.citizen_address_event (person_id, citizen_address_id, event_type, actor_id, payload)
    VALUES (
      v_person, NEW.id, 'AUTO_REJECT', NULL,
      jsonb_build_object(
        'uac', NEW.uac,
        'reason', rejection_reason,
        'verification_source', 'NAR_validation',
        'auto_rejected_at', now()
      ) || v_for
    );
  END IF;

  RETURN NEW;
END;
$function$;
