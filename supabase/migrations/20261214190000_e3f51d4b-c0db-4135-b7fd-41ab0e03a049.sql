-- Police roles: three instead of four (officer, dispatcher, supervisor).
--
-- A police admin was, in practice, a supervisor for the whole country who could
-- also manage police staff and settings. From now on that is a police_supervisor
-- whose scope (user_role_metadata) is scope_type 'national', scope_value 'GQ';
-- other supervisors keep a city or region scope.
--
-- Existing police admins become country-wide supervisors here, and the access
-- rules that named police_admin now name country-wide supervisors instead. A
-- country-wide supervisor may manage police roles only (officer, dispatcher,
-- supervisor), where police_admin could change any role, including admin.
--
-- police_admin stays a value of app_role, because Postgres cannot drop an enum
-- value safely, and keeps its row in role_groups; a check constraint stops
-- anyone from holding it again. Rules that still list it alongside other police
-- roles are left as they are: that part of them can no longer match anyone.

-- 1. Who is a country-wide police supervisor
CREATE OR REPLACE FUNCTION public.is_national_police_supervisor(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.user_role_metadata urm ON urm.user_role_id = ur.id
    WHERE ur.user_id = _user_id
      AND ur.role = 'police_supervisor'::app_role
      AND urm.scope_type = 'national'
  )
$$;

COMMENT ON FUNCTION public.is_national_police_supervisor(uuid) IS
  'Whether the user is a police supervisor for the whole country (formerly police_admin).';

-- 2. Police admins become country-wide supervisors
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, 'police_supervisor'::app_role
FROM public.user_roles
WHERE role = 'police_admin'::app_role
ON CONFLICT (user_id, role) DO NOTHING;

-- A police admin who was also a city or region supervisor now covers the whole country
DELETE FROM public.user_role_metadata urm
USING public.user_roles sup
WHERE urm.user_role_id = sup.id
  AND sup.role = 'police_supervisor'::app_role
  AND sup.user_id IN (SELECT user_id FROM public.user_roles WHERE role = 'police_admin'::app_role)
  AND urm.scope_type IN ('geographic', 'city', 'region', 'province', 'national');

INSERT INTO public.user_role_metadata (user_role_id, scope_type, scope_value)
SELECT sup.id, 'national', 'GQ'
FROM public.user_roles sup
WHERE sup.role = 'police_supervisor'::app_role
  AND sup.user_id IN (SELECT user_id FROM public.user_roles WHERE role = 'police_admin'::app_role);

DELETE FROM public.user_roles WHERE role = 'police_admin'::app_role;

-- Dropped first so the file can be run again
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_police_admin_retired;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_police_admin_retired CHECK (role <> 'police_admin'::app_role);

-- 3. Rules that gave police admins something supervisors did not have

-- Units: dispatchers and country-wide supervisors see every unit
-- (other supervisors see the units in their scope, by their own rule)
DROP POLICY IF EXISTS "Admins and dispatchers can view all units" ON public.emergency_units;
CREATE POLICY "Admins and dispatchers can view all units"
ON public.emergency_units
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'police_dispatcher'::app_role)
  OR public.is_national_police_supervisor(auth.uid())
);

-- Evidence: only system admins and country-wide supervisors may delete it
DROP POLICY IF EXISTS "Police admins can delete evidence" ON public.incident_evidence;
CREATE POLICY "Police admins can delete evidence"
ON public.incident_evidence
FOR DELETE
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.is_national_police_supervisor(auth.uid())
);

-- Police settings
DROP POLICY IF EXISTS "Police admins can view system config" ON public.system_config;
CREATE POLICY "Police admins can view system config"
ON public.system_config
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR public.is_national_police_supervisor(auth.uid()));

DROP POLICY IF EXISTS "Police admins can insert system config" ON public.system_config;
CREATE POLICY "Police admins can insert system config"
ON public.system_config
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR public.is_national_police_supervisor(auth.uid()));

DROP POLICY IF EXISTS "Police admins can update system config" ON public.system_config;
CREATE POLICY "Police admins can update system config"
ON public.system_config
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role) OR public.is_national_police_supervisor(auth.uid()));

DROP POLICY IF EXISTS "Police admins can delete system config" ON public.system_config;
CREATE POLICY "Police admins can delete system config"
ON public.system_config
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role) OR public.is_national_police_supervisor(auth.uid()));

-- Roles: system admins manage every role; country-wide police supervisors
-- manage police roles only, and cannot give out any other role
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles"
ON public.user_roles
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Police supervisors can manage police roles" ON public.user_roles;
CREATE POLICY "Police supervisors can manage police roles"
ON public.user_roles
FOR ALL
USING (
  public.is_national_police_supervisor(auth.uid())
  AND role IN ('police_operator'::app_role, 'police_dispatcher'::app_role, 'police_supervisor'::app_role)
)
WITH CHECK (
  public.is_national_police_supervisor(auth.uid())
  AND role IN ('police_operator'::app_role, 'police_dispatcher'::app_role, 'police_supervisor'::app_role)
);

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'car_admin'::app_role)
);

-- Scopes of police roles (which city or region, or the whole country)
DROP POLICY IF EXISTS "Police supervisors can manage police role scopes" ON public.user_role_metadata;
CREATE POLICY "Police supervisors can manage police role scopes"
ON public.user_role_metadata
FOR ALL
USING (
  public.is_national_police_supervisor(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('police_operator'::app_role, 'police_dispatcher'::app_role, 'police_supervisor'::app_role)
  )
)
WITH CHECK (
  public.is_national_police_supervisor(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('police_operator'::app_role, 'police_dispatcher'::app_role, 'police_supervisor'::app_role)
  )
);
