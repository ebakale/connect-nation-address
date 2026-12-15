-- Post office boxes (apartados).
--
-- Much of the country's mail goes to a box at a post office rather than to a
-- street address, and the postal module had no boxes at all. This adds:
--   * post_offices: the offices boxes belong to (name, town, region). A later
--     change can add counters and tariffs to them.
--   * po_boxes: numbered boxes at an office, with their holder (a person with
--     a ConEG account, or a person or organisation recorded by name), the date
--     the rent is paid until, and a status (available, active, suspended,
--     closed).
--   * po_box_collectors: up to five people the holder lets collect mail.
--   * delivery orders addressed to a box instead of an address. They never go
--     out with delivery agents: a clerk at the office puts them in the box, or
--     keeps them at the counter (too big, or the box is not in use or its rent
--     has run out) until someone collects them.

-- Two new delivery statuses. Only used inside function bodies below: a value
-- added in this transaction cannot be used directly until it commits.
ALTER TYPE public.delivery_status ADD VALUE IF NOT EXISTS 'in_po_box';
ALTER TYPE public.delivery_status ADD VALUE IF NOT EXISTS 'awaiting_collection';

-- Who may run boxes and box mail: counter clerks, dispatchers, supervisors, admins
CREATE OR REPLACE FUNCTION public.can_manage_po_boxes()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'postal_clerk') OR public.has_role(auth.uid(), 'postal_dispatcher')
      OR public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Post offices

CREATE TABLE IF NOT EXISTS public.post_offices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{2,10}$'),
  name text NOT NULL CHECK (btrim(name) <> ''),
  city text NOT NULL CHECK (btrim(city) <> ''),
  region text NOT NULL CHECK (btrim(region) <> ''),
  address_uac text,
  phone text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.post_offices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Signed-in people can see post offices" ON public.post_offices;
CREATE POLICY "Signed-in people can see post offices" ON public.post_offices
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Postal supervisors manage post offices" ON public.post_offices;
CREATE POLICY "Postal supervisors manage post offices" ON public.post_offices
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- Boxes

