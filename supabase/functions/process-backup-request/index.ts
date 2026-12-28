import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface BackupRequestPayload {
  incident_id?: string
  requesting_unit?: string
  requesting_unit_code?: string
  requesting_unit_name?: string
  unit_id?: string
  reason: string
  urgency_level?: number
  priority_level?: number
  location?: string
  incident_number?: string
  requested_by_user_id?: string
  backup_type?: string
  additional_units?: number
  medical_support?: boolean
  supervisor_requested?: boolean
  is_officer_down?: boolean
  requested_by_supervisor?: boolean
  /** The service asked to send a unit: police, fire or ambulance. The requester's own when missing. */
  backup_service?: string
}

const SERVICES = ['police', 'fire', 'ambulance']
const SERVICE_NAMES: Record<string, string> = { police: 'policía', fire: 'bomberos', ambulance: 'ambulancia' }
const OPEN_STATUSES = ['reported', 'dispatched', 'responding', 'on_scene']

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get the user ID from the request headers
    const authHeader = req.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    
    let currentUserId = null
    if (token) {
      const { data: { user } } = await supabaseClient.auth.getUser(token)
      currentUserId = user?.id
    }

    const payload = await req.json() as BackupRequestPayload
    
    // Handle both old and new parameter names
    let requesting_unit_code = payload.requesting_unit_code || payload.requesting_unit || ''
    let requesting_unit_name = payload.requesting_unit_name || payload.requesting_unit || ''
    let incident_id = payload.incident_id || null
    const priority_level = payload.priority_level || payload.urgency_level || 2
    const location = payload.location || ''
    const incident_number = payload.incident_number || ''
    const reason = payload.reason || ''
    const is_officer_down = payload.is_officer_down || false
    const backup_type = payload.backup_type || 'general'

    // Only emergency staff ask for backup, each for the incidents they attend
    const refuse = (status: number, error: string) => new Response(
      JSON.stringify({ error }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (!currentUserId) return refuse(401, 'Unauthorized')
    const { data: callerRoles } = await supabaseClient
      .from('user_roles').select('role').eq('user_id', currentUserId)
      .in('role', ['police_operator', 'police_supervisor', 'police_dispatcher', 'admin'])
    if (!callerRoles?.length) return refuse(403, 'Insufficient permissions')

    // The unit asking: the one named, or the requester's own
    const { data: membership } = await supabaseClient
      .from('emergency_unit_members').select('emergency_units(unit_code, unit_name)')
      .eq('officer_id', currentUserId).order('is_lead', { ascending: false }).limit(1).maybeSingle()
    const ownUnit = membership?.emergency_units as unknown as { unit_code: string; unit_name: string } | null
    const { data: named } = requesting_unit_code
      ? await supabaseClient.from('emergency_units').select('unit_code, unit_name').eq('unit_code', requesting_unit_code).maybeSingle()
      : { data: null }
    if (named) requesting_unit_name = named.unit_name
    if (!named && ownUnit) {
      requesting_unit_code = ownUnit.unit_code
      requesting_unit_name = ownUnit.unit_name
    }

    // Without an incident named, the one that unit is working on
    if (!incident_id && requesting_unit_code) {
      const { data: current } = await supabaseClient
        .from('emergency_incidents').select('id')
        .contains('assigned_units', [requesting_unit_code]).in('status', OPEN_STATUSES)
        .order('dispatched_at', { ascending: false }).limit(1).maybeSingle()
      incident_id = current?.id ?? null
    }
    // A request without an emergency would wait for an answer nobody can give: the
    // unit writes to the dispatch centre instead (src/components/AskBackup.tsx)
    if (!incident_id && !is_officer_down) return refuse(409, 'This unit has no open emergency')
    if (incident_id) {
      const { data: access, error: accessError } = await supabaseClient
        .rpc('incident_access', { p_user: currentUserId, p_incidents: [incident_id] })
      if (accessError) throw accessError
      if (!access?.[0]?.can_work) return refuse(403, 'This incident belongs to another service')
    }

    console.log('Processing backup request:', { 
      incident_id, 
      requesting_unit_code, 
      incident_number, 
      user_id: currentUserId,
      is_officer_down,
      backup_type 
    })

    // For officer down, use maximum priority
    const effectivePriority = is_officer_down ? 0 : priority_level

    // 1. Get incident data if incident_id provided
    let incident = null
    if (incident_id) {
      const { data: incidentData, error: incidentError } = await supabaseClient
        .from('emergency_incidents')
        .select('city, region, assigned_units, incident_number')
        .eq('id', incident_id)
        .single()

      if (!incidentError) {
        incident = incidentData
      }
    }

    // 2. First try to find the unit by unit_code, then by unit_name as fallback
    let requestingUnit = null

    // Try to find by unit_code first
    if (requesting_unit_code) {
      const { data: unitByCode } = await supabaseClient
        .from('emergency_units')
        .select('id, coverage_city, coverage_region')
        .eq('unit_code', requesting_unit_code)
        .maybeSingle()

      if (unitByCode) {
        requestingUnit = unitByCode
      }
    }
    
    if (!requestingUnit && requesting_unit_name) {
      const { data: unitByName } = await supabaseClient
        .from('emergency_units')
        .select('id, coverage_city, coverage_region')
        .eq('unit_name', requesting_unit_name)
        .maybeSingle()
      
      if (unitByName) {
        requestingUnit = unitByName
      }
    }

    // If still no unit, use incident location or default
    if (!requestingUnit && incident) {
      requestingUnit = { coverage_city: incident.city, coverage_region: incident.region }
    }

    // The service asked: the one chosen, or the requesting unit's own
    const { data: unitServices } = await supabaseClient
      .from('emergency_units').select('service').eq('unit_code', requesting_unit_code).limit(1)
    const backup_service = SERVICES.includes(payload.backup_service ?? '')
      ? payload.backup_service! : (unitServices?.[0]?.service ?? 'police')

    // 3. Resolve recipients based on officer_down vs normal backup
    const recipientsMap = new Map<string, any>()

    if (is_officer_down) {
      // OFFICER DOWN: Notify ALL police staff regardless of scope
      const { data: allPoliceStaff } = await supabaseClient
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['police_operator', 'police_supervisor', 'police_dispatcher'])

      allPoliceStaff?.forEach((u: any) => recipientsMap.set(u.user_id, u))
      console.log('Officer Down - notifying ALL police staff:', allPoliceStaff?.length || 0)
    } else {
      // Normal backup: Notify city-scoped supervisors/dispatchers + all admins
      const { data: supRoles } = await supabaseClient
        .from('user_roles')
        .select('id, user_id, role')
        .in('role', ['police_supervisor', 'police_dispatcher'])

      let cityRoleIds: string[] = []
      if (requestingUnit?.coverage_city) {
        const { data: metaCity } = await supabaseClient
          .from('user_role_metadata')
          .select('user_role_id')
          .eq('scope_type', 'city')
          .eq('scope_value', requestingUnit.coverage_city)

        cityRoleIds = (metaCity || []).map((m: any) => m.user_role_id)
      }

      // The dispatchers of the city, who send the unit
      ;(supRoles || [])
        .filter((r: any) => r.role === 'police_dispatcher' && cityRoleIds.includes(r.id))
        .forEach((u: any) => recipientsMap.set(u.user_id, u))

      // The supervisors of the service asked, who decide (city, region or whole country)
      const { data: deciders, error: decidersError } = await supabaseClient.rpc('emergency_supervisors', {
        p_service: backup_service,
        p_city: requestingUnit?.coverage_city ?? null,
        p_region: requestingUnit?.coverage_region ?? null,
      })
      if (decidersError) throw decidersError
      ;(deciders || []).forEach((id: string) => recipientsMap.set(id, { user_id: id }))
    }

    const supervisors = Array.from(recipientsMap.values())
    console.log('Found recipients:', supervisors.length)

    // 4. Create notifications
    const notifications = []
    const notificationTitle = is_officer_down 
      ? `🚨🚨 OFFICER DOWN - ${requesting_unit_code} 🚨🚨`
      : `🚨 REFUERZOS · ${incident_number || incident?.incident_number || requesting_unit_code}`

    const notificationMessage = is_officer_down
      ? `⚠️ EMERGENCY: Officer Down / Immediate Assistance Required\n\nUnit: ${requesting_unit_code} (${requesting_unit_name})\n📍 Location: ${location}\n💭 Situation: ${reason}\n\n🚨 ALL AVAILABLE UNITS RESPOND IMMEDIATELY 🚨`
      : [
          `La unidad ${requesting_unit_name || requesting_unit_code} pide refuerzos (${SERVICE_NAMES[backup_service]}).`,
          location && `📍 ${location}`,
          `Urgencia: ${effectivePriority}`,
          reason && `💭 ${reason}`,
        ].filter(Boolean).join('\n')

    if (supervisors && supervisors.length > 0) {
      for (const supervisor of supervisors) {
        notifications.push({
          user_id: supervisor.user_id,
          incident_id: incident_id,
          title: notificationTitle,
          message: notificationMessage,
          type: is_officer_down ? 'officer_down' : 'backup_request',
          priority_level: effectivePriority,
          metadata: {
            requesting_unit: requesting_unit_code,
            requesting_unit_name: requesting_unit_name,
            incident_number: incident_number || incident?.incident_number,
            location: location,
            reason: reason,
            backup_type: backup_type,
            service: backup_service,
            is_officer_down: is_officer_down,
            request_timestamp: new Date().toISOString(),
            requested_by_user_id: currentUserId
          }
        })
      }

      const { error: notificationError } = await supabaseClient
        .from('emergency_notifications')
        .insert(notifications)

      if (notificationError) {
        console.error('Error creating notifications:', notificationError)
        throw new Error('Failed to create notifications')
      }
    }

    // 5. Update incident with backup request flag
    if (incident_id) {
      const updateData: any = {
        backup_requested: true,
        backup_requested_at: new Date().toISOString(),
        backup_requesting_unit: requesting_unit_code,
        backup_request_status: 'pending',
        backup_service,
        backup_approved_by: null,
        backup_approved_at: null,
        backup_denied_reason: null,
        backup_urgency_level: effectivePriority,
        updated_at: new Date().toISOString()
      }

      if (is_officer_down) {
        updateData.is_officer_down = true
        updateData.officer_down_at = new Date().toISOString()
        updateData.priority_level = 0 // Maximum priority
      }

      const { error: incidentUpdateError } = await supabaseClient
        .from('emergency_incidents')
        .update(updateData)
        .eq('id', incident_id)

      if (incidentUpdateError) {
        console.error('Error updating incident:', incidentUpdateError)
        throw new Error('Failed to record the backup request')
      }
    }

    // 6. Log the backup request
    if (currentUserId && incident_id) {
      const { error: logError } = await supabaseClient
        .from('emergency_incident_logs')
        .insert({
          incident_id: incident_id,
          user_id: currentUserId,
          action: is_officer_down ? 'officer_down_alert' : 'backup_requested',
          details: {
            requesting_unit: requesting_unit_code,
            requesting_unit_name: requesting_unit_name,
            reason: reason,
            priority_level: effectivePriority,
            location: location,
            backup_type: backup_type,
            service: backup_service,
            is_officer_down: is_officer_down,
            notifications_sent: notifications.length,
            original_units: incident?.assigned_units || [],
            timestamp: new Date().toISOString()
          }
        })

      if (logError) {
        console.error('Error logging backup request:', logError)
      }
    }

    console.log(`Backup request processed successfully. Sent ${notifications.length} notifications. Officer Down: ${is_officer_down}`)

    return new Response(
      JSON.stringify({
        success: true,
        message: is_officer_down 
          ? `OFFICER DOWN alert sent to ${notifications.length} personnel`
          : `Backup request sent to ${notifications.length} supervisors/dispatchers`,
        notifications_sent: notifications.length,
        is_officer_down: is_officer_down
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('Error processing backup request:', error)
    return new Response(
      JSON.stringify({
        error: 'Failed to process backup request',
        message: error instanceof Error ? error.message : String(error)
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        },
        status: 500
      }
    )
  }
})