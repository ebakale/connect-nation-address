DROP POLICY IF EXISTS "System can create notifications" ON public.postal_notifications;
DROP POLICY IF EXISTS "System can create audit logs" ON public.address_audit_log;
DROP POLICY IF EXISTS "System can create logs" ON public.nar_creation_log;
DROP POLICY IF EXISTS "System can insert archived requests" ON public.rejected_requests_archive;
DROP POLICY IF EXISTS "System can create COD transactions" ON public.cod_transactions;
DROP POLICY IF EXISTS "System can create quality metrics" ON public.quality_metrics;
DROP POLICY IF EXISTS "System can insert health metrics" ON public.integration_health_metrics;
DROP POLICY IF EXISTS "System can insert cleanup audit logs" ON public.cleanup_audit_log;
DROP POLICY IF EXISTS "System can create search audit logs" ON public.address_search_audit;
DROP POLICY IF EXISTS "System can insert archived verifications" ON public.rejected_verifications_archive;
DROP POLICY IF EXISTS "System can insert archived CAR addresses" ON public.rejected_citizen_addresses_archive;
DROP POLICY IF EXISTS "System functions can use UAC sequence counters" ON public.uac_sequence_counters;
DROP POLICY IF EXISTS "System can create consent logs" ON public.privacy_consent_log;

DROP POLICY IF EXISTS "System can create notifications" ON public.emergency_notifications;
CREATE POLICY "Authenticated users can create notifications" ON public.emergency_notifications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "System can create person records" ON public.person;
CREATE POLICY "Users can create their own person record" ON public.person
  FOR INSERT TO authenticated WITH CHECK (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "System can create address events" ON public.citizen_address_event;
CREATE POLICY "Users can create address events they performed" ON public.citizen_address_event
  FOR INSERT TO authenticated WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS "System can manage import orders" ON public.bulk_import_orders;
CREATE POLICY "Uploaders can manage their import orders" ON public.bulk_import_orders
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bulk_import_jobs j WHERE j.id = import_job_id AND j.uploaded_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.bulk_import_jobs j WHERE j.id = import_job_id AND j.uploaded_by = auth.uid()));