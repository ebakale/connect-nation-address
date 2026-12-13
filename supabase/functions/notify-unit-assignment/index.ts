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
    const caller = await requireCaller(req, ['admin', 'police_operator', 'police_dispatcher', 'police_supervisor', 'police_admin'], { allowInternal: true });
    if (caller instanceof Response) return caller;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { incidentId, unitCode, unitName, incidentNumber, emergencyType, priority, location } = await req.json();

    console.log(`Sending notification for incident ${incidentNumber} to unit ${unitCode}`);

    // Get unit members for notification
    const { data: unitMembers, error: membersError } = await supabase
      .from('emergency_units')
      .select(`
        unit_code,
        emergency_unit_members(
          officer_id,
          profiles(
            user_id,
            full_name,
            phone,
            email
          )
        )
      `)
      .eq('unit_code', unitCode)
      .single();

    if (membersError) {
      console.error('Error fetching unit members:', membersError);
      throw membersError;
    }

    console.log(`Found ${unitMembers?.emergency_unit_members?.length || 0} members for unit ${unitCode}`);

    // Prepare notification message
    const message = `🚨 EMERGENCY DISPATCH
Unit: ${unitCode} (${unitName})
Incident: ${incidentNumber}
Type: ${emergencyType.toUpperCase()}
Priority: ${priority}
Location: ${location}
Time: ${new Date().toLocaleString()}

Please respond immediately.`;

    const notifications = [];

    // Send notifications to all unit members
    if (unitMembers?.emergency_unit_members) {
      for (const member of unitMembers.emergency_unit_members) {
        const rawProfile: any = (member as any).profiles;
        const profile: any = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;
        if (!profile) continue;

        const fullName = (profile?.full_name as string) || 'Unknown';
        const userId = profile?.user_id as string | undefined;
        const phone = profile?.phone as string | null | undefined;
        const email = profile?.email as string | null | undefined;

        console.log(`Preparing notification for officer ${fullName}`);

        // Create in-app notification
        if (userId) {
          const { error: notificationError } = await supabase
            .from('emergency_notifications')
            .insert({
              user_id: userId,
              incident_id: incidentId,
              title: `Emergency Dispatch - ${incidentNumber}`,
              message: message,
              type: 'unit_assignment',
              priority_level: priority,
              read: false,
              metadata: {
                unit_code: unitCode,
                unit_name: unitName,
                incident_number: incidentNumber,
                emergency_type: emergencyType
              }
            });

          if (notificationError) {
            console.error('Error creating notification:', notificationError);
          } else {
            console.log(`In-app notification created for ${fullName}`);
          }
        }

        // Add SMS notification to queue if phone number exists
        if (phone) {
          console.log(`Adding SMS to queue for ${phone}`);
          
          const { error: smsError } = await supabase
            .from('sms_fallback_queue')
            .insert({
              phone_number: phone,
              message_content: message,
              priority: priority,
              location_data: location,
              status: 'pending'
            });

          if (smsError) {
            console.error('Error queuing SMS:', smsError);
          } else {
            console.log(`SMS queued for ${phone}`);
          }
        }

        notifications.push({
          officer: fullName,
          phone: phone || null,
          email: email || null,
          notified: true
        });
      }
    }

    // Log the notification event
    await supabase
      .from('emergency_incident_logs')
      .insert({
        incident_id: incidentId,
        user_id: 'system',
        action: 'notification_sent',
        details: {
          unit_code: unitCode,
          unit_name: unitName,
          notification_count: notifications.length,
          notification_methods: ['in_app', 'sms'],
          recipients: notifications,
          timestamp: new Date().toISOString()
        }
      });

    console.log(`Notifications sent successfully. Total recipients: ${notifications.length}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Notifications sent successfully',
        recipients: notifications.length,
        details: notifications
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Notification error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// --- Caller check -----------------------------------------------------------
// Verifies the caller's login (and role, when allowedRoles is given) before the
// function does any work. With allowInternal, other edge functions calling with
// the service-role key are accepted too. Kept inside this file because each
// edge function is deployed on its own.
async function requireCaller(
  req: Request,
  allowedRoles: string[] | null,
  options: { allowInternal?: boolean } = {},
): Promise<{ userId: string | null; internal: boolean } | Response> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return deny(401, 'Unauthorized');
  if (options.allowInternal && serviceKey && token === serviceKey) {
    return { userId: null, internal: true };
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return deny(401, 'Unauthorized');

  if (allowedRoles) {
    const { data: roles, error: rolesError } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    if (rolesError) return deny(500, 'Could not verify permissions');
    if (!roles?.some((r: { role: string }) => allowedRoles.includes(r.role))) {
      return deny(403, 'Insufficient permissions');
    }
  }
  return { userId: user.id, internal: false };
}
