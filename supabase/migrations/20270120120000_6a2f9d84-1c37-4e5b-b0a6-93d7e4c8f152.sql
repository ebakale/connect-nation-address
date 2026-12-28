-- Monthly archiving of old rejected requests, by itself, on the 1st at 3:00 (UTC).
-- Follows docs/retention-policy.md: rejected more than 6 months ago, moved to the
-- archive; rejected more than 24 months ago, no longer linked to a person.
-- Repairs the functions it uses: the one for residency requests named columns that
-- do not exist, and a rejected request that was sent again could not be removed.
-- Running this file archives nothing: it only repairs and schedules.
-- Safe to run more than once.

-- 1. A request that was sent again can lose its rejected original ---------------
ALTER TABLE public.address_requests DROP CONSTRAINT IF EXISTS address_requests_resubmission_of_fkey;
ALTER TABLE public.address_requests ADD CONSTRAINT address_requests_resubmission_of_fkey
  FOREIGN KEY (resubmission_of) REFERENCES public.address_requests(id) ON DELETE SET NULL;

-- 2. Archive --------------------------------------------------------------------
-- What is removed is what is archived: both happen in one statement
CREATE OR REPLACE FUNCTION public.archive_old_rejected_verifications()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cutoff timestamptz := now() - interval '6 months';
  n integer;
BEGIN
  WITH gone AS (
    DELETE FROM residency_ownership_verifications
     WHERE status = 'rejected' AND updated_at < v_cutoff
    RETURNING *
  ), kept AS (
    INSERT INTO rejected_verifications_archive (
      original_id, user_id, verification_type, uac, verification_notes, verifier_notes,
      rejected_at, original_created_at, retention_metadata)
    SELECT g.id, g.user_id, g.verification_type,
           coalesce((SELECT c.uac FROM citizen_address c WHERE c.id = g.citizen_address_id),
                    (SELECT r.requested_building_uac FROM address_requests r WHERE r.id = g.address_request_id)),
           g.verification_notes, g.field_verification_notes, g.updated_at, g.created_at,
           jsonb_build_object('archived_reason', 'automatic_6_month_retention', 'original_status', g.status::text,
                              'documents', jsonb_strip_nulls(jsonb_build_object('primary', g.primary_document_url, 'supporting', g.supporting_documents)))
      FROM gone g
    RETURNING 1
  )
  SELECT count(*) INTO n FROM kept;
  RETURN jsonb_build_object('archived', n, 'deleted', n, 'cutoff_date', v_cutoff);
END;
$$;

CREATE OR REPLACE FUNCTION public.archive_old_rejected_citizen_addresses()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cutoff timestamptz := now() - interval '6 months';
  n integer;
BEGIN
  WITH gone AS (
    DELETE FROM citizen_address a
     WHERE a.status = 'REJECTED' AND a.updated_at < v_cutoff
       -- A residency request about it that is still kept needs it
       AND NOT EXISTS (SELECT 1 FROM residency_ownership_verifications v WHERE v.citizen_address_id = a.id)
    RETURNING *
  ), kept AS (
    INSERT INTO rejected_citizen_addresses_archive (
      original_id, person_id, uac, unit_uac, address_kind, scope, notes, original_created_at, retention_metadata)
    SELECT g.id, coalesce(g.person_id, g.guardian_person_id), g.uac, g.unit_uac, g.address_kind, g.scope, g.notes, g.created_at,
           jsonb_build_object('archived_reason', 'automatic_6_month_retention', 'original_status', g.status::text, 'rejected_at', g.updated_at)
      FROM gone g
    RETURNING 1
  )
  SELECT count(*) INTO n FROM kept;
  RETURN jsonb_build_object('archived', n, 'deleted', n, 'cutoff_date', v_cutoff);
END;
$$;

CREATE OR REPLACE FUNCTION public.archive_old_rejected_requests()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cutoff timestamptz := now() - interval '6 months';
  n integer;
BEGIN
  WITH gone AS (
    DELETE FROM address_requests r
     WHERE r.status = 'rejected' AND coalesce(r.rejected_at, r.reviewed_at, r.updated_at) < v_cutoff
       -- Removing it would also remove a residency request that is still kept
       AND NOT EXISTS (SELECT 1 FROM residency_ownership_verifications v WHERE v.address_request_id = r.id)
    RETURNING *
  ), kept AS (
    INSERT INTO rejected_requests_archive (
      original_id, requester_id, request_type, address_type, street, city, region, country, building, latitude, longitude,
      rejection_reason, rejection_notes, rejected_by, rejected_at, original_created_at, retention_metadata)
    SELECT g.id, g.requester_id, g.request_type, g.address_type, g.street, g.city, g.region, g.country, g.building, g.latitude, g.longitude,
           g.rejection_reason, g.rejection_notes, g.rejected_by, coalesce(g.rejected_at, g.reviewed_at, g.updated_at), g.created_at,
           jsonb_build_object('archived_reason', 'automatic_6_month_retention', 'original_status', g.status,
                              'documents', jsonb_strip_nulls(jsonb_build_object('proof', g.proof_path, 'photo', g.photo_url, 'visit_photo', g.field_visit_photo_url)))
      FROM gone g
    RETURNING 1
  )
  SELECT count(*) INTO n FROM kept;
  RETURN jsonb_build_object('archived', n, 'deleted', n, 'cutoff_date', v_cutoff);
