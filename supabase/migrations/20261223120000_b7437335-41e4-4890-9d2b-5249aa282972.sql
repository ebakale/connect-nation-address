-- Looking up an address by SMS.
--
-- Someone texts an address code, full (GQ-BN-MAL-001A00-AB) or short
-- (MAL 4821 7), to the ConEG number. Twilio passes the text to the
-- sms-inbound edge function, which asks sms_address_lookup() below for the
-- reply. The reply is what an exact code search in the app shows: the
-- address, its short code and a map link. Only approved addresses are found.
--
-- The reply follows the language of the text (a French or English word),
-- else Spanish. "AYUDA", "AIDE" or "HELP" explains how to use it.
--
-- Misuse (trying many codes to find homes) is limited per phone: 10 lookups
-- an hour and 30 a day; past that, one "try later" reply an hour and then
-- silence. Every text is logged for 90 days; only admins can read the log.

CREATE TABLE IF NOT EXISTS public.sms_lookups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  query text NOT NULL,
  language text NOT NULL DEFAULT 'es' CHECK (language IN ('es', 'fr', 'en')),
  -- found: an address; not_found: a code with no approved address;
  -- wrong_digit: a short code whose check digit fails; unreadable: no code in
  -- the text; help: asked how it works; limited: over the limits
  outcome text NOT NULL CHECK (outcome IN ('found', 'not_found', 'wrong_digit', 'unreadable', 'help', 'limited')),
  uac text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sms_lookups_phone_idx ON public.sms_lookups (phone, created_at DESC);
CREATE INDEX IF NOT EXISTS sms_lookups_created_idx ON public.sms_lookups (created_at DESC);

