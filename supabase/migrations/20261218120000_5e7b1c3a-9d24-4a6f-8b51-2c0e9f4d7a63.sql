-- Tariffs and receipts at the post office counter.
--
-- Until now nothing at the counter had a price. This adds:
--   * postage_rates: one national table, kept by postal supervisors, with a
--     price per package type and weight band (in CFA francs, XAF);
--   * postal_fees: other prices; for now the yearly rent of a PO box;
--   * counter_payments: what was paid at the counter, for postage on an order
--     or a year of box rent. Each payment gets a receipt number in sequence
--     for its office and year (e.g. MAL-2026-000123). A clerk records cash or
--     mobile money, or marks it free (waived) with a reason. The database
--     works out the price; the browser never sends an amount.
--   * a supervisor can void a payment, with a reason. Voiding box rent gives
--     back the paid-until date it had, if nothing changed since.
-- Payments are only written through the functions below.

-- ---------------------------------------------------------------------------
-- Prices

CREATE TABLE IF NOT EXISTS public.postage_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  package_type public.package_type NOT NULL,
  -- The band covers weights up to this many grams; null means no upper limit
  max_weight_grams integer CHECK (max_weight_grams IS NULL OR max_weight_grams > 0),
  price numeric(12, 0) NOT NULL CHECK (price >= 0),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- One band per type and limit, and one open-ended band per type
CREATE UNIQUE INDEX IF NOT EXISTS postage_rates_band_idx
  ON public.postage_rates (package_type, coalesce(max_weight_grams, 2147483647));

CREATE TABLE IF NOT EXISTS public.postal_fees (
  code text PRIMARY KEY CHECK (code IN ('po_box_rent_year')),
  price numeric(12, 0) NOT NULL CHECK (price >= 0),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.postage_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.postal_fees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Signed-in people can see postage rates" ON public.postage_rates;
CREATE POLICY "Signed-in people can see postage rates" ON public.postage_rates
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Postal supervisors set postage rates" ON public.postage_rates;
CREATE POLICY "Postal supervisors set postage rates" ON public.postage_rates
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Signed-in people can see postal fees" ON public.postal_fees;
CREATE POLICY "Signed-in people can see postal fees" ON public.postal_fees
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Postal supervisors set postal fees" ON public.postal_fees;
CREATE POLICY "Postal supervisors set postal fees" ON public.postal_fees
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'postal_supervisor') OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.postal_prices_before_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_by := coalesce(auth.uid(), NEW.updated_by);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS postage_rates_before_write ON public.postage_rates;
CREATE TRIGGER postage_rates_before_write BEFORE INSERT OR UPDATE ON public.postage_rates
  FOR EACH ROW EXECUTE FUNCTION public.postal_prices_before_write();
DROP TRIGGER IF EXISTS postal_fees_before_write ON public.postal_fees;
CREATE TRIGGER postal_fees_before_write BEFORE INSERT OR UPDATE ON public.postal_fees
  FOR EACH ROW EXECUTE FUNCTION public.postal_prices_before_write();

-- The postage for a package: the lightest band its weight fits in. An unknown
-- weight counts as the lightest band. Null when no band fits.
CREATE OR REPLACE FUNCTION public.postage_price(p_package_type public.package_type, p_weight_grams integer)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT price FROM public.postage_rates
  WHERE package_type = p_package_type
    AND (max_weight_grams IS NULL OR max_weight_grams >= coalesce(p_weight_grams, 0))
  ORDER BY max_weight_grams NULLS LAST
  LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- Payments and receipts

CREATE TABLE IF NOT EXISTS public.counter_receipt_sequences (
  post_office_id uuid NOT NULL REFERENCES public.post_offices(id) ON DELETE CASCADE,
  year integer NOT NULL,
  last_number integer NOT NULL DEFAULT 0,
  PRIMARY KEY (post_office_id, year)
);
ALTER TABLE public.counter_receipt_sequences ENABLE ROW LEVEL SECURITY;
-- No policies: only the payment functions below use it