END;
$$;

-- 3. Remove what links the archive to a person ----------------------------------
-- 24 months count from the rejection. Free text and file paths go too: notes can
-- name people, and the path of a document holds the account that uploaded it.
CREATE OR REPLACE FUNCTION public.anonymize_archived_records()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cutoff timestamptz := now() - interval '24 months';
  v_requests integer;
  v_addresses integer;
  v_verifications integer;
BEGIN
  UPDATE rejected_requests_archive
     SET requester_id = NULL, rejected_by = NULL, rejection_notes = NULL, anonymized_at = now(),
         retention_metadata = (coalesce(retention_metadata, '{}') - 'documents') || '{"anonymized_reason": "automatic_24_month_retention"}'
   WHERE anonymized_at IS NULL AND coalesce(rejected_at, archived_at) < v_cutoff;
  GET DIAGNOSTICS v_requests = ROW_COUNT;

  UPDATE rejected_citizen_addresses_archive
     SET person_id = NULL, notes = NULL, anonymized_at = now(),
         retention_metadata = coalesce(retention_metadata, '{}') || '{"anonymized_reason": "automatic_24_month_retention"}'
   WHERE anonymized_at IS NULL AND coalesce((retention_metadata->>'rejected_at')::timestamptz, archived_at) < v_cutoff;
  GET DIAGNOSTICS v_addresses = ROW_COUNT;

  UPDATE rejected_verifications_archive
     SET user_id = NULL, verification_notes = NULL, verifier_notes = NULL, anonymized_at = now(),
         retention_metadata = (coalesce(retention_metadata, '{}') - 'documents') || '{"anonymized_reason": "automatic_24_month_retention"}'
   WHERE anonymized_at IS NULL AND coalesce(rejected_at, archived_at) < v_cutoff;
  GET DIAGNOSTICS v_verifications = ROW_COUNT;

  RETURN jsonb_build_object('requests_anonymized', v_requests, 'addresses_anonymized', v_addresses,
                            'verifications_anonymized', v_verifications, 'cutoff_date', v_cutoff);
END;
$$;

-- 4. The monthly job: all of it or nothing, and a line in the log ----------------
CREATE OR REPLACE FUNCTION public.archive_old_rejected()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v jsonb;
  n integer;
BEGIN
  -- Residency requests first: the other two wait for them
  v := jsonb_build_object('verifications', archive_old_rejected_verifications());
  v := v || jsonb_build_object('citizen_addresses', archive_old_rejected_citizen_addresses());
  v := v || jsonb_build_object('requests', archive_old_rejected_requests());
  v := v || jsonb_build_object('anonymized', anonymize_archived_records());
  n := (v#>>'{verifications,archived}')::int + (v#>>'{citizen_addresses,archived}')::int + (v#>>'{requests,archived}')::int;
  INSERT INTO cleanup_audit_log (cleanup_type, records_archived, records_deleted, records_anonymized, details, executed_by)
  VALUES ('monthly_rejected_items_cleanup', n, n,
          (v#>>'{anonymized,requests_anonymized}')::int + (v#>>'{anonymized,addresses_anonymized}')::int + (v#>>'{anonymized,verifications_anonymized}')::int,
          v, 'archive-old-rejected');
  RETURN v;
END;
$$;
COMMENT ON FUNCTION public.archive_old_rejected() IS 'Monthly job: archives requests rejected over 6 months ago and unlinks from people those over 24. See docs/retention-policy.md.';

-- Until now anyone with an account could call the four older ones
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['archive_old_rejected_verifications', 'archive_old_rejected_citizen_addresses', 'archive_old_rejected_requests',
                           'anonymize_archived_records', 'archive_old_rejected'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%I() FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I() TO service_role', f);
  END LOOP;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'archive-old-rejected';
    PERFORM cron.schedule('archive-old-rejected', '0 3 1 * *', 'SELECT public.archive_old_rejected()');
  ELSE
    RAISE NOTICE 'pg_cron is not enabled: old rejected requests are not archived by themselves';
  END IF;
END $$;