ALTER TABLE public.sms_lookups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read SMS lookups" ON public.sms_lookups;
CREATE POLICY "Admins read SMS lookups" ON public.sms_lookups
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Text as plain letters, so a reply fits the basic SMS alphabet
CREATE OR REPLACE FUNCTION public.sms_plain(p text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT translate(coalesce(p, ''), 'ÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑñÇç’', 'AAAAaaaaEEEEeeeeIIIIiiiiOOOOooooUUUUuuuuNnCc''')
$$;

-- The language a text is written in, by its words; Spanish if none tells
CREATE OR REPLACE FUNCTION public.sms_language(p_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN upper(public.sms_plain(p_text)) ~ '\m(ADRESSE|AIDE|OU EST|TROUVER|BONJOUR|MERCI)\M' THEN 'fr'
    WHEN upper(public.sms_plain(p_text)) ~ '\m(ADDRESS|HELP|WHERE|FIND|HELLO|PLEASE)\M' THEN 'en'
    ELSE 'es'
  END
$$;

-- The reply to a text sent to the ConEG number; null means no reply.
-- Called by the sms-inbound edge function only.
CREATE OR REPLACE FUNCTION public.sms_address_lookup(p_phone text, p_text text)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_phone text := coalesce(public.sms_phone(p_phone), left(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), 20));
  v_said text := left(btrim(coalesce(p_text, '')), 160);
  v_lang text := public.sms_language(v_said);
  v_up text := upper(public.sms_plain(v_said));
  v_rest text;
  v_compact text;
  v_code text;
  v_short text;
  a record;
  v_outcome text;
  v_reply text;
  v_place text;
  v_map text;
  v_found text;
BEGIN
  IF v_phone = '' THEN
    RETURN NULL;
  END IF;

  -- How it works
  IF v_up ~ '^\W*(AYUDA|AIDE|HELP|INFO|\?)\W*$' OR v_up ~ '^\W*$' THEN
    INSERT INTO public.sms_lookups (phone, query, language, outcome) VALUES (v_phone, v_said, v_lang, 'help');
    RETURN CASE v_lang
      WHEN 'fr' THEN 'ConEG : envoyez un code d''adresse, par ex. MAL 4821 7 ou GQ-BN-MAL-001A00-AB, et nous repondons avec l''adresse et un lien vers la carte.'
      WHEN 'en' THEN 'ConEG: send an address code, e.g. MAL 4821 7 or GQ-BN-MAL-001A00-AB, and we reply with the address and a map link.'
      ELSE 'ConEG: envie un codigo de direccion, p. ej. MAL 4821 7 o GQ-BN-MAL-001A00-AB, y le respondemos con la direccion y un enlace al mapa.'
    END;
  END IF;

  -- Limits: 10 lookups an hour, 30 a day; one "try later" an hour, then silence
  IF (SELECT count(*) FROM public.sms_lookups l WHERE l.phone = v_phone AND l.outcome NOT IN ('help', 'limited') AND l.created_at > now() - interval '1 hour') >= 10
     OR (SELECT count(*) FROM public.sms_lookups l WHERE l.phone = v_phone AND l.outcome NOT IN ('help', 'limited') AND l.created_at > now() - interval '1 day') >= 30 THEN
    IF EXISTS (SELECT 1 FROM public.sms_lookups l WHERE l.phone = v_phone AND l.outcome = 'limited' AND l.created_at > now() - interval '1 hour') THEN
      INSERT INTO public.sms_lookups (phone, query, language, outcome) VALUES (v_phone, v_said, v_lang, 'limited');
      RETURN NULL;
    END IF;
    INSERT INTO public.sms_lookups (phone, query, language, outcome) VALUES (v_phone, v_said, v_lang, 'limited');
    RETURN CASE v_lang
      WHEN 'fr' THEN 'ConEG : vous avez fait beaucoup de recherches. Reessayez plus tard.'
      WHEN 'en' THEN 'ConEG: you have made many lookups. Please try again later.'
      ELSE 'ConEG: ha hecho muchas consultas. Intentelo de nuevo mas tarde.'
    END;
  END IF;

  -- The code in the text: a full code anywhere, else a short one once the words are taken out
  v_code := (regexp_match(v_up, '\m([A-Z]{2}-[A-Z]{2}-[A-Z]{2,4}-[A-Z0-9]{2,10}-[A-Z0-9]{1,3})\M'))[1];
  IF v_code IS NULL THEN
    v_rest := regexp_replace(v_up, '\m(DIRECCION|DIR|CODIGO|CODE|DONDE|ESTA|ADRESSE|ADR|OU|EST|TROUVER|BONJOUR|MERCI|ADDRESS|WHERE|IS|FIND|HELLO|PLEASE|HOLA|GRACIAS|POR|FAVOR)\M', ' ', 'g');
    v_compact := regexp_replace(v_rest, '[^A-Z0-9]', '', 'g');
    v_short := public.normalize_address_short_code(v_rest);
    IF v_short IS NOT NULL THEN
      v_code := (SELECT s.uac FROM public.address_short_codes s WHERE s.code = v_short);
      IF v_code IS NULL THEN
        v_outcome := 'not_found';
      END IF;
    ELSIF v_compact ~ '^[A-Z]{3,}[0-9]{5,6}$' THEN
      v_outcome := CASE WHEN public.damm_check_digit(substring(v_compact FROM '[0-9]+$')) <> 0 THEN 'wrong_digit' ELSE 'not_found' END;
    ELSE
      v_outcome := 'unreadable';
    END IF;
  END IF;

  IF v_code IS NOT NULL THEN
    SELECT ad.uac, ad.short_code, ad.building, ad.street, ad.landmark, ad.neighbourhood, ad.city, ad.region, ad.latitude, ad.longitude
      INTO a
      FROM public.addresses ad
     WHERE upper(ad.uac) = upper(v_code) AND ad.verified = true;
    v_found := a.uac;
    v_outcome := CASE WHEN v_found IS NULL THEN 'not_found' ELSE 'found' END;
  END IF;

  INSERT INTO public.sms_lookups (phone, query, language, outcome, uac)
  VALUES (v_phone, v_said, v_lang, v_outcome, v_found);

  IF v_outcome = 'found' THEN
    v_place := concat_ws(', ',
      nullif(btrim(concat_ws(' ', nullif(a.street, ''), nullif(a.building, ''))), ''),
      nullif(a.neighbourhood, ''), nullif(a.city, ''), nullif(a.region, ''));
    v_map := 'https://maps.google.com/?q=' || round(a.latitude::numeric, 5) || ',' || round(a.longitude::numeric, 5);
    v_reply := 'ConEG: ' || coalesce(a.short_code, a.uac) || E'\n' || v_place
      || CASE WHEN coalesce(a.landmark, '') <> '' THEN E'\n' || CASE v_lang WHEN 'fr' THEN 'Repere : ' WHEN 'en' THEN 'Landmark: ' ELSE 'Referencia: ' END || left(a.landmark, 120) ELSE '' END
      || E'\n' || CASE v_lang WHEN 'fr' THEN 'Carte : ' WHEN 'en' THEN 'Map: ' ELSE 'Mapa: ' END || v_map;
    RETURN public.sms_plain(v_reply);
  ELSIF v_outcome = 'wrong_digit' THEN
    RETURN CASE v_lang
      WHEN 'fr' THEN 'ConEG : ce code d''adresse a un chiffre faux. Verifiez-le aupres de la personne qui vous l''a donne.'
      WHEN 'en' THEN 'ConEG: this address code has a wrong digit. Check it with the person who gave it to you.'
      ELSE 'ConEG: este codigo de direccion tiene una cifra equivocada. Compruebelo con quien se lo dio.'
    END;
  ELSIF v_outcome = 'not_found' THEN
    RETURN CASE v_lang
      WHEN 'fr' THEN 'ConEG : aucune adresse approuvee n''a ce code. Verifiez le code.'
      WHEN 'en' THEN 'ConEG: no approved address has this code. Please check the code.'
      ELSE 'ConEG: ninguna direccion aprobada tiene este codigo. Compruebe el codigo.'
    END;
  END IF;
  -- unreadable
  RETURN CASE v_lang
    WHEN 'fr' THEN 'ConEG : nous n''avons pas trouve de code d''adresse dans votre message. Envoyez par ex. MAL 4821 7, ou AIDE.'
    WHEN 'en' THEN 'ConEG: we found no address code in your message. Send e.g. MAL 4821 7, or HELP.'
    ELSE 'ConEG: no encontramos un codigo de direccion en su mensaje. Envie p. ej. MAL 4821 7, o AYUDA.'
  END;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sms_address_lookup(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sms_address_lookup(text, text) TO service_role;

-- Lookups are kept 90 days
CREATE OR REPLACE FUNCTION public.forget_old_sms_lookups()
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH gone AS (DELETE FROM public.sms_lookups WHERE created_at < now() - interval '90 days' RETURNING 1)
  SELECT count(*)::integer FROM gone
$$;
REVOKE EXECUTE ON FUNCTION public.forget_old_sms_lookups() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'forget-old-sms-lookups';
    PERFORM cron.schedule('forget-old-sms-lookups', '17 3 * * *', 'SELECT public.forget_old_sms_lookups()');
  ELSE
    RAISE NOTICE 'pg_cron is not available here: run forget_old_sms_lookups() daily another way';
  END IF;
END $$;
