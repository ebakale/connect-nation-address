import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    
    // Verify user authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user has police access and get their role
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    
    const hasPoliceRole = userRoles?.some(r => 
      ['police_operator', 'police_supervisor', 'police_dispatcher', 'admin'].includes(r.role)
    );

    if (!hasPoliceRole) {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the user's primary role (highest priority)
    const userRole = userRoles?.find(r => r.role === 'police_supervisor')?.role ||
                     userRoles?.find(r => r.role === 'police_dispatcher')?.role ||
                     userRoles?.find(r => r.role === 'police_operator')?.role ||
                     userRoles?.[0]?.role;

    const { action, incidentId, data } = await req.json();

    // Load current incident to enforce state-based restrictions
    const { data: incidentRow, error: incidentError } = await supabase
      .from('emergency_incidents')
      // All columns: works whether or not migration 20261221120000 (merging) is applied
      .select('*')
      .eq('id', incidentId)
      .single();
    if (incidentError || !incidentRow) {
      return new Response(
        JSON.stringify({ error: 'Incident not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const isResolved = ['resolved', 'closed'].includes(incidentRow.status);

    // Each service works on its own incidents; dispatchers and system admins on
    // all of them, and the centre manager on none (migration 20270108120000)
    const refuse = (error: string) => new Response(
      JSON.stringify({ error }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    const { data: access, error: accessError } = await supabase
      .rpc('incident_access', { p_user: user.id, p_incidents: [incidentId] });
    if (accessError) throw accessError;
    if (!access?.[0]?.can_work) return refuse('This incident belongs to another service');

    // A report merged into another incident is handled there; undo the merge to change it
    const blockedOnMerged = ['updateStatus', 'assignUnits', 'assignOperator', 'updatePriority', 'markComplete', 'updateHazards'];
    if (incidentRow.merged_into_id && blockedOnMerged.includes(action)) {
      return new Response(
        JSON.stringify({ error: 'This report was merged into another incident: undo the merge first' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Block modifications on resolved/closed incidents (server-side hard stop)
    const blockedOnResolved = ['assignUnits', 'assignOperator', 'updatePriority', 'markComplete', 'updateHazards'];
    if (isResolved && blockedOnResolved.includes(action)) {
      return new Response(
        JSON.stringify({ error: 'Cannot modify a resolved/closed incident' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Supervisors oversee incidents: sending units, changing status, finishing
    // and re-prioritising are for dispatchers and officers. A supervisor may
    // reopen a resolved incident and move one between units. System admins keep
    // every power. The database applies the same rule to direct changes
    // (refuse_police_work_by_overseers, migration 20261230120000); this function
    // writes with the service key, so it checks for itself.
    const roleNames = (userRoles ?? []).map((r) => r.role);
    const onlyOversees = roleNames.includes('police_supervisor') && !roleNames.includes('admin')
      && !roleNames.some((r) => r === 'police_dispatcher' || r === 'police_operator');
    const dispatches = roleNames.includes('police_dispatcher') || roleNames.includes('admin');
    if (action === 'assignUnits' && !dispatches) {
      const before: string[] = incidentRow.assigned_units ?? [];
      const after: string[] = data?.units ?? [];
      const moved = [...after.filter((u) => !before.includes(u)), ...before.filter((u) => !after.includes(u))];
      const [{ data: mine, error: mineError }, { data: theirs, error: theirsError }] = await Promise.all([
        supabase.rpc('emergency_services_of', { p_user: user.id }),
        supabase.rpc('services_of_units', { p_units: moved }),
      ]);
      if (mineError || theirsError) throw mineError ?? theirsError;
      if (!(theirs ?? []).every((s: string) => (mine ?? []).includes(s))) {
        return refuse('You can only move units of your own service');
      }
    }
    if (onlyOversees) {
      const targetStatus = (data?.status ?? data?.newStatus) as string | undefined;
      const reopening = action === 'updateStatus' && isResolved && !!targetStatus
        && !['resolved', 'closed'].includes(targetStatus);
      const hasUnits = (incidentRow.assigned_units ?? []).length > 0;
      const staffWork = ['markComplete', 'updatePriority'].includes(action)
        || (action === 'updateStatus' && !reopening)
        || (action === 'assignUnits' && !hasUnits);
      if (staffWork) {
        return new Response(
          JSON.stringify({ error: 'This is for dispatchers and officers; supervisors oversee it' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    let result;
    
    switch (action) {
      case 'updateStatus': {
        // Determine target status (support both "status" and "newStatus" from clients)
        const targetStatus = (data?.status ?? data?.newStatus) as string;
        if (!targetStatus) {
          throw new Error('Missing target status');
        }
        // Only supervisors can change status when incident is resolved/closed (reopen)
        if (isResolved && userRole !== 'police_supervisor') {
          return new Response(
            JSON.stringify({ error: 'Only supervisors can reopen resolved/closed incidents' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        // Update incident status
        const { error: statusError } = await supabase
          .from('emergency_incidents')
          .update({ 
            status: targetStatus,
            updated_at: new Date().toISOString(),
            ...(targetStatus === 'resolved' && { resolved_at: new Date().toISOString() }),
            ...(targetStatus === 'closed' && { closed_at: new Date().toISOString() })
          })
          .eq('id', incidentId);

        if (statusError) throw statusError;

        // Log the action
        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'status_updated',
            details: { 
              old_status: data.oldStatus ?? incidentRow.status,
              new_status: targetStatus,
              updated_by_role: userRole,
              timestamp: new Date().toISOString()
            }
          });

        // Send notification to reporter about status change (for all incidents with contact info)
        console.log('Sending status update notification to reporter');
        
        const notificationType = targetStatus === 'resolved' || targetStatus === 'closed' ? 'resolution' : 'status_update';
        
        const reporterNotificationResponse = await supabase.functions.invoke('notify-incident-reporter', {
          body: {
            incidentId: incidentId,
            type: notificationType,
            oldStatus: data.oldStatus ?? incidentRow.status,
            newStatus: targetStatus,
            message: data.message || undefined
          }
        });

        console.log('Reporter notification response:', reporterNotificationResponse);

        // People whose reports were merged into this incident follow its progress
        await notifyMergedReporters(supabase, incidentId, {
          type: notificationType,
          oldStatus: data.oldStatus ?? incidentRow.status,
          newStatus: targetStatus,
          message: data.message || undefined,
        });

        result = { success: true, message: 'Incident status updated' };
        break;
      }

      case 'notifyStatus': {
        // After unit_step(), which already saved the change: tell the reporter
        if (onlyOversees) return refuse('This is for dispatchers and officers; supervisors oversee it');
        const update = {
          type: isResolved ? 'resolution' : 'status_update',
          oldStatus: data?.oldStatus,
          newStatus: incidentRow.status,
        };
        await supabase.functions.invoke('notify-incident-reporter', { body: { incidentId, ...update } });
        await notifyMergedReporters(supabase, incidentId, update);
        result = { success: true, message: 'Reporter told' };
        break;
      }

      case 'assignOperator': {
        // Dispatchers can reassign incidents to other dispatchers in the same city;
        // country-wide supervisors and system admins can reassign anywhere
        const canReassign = ['police_dispatcher', 'admin'].includes(userRole) ||
          (userRole === 'police_supervisor' && await isNationalPoliceSupervisor(supabase, user.id));
        if (!canReassign) {
          throw new Error('Only dispatchers can reassign incidents');
        }

        // If operatorId is provided, validate it's a dispatcher in the same city
        if (data.operatorId) {
          const { data: operatorRole, error: roleError } = await supabase
            .from('user_roles')
            .select(`
              role,
              user_role_metadata!fk_user_role_metadata_user_role(scope_value)
            `)
            .eq('user_id', data.operatorId)
            .eq('role', 'police_dispatcher')
            .single();

          if (roleError || !operatorRole) {
            throw new Error('Incidents can only be assigned to dispatchers');
          }

          // Check if dispatchers are in the same city (if not admin)
          if (userRole === 'police_dispatcher') {
            const { data: currentUserRole } = await supabase
              .from('user_roles')
              .select('user_role_metadata!fk_user_role_metadata_user_role(scope_value)')
              .eq('user_id', user.id)
              .eq('role', 'police_dispatcher')
              .single();

            const currentUserCity = currentUserRole?.user_role_metadata?.[0]?.scope_value;
            const targetUserCity = operatorRole.user_role_metadata?.[0]?.scope_value;

            if (currentUserCity && targetUserCity && 
                currentUserCity.toLowerCase() !== targetUserCity.toLowerCase()) {
              throw new Error('Can only reassign incidents within the same city');
            }
          }
        }

        const { error: assignError } = await supabase
          .from('emergency_incidents')
          .update({ 
            assigned_operator_id: data.operatorId,
            updated_at: new Date().toISOString()
          })
          .eq('id', incidentId);

        if (assignError) throw assignError;

        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'operator_assigned',
            details: { 
              operator_id: data.operatorId,
              timestamp: new Date().toISOString()
            }
          });

        result = { success: true, message: 'Incident assigned to dispatcher' };
        break;
      }

      case 'addNote': {
        // Dispatchers write for everyone attending. A note from a responder or
        // supervisor stays within their service (the log marks it), unless they
        // choose to share it.
        const isDispatcher = dispatches;
        const actionType = isDispatcher ? 'dispatcher_note_added'
          : data.shared === true ? 'shared_note_added' : 'field_note_added';

        if (isDispatcher) {
          const { error: noteError } = await supabase
            .from('emergency_incidents')
            .update({ 
              dispatcher_notes: data.notes,
              updated_at: new Date().toISOString()
            })
            .eq('id', incidentId);

          if (noteError) throw noteError;
        }

        const { error: noteLogError } = await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: actionType,
            details: { 
              notes: data.notes,
              note_type: isDispatcher ? 'dispatcher' : 'field',
              added_by: user.email || user.id,
              timestamp: new Date().toISOString()
            }
          });
        if (noteLogError) throw noteLogError;

        result = { success: true, message: `${isDispatcher ? 'Dispatcher' : 'Field'} note added to incident` };
        break;
      }

      case 'updateHazards': {
        // Dangers to the crews (weapon, gas...): everyone attending sees them
        const hazards = Array.isArray(data?.hazards) ? data.hazards : [];
        const { error: hazardsError } = await supabase
          .from('emergency_incidents')
          .update({ hazards, updated_at: new Date().toISOString() })
          .eq('id', incidentId);
        if (hazardsError) throw hazardsError;

        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'hazards_updated',
            details: { old_hazards: incidentRow.hazards ?? [], new_hazards: hazards, timestamp: new Date().toISOString() }
          });

        result = { success: true, message: 'Hazards updated' };
        break;
      }

      case 'assignUnits': {
        const { error: unitsError } = await supabase
          .from('emergency_incidents')
          .update({ 
            assigned_units: data.units,
            updated_at: new Date().toISOString(),
            dispatched_at: new Date().toISOString()
          })
          .eq('id', incidentId);

        if (unitsError) throw unitsError;

        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'unit_assigned',
            details: { 
              assigned_unit: data.unitCode,
              unit_name: data.unitName,
              assigned_by: user.email,
              timestamp: new Date().toISOString()
            }
          });

        result = { success: true, message: 'Units assigned to incident' };
        break;
      }

      case 'markComplete': {
        const { error: completeError } = await supabase
          .from('emergency_incidents')
          .update({ 
            status: 'resolved',
            resolved_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', incidentId);

        if (completeError) throw completeError;

        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'incident_completed',
            details: { 
              completion_notes: data.notes || 'Incident marked as complete',
              timestamp: new Date().toISOString()
            }
          });

        result = { success: true, message: 'Incident marked as complete' };
        break;
      }

      case 'updatePriority': {
        const { error: priorityError } = await supabase
          .from('emergency_incidents')
          .update({ 
            priority_level: data.priority,
            updated_at: new Date().toISOString()
          })
          .eq('id', incidentId);

        if (priorityError) throw priorityError;

        await supabase
          .from('emergency_incident_logs')
          .insert({
            incident_id: incidentId,
            user_id: user.id,
            action: 'priority_updated',
            details: { 
              old_priority: data.oldPriority,
              new_priority: data.priority,
              timestamp: new Date().toISOString()
            }
          });

        result = { success: true, message: 'Incident priority updated' };
        break;
      }

      case 'notifyMerged': {
        // After merge_incidents: tell the reporter their report joined the main incident
        if (!['police_dispatcher', 'police_supervisor', 'admin'].includes(userRole)) {
          throw new Error('Only dispatchers and supervisors merge reports');
        }
        if (!incidentRow.merged_into_id) {
          throw new Error('This report is not merged');
        }
        const { data: mainRow } = await supabase
          .from('emergency_incidents')
          .select('incident_number')
          .eq('id', incidentRow.merged_into_id)
          .single();
        await supabase.functions.invoke('notify-incident-reporter', {
          body: { incidentId, type: 'merged', mainIncidentNumber: mainRow?.incident_number },
        });
        result = { success: true, message: 'Reporter told about the merge' };
        break;
      }

      default:
        throw new Error('Invalid action');
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Police incident action error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Tell the reporters of reports merged into an incident about its progress
async function notifyMergedReporters(
  client: ReturnType<typeof createClient>,
  mainId: string,
  update: { type: string; oldStatus?: string; newStatus?: string; message?: string },
) {
  const [{ data: merged, error }, { data: mainRow }] = await Promise.all([
    client.from('emergency_incidents').select('id').eq('merged_into_id', mainId),
    client.from('emergency_incidents').select('incident_number').eq('id', mainId).single(),
  ]);
  if (error) {
    console.error('Could not list merged reports:', error);
    return;
  }
  for (const report of merged ?? []) {
    const { error: notifyError } = await client.functions.invoke('notify-incident-reporter', {
      body: { incidentId: report.id, ...update, mainIncidentNumber: mainRow?.incident_number },
    });
    if (notifyError) console.error('Could not notify a merged reporter:', notifyError);
  }
}

// Whether the user is a police supervisor for the whole country (formerly
// police_admin): see public.is_national_police_supervisor() in the migrations
async function isNationalPoliceSupervisor(client: any, userId: string): Promise<boolean> {
  const { data, error } = await client.rpc('is_national_police_supervisor', { _user_id: userId })
  if (error) console.error('is_national_police_supervisor failed:', error)
  return data === true
}
