-- A city or region supervisor could see who works for their service but not in
-- which area, so the staff list could not tell their own people from the rest.
DROP POLICY IF EXISTS "Supervisors see their staff's areas" ON public.user_role_metadata;
CREATE POLICY "Supervisors see their staff's areas" ON public.user_role_metadata
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'police_supervisor'::app_role)
         AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.id = user_role_metadata.user_role_id
                     AND ur.role IN ('police_operator'::app_role, 'police_supervisor'::app_role)
                     AND coalesce(ur.service, 'police') = ANY ((SELECT public.my_emergency_services())::text[])));
