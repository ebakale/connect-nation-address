-- Households, simplified to "people in my care".
--
-- 1. People in a citizen's care (household_dependents) no longer carry
--    identity numbers: birth certificate, health card, disability
--    certificate, school ID, student enrolment and university. An address
--    registry does not need them. Those already stored are erased here, and a
--    check keeps them empty.
-- 2. When a citizen moves home, the people in their care who lived at their
--    old home move with them. Their history keeps the old address. Those
--    living elsewhere (a student in another town) stay put.
-- 3. Household groups (household_groups, household_members and their audit)
--    are no longer used by the app. Their tables and data are kept, untouched,
--    and can be dropped later.

-- 1. No identity numbers ----------------------------------------------------

UPDATE public.household_dependents
   SET birth_certificate_number = NULL,
       health_card_number = NULL,
       disability_certificate_number = NULL,
       school_id_number = NULL,
       student_enrollment_number = NULL,
       university_name = NULL
 WHERE birth_certificate_number IS NOT NULL
    OR health_card_number IS NOT NULL
    OR disability_certificate_number IS NOT NULL
    OR school_id_number IS NOT NULL
    OR student_enrollment_number IS NOT NULL
    OR university_name IS NOT NULL;

ALTER TABLE public.household_dependents DROP CONSTRAINT IF EXISTS household_dependents_no_id_numbers;
ALTER TABLE public.household_dependents ADD CONSTRAINT household_dependents_no_id_numbers CHECK (
  birth_certificate_number IS NULL AND health_card_number IS NULL AND disability_certificate_number IS NULL
  AND school_id_number IS NULL AND student_enrollment_number IS NULL AND university_name IS NULL
);

COMMENT ON COLUMN public.household_dependents.birth_certificate_number IS 'No longer used: always empty';
COMMENT ON COLUMN public.household_dependents.health_card_number IS 'No longer used: always empty';
COMMENT ON COLUMN public.household_dependents.disability_certificate_number IS 'No longer used: always empty';
COMMENT ON COLUMN public.household_dependents.school_id_number IS 'No longer used: always empty';
COMMENT ON COLUMN public.household_dependents.student_enrollment_number IS 'No longer used: always empty';
COMMENT ON COLUMN public.household_dependents.university_name IS 'No longer used: always empty';

-- 2. People in my care move with me -----------------------------------------

CREATE OR REPLACE FUNCTION public.move_dependents_with_guardian()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  old_home record;
  d record;
  moved_until date;
BEGIN
  -- A citizen's new home (not a dependent's, not a second address)
  IF NEW.person_id IS NULL OR NEW.dependent_id IS NOT NULL OR NEW.address_kind <> 'PRIMARY' OR NEW.effective_to IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- The home they just left
  SELECT ca.uac, ca.unit_uac INTO old_home
    FROM public.citizen_address ca
   WHERE ca.person_id = NEW.person_id
     AND ca.address_kind = 'PRIMARY'
     AND ca.id <> NEW.id
     AND ca.effective_to IS NOT NULL
   ORDER BY ca.effective_to DESC, ca.created_at DESC NULLS LAST
   LIMIT 1;
  IF old_home.uac IS NULL
     OR (old_home.uac = NEW.uac AND old_home.unit_uac IS NOT DISTINCT FROM NEW.unit_uac) THEN
    RETURN NEW;
  END IF;

  moved_until := NEW.effective_from - 1;

  -- Each person in their care whose home was that one
  FOR d IN
    SELECT ca.id AS address_id, ca.dependent_id, ca.effective_from
      FROM public.household_dependents hd
      JOIN public.citizen_address ca ON ca.dependent_id = hd.id
     WHERE hd.guardian_person_id = NEW.person_id
       AND hd.is_active
       AND ca.address_kind = 'PRIMARY'
       AND ca.effective_to IS NULL
       AND ca.uac = old_home.uac
       AND ca.unit_uac IS NOT DISTINCT FROM old_home.unit_uac
  LOOP
    UPDATE public.citizen_address
       SET effective_to = greatest(moved_until, d.effective_from)
     WHERE id = d.address_id;
    INSERT INTO public.citizen_address (
      dependent_id, declared_by_guardian, guardian_person_id, address_kind, scope,
      uac, unit_uac, source, effective_from, status, created_by
    ) VALUES (
      d.dependent_id, true, NEW.person_id, 'PRIMARY', NEW.scope,
      NEW.uac, NEW.unit_uac, 'GUARDIAN_MOVED', NEW.effective_from, NEW.status, NEW.created_by
    );
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS move_dependents_with_guardian ON public.citizen_address;
CREATE TRIGGER move_dependents_with_guardian
  AFTER INSERT ON public.citizen_address
  FOR EACH ROW EXECUTE FUNCTION public.move_dependents_with_guardian();

REVOKE EXECUTE ON FUNCTION public.move_dependents_with_guardian() FROM PUBLIC, anon, authenticated;

-- A person in my care lives with me: their home becomes mine (when adding
-- them, or when they come back). Only their guardian can do it.
CREATE OR REPLACE FUNCTION public.set_dependent_home_to_mine(p_dependent_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  guardian uuid;
  mine record;
  current_home record;
  new_id uuid;
BEGIN
  SELECT p.id INTO guardian
    FROM public.household_dependents hd
    JOIN public.person p ON p.id = hd.guardian_person_id
   WHERE hd.id = p_dependent_id AND hd.is_active AND p.auth_user_id = auth.uid();
  IF guardian IS NULL THEN
    RAISE EXCEPTION 'Only their guardian can set where they live' USING ERRCODE = '42501';
  END IF;

  SELECT ca.scope, ca.uac, ca.unit_uac, ca.status INTO mine
    FROM public.citizen_address ca
   WHERE ca.person_id = guardian AND ca.address_kind = 'PRIMARY' AND ca.effective_to IS NULL;
  IF mine.uac IS NULL THEN
    RAISE EXCEPTION 'Set your own home address first' USING ERRCODE = 'P0002';
  END IF;

  SELECT ca.id, ca.uac, ca.unit_uac, ca.effective_from INTO current_home
    FROM public.citizen_address ca
   WHERE ca.dependent_id = p_dependent_id AND ca.address_kind = 'PRIMARY' AND ca.effective_to IS NULL
   ORDER BY ca.effective_from DESC
   LIMIT 1;
  IF current_home.uac = mine.uac AND current_home.unit_uac IS NOT DISTINCT FROM mine.unit_uac THEN
    RETURN current_home.id;   -- already lives here
  END IF;
  IF current_home.id IS NOT NULL THEN
    UPDATE public.citizen_address
       SET effective_to = greatest(CURRENT_DATE - 1, current_home.effective_from)
     WHERE dependent_id = p_dependent_id AND address_kind = 'PRIMARY' AND effective_to IS NULL;
  END IF;

  INSERT INTO public.citizen_address (
    dependent_id, declared_by_guardian, guardian_person_id, address_kind, scope,
    uac, unit_uac, source, effective_from, status, created_by
  ) VALUES (
    p_dependent_id, true, guardian, 'PRIMARY', mine.scope,
    mine.uac, mine.unit_uac, 'GUARDIAN_DECLARED', CURRENT_DATE, mine.status, auth.uid()
  ) RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_dependent_home_to_mine(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_dependent_home_to_mine(uuid) TO authenticated;

-- 3. Household groups: kept, unused ------------------------------------------

COMMENT ON TABLE public.household_groups IS 'No longer used by the app (households simplified to people in my care); data kept';
COMMENT ON TABLE public.household_members IS 'No longer used by the app (households simplified to people in my care); data kept';
