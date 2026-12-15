-- Post offices as real records.
--
-- The PO box change added a post_offices table that only boxes used. This
-- makes offices part of everyday postal work:
--   * offices get a street address in words and opening hours, which
--     citizens can see;
--   * each postal staff member can belong to one office (postal_staff_offices);
--   * each order records the office that accepted it (origin_office_id) and
--     the office that delivers it (delivery_office_id). Both are filled in
--     automatically: the origin from the staff member who created the order,
--     the delivering office from the box's office, or else from the town (then
--     the region) of the recipient's address. Counter staff can change them;
--   * a delivery agent who belongs to an office is only given orders that
--     office delivers;
--   * a citizen who asks to have their mail held at a post office picks which
--     one, and staff see it on the order.
-- Office membership is a default and a filter in the app, not a wall: staff
-- still see every order the existing rules let them see.

-- ---------------------------------------------------------------------------
-- Offices: where they are and when they open

ALTER TABLE public.post_offices
  ADD COLUMN IF NOT EXISTS street_address text,
  ADD COLUMN IF NOT EXISTS opening_hours text;

-- ---------------------------------------------------------------------------
-- Which office each postal staff member works at

CREATE TABLE IF NOT EXISTS public.postal_staff_offices (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  post_office_id uuid NOT NULL REFERENCES public.post_offices(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS postal_staff_offices_office_idx ON public.postal_staff_offices (post_office_id);

ALTER TABLE public.postal_staff_offices ENABLE ROW LEVEL SECURITY;

-- Anyone with a postal role, or an admin
CREATE OR REPLACE FUNCTION public.is_postal_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'postal_clerk') OR public.has_role(auth.uid(), 'postal_agent')
      OR public.has_role(auth.uid(), 'postal_dispatcher') OR public.has_role(auth.uid(), 'postal_supervisor')
      OR public.has_role(auth.uid(), 'admin');
$$;

DROP POLICY IF EXISTS "Postal staff see who works where" ON public.postal_staff_offices;
CREATE POLICY "Postal staff see who works where" ON public.postal_staff_offices
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_postal_staff());

DROP POLICY IF EXISTS "Postal supervisors place staff at offices" ON public.postal_staff_offices;
CREATE POLICY "Postal supervisors place staff at offices" ON public.postal_staff_offices
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'));

-- Only postal staff can be placed at an office; record who placed them
CREATE OR REPLACE FUNCTION public.postal_staff_offices_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles
                 WHERE user_id = NEW.user_id
                   AND role IN ('postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor')) THEN
    RAISE EXCEPTION 'Only postal staff can be placed at a post office';
  END IF;
  NEW.assigned_by := coalesce(auth.uid(), NEW.assigned_by);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS postal_staff_offices_before_write ON public.postal_staff_offices;
CREATE TRIGGER postal_staff_offices_before_write
  BEFORE INSERT OR UPDATE ON public.postal_staff_offices
  FOR EACH ROW EXECUTE FUNCTION public.postal_staff_offices_before_write();

-- ---------------------------------------------------------------------------
-- The office that serves an address: an active office in the same town, else
-- one in the same region. Ties go to the lowest office code.

