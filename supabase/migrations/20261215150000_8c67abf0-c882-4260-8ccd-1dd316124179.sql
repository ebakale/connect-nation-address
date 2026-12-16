-- Four registry roles: field agent, verifier, registrar and registry admin.
--
-- The address registry had seven roles and a separate "NAR authorities" table:
--   * car_verifier and residency_verifier had no screens of their own. Their
--     holders become verifiers for the citizen registry (verification domain
--     'car'), the way verifiers are already scoped.
--   * car_admin becomes ndaa_admin, shown in the app as "registry admin".
--   * An active NAR authority already received the registrar role from a
--     trigger, and authorities have been national since 20251013202533. Each
--     one becomes a country-wide registrar; the table, its trigger and its
--     rules are removed.
-- The retired values stay in the app_role enum (Postgres cannot drop enum
-- values) but a CHECK constraint keeps them from being given out again.

-- 1. Verifier for the citizen registry instead of car_verifier / residency_verifier
-- One DO block: the Supabase SQL Editor runs each statement on its own, so a
-- temporary table made by a separate statement is gone by the next one.
-- Each insert skips what is already there, so the file can be run again.
DO $$
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _former_car_verifiers ON COMMIT DROP AS
  SELECT DISTINCT o.user_id,
         EXISTS (SELECT 1 FROM public.user_roles v
                 WHERE v.user_id = o.user_id AND v.role = 'verifier'::app_role) AS was_verifier
  FROM public.user_roles o
  WHERE o.role IN ('car_verifier'::app_role, 'residency_verifier'::app_role);

  INSERT INTO public.user_roles (user_id, role)
  SELECT user_id, 'verifier'::app_role FROM _former_car_verifiers
  ON CONFLICT (user_id, role) DO NOTHING;

  -- New verifiers check the citizen registry only, in the region or city their
  -- old role had
  INSERT INTO public.user_role_metadata (user_role_id, scope_type, scope_value)
  SELECT v.id, 'verification_domain', 'car'
  FROM public.user_roles v
  JOIN _former_car_verifiers f ON f.user_id = v.user_id AND NOT f.was_verifier
  WHERE v.role = 'verifier'::app_role
    AND NOT EXISTS (SELECT 1 FROM public.user_role_metadata m
                    WHERE m.user_role_id = v.id AND m.scope_type = 'verification_domain');

  INSERT INTO public.user_role_metadata (user_role_id, scope_type, scope_value)
  SELECT DISTINCT v.id, m.scope_type, m.scope_value
  FROM _former_car_verifiers f
  JOIN public.user_roles v ON v.user_id = f.user_id AND v.role = 'verifier'::app_role
  JOIN public.user_roles o ON o.user_id = f.user_id
    AND o.role IN ('car_verifier'::app_role, 'residency_verifier'::app_role)
  JOIN public.user_role_metadata m ON m.user_role_id = o.id AND m.scope_type <> 'verification_domain'
  WHERE NOT f.was_verifier
    AND NOT EXISTS (SELECT 1 FROM public.user_role_metadata x
                    WHERE x.user_role_id = v.id AND x.scope_type = m.scope_type
                      AND x.scope_value IS NOT DISTINCT FROM m.scope_value);

  -- Existing verifiers keep their area; a verifier with no domain already checks
  -- both registries, so a domain is added only when theirs leaves out the citizen registry
  INSERT INTO public.user_role_metadata (user_role_id, scope_type, scope_value)
  SELECT v.id, 'verification_domain', 'car'
  FROM public.user_roles v
  JOIN _former_car_verifiers f ON f.user_id = v.user_id AND f.was_verifier
  WHERE v.role = 'verifier'::app_role
    AND EXISTS (SELECT 1 FROM public.user_role_metadata m
                WHERE m.user_role_id = v.id AND m.scope_type = 'verification_domain')
    AND NOT EXISTS (SELECT 1 FROM public.user_role_metadata m
                    WHERE m.user_role_id = v.id AND m.scope_type = 'verification_domain'
                      AND m.scope_value IN ('car', 'both'));

  DROP TABLE IF EXISTS _former_car_verifiers;
END $$;

-- 2. Registry admin instead of CAR admin
INSERT INTO public.user_roles (user_id, role)
SELECT DISTINCT user_id, 'ndaa_admin'::app_role
FROM public.user_roles
WHERE role = 'car_admin'::app_role
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Each active NAR authority becomes a country-wide registrar
INSERT INTO public.user_roles (user_id, role)
SELECT DISTINCT user_id, 'registrar'::app_role
FROM public.nar_authorities
WHERE is_active = true
ON CONFLICT (user_id, role) DO NOTHING;

