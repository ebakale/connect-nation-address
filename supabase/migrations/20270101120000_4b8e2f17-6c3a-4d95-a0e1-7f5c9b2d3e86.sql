-- Who pays the postage: the sender (at the counter, when the item is handed in)
-- or the recipient (when it is delivered or collected).
--
--   * delivery_orders.postage_paid_by: 'sender' (as before) or 'recipient'.
--     It can no longer change once the postage has been taken.
--   * take_postage: for an item the recipient pays, the delivery agent it is
--     assigned to can also take the postage, in cash or mobile money (only
--     counter staff waive it). The receipt is issued by the delivering office.
--   * An item the recipient pays cannot be marked delivered (by an agent or at
--     the PO box counter) until its postage has been taken.
--   * The agent sees the postage receipts of the items assigned to them.
--
-- Safe to run more than once.

ALTER TABLE public.delivery_orders
  ADD COLUMN IF NOT EXISTS postage_paid_by text NOT NULL DEFAULT 'sender';
ALTER TABLE public.delivery_orders DROP CONSTRAINT IF EXISTS delivery_orders_postage_paid_by_check;
ALTER TABLE public.delivery_orders ADD CONSTRAINT delivery_orders_postage_paid_by_check
  CHECK (postage_paid_by IN ('sender', 'recipient'));

-- Whether the postage of an order has been taken (and not voided)
CREATE OR REPLACE FUNCTION public.postage_taken(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.counter_payments
                 WHERE order_id = p_order_id AND kind = 'postage' AND voided_at IS NULL);
$$;
REVOKE EXECUTE ON FUNCTION public.postage_taken(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.postage_taken(uuid) TO authenticated;

-- Whether the signed-in person is the delivery agent an order is assigned to
CREATE OR REPLACE FUNCTION public.is_assigned_agent(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'postal_agent')
     AND EXISTS (SELECT 1 FROM public.delivery_assignments
                 WHERE order_id = p_order_id AND agent_id = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.is_assigned_agent(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_assigned_agent(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.take_postage(
  p_order_id uuid,
  p_method text,
  p_payer_name text DEFAULT NULL,
  p_reference text DEFAULT NULL,
  p_waiver_reason text DEFAULT NULL
)
RETURNS public.counter_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  o record;
  v_office uuid;
  v_price numeric;
  v_row public.counter_payments;
  v_counter boolean := public.can_manage_po_boxes();
BEGIN
  SELECT * INTO o FROM public.delivery_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_counter THEN
    PERFORM public.check_counter_payment(p_method, p_waiver_reason);
  ELSIF o.postage_paid_by = 'recipient' AND public.is_assigned_agent(p_order_id) THEN
    -- The agent takes it from the recipient at the door; only the counter waives it
    IF p_method NOT IN ('cash', 'mobile_money') THEN
      RAISE EXCEPTION 'Take the postage in cash or mobile money';
    END IF;
  ELSE
    RAISE EXCEPTION 'Only post office counter staff take payments';
  END IF;

  IF EXISTS (SELECT 1 FROM public.international_items WHERE order_id = p_order_id) THEN
    RAISE EXCEPTION 'Mail from abroad has no postage to pay here';
  END IF;
  IF public.postage_taken(p_order_id) THEN
    RAISE EXCEPTION 'The postage for this order has already been taken';
  END IF;

  -- The sender pays where the item was handed in; the recipient where it is delivered
  IF o.postage_paid_by = 'recipient' THEN
    v_office := coalesce(o.delivery_office_id,
                         (SELECT post_office_id FROM public.postal_staff_offices WHERE user_id = auth.uid()),
                         o.origin_office_id);
  ELSE
    v_office := coalesce(o.origin_office_id,
                         (SELECT post_office_id FROM public.postal_staff_offices WHERE user_id = auth.uid()));
  END IF;
  IF v_office IS NULL THEN
    RAISE EXCEPTION 'The order has no post office to issue the receipt from';
  END IF;

  v_price := public.postage_price(o.package_type, o.weight_grams);
  IF v_price IS NULL THEN
    RAISE EXCEPTION 'There is no postage rate for this package type and weight';
  END IF;

  INSERT INTO public.counter_payments (
    receipt_number, post_office_id, kind, order_id, price, amount, method,
    waiver_reason, payer_name, reference, received_by
  ) VALUES (
    public.next_receipt_number(v_office), v_office, 'postage', p_order_id, v_price,
    CASE WHEN p_method = 'waived' THEN 0 ELSE v_price END, p_method,
    CASE WHEN p_method = 'waived' THEN btrim(p_waiver_reason) END,
    nullif(btrim(p_payer_name), ''), nullif(btrim(p_reference), ''), auth.uid()
  ) RETURNING * INTO v_row;

  -- Accepted at this office, if no office was recorded
  IF o.origin_office_id IS NULL AND o.postage_paid_by = 'sender' THEN
    UPDATE public.delivery_orders SET origin_office_id = v_office WHERE id = p_order_id;
  END IF;
  RETURN v_row;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.take_postage(uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.take_postage(uuid, text, text, text, text) TO authenticated;

-- Who pays is fixed once the postage is taken; an item the recipient pays is
-- only delivered once they have paid
CREATE OR REPLACE FUNCTION public.delivery_orders_postage_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.postage_paid_by IS DISTINCT FROM OLD.postage_paid_by AND public.postage_taken(NEW.id) THEN
    RAISE EXCEPTION 'The postage has already been taken: who pays can no longer change';
  END IF;
  IF NEW.status::text = 'delivered' AND OLD.status::text <> 'delivered'
     AND NEW.postage_paid_by = 'recipient'
     AND NOT EXISTS (SELECT 1 FROM public.international_items WHERE order_id = NEW.id)
     AND NOT public.postage_taken(NEW.id) THEN
    RAISE EXCEPTION 'Take the postage from the recipient before handing over the item';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS delivery_orders_postage_guard ON public.delivery_orders;
CREATE TRIGGER delivery_orders_postage_guard
  BEFORE UPDATE OF status, postage_paid_by ON public.delivery_orders
  FOR EACH ROW EXECUTE FUNCTION public.delivery_orders_postage_guard();

-- The agent sees the postage receipts of the items assigned to them
DROP POLICY IF EXISTS "Agents see postage of their items" ON public.counter_payments;
CREATE POLICY "Agents see postage of their items" ON public.counter_payments
  FOR SELECT TO authenticated
  USING (kind = 'postage' AND order_id IS NOT NULL AND public.is_assigned_agent(order_id));
