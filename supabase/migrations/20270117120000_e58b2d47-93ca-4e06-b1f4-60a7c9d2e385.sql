-- Approved backup is announced to someone who can send it. Only the dispatcher
-- who has the case was told, even when their shift was over or nobody had it.
-- Requires 20270116120000.

CREATE OR REPLACE FUNCTION public.decide_backup(
  p_incident uuid, p_approve boolean, p_reason text DEFAULT NULL, p_title text DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  i public.emergency_incidents%ROWTYPE;
  v_status text := CASE WHEN p_approve THEN 'approved' ELSE 'denied' END;
  v_on_duty uuid[];
  v_dispatchers uuid[];
BEGIN
  SELECT * INTO i FROM public.emergency_incidents WHERE id = p_incident FOR UPDATE;
  IF i.id IS NULL OR NOT public.can_decide_backup(p_incident) THEN
    RAISE EXCEPTION 'Backup is decided by a supervisor of the service that sends it' USING ERRCODE = '42501';
  END IF;
  IF NOT p_approve AND nullif(btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Give a reason to refuse backup';
  END IF;

  PERFORM set_config('emergency.backup', 'on', true);
  UPDATE public.emergency_incidents SET
    backup_request_status = v_status,
    backup_approved_by = CASE WHEN p_approve THEN auth.uid() END,
    backup_approved_at = CASE WHEN p_approve THEN now() END,
    backup_denied_reason = CASE WHEN p_approve THEN NULL ELSE btrim(p_reason) END
  WHERE id = p_incident;
  PERFORM set_config('emergency.backup', 'off', true);

  -- The dispatcher who has the case, if at their desk; otherwise those on duty
  -- who cover the place; with nobody on duty, all who cover it
  SELECT coalesce(array_agg(DISTINCT s.operator_id), '{}') INTO v_on_duty
  FROM public.emergency_operator_sessions s
  WHERE s.session_end IS NULL AND s.status = 'active' AND s.updated_at >= now() - interval '5 minutes'
    AND (s.operator_id = i.assigned_operator_id
         OR s.operator_id IN (SELECT public.emergency_dispatchers(i.city, i.region)));
  v_dispatchers := CASE
    WHEN i.assigned_operator_id = ANY (v_on_duty) THEN ARRAY[i.assigned_operator_id]
    WHEN cardinality(v_on_duty) > 0 THEN v_on_duty
    ELSE ARRAY(SELECT public.emergency_dispatchers(i.city, i.region)) || i.assigned_operator_id END;

  INSERT INTO public.emergency_notifications (user_id, incident_id, title, message, type, priority_level, metadata)
  SELECT DISTINCT w.user_id, p_incident, coalesce(p_title, 'Backup ' || v_status) || ' · ' || i.incident_number,
         coalesce(p_message, i.incident_number), 'backup_' || v_status, coalesce(i.backup_urgency_level, 2),
         jsonb_build_object('decided_by', auth.uid(), 'service', i.backup_service, 'reason', nullif(btrim(p_reason), ''))
  FROM (
    SELECT m.officer_id AS user_id FROM public.emergency_unit_members m
      JOIN public.emergency_units u ON u.id = m.unit_id
      WHERE u.unit_code = i.backup_requesting_unit AND m.is_lead
    UNION SELECT unnest(v_dispatchers)
  ) w WHERE w.user_id IS NOT NULL;

  INSERT INTO public.emergency_incident_logs (incident_id, user_id, action, details)
  VALUES (p_incident, auth.uid(), 'backup_' || v_status,
          jsonb_build_object('requesting_unit', i.backup_requesting_unit, 'service', i.backup_service, 'reason', nullif(btrim(p_reason), '')));
END;
$$;