CREATE TABLE IF NOT EXISTS public.po_boxes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_office_id uuid NOT NULL REFERENCES public.post_offices(id),
  box_number text NOT NULL CHECK (box_number ~ '^[0-9A-Z-]{1,10}$'),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'active', 'suspended', 'closed')),
  -- The holder: a name always; an account when their email matches one
  holder_name text,
  holder_organization text,
  holder_phone text,
  holder_email text,
  holder_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  paid_until date,
  opened_at date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  UNIQUE (post_office_id, box_number),
  -- A box in use has a holder; a free box has none
  CONSTRAINT po_boxes_holder_when_in_use CHECK (
    status NOT IN ('active', 'suspended') OR nullif(btrim(holder_name), '') IS NOT NULL
  ),
  CONSTRAINT po_boxes_free_box_has_no_holder CHECK (
    status <> 'available' OR (holder_name IS NULL AND holder_organization IS NULL AND holder_phone IS NULL
                              AND holder_email IS NULL AND holder_user_id IS NULL AND paid_until IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS po_boxes_holder_user_idx ON public.po_boxes (holder_user_id) WHERE holder_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.po_box_collectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_box_id uuid NOT NULL REFERENCES public.po_boxes(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (btrim(full_name) <> ''),
  phone text,
  email text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  added_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS po_box_collectors_box_idx ON public.po_box_collectors (po_box_id);
CREATE INDEX IF NOT EXISTS po_box_collectors_user_idx ON public.po_box_collectors (user_id) WHERE user_id IS NOT NULL;

-- Links a holder or collector to a ConEG account by email. Always worked out
-- here, never taken from the client, so nobody can attach a box to an
-- account by its id.
CREATE OR REPLACE FUNCTION public.po_box_account_for_email(p_email text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT u.id FROM auth.users u
  WHERE nullif(btrim(p_email), '') IS NOT NULL AND lower(u.email) = lower(btrim(p_email))
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.po_box_account_for_email(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.po_boxes_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.holder_name := nullif(btrim(NEW.holder_name), '');
  NEW.holder_organization := nullif(btrim(NEW.holder_organization), '');
  NEW.holder_phone := nullif(btrim(NEW.holder_phone), '');
  NEW.holder_email := nullif(lower(btrim(NEW.holder_email)), '');
  NEW.holder_user_id := public.po_box_account_for_email(NEW.holder_email);
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  IF NEW.status IN ('active', 'suspended') AND NEW.opened_at IS NULL THEN
    NEW.opened_at := current_date;
  END IF;
  IF NEW.status = 'available' THEN
    NEW.opened_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS po_boxes_before_write ON public.po_boxes;
CREATE TRIGGER po_boxes_before_write
  BEFORE INSERT OR UPDATE ON public.po_boxes
  FOR EACH ROW EXECUTE FUNCTION public.po_boxes_before_write();

-- A new holder starts with no collectors: the old holder's list goes
CREATE OR REPLACE FUNCTION public.po_boxes_after_holder_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'available'
     OR NEW.holder_name IS DISTINCT FROM OLD.holder_name
     OR NEW.holder_email IS DISTINCT FROM OLD.holder_email THEN
    DELETE FROM public.po_box_collectors WHERE po_box_id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS po_boxes_after_holder_change ON public.po_boxes;
CREATE TRIGGER po_boxes_after_holder_change
  AFTER UPDATE ON public.po_boxes
  FOR EACH ROW EXECUTE FUNCTION public.po_boxes_after_holder_change();

CREATE OR REPLACE FUNCTION public.po_box_collectors_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.full_name := btrim(NEW.full_name);
  NEW.phone := nullif(btrim(NEW.phone), '');
  NEW.email := nullif(lower(btrim(NEW.email)), '');
  NEW.user_id := public.po_box_account_for_email(NEW.email);
  IF TG_OP = 'INSERT' THEN
    NEW.added_by := auth.uid();
    IF NOT EXISTS (SELECT 1 FROM public.po_boxes WHERE id = NEW.po_box_id AND status IN ('active', 'suspended')) THEN
      RAISE EXCEPTION 'Collectors can only be added to a box in use';
    END IF;
    IF (SELECT count(*) FROM public.po_box_collectors WHERE po_box_id = NEW.po_box_id) >= 5 THEN
      RAISE EXCEPTION 'A box can have at most 5 authorised collectors';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS po_box_collectors_before_write ON public.po_box_collectors;
CREATE TRIGGER po_box_collectors_before_write
  BEFORE INSERT OR UPDATE ON public.po_box_collectors
  FOR EACH ROW EXECUTE FUNCTION public.po_box_collectors_before_write();

-- Whether the caller holds the box or may collect from it
CREATE OR REPLACE FUNCTION public.is_po_box_member(p_box_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.po_boxes b
            WHERE b.id = p_box_id AND b.holder_user_id = auth.uid() AND b.status IN ('active', 'suspended'))
    OR EXISTS (SELECT 1 FROM public.po_box_collectors c JOIN public.po_boxes b ON b.id = c.po_box_id
               WHERE c.po_box_id = p_box_id AND c.user_id = auth.uid() AND b.status IN ('active', 'suspended'))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_po_box_holder(p_box_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.po_boxes b
    WHERE b.id = p_box_id AND b.holder_user_id = auth.uid() AND b.status IN ('active', 'suspended')
  );
$$;

ALTER TABLE public.po_boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.po_box_collectors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Postal staff and box members see boxes" ON public.po_boxes;
CREATE POLICY "Postal staff and box members see boxes" ON public.po_boxes
  FOR SELECT TO authenticated USING (public.can_manage_po_boxes() OR public.is_po_box_member(id));

DROP POLICY IF EXISTS "Postal staff add boxes" ON public.po_boxes;
CREATE POLICY "Postal staff add boxes" ON public.po_boxes
  FOR INSERT TO authenticated WITH CHECK (public.can_manage_po_boxes());

DROP POLICY IF EXISTS "Postal staff update boxes" ON public.po_boxes;
CREATE POLICY "Postal staff update boxes" ON public.po_boxes
  FOR UPDATE TO authenticated USING (public.can_manage_po_boxes()) WITH CHECK (public.can_manage_po_boxes());

DROP POLICY IF EXISTS "Postal supervisors delete boxes" ON public.po_boxes;
CREATE POLICY "Postal supervisors delete boxes" ON public.po_boxes
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Postal staff and box members see collectors" ON public.po_box_collectors;
CREATE POLICY "Postal staff and box members see collectors" ON public.po_box_collectors
  FOR SELECT TO authenticated USING (public.can_manage_po_boxes() OR public.is_po_box_member(po_box_id));

DROP POLICY IF EXISTS "Postal staff and holders add collectors" ON public.po_box_collectors;
CREATE POLICY "Postal staff and holders add collectors" ON public.po_box_collectors
  FOR INSERT TO authenticated WITH CHECK (public.can_manage_po_boxes() OR public.is_po_box_holder(po_box_id));

DROP POLICY IF EXISTS "Postal staff and holders change collectors" ON public.po_box_collectors;
CREATE POLICY "Postal staff and holders change collectors" ON public.po_box_collectors
  FOR UPDATE TO authenticated
  USING (public.can_manage_po_boxes() OR public.is_po_box_holder(po_box_id))
  WITH CHECK (public.can_manage_po_boxes() OR public.is_po_box_holder(po_box_id));

DROP POLICY IF EXISTS "Postal staff and holders remove collectors" ON public.po_box_collectors;
CREATE POLICY "Postal staff and holders remove collectors" ON public.po_box_collectors
  FOR DELETE TO authenticated USING (public.can_manage_po_boxes() OR public.is_po_box_holder(po_box_id));

-- ---------------------------------------------------------------------------
-- Orders addressed to a box

ALTER TABLE public.delivery_orders
  ADD COLUMN IF NOT EXISTS recipient_po_box_id uuid REFERENCES public.po_boxes(id),
  ALTER COLUMN recipient_address_uac DROP NOT NULL;

CREATE INDEX IF NOT EXISTS delivery_orders_po_box_idx ON public.delivery_orders (recipient_po_box_id) WHERE recipient_po_box_id IS NOT NULL;

ALTER TABLE public.delivery_orders DROP CONSTRAINT IF EXISTS delivery_orders_address_or_po_box;
ALTER TABLE public.delivery_orders ADD CONSTRAINT delivery_orders_address_or_po_box
  CHECK (num_nonnulls(nullif(btrim(recipient_address_uac), ''), recipient_po_box_id) = 1);

-- Box holders and collectors see the mail in their box, its history and proof
DROP POLICY IF EXISTS "Box holders can view their box mail" ON public.delivery_orders;
CREATE POLICY "Box holders can view their box mail" ON public.delivery_orders
  FOR SELECT TO authenticated
  USING (recipient_po_box_id IS NOT NULL AND public.is_po_box_member(recipient_po_box_id));

DROP POLICY IF EXISTS "Box holders can view their box mail history" ON public.delivery_status_logs;
CREATE POLICY "Box holders can view their box mail history" ON public.delivery_status_logs
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.delivery_orders o
                 WHERE o.id = delivery_status_logs.order_id AND o.recipient_po_box_id IS NOT NULL
                   AND public.is_po_box_member(o.recipient_po_box_id)));

DROP POLICY IF EXISTS "Box holders can view their box mail proof" ON public.delivery_proof;
CREATE POLICY "Box holders can view their box mail proof" ON public.delivery_proof
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.delivery_orders o
                 WHERE o.id = delivery_proof.order_id AND o.recipient_po_box_id IS NOT NULL
                   AND public.is_po_box_member(o.recipient_po_box_id)));

-- Box mail never goes out with a delivery agent
CREATE OR REPLACE FUNCTION public.refuse_assigning_po_box_mail()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.delivery_orders WHERE id = NEW.order_id AND recipient_po_box_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Mail for a PO box is handled at the post office counter, not by a delivery agent';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS refuse_assigning_po_box_mail ON public.delivery_assignments;
CREATE TRIGGER refuse_assigning_po_box_mail
  BEFORE INSERT OR UPDATE OF order_id ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION public.refuse_assigning_po_box_mail();

-- A hand-over at the counter is recorded as proof of delivery
DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'public.delivery_proof'::regclass AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%proof_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.delivery_proof DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.delivery_proof ADD CONSTRAINT delivery_proof_proof_type_check
  CHECK (proof_type IN ('signature', 'photo', 'id_verification', 'recipient_absent_note', 'counter_handover'));

-- The clerk sorts a box order: into the box, or kept at the counter. It stays
-- at the counter whatever the clerk asks when the box is not in use, its rent
-- has run out, or there is cash to collect. Returns the order's new status.
CREATE OR REPLACE FUNCTION public.po_box_receive_order(p_order_id uuid, p_keep_at_counter boolean DEFAULT false)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  o public.delivery_orders%ROWTYPE;
  b public.po_boxes%ROWTYPE;
  v_status text;
  v_reason text;
BEGIN
  IF NOT public.can_manage_po_boxes() THEN
    RAISE EXCEPTION 'Not allowed to handle PO box mail';
  END IF;
  SELECT * INTO o FROM public.delivery_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR o.recipient_po_box_id IS NULL THEN
    RAISE EXCEPTION 'Not a PO box order';
  END IF;
  IF o.status::text NOT IN ('pending_intake', 'ready_for_assignment') THEN
    RAISE EXCEPTION 'This order has already been sorted (status %)', o.status;
  END IF;
  SELECT * INTO b FROM public.po_boxes WHERE id = o.recipient_po_box_id;

  IF b.status <> 'active' THEN
    v_status := 'awaiting_collection';
    v_reason := 'Box not in use (' || b.status || ')';
  ELSIF b.paid_until IS NOT NULL AND b.paid_until < current_date THEN
    v_status := 'awaiting_collection';
    v_reason := 'Box rent expired on ' || b.paid_until;
  ELSIF coalesce(o.cod_required, false) THEN
    v_status := 'awaiting_collection';
    v_reason := 'Cash on delivery: paid at the counter';
  ELSIF p_keep_at_counter THEN
    v_status := 'awaiting_collection';
    v_reason := 'Kept at the counter';
  ELSE
    v_status := 'in_po_box';
    v_reason := 'Placed in box';
  END IF;

  UPDATE public.delivery_orders
  SET status = v_status::public.delivery_status,
      completed_at = CASE WHEN v_status = 'in_po_box' THEN now() ELSE NULL END,
      completed_by = CASE WHEN v_status = 'in_po_box' THEN auth.uid() ELSE NULL END
  WHERE id = p_order_id;

  -- The status trigger has logged the change; add why
  UPDATE public.delivery_status_logs SET reason = v_reason
  WHERE id = (SELECT id FROM public.delivery_status_logs WHERE order_id = p_order_id ORDER BY changed_at DESC LIMIT 1);

  RETURN v_status;
END;
$$;

-- Someone collects an item kept at the counter: the clerk records who
CREATE OR REPLACE FUNCTION public.po_box_hand_over(p_order_id uuid, p_collected_by text, p_id_last_digits text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  o public.delivery_orders%ROWTYPE;
BEGIN
  IF NOT public.can_manage_po_boxes() THEN
    RAISE EXCEPTION 'Not allowed to handle PO box mail';
  END IF;
  IF nullif(btrim(p_collected_by), '') IS NULL THEN
    RAISE EXCEPTION 'Record who collected the item';
  END IF;
  SELECT * INTO o FROM public.delivery_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR o.recipient_po_box_id IS NULL THEN
    RAISE EXCEPTION 'Not a PO box order';
  END IF;
  IF o.status::text <> 'awaiting_collection' THEN
    RAISE EXCEPTION 'This item is not waiting at the counter (status %)', o.status;
  END IF;

  UPDATE public.delivery_orders
  SET status = 'delivered', completed_at = now(), completed_by = auth.uid()
  WHERE id = p_order_id;

  INSERT INTO public.delivery_proof (order_id, proof_type, received_by_name, recipient_id_last_digits, captured_by)
  VALUES (p_order_id, 'counter_handover', btrim(p_collected_by), nullif(btrim(p_id_last_digits), ''), auth.uid());
END;
$$;

REVOKE EXECUTE ON FUNCTION public.po_box_receive_order(uuid, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.po_box_hand_over(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.po_box_receive_order(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.po_box_hand_over(uuid, text, text) TO authenticated;
