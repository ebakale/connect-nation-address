-- Stop people from giving themselves roles.
--
-- Two rules on user_roles let any signed-in user insert or update rows with
-- their own user_id, with any role: anyone could make themselves a system
-- admin from the browser. Nothing needs them: new accounts get the citizen
-- role from the handle_new_user() trigger (SECURITY DEFINER), the server
-- functions that assign roles use the service key, and the admin screens rely
-- on the admin and police supervisor rules.
--
-- Everyone can still read their own roles ("Users can view their own roles").

DROP POLICY IF EXISTS "Users can create their own role" ON public.user_roles;
DROP POLICY IF EXISTS "Users can update their own role" ON public.user_roles;
