-- Role groups (ConEG redesign, step 3): every role belongs to one work area
-- and one level. Purely additive: no role, table or access rule changes.
-- The app keeps the same table in src/lib/roleGroups.ts, and
-- scripts/check-role-groups.mjs fails CI if the two ever differ.
--
-- Levels within a staff area rank field (1) < desk (2) < supervisor (3).
-- Citizen and partner roles are "member" (0): they have no staff level.

CREATE TABLE IF NOT EXISTS public.role_groups (
  role public.app_role PRIMARY KEY,
  area text NOT NULL CHECK (area IN ('citizen', 'partner', 'registry', 'emergency', 'postal', 'administration')),
  level text NOT NULL CHECK (level IN ('member', 'field', 'desk', 'supervisor')),
  level_rank smallint GENERATED ALWAYS AS (
    CASE level WHEN 'field' THEN 1 WHEN 'desk' THEN 2 WHEN 'supervisor' THEN 3 ELSE 0 END
  ) STORED
);

COMMENT ON TABLE public.role_groups IS
  'Work area and level of each role. Mirrored in src/lib/roleGroups.ts; change both together.';

INSERT INTO public.role_groups (role, area, level) VALUES
  ('citizen',            'citizen',        'member'),
  ('property_claimant',  'citizen',        'member'),
  ('user',               'citizen',        'member'),
  ('partner',            'partner',        'member'),
  ('field_agent',        'registry',       'field'),
  ('verifier',           'registry',       'desk'),
  ('registrar',          'registry',       'desk'),
  ('car_verifier',       'registry',       'desk'),
  ('residency_verifier', 'registry',       'desk'),
  ('ndaa_admin',         'registry',       'supervisor'),
  ('car_admin',          'registry',       'supervisor'),
  ('police_operator',    'emergency',      'field'),
  ('police_dispatcher',  'emergency',      'desk'),
  ('police_supervisor',  'emergency',      'supervisor'),
  ('police_admin',       'emergency',      'supervisor'),
  ('postal_agent',       'postal',         'field'),
  ('postal_clerk',       'postal',         'desk'),
  ('postal_dispatcher',  'postal',         'desk'),
  ('postal_supervisor',  'postal',         'supervisor'),
  ('support',            'administration', 'desk'),
  ('data_steward',       'administration', 'desk'),
  ('auditor',            'administration', 'desk'),
  ('moderator',          'administration', 'desk'),
  ('admin',              'administration', 'supervisor')
ON CONFLICT (role) DO UPDATE SET area = EXCLUDED.area, level = EXCLUDED.level;

-- Reference data: anyone signed in may read it; only migrations change it
ALTER TABLE public.role_groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Signed-in users can read role groups" ON public.role_groups;
CREATE POLICY "Signed-in users can read role groups" ON public.role_groups
FOR SELECT TO authenticated
USING (true);
REVOKE INSERT, UPDATE, DELETE ON public.role_groups FROM anon, authenticated;

-- Whether a user holds a role in an area at or above a level, e.g.
--   has_area_level(auth.uid(), 'emergency', 'desk')  -- dispatchers and supervisors
-- For access rules, like has_role(). Note that admin is only in "administration":
-- rules that should also let admins in must say so, as they do today.
CREATE OR REPLACE FUNCTION public.has_area_level(_user_id uuid, _area text, _min_level text DEFAULT 'field')
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_groups rg ON rg.role = ur.role
    WHERE ur.user_id = _user_id
      AND rg.area = _area
      AND rg.level_rank >= CASE _min_level
        WHEN 'field' THEN 1 WHEN 'desk' THEN 2 WHEN 'supervisor' THEN 3 ELSE 0 END
  )
$$;

-- The signed-in user's areas, each with the highest level they hold in it
CREATE OR REPLACE FUNCTION public.my_areas()
RETURNS TABLE (area text, level text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT ON (rg.area) rg.area, rg.level
  FROM public.user_roles ur
  JOIN public.role_groups rg ON rg.role = ur.role
  WHERE ur.user_id = auth.uid()
  ORDER BY rg.area, rg.level_rank DESC
$$;

REVOKE EXECUTE ON FUNCTION public.my_areas() FROM anon;
