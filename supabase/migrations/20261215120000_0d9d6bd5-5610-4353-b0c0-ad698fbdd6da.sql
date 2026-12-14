-- Each area's lead manages only that area's staff.
--
-- Registry (NDAA) admins could change the scope of any role through
-- user_role_metadata, for example make a police supervisor country-wide, but
-- could not give any role at all (only system admins could), so their account
-- screen could not work. Now they give, change and remove registry roles and
-- the scopes of those roles, and nothing else. System admins keep every right.
--
-- The admin-user-operations function applies the same limits when accounts are
-- created, edited or deleted (it also limits postal supervisors to postal staff
-- and country-wide police supervisors to police staff).

-- Registry roles: field agent, verifier, registrar, CAR verifier, residency
-- verifier, CAR admin and NDAA admin
DROP POLICY IF EXISTS "Registry admins can manage registry roles" ON public.user_roles;
CREATE POLICY "Registry admins can manage registry roles"
ON public.user_roles
FOR ALL
USING (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'car_verifier'::app_role,
               'residency_verifier'::app_role, 'car_admin'::app_role, 'ndaa_admin'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'car_verifier'::app_role,
               'residency_verifier'::app_role, 'car_admin'::app_role, 'ndaa_admin'::app_role)
);

-- Role scopes: system admins manage all of them; NDAA admins those of registry roles
DROP POLICY IF EXISTS "Admins can manage all role metadata" ON public.user_role_metadata;
CREATE POLICY "Admins can manage all role metadata"
ON public.user_role_metadata
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Registry admins can manage registry role scopes" ON public.user_role_metadata;
CREATE POLICY "Registry admins can manage registry role scopes"
ON public.user_role_metadata
FOR ALL
USING (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'car_verifier'::app_role,
                      'residency_verifier'::app_role, 'car_admin'::app_role, 'ndaa_admin'::app_role)
  )
)
WITH CHECK (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'car_verifier'::app_role,
                      'residency_verifier'::app_role, 'car_admin'::app_role, 'ndaa_admin'::app_role)
  )
);
