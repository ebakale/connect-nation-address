DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.emergency_notifications;
CREATE POLICY "Staff or self can create notifications" ON public.emergency_notifications
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'police_admin'::app_role)
  OR public.has_role(auth.uid(), 'police_supervisor'::app_role)
  OR public.has_role(auth.uid(), 'police_dispatcher'::app_role)
  OR public.has_role(auth.uid(), 'police_operator'::app_role)
  OR public.has_role(auth.uid(), 'car_admin'::app_role)
);