CREATE OR REPLACE FUNCTION public.post_office_for_address(p_uac text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT po.id
  FROM public.addresses a
  JOIN public.post_offices po
    ON po.active
   AND (lower(btrim(po.city)) = lower(btrim(a.city)) OR lower(btrim(po.region)) = lower(btrim(a.region)))
  WHERE a.uac = p_uac
  ORDER BY (lower(btrim(po.city)) = lower(btrim(a.city))) DESC, po.code
  LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- Orders: the office that accepted them and the office that delivers them

ALTER TABLE public.delivery_orders
  ADD COLUMN IF NOT EXISTS origin_office_id uuid REFERENCES public.post_offices(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_office_id uuid REFERENCES public.post_offices(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS delivery_orders_origin_office_idx ON public.delivery_orders (origin_office_id);
CREATE INDEX IF NOT EXISTS delivery_orders_delivery_office_idx ON public.delivery_orders (delivery_office_id);

CREATE OR REPLACE FUNCTION public.delivery_orders_set_offices()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_box_office uuid;
BEGIN
  -- Delivery agents (and anyone else outside the counter) cannot move an order
  -- between offices. auth.uid() is null for migrations and server functions.
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL AND NOT public.can_manage_po_boxes()
     AND (NEW.origin_office_id IS DISTINCT FROM OLD.origin_office_id
          OR NEW.delivery_office_id IS DISTINCT FROM OLD.delivery_office_id) THEN
    RAISE EXCEPTION 'Only post office staff can change an order''s offices';
  END IF;

  -- Accepted at the office of the staff member who created it
  IF TG_OP = 'INSERT' AND NEW.origin_office_id IS NULL THEN
    SELECT post_office_id INTO NEW.origin_office_id
    FROM public.postal_staff_offices WHERE user_id = NEW.created_by;
  END IF;

  IF NEW.recipient_po_box_id IS NOT NULL THEN
    -- Box mail is delivered by the box's office, whatever was asked
    SELECT post_office_id INTO v_box_office FROM public.po_boxes WHERE id = NEW.recipient_po_box_id;
    NEW.delivery_office_id := v_box_office;
  ELSIF NEW.delivery_office_id IS NULL AND TG_OP = 'INSERT' THEN
    NEW.delivery_office_id := public.post_office_for_address(NEW.recipient_address_uac);
  ELSIF TG_OP = 'UPDATE'
        AND NEW.recipient_address_uac IS DISTINCT FROM OLD.recipient_address_uac
        AND NEW.delivery_office_id IS NOT DISTINCT FROM OLD.delivery_office_id THEN
    -- A new address, and nobody chose the office: follow the address
    NEW.delivery_office_id := coalesce(public.post_office_for_address(NEW.recipient_address_uac), NEW.delivery_office_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS delivery_orders_set_offices ON public.delivery_orders;
CREATE TRIGGER delivery_orders_set_offices
  BEFORE INSERT OR UPDATE OF recipient_address_uac, recipient_po_box_id, origin_office_id, delivery_office_id
  ON public.delivery_orders
  FOR EACH ROW EXECUTE FUNCTION public.delivery_orders_set_offices();

-- Existing orders get a delivering office where one can be worked out
UPDATE public.delivery_orders o
SET delivery_office_id = coalesce(
  (SELECT b.post_office_id FROM public.po_boxes b WHERE b.id = o.recipient_po_box_id),
  public.post_office_for_address(o.recipient_address_uac))
WHERE o.delivery_office_id IS NULL;

-- A new or changed office picks up the open orders that had no office yet
CREATE OR REPLACE FUNCTION public.post_offices_claim_open_orders()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.active THEN
    UPDATE public.delivery_orders o
    SET delivery_office_id = public.post_office_for_address(o.recipient_address_uac)
    WHERE o.delivery_office_id IS NULL
      AND o.recipient_address_uac IS NOT NULL
      AND o.status IN ('pending_intake', 'ready_for_assignment')
      AND public.post_office_for_address(o.recipient_address_uac) IS NOT NULL;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS post_offices_claim_open_orders ON public.post_offices;
CREATE TRIGGER post_offices_claim_open_orders
  AFTER INSERT OR UPDATE OF active, city, region ON public.post_offices
  FOR EACH ROW EXECUTE FUNCTION public.post_offices_claim_open_orders();

-- ---------------------------------------------------------------------------
-- An agent who belongs to an office only delivers that office's orders.
-- Agents not placed at any office, and orders with no office, are unaffected.

CREATE OR REPLACE FUNCTION public.check_agent_office()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_order_office uuid;
  v_agent_office uuid;
BEGIN
  SELECT delivery_office_id INTO v_order_office FROM public.delivery_orders WHERE id = NEW.order_id;
  SELECT post_office_id INTO v_agent_office FROM public.postal_staff_offices WHERE user_id = NEW.agent_id;
  IF v_order_office IS NOT NULL AND v_agent_office IS NOT NULL AND v_order_office <> v_agent_office THEN
    RAISE EXCEPTION 'This delivery agent works at another post office';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_agent_office ON public.delivery_assignments;
CREATE TRIGGER check_agent_office
  BEFORE INSERT OR UPDATE OF order_id, agent_id ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION public.check_agent_office();

-- ---------------------------------------------------------------------------
-- "Hold my mail at the post office": which office

ALTER TABLE public.delivery_preferences
  ADD COLUMN IF NOT EXISTS preferred_post_office_id uuid REFERENCES public.post_offices(id) ON DELETE SET NULL;

-- For staff looking at an order: the office where someone at the recipient's
-- address asked to collect their mail, if anyone did. Preferences are private
-- to each citizen, so staff get only the office, never the preference itself.
CREATE OR REPLACE FUNCTION public.order_hold_office(p_order_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p.preferred_post_office_id
  FROM public.delivery_orders o
  JOIN public.delivery_preferences p ON p.address_uac = o.recipient_address_uac
  WHERE o.id = p_order_id
    AND public.is_postal_staff()
    AND p.hold_at_post_office
    AND p.preferred_post_office_id IS NOT NULL
  ORDER BY p.updated_at DESC
  LIMIT 1;
$$;

-- Both are for signed-in people only
REVOKE EXECUTE ON FUNCTION public.order_hold_office(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.post_office_for_address(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.order_hold_office(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_office_for_address(text) TO authenticated;
