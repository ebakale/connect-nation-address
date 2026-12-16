-- Supervisors and registry admins oversee staff work; they do not do it.
--
-- The app already hides the buttons for staff work from police and postal
-- supervisors and registry admins (src/lib/workRoles.ts). The database still
-- accepted that work from them. Now it refuses it too:
--
--   Registry: approving or rejecting address and residency requests is for
--     verifiers and registrars (of the request's area). Registry admins see
--     every request, to oversee, but no longer decide.
--   Postal: taking orders in, assigning orders and pickups, and delivering
--     (out for delivery, delivered, failed, PO box, held for collection) are for
--     clerks, dispatchers and agents. Supervisors still cancel, return, handle
--     customs and reassign work already given to an agent.
--   Police: taking calls, sending units and changing an incident's status are
--     for dispatchers and officers. Supervisors still reopen a resolved
--     incident, merge duplicate reports, approve backup, add notes and move an
--     incident from one unit to another.
--
-- Only people who hold the supervising role and none of the staff roles of
-- that area are refused: a supervisor who is also a dispatcher still
-- dispatches. System admins (admin) keep every power, as a last resort.
-- The backend (no signed-in user) is never refused.

-- Whether the signed-in user oversees an area without working in it
CREATE OR REPLACE FUNCTION public.only_oversees(p_supervisor app_role, p_staff app_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin'::app_role)
     AND public.has_role(auth.uid(), p_supervisor)
     AND NOT EXISTS (
       SELECT 1 FROM public.user_roles ur
       WHERE ur.user_id = auth.uid() AND ur.role = ANY (p_staff)
     );
$$;
REVOKE ALL ON FUNCTION public.only_oversees(app_role, app_role[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.only_oversees(app_role, app_role[]) TO authenticated;

-- ---------------------------------------------------------------------------
-- Registry

-- Approving: verifiers, registrars and system admins (no longer registry admins)
CREATE OR REPLACE FUNCTION public.can_approve_address_requests(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _user_id IS NOT NULL AND (
    public.has_role(_user_id, 'verifier'::app_role)
    OR public.has_role(_user_id, 'registrar'::app_role)
    OR public.has_role(_user_id, 'admin'::app_role)
  );
$$;
COMMENT ON FUNCTION public.can_approve_address_requests(uuid) IS
  'Whether this user may approve address requests: verifier, registrar or admin';

-- Decisions outside the reviewer's area are refused, and registry admins are no
-- longer exempt (any function that changes a request's status goes through this)
CREATE OR REPLACE FUNCTION public.refuse_decisions_outside_area()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_covered boolean;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status OR v_uid IS NULL
     OR public.has_role(v_uid, 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'address_requests' THEN
    v_owner := OLD.requester_id;
    v_covered := public.reviewer_covers_area(OLD.region, OLD.city);
  ELSE
    v_owner := OLD.user_id;
    v_covered := public.reviewer_covers_verification(OLD.citizen_address_id, OLD.address_request_id);
  END IF;

  IF v_uid = v_owner OR v_covered THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Only a verifier or registrar of this area may decide this request' USING ERRCODE = '42501';
END;
$$;

-- ---------------------------------------------------------------------------
-- Postal

CREATE OR REPLACE FUNCTION public.refuse_postal_work_by_overseers()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.only_oversees('postal_supervisor'::app_role,
       ARRAY['postal_clerk', 'postal_dispatcher', 'postal_agent']::app_role[]) THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'delivery_orders' THEN
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Taking orders in is for counter staff' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND (
         (OLD.status = 'pending_intake' AND NEW.status = 'ready_for_assignment')
         OR NEW.status IN ('assigned', 'out_for_delivery', 'delivered', 'failed_delivery',
                           'address_not_found', 'in_po_box', 'awaiting_collection')
       ) THEN
      RAISE EXCEPTION 'This step is for counter staff, dispatchers and agents' USING ERRCODE = '42501';
    END IF;

  ELSIF TG_TABLE_NAME = 'delivery_assignments' THEN
    -- Giving an order to an agent; moving it to another agent (UPDATE) stays allowed
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Assigning orders is for dispatchers' USING ERRCODE = '42501';
    END IF;

  ELSIF TG_TABLE_NAME = 'pickup_requests' THEN
    IF OLD.assigned_agent_id IS NULL AND NEW.assigned_agent_id IS NOT NULL THEN
      RAISE EXCEPTION 'Assigning pickups is for dispatchers' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status IN ('scheduled', 'assigned', 'en_route', 'completed', 'failed') THEN
      RAISE EXCEPTION 'This step is for dispatchers and agents' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS refuse_postal_work_by_overseers ON public.delivery_orders;
CREATE TRIGGER refuse_postal_work_by_overseers
  BEFORE INSERT OR UPDATE ON public.delivery_orders
  FOR EACH ROW EXECUTE FUNCTION public.refuse_postal_work_by_overseers();

DROP TRIGGER IF EXISTS refuse_postal_work_by_overseers ON public.delivery_assignments;
CREATE TRIGGER refuse_postal_work_by_overseers
  BEFORE INSERT ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION public.refuse_postal_work_by_overseers();

DROP TRIGGER IF EXISTS refuse_postal_work_by_overseers ON public.pickup_requests;
CREATE TRIGGER refuse_postal_work_by_overseers
  BEFORE UPDATE ON public.pickup_requests
  FOR EACH ROW EXECUTE FUNCTION public.refuse_postal_work_by_overseers();

-- ---------------------------------------------------------------------------
-- Police

CREATE OR REPLACE FUNCTION public.refuse_police_work_by_overseers()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.only_oversees('police_supervisor'::app_role,
       ARRAY['police_dispatcher', 'police_operator']::app_role[]) THEN
    RETURN NEW;
  END IF;

  -- Merging reports and undoing a merge (migration 20261221120000) move units
  -- and statuses themselves; supervisors may do both
  IF current_setting('emergency.merging', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'Taking calls is for dispatchers' USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     -- Reopening a resolved or closed incident
     AND NOT (OLD.status IN ('resolved', 'closed') AND NEW.status NOT IN ('resolved', 'closed'))
     -- Merging a duplicate report into another incident closes it (read through
     -- jsonb so this works before migration 20261221120000 adds the column)
     AND NOT (NEW.status = 'closed' AND (to_jsonb(NEW) ->> 'merged_into_id') IS NOT NULL) THEN
    RAISE EXCEPTION 'Changing an incident''s status is for dispatchers and officers' USING ERRCODE = '42501';
  END IF;

  -- Sending the first unit; moving an incident between units stays allowed
  IF coalesce(cardinality(OLD.assigned_units), 0) = 0 AND coalesce(cardinality(NEW.assigned_units), 0) > 0 THEN
    RAISE EXCEPTION 'Sending units is for dispatchers' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS refuse_police_work_by_overseers ON public.emergency_incidents;
CREATE TRIGGER refuse_police_work_by_overseers
  BEFORE INSERT OR UPDATE ON public.emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.refuse_police_work_by_overseers();