CREATE TABLE IF NOT EXISTS public.counter_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number text NOT NULL UNIQUE,
  post_office_id uuid NOT NULL REFERENCES public.post_offices(id),
  kind text NOT NULL CHECK (kind IN ('postage', 'po_box_rent')),
  order_id uuid REFERENCES public.delivery_orders(id) ON DELETE SET NULL,
  po_box_id uuid REFERENCES public.po_boxes(id) ON DELETE SET NULL,
  -- The tariff price, and what was actually taken (0 when waived)
  price numeric(12, 0) NOT NULL CHECK (price >= 0),
  amount numeric(12, 0) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'XAF',
  method text NOT NULL CHECK (method IN ('cash', 'mobile_money', 'waived')),
  waiver_reason text,
  payer_name text,
  reference text,
  -- Box rent: the paid-until date before and after this payment
  paid_until_before date,
  paid_until_after date,
  received_by uuid NOT NULL REFERENCES auth.users(id),
  received_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz,
  voided_by uuid REFERENCES auth.users(id),
  void_reason text,
  CHECK (method <> 'waived' OR (amount = 0 AND nullif(btrim(waiver_reason), '') IS NOT NULL)),
  CHECK (voided_at IS NULL OR nullif(btrim(void_reason), '') IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS counter_payments_office_day_idx ON public.counter_payments (post_office_id, received_at);
CREATE INDEX IF NOT EXISTS counter_payments_order_idx ON public.counter_payments (order_id);
CREATE INDEX IF NOT EXISTS counter_payments_box_idx ON public.counter_payments (po_box_id);
-- An order's postage is taken once (a voided payment does not count)
CREATE UNIQUE INDEX IF NOT EXISTS counter_payments_one_postage_idx
  ON public.counter_payments (order_id) WHERE kind = 'postage' AND voided_at IS NULL;

ALTER TABLE public.counter_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Counter staff see payments" ON public.counter_payments;
CREATE POLICY "Counter staff see payments" ON public.counter_payments
  FOR SELECT TO authenticated USING (public.can_manage_po_boxes());

-- The next receipt number for an office this year
CREATE OR REPLACE FUNCTION public.next_receipt_number(p_office_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_year integer := extract(year FROM now())::integer;
  v_n integer;
  v_code text;
BEGIN
  SELECT code INTO v_code FROM public.post_offices WHERE id = p_office_id;
  INSERT INTO public.counter_receipt_sequences AS s (post_office_id, year, last_number)
  VALUES (p_office_id, v_year, 1)
  ON CONFLICT (post_office_id, year) DO UPDATE SET last_number = s.last_number + 1
  RETURNING last_number INTO v_n;
  RETURN v_code || '-' || v_year || '-' || lpad(v_n::text, 6, '0');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.next_receipt_number(uuid) FROM PUBLIC, anon, authenticated;

-- Checks shared by both kinds of payment
CREATE OR REPLACE FUNCTION public.check_counter_payment(p_method text, p_waiver_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.can_manage_po_boxes() THEN
    RAISE EXCEPTION 'Only post office counter staff take payments';
  END IF;
  IF p_method NOT IN ('cash', 'mobile_money', 'waived') THEN
    RAISE EXCEPTION 'Unknown payment method: %', p_method;
  END IF;
  IF p_method = 'waived' AND nullif(btrim(p_waiver_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Say why the charge is waived';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_counter_payment(text, text) FROM PUBLIC, anon, authenticated;

-- Postage for an order, at the office that accepted it (or the clerk's own)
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

-- Outside this function, box rent can't be moved forward while a rent is set
CREATE OR REPLACE FUNCTION public.po_boxes_rent_through_counter()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND coalesce(current_setting('postal.taking_rent', true), '') <> 'on'
     AND EXISTS (SELECT 1 FROM public.postal_fees WHERE code = 'po_box_rent_year')
     AND NEW.paid_until IS NOT NULL
     AND (OLD.paid_until IS NULL OR NEW.paid_until > OLD.paid_until) THEN
    RAISE EXCEPTION 'Box rent is extended by taking the rent at the counter';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS po_boxes_rent_through_counter ON public.po_boxes;
CREATE TRIGGER po_boxes_rent_through_counter
  BEFORE UPDATE OF paid_until ON public.po_boxes
  FOR EACH ROW EXECUTE FUNCTION public.po_boxes_rent_through_counter();

-- A year of rent for a box in use: paid until a year after the later of
-- today and the current paid-until date
CREATE OR REPLACE FUNCTION public.take_po_box_rent(
  p_box_id uuid,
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
  b record;
  v_price numeric;
  v_until date;
  v_row public.counter_payments;
BEGIN
  PERFORM public.check_counter_payment(p_method, p_waiver_reason);

  SELECT * INTO b FROM public.po_boxes WHERE id = p_box_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Box not found';
  END IF;
  IF b.status NOT IN ('active', 'suspended') THEN
    RAISE EXCEPTION 'Only a box in use has rent to pay';
  END IF;
  SELECT price INTO v_price FROM public.postal_fees WHERE code = 'po_box_rent_year';
  IF v_price IS NULL THEN
    RAISE EXCEPTION 'The yearly box rent has not been set';
  END IF;

  v_until := (greatest(coalesce(b.paid_until, current_date), current_date) + interval '1 year')::date;

  INSERT INTO public.counter_payments (
    receipt_number, post_office_id, kind, po_box_id, price, amount, method,
    waiver_reason, payer_name, reference, paid_until_before, paid_until_after, received_by
  ) VALUES (
    public.next_receipt_number(b.post_office_id), b.post_office_id, 'po_box_rent', p_box_id, v_price,
    CASE WHEN p_method = 'waived' THEN 0 ELSE v_price END, p_method,
    CASE WHEN p_method = 'waived' THEN btrim(p_waiver_reason) END,
    coalesce(nullif(btrim(p_payer_name), ''), b.holder_name), nullif(btrim(p_reference), ''),
    b.paid_until, v_until, auth.uid()
  ) RETURNING * INTO v_row;

  PERFORM set_config('postal.taking_rent', 'on', true);
  UPDATE public.po_boxes SET paid_until = v_until WHERE id = p_box_id;
  PERFORM set_config('postal.taking_rent', '', true);
  RETURN v_row;
END;
$$;

-- A supervisor cancels a payment taken by mistake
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
END;
$$;

REVOKE EXECUTE ON FUNCTION public.take_postage(uuid, text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.take_po_box_rent(uuid, text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.void_counter_payment(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.postage_price(public.package_type, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.take_postage(uuid, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.take_po_box_rent(uuid, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.void_counter_payment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.postage_price(public.package_type, integer) TO authenticated;
