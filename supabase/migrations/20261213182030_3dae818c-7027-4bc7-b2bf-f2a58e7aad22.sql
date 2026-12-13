CREATE POLICY "Supervisors can update import orders" ON public.bulk_import_orders
  FOR UPDATE TO authenticated
  USING (public.has_role((select auth.uid()), 'postal_supervisor'::app_role) OR public.has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (public.has_role((select auth.uid()), 'postal_supervisor'::app_role) OR public.has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Supervisors can delete import orders" ON public.bulk_import_orders
  FOR DELETE TO authenticated
  USING (public.has_role((select auth.uid()), 'postal_supervisor'::app_role) OR public.has_role((select auth.uid()), 'admin'::app_role));