-- A registrar with no scope is already country-wide; one limited to a region
-- or city gets the whole country, as their authority gave them
INSERT INTO public.user_role_metadata (user_role_id, scope_type, scope_value)
SELECT r.id, 'national', 'GQ'
FROM public.user_roles r
WHERE r.role = 'registrar'::app_role
  AND r.user_id IN (SELECT user_id FROM public.nar_authorities WHERE is_active = true)
  AND EXISTS (SELECT 1 FROM public.user_role_metadata m WHERE m.user_role_id = r.id)
  AND NOT EXISTS (SELECT 1 FROM public.user_role_metadata m
                  WHERE m.user_role_id = r.id AND m.scope_type = 'national');

-- 4. Retire the old roles
DELETE FROM public.user_roles
WHERE role IN ('car_verifier'::app_role, 'residency_verifier'::app_role, 'car_admin'::app_role);

ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_registry_roles_retired;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_registry_roles_retired
  CHECK (role NOT IN ('car_verifier'::app_role, 'residency_verifier'::app_role, 'car_admin'::app_role));

-- 5. Rules that named car_admin now name the registry admin; rules that named
-- the two CAR verifier roles now name verifiers
DO $$
DECLARE
  p record;
  fix text;
  q text;
  c text;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (coalesce(qual, '') ~ '(car_admin|car_verifier|residency_verifier)'
           OR coalesce(with_check, '') ~ '(car_admin|car_verifier|residency_verifier)')
  LOOP
    q := replace(replace(replace(p.qual, 'car_admin', 'ndaa_admin'), 'car_verifier', 'verifier'), 'residency_verifier', 'verifier');
    c := replace(replace(replace(p.with_check, 'car_admin', 'ndaa_admin'), 'car_verifier', 'verifier'), 'residency_verifier', 'verifier');
    fix := format('ALTER POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
    IF q IS NOT NULL THEN fix := fix || format(' USING (%s)', q); END IF;
    IF c IS NOT NULL THEN fix := fix || format(' WITH CHECK (%s)', c); END IF;
    EXECUTE fix;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.has_car_permission(_user_id uuid, _permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  -- System admins and registry admins oversee the citizen registry
  SELECT has_role(_user_id, 'admin'::app_role) OR has_role(_user_id, 'ndaa_admin'::app_role)
$function$;

-- The registry admin rules from 20261215120000, with the four roles left
DROP POLICY IF EXISTS "Registry admins can manage registry roles" ON public.user_roles;
CREATE POLICY "Registry admins can manage registry roles"
ON public.user_roles
FOR ALL
USING (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'ndaa_admin'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'ndaa_admin'::app_role)
);

DROP POLICY IF EXISTS "Registry admins can manage registry role scopes" ON public.user_role_metadata;
CREATE POLICY "Registry admins can manage registry role scopes"
ON public.user_role_metadata
FOR ALL
USING (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'ndaa_admin'::app_role)
  )
)
WITH CHECK (
  has_role(auth.uid(), 'ndaa_admin'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.id = user_role_metadata.user_role_id
      AND ur.role IN ('field_agent'::app_role, 'verifier'::app_role, 'registrar'::app_role, 'ndaa_admin'::app_role)
  )
);

-- 6. Remove the NAR authorities table. Registrars' own rules ("Registrars have
-- scoped access" on addresses and address_requests) cover what its rules gave.
DROP POLICY IF EXISTS "NAR authorities have national access" ON public.addresses;
DROP POLICY IF EXISTS "Authorities can create addresses" ON public.addresses;
DROP POLICY IF EXISTS "Authorities can update addresses" ON public.addresses;
DROP POLICY IF EXISTS "Authorities can view all addresses" ON public.addresses;
DROP POLICY IF EXISTS "NAR authorities can view all requests" ON public.address_requests;

-- approve_nar_address_creation checked the table as a third way to approve;
-- admins and registrars still can
DO $$
DECLARE
  def text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO def
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'approve_nar_address_creation';
  IF def IS NOT NULL THEN
    def := regexp_replace(def, '\s+OR\s+EXISTS\s*\(\s*SELECT 1 FROM (public\.)?nar_authorities[^)]*\)', '', 'g');
    IF def ~ 'nar_authorities' THEN
      RAISE EXCEPTION 'approve_nar_address_creation still refers to nar_authorities';
    END IF;
    EXECUTE def;
  END IF;
END $$;

DROP TRIGGER IF EXISTS on_nar_authority_created ON public.nar_authorities;
DROP FUNCTION IF EXISTS public.handle_nar_authority_role();
DROP TABLE IF EXISTS public.nar_authorities;
