-- System status, for the system administrator's page of the same name: whether
-- the automatic jobs run, whether text messages go out, who looks up too many
-- addresses by SMS, when old data was last cleaned up, and whether any
-- ownership document is still in the public photo storage.
-- Safe to run more than once. Only reads.
CREATE OR REPLACE FUNCTION public.system_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_jobs jsonb := '[]'::jsonb;
  v_scheduler boolean;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only the system administrator sees the system status' USING ERRCODE = '42501';
  END IF;

  -- pg_cron may be missing, so its tables are only named inside EXECUTE
  v_scheduler := to_regclass('cron.job') IS NOT NULL AND to_regclass('cron.job_run_details') IS NOT NULL;
  IF v_scheduler THEN
    EXECUTE $q$
      WITH recent AS (
        SELECT jobid, status, return_message, start_time
          FROM (SELECT * FROM cron.job_run_details ORDER BY runid DESC LIMIT 6000) r
      )
      SELECT coalesce(jsonb_agg(jsonb_build_object(
               'name', j.jobname,
               'active', j.active,
               'last_run', l.start_time,
               'last_status', l.status,
               'message', CASE WHEN l.status = 'failed' THEN left(l.return_message, 300) END,
               'failures', (SELECT count(*) FROM recent f
                             WHERE f.jobid = j.jobid AND f.status = 'failed' AND f.start_time > now() - interval '24 hours')
             ) ORDER BY j.jobname), '[]'::jsonb)
        FROM cron.job j
        LEFT JOIN LATERAL (
          SELECT d.status, d.return_message, d.start_time
            FROM cron.job_run_details d
           WHERE d.jobid = j.jobid AND d.status IN ('succeeded', 'failed')
           ORDER BY d.runid DESC LIMIT 1) l ON true
       WHERE j.jobname IS NOT NULL
    $q$ INTO v_jobs;
  END IF;

  RETURN jsonb_build_object(
    'scheduler', v_scheduler,
    'jobs', v_jobs,
    'sms', (
      SELECT jsonb_build_object(
        'sent', count(*) FILTER (WHERE status = 'sent'),
        'failed', count(*) FILTER (WHERE status = 'failed' AND last_error IS DISTINCT FROM 'SMS not set up'),
        'not_set_up', count(*) FILTER (WHERE last_error = 'SMS not set up'),
        -- Sent every minute: waiting longer means the sending has stopped
        'stuck', count(*) FILTER (WHERE status IN ('pending', 'sending') AND created_at < now() - interval '15 minutes'))
        FROM public.sms_outbox WHERE created_at > now() - interval '7 days'),
    'lookups', (
      SELECT jsonb_build_object(
        'total', coalesce(sum(p.total), 0),
        'suspects', coalesce(jsonb_agg(jsonb_build_object('phone', p.phone, 'misses', p.misses, 'limited', p.limited, 'last', p.last)
                                       ORDER BY p.limited DESC, p.misses DESC) FILTER (WHERE p.limited > 0 OR p.misses >= 10), '[]'::jsonb))
        FROM (SELECT phone, count(*) AS total, max(created_at) AS last,
                     count(*) FILTER (WHERE outcome IN ('not_found', 'wrong_digit')) AS misses,
                     count(*) FILTER (WHERE outcome = 'limited') AS limited
                FROM public.sms_lookups WHERE created_at > now() - interval '7 days' GROUP BY phone) p),
    'last_cleanup', (SELECT max(executed_at) FROM public.cleanup_audit_log),
    'public_documents', (
      SELECT count(*) FROM storage.objects
       WHERE bucket_id = 'address-photos' AND name LIKE 'proof-documents/%/%' AND name NOT LIKE '%.emptyFolderPlaceholder'),
    'checked_at', now());
END;
$$;
REVOKE EXECUTE ON FUNCTION public.system_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.system_status() TO authenticated;
COMMENT ON FUNCTION public.system_status() IS 'What the system administrator''s System status page shows. Admins only.';
