-- Reviewers see and change only the requests of their own area.
--
-- A verifier or registrar can be given an area (a region, a province or a
-- city) on that role. Until now that area was only a filter in some screens:
-- the database let every verifier, registrar and admin read and change every
-- address request and every residency request in the country ("Registrars and
-- admins can view all requests", "CAR verifiers can view all verifications",
-- ...), and My work did not filter at all. A verifier for Bioko Norte saw
-- requests from Evinayong (Centro Sur).
--
-- Now:
--   * a reviewing role (verifier, registrar, and the older car_verifier and
--     residency_verifier) with no area, or a national one, covers the whole
--     country; with areas, only requests whose region or city is one of them;
--   * a residency request's area is that of its address (the citizen address's
--     registered address, or the address request it came with); one whose
--     address is not known is seen only by whole-country reviewers;
--   * admins see and change everything; registry admins (ndaa_admin, and the
--     older car_admin) see everything, to oversee the reviews, and do not
--     change requests;
--   * citizens keep their own rules (their own requests).
-- The app applies the same rule (src/lib/reviewScope.ts).

-- Whether the signed-in user reviews requests in this area
CREATE OR REPLACE FUNCTION public.reviewer_covers_area(p_region text, p_city text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role IN ('verifier'::app_role, 'registrar'::app_role,
                      'car_verifier'::app_role, 'residency_verifier'::app_role)
      AND (
        -- No area on the role: the whole country
        NOT EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id
            AND m.scope_type IN ('region', 'province', 'city', 'geographic', 'national')
        )
        OR EXISTS (
          SELECT 1 FROM public.user_role_metadata m
          WHERE m.user_role_id = ur.id
            AND (
              m.scope_type = 'national'
              OR (m.scope_type IN ('region', 'province')
                  AND lower(trim(m.scope_value)) = lower(trim(coalesce(p_region, ''))))
              OR (m.scope_type = 'city'
                  AND lower(trim(m.scope_value)) = lower(trim(coalesce(p_city, ''))))
              -- "geographic" names a place that may be a city or a region
              OR (m.scope_type = 'geographic'
                  AND lower(trim(m.scope_value)) IN (lower(trim(coalesce(p_region, ''))),
                                                     lower(trim(coalesce(p_city, '')))))
            )
        )
      )
  );
$$;

-- Whether the signed-in user reviews this residency request: by the area of its address
CREATE OR REPLACE FUNCTION public.reviewer_covers_verification(p_citizen_address_id uuid, p_address_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(
    (SELECT public.reviewer_covers_area(a.region, a.city)
       FROM public.citizen_address ca
       JOIN public.addresses a ON a.uac = ca.uac
      WHERE ca.id = p_citizen_address_id
      LIMIT 1),
    (SELECT public.reviewer_covers_area(r.region, r.city)
       FROM public.address_requests r
      WHERE r.id = p_address_request_id),
    -- Address not known: only whole-country reviewers
    public.reviewer_covers_area(NULL, NULL)
  );
$$;

REVOKE ALL ON FUNCTION public.reviewer_covers_area(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reviewer_covers_verification(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reviewer_covers_area(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reviewer_covers_verification(uuid, uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Address requests

DROP POLICY IF EXISTS "Registrars and admins can view all requests" ON public.address_requests;
DROP POLICY IF EXISTS "Registrars and admins can update all requests" ON public.address_requests;
DROP POLICY IF EXISTS "Registrars have scoped request access" ON public.address_requests;
DROP POLICY IF EXISTS "Staff can flag address requests" ON public.address_requests;

DROP POLICY IF EXISTS "Admins oversee address requests" ON public.address_requests;
CREATE POLICY "Admins oversee address requests"
ON public.address_requests
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'ndaa_admin'::app_role)
  OR has_role(auth.uid(), 'car_admin'::app_role)
);

DROP POLICY IF EXISTS "Reviewers see requests in their area" ON public.address_requests;
CREATE POLICY "Reviewers see requests in their area"
ON public.address_requests
FOR SELECT
USING (public.reviewer_covers_area(region, city));

-- Deciding, editing and flagging a request: admins, and reviewers of its area.
-- WITH CHECK keeps a reviewer from moving a request out of their area.
DROP POLICY IF EXISTS "Admins and area reviewers update requests" ON public.address_requests;
CREATE POLICY "Admins and area reviewers update requests"
ON public.address_requests
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.reviewer_covers_area(region, city)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.reviewer_covers_area(region, city)
);

-- ---------------------------------------------------------------------------
-- Residency and ownership requests

DROP POLICY IF EXISTS "Authorized verifiers can view all verifications" ON public.residency_ownership_verifications;
DROP POLICY IF EXISTS "CAR verifiers can view all verifications" ON public.residency_ownership_verifications;
DROP POLICY IF EXISTS "Authorized verifiers can update verifications" ON public.residency_ownership_verifications;
DROP POLICY IF EXISTS "CAR verifiers can update verifications" ON public.residency_ownership_verifications;

DROP POLICY IF EXISTS "Admins oversee residency requests" ON public.residency_ownership_verifications;
CREATE POLICY "Admins oversee residency requests"
ON public.residency_ownership_verifications
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'ndaa_admin'::app_role)
  OR has_role(auth.uid(), 'car_admin'::app_role)
);

DROP POLICY IF EXISTS "Reviewers see residency requests in their area" ON public.residency_ownership_verifications;
CREATE POLICY "Reviewers see residency requests in their area"
ON public.residency_ownership_verifications
FOR SELECT
USING (public.reviewer_covers_verification(citizen_address_id, address_request_id));

DROP POLICY IF EXISTS "Admins and area reviewers update residency requests" ON public.residency_ownership_verifications;
CREATE POLICY "Admins and area reviewers update residency requests"
ON public.residency_ownership_verifications
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.reviewer_covers_verification(citizen_address_id, address_request_id)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR public.reviewer_covers_verification(citizen_address_id, address_request_id)
);

-- ---------------------------------------------------------------------------
-- Decisions: the approval functions run with the database's own rights, so the
-- rules above do not reach them. These triggers refuse a change of status by a
-- reviewer outside the request's area, whichever function or screen makes it.
-- Admins and registry admins, the request's own citizen (resubmitting) and the
-- system itself (no signed-in user) are not limited.

CREATE OR REPLACE FUNCTION public.refuse_decisions_outside_area()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_covered boolean;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status OR v_uid IS NULL
     OR public.has_role(v_uid, 'admin'::app_role)
     OR public.has_role(v_uid, 'ndaa_admin'::app_role) THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'address_requests' THEN
    v_owner := OLD.requester_id;
    v_covered := public.reviewer_covers_area(OLD.region, OLD.city);
  ELSE
    v_owner := OLD.user_id;
    v_covered := public.reviewer_covers_verification(OLD.citizen_address_id, OLD.address_request_id);
  END IF;

  IF v_uid = v_owner OR v_covered THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'This request is outside your review area' USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS refuse_decisions_outside_area ON public.address_requests;
CREATE TRIGGER refuse_decisions_outside_area
  BEFORE UPDATE OF status ON public.address_requests
  FOR EACH ROW EXECUTE FUNCTION public.refuse_decisions_outside_area();

DROP TRIGGER IF EXISTS refuse_decisions_outside_area ON public.residency_ownership_verifications;
CREATE TRIGGER refuse_decisions_outside_area
  BEFORE UPDATE OF status ON public.residency_ownership_verifications
  FOR EACH ROW EXECUTE FUNCTION public.refuse_decisions_outside_area();
