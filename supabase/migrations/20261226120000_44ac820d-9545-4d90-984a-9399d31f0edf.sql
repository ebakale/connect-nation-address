-- Litoral's code is LI (ISO 3166-2:GQ), not LT.
--
-- Every function that makes codes today uses LI, but the older
-- generate_unified_uac still turned Litoral into LT. Nothing calls it any
-- more; it is corrected in place so it cannot hand out a wrong code if it is
-- ever used again. Only the Litoral line changes. Skipped if this database
-- does not have the function; safe to run again.
--
-- No stored codes are changed here. To look for codes still using LT, run:
--   SELECT 'addresses' AS t, count(*) FROM public.addresses WHERE uac LIKE '%-LT-%'
--   UNION ALL SELECT 'address_requests', count(*) FROM public.address_requests WHERE uac LIKE '%-LT-%';
DO $$
DECLARE
  def text;
  patched text;
BEGIN
  IF to_regprocedure('public.generate_unified_uac(text, text, text, integer)') IS NULL THEN
    RAISE NOTICE 'generate_unified_uac not found, skipped';
    RETURN;
  END IF;
  def := pg_get_functiondef('public.generate_unified_uac(text, text, text, integer)'::regprocedure);
  IF def !~ $re$WHEN 'Litoral' THEN 'LT'$re$ THEN
    RETURN; -- already LI
  END IF;
  patched := replace(def, $s$WHEN 'Litoral' THEN 'LT'$s$, $s$WHEN 'Litoral' THEN 'LI'$s$);
  IF patched !~ $re$WHEN 'Litoral' THEN 'LI'$re$ OR patched ~ $re$'Litoral' THEN 'LT'$re$ THEN
    RAISE EXCEPTION 'Could not change Litoral to LI in generate_unified_uac';
  END IF;
  EXECUTE patched;
END $$;
