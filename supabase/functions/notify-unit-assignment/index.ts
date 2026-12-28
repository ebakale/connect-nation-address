import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const TYPES: Record<string, string> = {
  police: 'Policía', fire: 'Incendio', medical: 'Emergencia médica', accident: 'Accidente', assault: 'Agresión',
  theft: 'Robo', burglary: 'Allanamiento', domestic_violence: 'Violencia doméstica', disturbance: 'Disturbio',
  suspicious_activity: 'Actividad sospechosa', rescue: 'Rescate', natural_disaster: 'Desastre natural', other: 'Otra emergencia',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const caller = await requireCaller(req, ['admin', 'police_operator', 'police_dispatcher', 'police_supervisor'], { allowInternal: true });
    if (caller instanceof Response) return caller;

    // The service key: the crew's phones and notices are not the caller's to read or write
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { incidentId, unitCode } = await req.json();

    const [{ data: incident, error: incidentError }, { data: unit, error: unitError }] = await Promise.all([
      supabase.from('emergency_incidents')
        .select('id, incident_number, emergency_type, priority_level, assigned_units, incident_uac, incident_unit, street, city')
        .eq('id', incidentId).single(),
      supabase.from('emergency_units')
        .select('id, unit_code, unit_name, emergency_unit_members(officer_id)')
        .eq('unit_code', unitCode).single(),
    ]);
    if (incidentError) throw incidentError;
    if (unitError) throw unitError;
    const sent: string[] = incident.assigned_units ?? [];
    if (!sent.includes(unit.unit_code) && !sent.includes(unit.id)) throw new Error('This unit was not sent to the incident');

    const officers = (unit.emergency_unit_members ?? []).map((m: { officer_id: string }) => m.officer_id);
    const { data: crew, error: crewError } = officers.length
      ? await supabase.from('profiles').select('user_id, phone').in('user_id', officers)
      : { data: [], error: null };
    // Without the phones there is no SMS, but the notice in the app still goes
    if (crewError) console.error('Error reading the crew:', crewError);

    const place = [incident.incident_uac, incident.incident_unit, incident.street, incident.city].filter(Boolean).join(', ');
    const type = TYPES[incident.emergency_type] ?? incident.emergency_type.replace(/_/g, ' ');
    const message = [
      `${unit.unit_code}: acuda a ${incident.incident_number}`,
      `${type} · Prioridad ${incident.priority_level}`,
      place,
    ].filter(Boolean).join('\n');

    // Each member is told in the app, and by SMS when they have a phone
    let recipients = 0;
    let problem: string | undefined;
    if (officers.length) {
      const { error: noticeError } = await supabase.from('emergency_notifications').insert(officers.map((user_id: string) => ({
        user_id,
        incident_id: incident.id,
        title: `Nueva emergencia · ${incident.incident_number}`,
        message,
        type: 'unit_assignment',
        priority_level: incident.priority_level,
        read: false,
        metadata: { unit_code: unit.unit_code, unit_name: unit.unit_name, incident_number: incident.incident_number, emergency_type: incident.emergency_type },
      })));
      if (noticeError) {
        console.error('Error creating notifications:', noticeError);
        problem = noticeError.message;
      }
      else recipients = officers.length;
    }
    const phones = (crew ?? []).map((p: { phone: string | null }) => p.phone).filter(Boolean);
    if (phones.length) {
      const { error: smsError } = await supabase.from('sms_fallback_queue').insert(phones.map((phone_number: string) => ({
        phone_number, message_content: message, priority: incident.priority_level, status: 'pending',
      })));
      if (smsError) console.error('Error queuing SMS:', smsError);
    }

    // How many were told (and how many belong to the unit), not who or on which phone
    if (caller.userId) {
      const { error: logError } = await supabase.from('emergency_incident_logs').insert({
        incident_id: incident.id,
        user_id: caller.userId,
        action: 'notification_sent',
        details: { unit_code: unit.unit_code, unit_name: unit.unit_name, notification_count: recipients, timestamp: new Date().toISOString() },
      });
      if (logError) console.error('Error logging the notification:', logError);
    }

    return new Response(
      JSON.stringify({ success: true, recipients, crew: officers.length, problem }),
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
