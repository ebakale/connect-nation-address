-- Text messages (SMS) when mail arrives.
--
-- When an order reaches certain moments, one message is queued in sms_outbox:
-- ready to collect (in a PO box or at the counter), held at customs, customs
-- duty to pay, cleared customs, out for delivery, and delivered. Never twice
-- for the same order and moment. The send-sms edge function sends what is
-- queued through Twilio, every minute; until Twilio is set up, messages are
-- recorded as not sent.
--
-- The message goes to the phone on the order, or for box mail without one to
-- the box holder's phone. People can switch these messages off: in their
-- delivery preferences for an address, or per PO box. The message is in the
-- language of the recipient's ConEG account when there is one, else Spanish.
-- Queuing never stops the postal work that triggered it.

ALTER TABLE public.po_boxes ADD COLUMN IF NOT EXISTS sms_notifications boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.sms_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.delivery_orders(id) ON DELETE CASCADE,
  event text NOT NULL CHECK (event IN (
    'ready_to_collect', 'held_at_customs', 'duty_due', 'customs_released', 'out_for_delivery', 'delivered')),
  phone text,
  language text NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'fr', 'en')),
  body text,
  -- skipped: not sent on purpose (no phone, switched off, SMS not set up…)
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  UNIQUE (order_id, event),
  CHECK (status = 'skipped' OR (phone IS NOT NULL AND body IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS sms_outbox_pending_idx ON public.sms_outbox (created_at) WHERE status IN ('pending', 'sending');

ALTER TABLE public.sms_outbox ENABLE ROW LEVEL SECURITY;

-- Postal staff see what was sent about an order; only the functions below write
DROP POLICY IF EXISTS "Postal staff read text messages" ON public.sms_outbox;
CREATE POLICY "Postal staff read text messages" ON public.sms_outbox
  FOR SELECT TO authenticated USING (public.is_postal_staff());

-- A phone number in international form (+240…), or null if it can't be one
CREATE OR REPLACE FUNCTION public.sms_phone(p_raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  d text := regexp_replace(coalesce(p_raw, ''), '\D', '', 'g');
  v text;
BEGIN
  IF btrim(coalesce(p_raw, '')) LIKE '+%' THEN
    v := '+' || d;
  ELSIF d LIKE '00%' THEN
    v := '+' || substr(d, 3);
  ELSIF length(d) = 9 THEN
    v := '+240' || d;            -- a national number in Equatorial Guinea
  ELSIF d ~ '^240[0-9]{9}$' THEN
    v := '+' || d;
  END IF;
  RETURN CASE WHEN v ~ '^\+[1-9][0-9]{7,14}$' THEN v END;
END;
$$;

-- Amounts as people write them: 12 500
CREATE OR REPLACE FUNCTION public.sms_amount(p numeric)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$ SELECT replace(to_char(round(p), 'FM999,999,999,999'), ',', ' ') $$;

-- The message for a moment, in a language. Spanish is written without the
-- accents that would make a message cost more (á, í, ó, ú are not in the
-- basic SMS alphabet).
CREATE OR REPLACE FUNCTION public.sms_text(
  p_event text, p_language text, p_order text, p_tracking text,
  p_box text, p_office text, p_amount numeric, p_at_counter boolean
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  item text := coalesce(p_tracking, p_order);
  office text := coalesce(p_office, '');
BEGIN
  IF p_language = 'fr' THEN
    RETURN CASE p_event
      WHEN 'ready_to_collect' THEN CASE WHEN p_at_counter OR p_box IS NULL
        THEN format('ConEG : votre envoi %s vous attend au guichet de %s. Apportez votre pièce d''identité.', p_order, office)
        ELSE format('ConEG : votre envoi %s est dans votre BP %s à %s.', p_order, p_box, office) END
      WHEN 'held_at_customs' THEN format('ConEG : votre envoi %s venu de l''étranger est retenu en douane à %s. Nous vous préviendrons.', item, office)
      WHEN 'duty_due' THEN format('ConEG : des droits de douane de %s FCFA sont à payer pour votre envoi %s, au guichet de %s.', sms_amount(p_amount), item, office)
      WHEN 'customs_released' THEN format('ConEG : votre envoi %s a été dédouané et poursuit son chemin (%s).', item, p_order)
      WHEN 'out_for_delivery' THEN format('ConEG : votre envoi %s part en livraison aujourd''hui.', p_order)
      WHEN 'delivered' THEN format('ConEG : votre envoi %s a été livré.', p_order)
    END;
  ELSIF p_language = 'en' THEN
    RETURN CASE p_event
      WHEN 'ready_to_collect' THEN CASE WHEN p_at_counter OR p_box IS NULL
        THEN format('ConEG: your item %s is waiting at the counter of %s. Bring your ID.', p_order, office)
        ELSE format('ConEG: your item %s is in your PO box %s at %s.', p_order, p_box, office) END
      WHEN 'held_at_customs' THEN format('ConEG: your item %s from abroad is held at customs at %s. We will let you know.', item, office)
      WHEN 'duty_due' THEN format('ConEG: customs duty of %s FCFA is due on your item %s. Pay it at the counter of %s.', sms_amount(p_amount), item, office)
      WHEN 'customs_released' THEN format('ConEG: your item %s has cleared customs and continues as %s.', item, p_order)
      WHEN 'out_for_delivery' THEN format('ConEG: your item %s is out for delivery today.', p_order)
      WHEN 'delivered' THEN format('ConEG: your item %s has been delivered.', p_order)
    END;
  END IF;
  RETURN CASE p_event
    WHEN 'ready_to_collect' THEN CASE WHEN p_at_counter OR p_box IS NULL
      THEN format('ConEG: su envio %s le espera en la ventanilla de %s. Traiga su documento de identidad.', p_order, office)
      ELSE format('ConEG: su envio %s esta en su apartado %s de %s.', p_order, p_box, office) END
    WHEN 'held_at_customs' THEN format('ConEG: su envio %s llegado del extranjero esta retenido en la aduana de %s. Le avisaremos.', item, office)
    WHEN 'duty_due' THEN format('ConEG: su envio %s tiene un arancel de aduana de %s FCFA. Paguelo en la ventanilla de %s.', item, sms_amount(p_amount), office)
    WHEN 'customs_released' THEN format('ConEG: su envio %s ha pasado la aduana y sigue su curso como %s.', item, p_order)
    WHEN 'out_for_delivery' THEN format('ConEG: su envio %s sale hoy para entrega.', p_order)
    WHEN 'delivered' THEN format('ConEG: su envio %s ha sido entregado.', p_order)
  END;
END;
$$;

-- Queues the message for an order and a moment (at most once)
CREATE OR REPLACE FUNCTION public.queue_order_sms(p_order_id uuid, p_event text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  o record;
  b public.po_boxes%ROWTYPE;
  i public.international_items%ROWTYPE;
  v_phone_raw text;
  v_phone text;
  v_user uuid;
  v_lang text;
  v_office uuid;
  v_office_name text;
  v_skip text;
BEGIN
  IF EXISTS (SELECT 1 FROM public.sms_outbox WHERE order_id = p_order_id AND event = p_event) THEN
    RETURN;
  END IF;
  SELECT * INTO o FROM public.delivery_orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF o.recipient_po_box_id IS NOT NULL THEN
    SELECT * INTO b FROM public.po_boxes WHERE id = o.recipient_po_box_id;
  END IF;
  SELECT * INTO i FROM public.international_items WHERE order_id = p_order_id;

  -- Who: the order's phone, else the box holder's
  v_phone_raw := coalesce(nullif(btrim(o.recipient_phone), ''), CASE WHEN b.id IS NOT NULL THEN nullif(btrim(b.holder_phone), '') END);
  v_phone := public.sms_phone(v_phone_raw);

  -- The recipient's account, for the language
  IF b.id IS NOT NULL THEN
    v_user := b.holder_user_id;
  ELSIF o.recipient_address_uac IS NOT NULL THEN
    SELECT user_id INTO v_user FROM public.delivery_preferences
    WHERE address_uac = o.recipient_address_uac ORDER BY updated_at DESC LIMIT 1;
    IF v_user IS NULL THEN
      SELECT p.auth_user_id INTO v_user
      FROM public.citizen_address ca JOIN public.person p ON p.id = ca.person_id
      WHERE ca.uac = o.recipient_address_uac AND p.auth_user_id IS NOT NULL
      LIMIT 1;
    END IF;
  END IF;
  SELECT CASE WHEN preferred_language IN ('es', 'fr', 'en') THEN preferred_language END INTO v_lang
  FROM public.profiles WHERE user_id = v_user;
  v_lang := coalesce(v_lang, 'es');

  -- Where: the customs office for customs, else the box's or the delivering office
  v_office := CASE WHEN p_event IN ('held_at_customs', 'duty_due', 'customs_released') THEN i.received_office_id END;
  v_office := coalesce(v_office, b.post_office_id, o.delivery_office_id, o.origin_office_id);
  SELECT name INTO v_office_name FROM public.post_offices WHERE id = v_office;

  IF v_phone_raw IS NULL THEN
    v_skip := 'No phone number';
  ELSIF v_phone IS NULL THEN
    v_skip := 'Not a valid phone number';
  ELSIF b.id IS NOT NULL AND NOT b.sms_notifications THEN
    v_skip := 'Switched off for this PO box';
  ELSIF b.id IS NULL AND EXISTS (SELECT 1 FROM public.delivery_preferences
                                 WHERE address_uac = o.recipient_address_uac AND notification_sms = false) THEN
    v_skip := 'Switched off in delivery preferences';
  END IF;

  INSERT INTO public.sms_outbox (order_id, event, phone, language, body, status, last_error)
  VALUES (
    p_order_id, p_event, v_phone, v_lang,
    public.sms_text(p_event, v_lang, o.order_number, i.tracking_number, b.box_number, v_office_name,
                    i.duty_amount, o.status::text = 'awaiting_collection'),
    CASE WHEN v_skip IS NULL THEN 'pending' ELSE 'skipped' END,
    v_skip
  )
  ON CONFLICT (order_id, event) DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.queue_order_sms(uuid, text) FROM PUBLIC, anon, authenticated;

-- Never let a message stop postal work
CREATE OR REPLACE FUNCTION public.queue_order_sms_safely(p_order_id uuid, p_event text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  PERFORM public.queue_order_sms(p_order_id, p_event);
EXCEPTION WHEN others THEN
  RAISE WARNING 'Text message for order % (%) not queued: %', p_order_id, p_event, SQLERRM;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.queue_order_sms_safely(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.delivery_orders_queue_sms()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status::text IN ('in_po_box', 'awaiting_collection') THEN
      PERFORM public.queue_order_sms_safely(NEW.id, 'ready_to_collect');
    ELSIF NEW.status::text = 'out_for_delivery' THEN
      PERFORM public.queue_order_sms_safely(NEW.id, 'out_for_delivery');
    ELSIF NEW.status::text = 'delivered' THEN
      PERFORM public.queue_order_sms_safely(NEW.id, 'delivered');
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS delivery_orders_queue_sms ON public.delivery_orders;
CREATE TRIGGER delivery_orders_queue_sms
  AFTER UPDATE OF status ON public.delivery_orders
  FOR EACH ROW EXECUTE FUNCTION public.delivery_orders_queue_sms();

CREATE OR REPLACE FUNCTION public.international_items_queue_sms()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.customs_status = 'held' THEN
    PERFORM public.queue_order_sms_safely(NEW.order_id, 'held_at_customs');
  ELSIF TG_OP = 'UPDATE' AND NEW.customs_status IS DISTINCT FROM OLD.customs_status THEN
    IF NEW.customs_status = 'duty_due' THEN
      PERFORM public.queue_order_sms_safely(NEW.order_id, 'duty_due');
    ELSIF NEW.customs_status = 'released' AND OLD.customs_status IN ('held', 'duty_due') THEN
      PERFORM public.queue_order_sms_safely(NEW.order_id, 'customs_released');
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS international_items_queue_sms ON public.international_items;
CREATE TRIGGER international_items_queue_sms
  AFTER INSERT OR UPDATE OF customs_status ON public.international_items
  FOR EACH ROW EXECUTE FUNCTION public.international_items_queue_sms();

-- For the sender (service role only): take a batch of messages to send.
-- Messages left "sending" for 10 minutes are tried again; messages older
-- than two days are no longer worth sending.
CREATE OR REPLACE FUNCTION public.claim_sms_batch(p_limit integer DEFAULT 20)
RETURNS SETOF public.sms_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.sms_outbox SET status = 'skipped', last_error = 'Too old to send'
  WHERE status IN ('pending', 'sending') AND created_at < now() - interval '2 days';

  RETURN QUERY
  UPDATE public.sms_outbox s
  SET status = 'sending', attempts = s.attempts + 1, claimed_at = now()
  WHERE s.id IN (
    SELECT id FROM public.sms_outbox
    WHERE status = 'pending' OR (status = 'sending' AND claimed_at < now() - interval '10 minutes')
    ORDER BY created_at
    LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
    FOR UPDATE SKIP LOCKED
  )
  RETURNING s.*;
END;
$$;

-- For the sender: what happened. A failure is tried again, three times in
-- all, unless retrying cannot help (e.g. the provider refused the number).
CREATE OR REPLACE FUNCTION public.finish_sms(
  p_id uuid, p_outcome text, p_provider_message_id text DEFAULT NULL, p_error text DEFAULT NULL,
  p_retry boolean DEFAULT true
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_outcome NOT IN ('sent', 'failed', 'skipped') THEN
    RAISE EXCEPTION 'Unknown outcome: %', p_outcome;
  END IF;
  UPDATE public.sms_outbox SET
    status = CASE WHEN p_outcome = 'failed' AND p_retry AND attempts < 3 THEN 'pending' ELSE p_outcome END,
    provider_message_id = coalesce(p_provider_message_id, provider_message_id),
    last_error = CASE WHEN p_outcome = 'sent' THEN NULL ELSE left(p_error, 500) END,
    sent_at = CASE WHEN p_outcome = 'sent' THEN now() END
  WHERE id = p_id AND status = 'sending';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_sms_batch(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.finish_sms(uuid, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.claim_sms_batch(integer) TO service_role;
    GRANT EXECUTE ON FUNCTION public.finish_sms(uuid, text, text, text, boolean) TO service_role;
  END IF;
END $$;

-- Box holders (and counter staff) switch messages about box mail on or off
CREATE OR REPLACE FUNCTION public.set_po_box_sms(p_box_id uuid, p_on boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT (public.can_manage_po_boxes() OR EXISTS (
    SELECT 1 FROM public.po_boxes WHERE id = p_box_id AND holder_user_id = auth.uid() AND status IN ('active', 'suspended'))) THEN
    RAISE EXCEPTION 'Only the box holder or counter staff change this';
  END IF;
  UPDATE public.po_boxes SET sms_notifications = coalesce(p_on, true) WHERE id = p_box_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_po_box_sms(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_po_box_sms(uuid, boolean) TO authenticated;

-- Send what is queued every minute, where the database can schedule it.
-- The send-sms function takes no input and only sends what is queued here.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
EXCEPTION WHEN others THEN
  RAISE NOTICE 'pg_cron or pg_net is not available here: schedule send-sms another way';
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'send-sms';
    PERFORM cron.schedule('send-sms', '* * * * *', $cmd$
      SELECT net.http_post(
        url := 'https://calegudnfdbeznyiebbh.supabase.co/functions/v1/send-sms',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb
      );
    $cmd$);
  END IF;
END $$;
