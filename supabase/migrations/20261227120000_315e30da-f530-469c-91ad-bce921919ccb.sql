-- Remove the old two-parameter approve_business_address_request.
--
-- The October 2025 version (p_request_id, p_approved_by) was never dropped
-- when the three-parameter one (with p_ignore_duplicates) replaced it, so the
-- database kept both. The app only calls the new one, and only the new one has
-- the staff-only guard from migration 20261225120000. The old one was already
-- safe in practice (it creates the address through approve_address_request,
-- which refuses anyone but staff), but nothing should be able to reach it.
DROP FUNCTION IF EXISTS public.approve_business_address_request(uuid, uuid);
