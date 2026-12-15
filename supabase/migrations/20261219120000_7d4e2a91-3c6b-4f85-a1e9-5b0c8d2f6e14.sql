-- Mail from abroad and customs holds.
--
-- A clerk at the exchange office receives each item from abroad by its
-- international (UPU S10) tracking number. The item becomes an ordinary
-- delivery order, either straight into the delivery flow or held at customs.
-- Customs officers work on paper; postal staff record their decision:
-- released, duty to pay, or seized. Duty is taken at the counter with a
-- numbered receipt, which releases the item. Supervisors can return held
-- items to sender (for instance when nobody has paid after 30 days).

ALTER TYPE public.delivery_status ADD VALUE IF NOT EXISTS 'held_at_customs';

-- UPU S10: two letters, eight digits, a check digit, the country of origin
CREATE OR REPLACE FUNCTION public.is_valid_s10(p_code text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  w int[] := ARRAY[8, 6, 4, 2, 3, 5, 9, 7];
  s int := 0;
  c int;
BEGIN
  IF p_code IS NULL OR p_code !~ '^[A-Z]{2}[0-9]{9}[A-Z]{2}$' THEN
    RETURN false;
  END IF;
  FOR i IN 1..8 LOOP
    s := s + w[i] * substr(p_code, 2 + i, 1)::int;
  END LOOP;
  c := 11 - s % 11;
  IF c = 10 THEN c := 0; ELSIF c = 11 THEN c := 5; END IF;
  RETURN c = substr(p_code, 11, 1)::int;
END;
$$;

CREATE TABLE IF NOT EXISTS public.international_items (
  order_id uuid PRIMARY KEY REFERENCES public.delivery_orders(id) ON DELETE CASCADE,
  tracking_number text NOT NULL UNIQUE CHECK (public.is_valid_s10(tracking_number)),
  origin_country text NOT NULL CHECK (origin_country ~ '^[A-Z]{2}$' AND origin_country <> 'GQ'),
  contents text NOT NULL CHECK (btrim(contents) <> ''),
  declared_value numeric(14, 2) CHECK (declared_value >= 0),
  declared_currency text NOT NULL DEFAULT 'XAF' CHECK (declared_currency ~ '^[A-Z]{3}$'),
  received_office_id uuid NOT NULL REFERENCES public.post_offices(id),
  received_by uuid NOT NULL REFERENCES auth.users(id),
  received_at timestamptz NOT NULL DEFAULT now(),
  -- not_held: went straight to delivery; held: waiting for customs;
  -- duty_due: customs set a duty; released, seized, returned: decided
  customs_status text NOT NULL
    CHECK (customs_status IN ('not_held', 'held', 'duty_due', 'released', 'seized', 'returned')),
  duty_amount numeric(12, 0) CHECK (duty_amount > 0),
  customs_reference text,
  customs_note text,
  customs_decided_at timestamptz,
  customs_decided_by uuid REFERENCES auth.users(id),
  CHECK (customs_status <> 'duty_due' OR duty_amount IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS international_items_held_idx
  ON public.international_items (received_office_id, received_at)
  WHERE customs_status IN ('held', 'duty_due');

ALTER TABLE public.international_items ENABLE ROW LEVEL SECURITY;

-- Whoever can see the order can see where it came from and its customs state.
-- Written only through the functions below.
DROP POLICY IF EXISTS "Read with the order" ON public.international_items;
CREATE POLICY "Read with the order" ON public.international_items
  FOR SELECT TO authenticated
  USING (public.is_postal_staff()
         OR EXISTS (SELECT 1 FROM public.delivery_orders o WHERE o.id = order_id));

-- An order only goes into or out of customs through these functions
CREATE OR REPLACE FUNCTION public.delivery_orders_customs_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR coalesce(current_setting('postal.customs', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' AND NEW.status::text = 'held_at_customs' THEN
    RAISE EXCEPTION 'Mail from abroad is held at customs by receiving it from abroad';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status
     AND (OLD.status::text = 'held_at_customs' OR NEW.status::text = 'held_at_customs') THEN
    RAISE EXCEPTION 'An item held at customs leaves it by recording the customs decision';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS delivery_orders_customs_guard ON public.delivery_orders;
CREATE TRIGGER delivery_orders_customs_guard
  BEFORE INSERT OR UPDATE OF status ON public.delivery_orders
  FOR EACH ROW EXECUTE FUNCTION public.delivery_orders_customs_guard();

-- Receiving an item from abroad at the clerk's office
CREATE OR REPLACE FUNCTION public.receive_international_item(
  p_tracking_number text,
  p_origin_country text,
  p_sender_name text,
  p_recipient_name text,
  p_recipient_phone text,
  p_recipient_address_uac text,
  p_recipient_po_box_id uuid,
  p_package_type public.package_type,
  p_weight_grams integer,
  p_contents text,
  p_declared_value numeric,
  p_declared_currency text,
  p_hold_for_customs boolean
)
RETURNS public.delivery_orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_office uuid;
  v_code text := upper(regexp_replace(coalesce(p_tracking_number, ''), '\s', '', 'g'));
  v_country text := upper(btrim(coalesce(p_origin_country, '')));
  v_existing text;
  v_order public.delivery_orders;
BEGIN
  IF NOT public.can_manage_po_boxes() THEN
    RAISE EXCEPTION 'Only post office counter staff receive mail from abroad';
  END IF;
  SELECT post_office_id INTO v_office FROM public.postal_staff_offices WHERE user_id = auth.uid();
  IF v_office IS NULL THEN
    RAISE EXCEPTION 'You are not placed at a post office yet';
  END IF;
  IF NOT public.is_valid_s10(v_code) THEN
    RAISE EXCEPTION 'Not a valid international tracking number: %', v_code;
  END IF;
  SELECT o.order_number INTO v_existing
  FROM public.international_items i JOIN public.delivery_orders o ON o.id = i.order_id
  WHERE i.tracking_number = v_code;
  IF FOUND THEN
    RAISE EXCEPTION 'This item was already received, as order %', v_existing;
  END IF;
  IF v_country !~ '^[A-Z]{2}$' OR v_country = 'GQ' THEN
    RAISE EXCEPTION 'Give the country the item comes from';
  END IF;
  IF nullif(btrim(p_contents), '') IS NULL THEN
    RAISE EXCEPTION 'Say what the item contains, from its customs declaration';
  END IF;
  IF (nullif(btrim(p_recipient_address_uac), '') IS NULL) = (p_recipient_po_box_id IS NULL) THEN
    RAISE EXCEPTION 'Give either an address or a PO box';
  END IF;

  PERFORM set_config('postal.customs', 'on', true);
  INSERT INTO public.delivery_orders (
    sender_name, recipient_name, recipient_phone, recipient_address_uac, recipient_po_box_id,
    package_type, weight_grams, status, created_by, origin_office_id
  ) VALUES (
    coalesce(nullif(btrim(p_sender_name), ''), v_country), btrim(p_recipient_name),
    nullif(btrim(p_recipient_phone), ''), nullif(btrim(p_recipient_address_uac), ''), p_recipient_po_box_id,
    coalesce(p_package_type, 'small_parcel'), p_weight_grams,
    (CASE WHEN p_hold_for_customs THEN 'held_at_customs' ELSE 'pending_intake' END)::public.delivery_status,
    auth.uid(), v_office
  ) RETURNING * INTO v_order;

  INSERT INTO public.international_items (
    order_id, tracking_number, origin_country, contents, declared_value, declared_currency,
    received_office_id, received_by, customs_status
  ) VALUES (
    v_order.id, v_code, v_country, btrim(p_contents), p_declared_value,
    coalesce(nullif(upper(btrim(p_declared_currency)), ''), 'XAF'),
    v_office, auth.uid(), CASE WHEN p_hold_for_customs THEN 'held' ELSE 'not_held' END
  );
  PERFORM set_config('postal.customs', 'off', true);
  RETURN v_order;
END;
$$;

-- Recording what customs decided about a held item
CREATE OR REPLACE FUNCTION public.record_customs_decision(
  p_order_id uuid,
  p_decision text,
  p_duty_amount numeric DEFAULT NULL,
  p_reference text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  i record;
BEGIN
  IF NOT public.can_manage_po_boxes() THEN
    RAISE EXCEPTION 'Only post office counter staff record customs decisions';
  END IF;
  SELECT it.*, o.status::text AS order_status INTO i
  FROM public.international_items it JOIN public.delivery_orders o ON o.id = it.order_id
  WHERE it.order_id = p_order_id FOR UPDATE OF it;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This order did not come from abroad';
  END IF;
  IF i.order_status <> 'held_at_customs' OR i.customs_status NOT IN ('held', 'duty_due') THEN
    RAISE EXCEPTION 'This item is not held at customs';
  END IF;
  IF p_decision = 'duty_due' AND coalesce(p_duty_amount, 0) <= 0 THEN
    RAISE EXCEPTION 'Give the duty customs set';
  END IF;
  IF p_decision = 'seized' AND nullif(btrim(p_note), '') IS NULL THEN
    RAISE EXCEPTION 'Say why customs seized the item';
  END IF;
  IF p_decision NOT IN ('released', 'duty_due', 'seized') THEN
    RAISE EXCEPTION 'Unknown customs decision: %', p_decision;
  END IF;

  UPDATE public.international_items SET
    customs_status = p_decision,
    duty_amount = CASE WHEN p_decision = 'duty_due' THEN round(p_duty_amount) ELSE duty_amount END,
    customs_reference = coalesce(nullif(btrim(p_reference), ''), customs_reference),
    customs_note = coalesce(nullif(btrim(p_note), ''), customs_note),
    customs_decided_at = now(),
    customs_decided_by = auth.uid()
  WHERE order_id = p_order_id;

  IF p_decision IN ('released', 'seized') THEN
    PERFORM set_config('postal.customs', 'on', true);
    UPDATE public.delivery_orders
    SET status = (CASE WHEN p_decision = 'released' THEN 'pending_intake' ELSE 'cancelled' END)::public.delivery_status
    WHERE id = p_order_id;
    PERFORM set_config('postal.customs', 'off', true);
  END IF;
END;
$$;

-- A supervisor sends a held item back, e.g. when nobody came to pay
CREATE OR REPLACE FUNCTION public.return_international_item(p_order_id uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Only postal supervisors return items held at customs';
  END IF;
  IF nullif(btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Say why the item goes back';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.international_items it JOIN public.delivery_orders o ON o.id = it.order_id
                 WHERE it.order_id = p_order_id AND o.status::text = 'held_at_customs') THEN
    RAISE EXCEPTION 'This item is not held at customs';
  END IF;
  UPDATE public.international_items
  SET customs_status = 'returned', customs_note = btrim(p_reason), customs_decided_at = now(), customs_decided_by = auth.uid()
  WHERE order_id = p_order_id;
  PERFORM set_config('postal.customs', 'on', true);
  UPDATE public.delivery_orders SET status = 'returned_to_sender' WHERE id = p_order_id;
  PERFORM set_config('postal.customs', 'off', true);
END;
$$;

-- Customs duty is taken at the counter like postage, with a receipt
ALTER TABLE public.counter_payments DROP CONSTRAINT IF EXISTS counter_payments_kind_check;
ALTER TABLE public.counter_payments ADD CONSTRAINT counter_payments_kind_check
  CHECK (kind IN ('postage', 'po_box_rent', 'customs_duty'));
CREATE UNIQUE INDEX IF NOT EXISTS counter_payments_one_duty_idx
  ON public.counter_payments (order_id) WHERE kind = 'customs_duty' AND voided_at IS NULL;

CREATE OR REPLACE FUNCTION public.take_customs_duty(
  p_order_id uuid,
  p_method text,
  p_payer_name text DEFAULT NULL,
  p_reference text DEFAULT NULL
)
RETURNS public.counter_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  i record;
  v_row public.counter_payments;
BEGIN
  IF p_method = 'waived' THEN
    RAISE EXCEPTION 'Customs duty cannot be waived at the counter';
  END IF;
  PERFORM public.check_counter_payment(p_method, NULL);
  SELECT it.*, o.status::text AS order_status INTO i
  FROM public.international_items it JOIN public.delivery_orders o ON o.id = it.order_id
  WHERE it.order_id = p_order_id FOR UPDATE OF it;
  IF NOT FOUND OR i.customs_status <> 'duty_due' OR i.order_status <> 'held_at_customs' THEN
    RAISE EXCEPTION 'There is no customs duty to pay on this item';
  END IF;

  INSERT INTO public.counter_payments (
    receipt_number, post_office_id, kind, order_id, price, amount, method,
    payer_name, reference, received_by
  ) VALUES (
    public.next_receipt_number(i.received_office_id), i.received_office_id, 'customs_duty', p_order_id,
    i.duty_amount, i.duty_amount, p_method,
    nullif(btrim(p_payer_name), ''), nullif(btrim(p_reference), ''), auth.uid()
  ) RETURNING * INTO v_row;

  UPDATE public.international_items SET customs_status = 'released' WHERE order_id = p_order_id;
  PERFORM set_config('postal.customs', 'on', true);
  UPDATE public.delivery_orders SET status = 'pending_intake' WHERE id = p_order_id;
  PERFORM set_config('postal.customs', 'off', true);
  RETURN v_row;
END;
$$;

-- Postage on mail from abroad was paid where it was posted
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
BEGIN
  PERFORM public.check_counter_payment(p_method, p_waiver_reason);

  SELECT * INTO o FROM public.delivery_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF EXISTS (SELECT 1 FROM public.international_items WHERE order_id = p_order_id) THEN
    RAISE EXCEPTION 'Mail from abroad has no postage to pay here';
  END IF;
  IF EXISTS (SELECT 1 FROM public.counter_payments
             WHERE order_id = p_order_id AND kind = 'postage' AND voided_at IS NULL) THEN
    RAISE EXCEPTION 'The postage for this order has already been taken';
  END IF;

  v_office := coalesce(o.origin_office_id,
                       (SELECT post_office_id FROM public.postal_staff_offices WHERE user_id = auth.uid()));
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
  IF o.origin_office_id IS NULL THEN
    UPDATE public.delivery_orders SET origin_office_id = v_office WHERE id = p_order_id;
  END IF;
  RETURN v_row;
END;
$$;

-- Voiding duty puts the item back at customs, if it has not moved on since
CREATE OR REPLACE FUNCTION public.void_counter_payment(p_payment_id uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  p record;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Only postal supervisors void payments';
  END IF;
  IF nullif(btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Say why the payment is voided';
  END IF;
  SELECT * INTO p FROM public.counter_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;
  IF p.voided_at IS NOT NULL THEN
    RAISE EXCEPTION 'This payment is already void';
  END IF;

  UPDATE public.counter_payments
  SET voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  WHERE id = p_payment_id;

  -- Give back the box's paid-until date, unless it changed since
  IF p.kind = 'po_box_rent' THEN
    UPDATE public.po_boxes SET paid_until = p.paid_until_before
    WHERE id = p.po_box_id AND paid_until IS NOT DISTINCT FROM p.paid_until_after;
  END IF;

  IF p.kind = 'customs_duty' AND EXISTS (
    SELECT 1 FROM public.delivery_orders o JOIN public.international_items it ON it.order_id = o.id
    WHERE o.id = p.order_id AND o.status::text = 'pending_intake' AND it.customs_status = 'released'
  ) THEN
    UPDATE public.international_items SET customs_status = 'duty_due' WHERE order_id = p.order_id;
    PERFORM set_config('postal.customs', 'on', true);
    UPDATE public.delivery_orders SET status = 'held_at_customs' WHERE id = p.order_id;
    PERFORM set_config('postal.customs', 'off', true);
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.receive_international_item(text, text, text, text, text, text, uuid, public.package_type, integer, text, numeric, text, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.record_customs_decision(uuid, text, numeric, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.return_international_item(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.take_customs_duty(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.receive_international_item(text, text, text, text, text, text, uuid, public.package_type, integer, text, numeric, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_customs_decision(uuid, text, numeric, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.return_international_item(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.take_customs_duty(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_valid_s10(text) TO anon, authenticated;
