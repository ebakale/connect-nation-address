import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationRequest {
  incidentId: string;
  type: 'acknowledgment' | 'status_update' | 'resolution' | 'merged';
  oldStatus?: string;
  newStatus?: string;
  message?: string;
  /** Set when this report was merged into another incident: updates are about that one */
  mainIncidentNumber?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const caller = await requireCaller(req, ['admin', 'police_operator', 'police_dispatcher', 'police_supervisor'], { allowInternal: true });
    if (caller instanceof Response) return caller;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { incidentId, type, oldStatus, newStatus, message, mainIncidentNumber }: NotificationRequest = await req.json();

    console.log(`Processing ${type} notification for incident ${incidentId}`);

    // Get incident details
    const { data: incident, error: incidentError } = await supabase
      .from('emergency_incidents')
      .select(`
        id,
        incident_number,
        emergency_type,
        priority_level,
        language_code,
        status,
        reporter_id,
        reporter_contact_info,
        location_address,
        created_at
      `)
      .eq('id', incidentId)
      .single();

    if (incidentError || !incident) {
      console.error('Error fetching incident:', incidentError);
      throw new Error('Incident not found');
    }

    console.log(`Found incident ${incident.incident_number} with reporter_id: ${incident.reporter_id}`);

    // Handle both registered users and unregistered reporters
    if (!incident.reporter_id && !incident.reporter_contact_info) {
      console.log('No reporter ID or contact info found, skipping notification');
      return new Response(
        JSON.stringify({ success: true, message: 'No reporter to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // In the reporter's language, and only what has really happened
    const words = textsFor(incident.language_code);
    const own = incident.incident_number;
    const about = mainIncidentNumber && type !== 'merged' ? mainIncidentNumber : own;
    const priority = type === 'resolution' ? 2 : incident.priority_level;
    let title: string;
    let notificationMessage: string;

    switch (type) {
      case 'acknowledgment':
        title = words.received(own);
        notificationMessage = words.receivedText;
        break;
      case 'status_update':
        title = words.update(about);
        notificationMessage = words.steps[(newStatus || incident.status || '').toLowerCase()] ?? words.changed;
        break;
      case 'resolution':
        title = words.finished(about);
        notificationMessage = words.finishedText;
        break;
      case 'merged':
        title = words.joined(own);
        notificationMessage = words.joinedText(mainIncidentNumber ?? '');
        break;
      default:
        throw new Error(`Unknown notification type: ${type}`);
    }
    if (message && type !== 'acknowledgment') notificationMessage += ` ${message}`;
    // A merged report: the update is about the incident it joined
    if (about !== own) notificationMessage = `${words.joinedText(about)} ${notificationMessage}`;

    // Create in-app notification only for registered users
    if (incident.reporter_id) {
      const { error: notificationError } = await supabase
        .from('emergency_notifications')
        .insert({
          user_id: incident.reporter_id,
          incident_id: incident.id,
          title: title,
          message: notificationMessage,
          type: 'incident_update',
          priority_level: priority,
          read: false,
          metadata: {
            incident_number: incident.incident_number,
            emergency_type: incident.emergency_type,
            notification_type: type,
            old_status: oldStatus,
            new_status: newStatus,
            timestamp: new Date().toISOString()
          }
        });

      if (notificationError) {
        console.error('Error creating notification:', notificationError);
        throw notificationError;
      }

      console.log(`In-app notification created for registered reporter`);
    } else {
      console.log(`Skipping in-app notification for unregistered reporter`);
    }

    // Send SMS to both registered and unregistered reporters if contact info is available
    if (incident.reporter_contact_info && incident.reporter_contact_info.includes('+')) {
      console.log(`Sending SMS to ${incident.reporter_contact_info}`);
      
      const smsMessage = `${title}. ${notificationMessage}`;

      const { error: smsError } = await supabase
        .from('sms_fallback_queue')
        .insert({
          phone_number: incident.reporter_contact_info,
          message_content: smsMessage,
          priority: priority,
          location_data: incident.location_address,
          status: 'pending'
        });

      if (smsError) {
        console.error('Error queuing SMS:', smsError);
      } else {
        console.log(`SMS queued for ${incident.reporter_contact_info}`);
      }
    }

    // Log the notification event
    await supabase
      .from('emergency_incident_logs')
      .insert({
        incident_id: incident.id,
        user_id: incident.reporter_id || '00000000-0000-0000-0000-000000000000',
        action: `reporter_notification_${type}`,
        details: {
          notification_type: type,
          reporter_id: incident.reporter_id,
          reporter_contact_info: incident.reporter_contact_info ? '***' + incident.reporter_contact_info.slice(-4) : null,
          old_status: oldStatus,
          new_status: newStatus,
          notification_methods: [
            ...(incident.reporter_id ? ['in_app'] : []),
            ...(incident.reporter_contact_info?.includes('+') ? ['sms'] : [])
          ],
          timestamp: new Date().toISOString()
        }
      });

    console.log(`${type} notification sent successfully to ${incident.reporter_id ? 'registered' : 'unregistered'} reporter`);

    const reporterType = incident.reporter_id ? 'registered_user' : 'unregistered_reporter';
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `${type} notification sent successfully to ${reporterType}`,
        incident_number: incident.incident_number,
        reporter_type: reporterType,
        reporter_notified: true
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Reporter notification error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

interface ReporterTexts {
  received: (n: string) => string; receivedText: string;
  update: (n: string) => string; changed: string; steps: Record<string, string>;
  finished: (n: string) => string; finishedText: string;
  joined: (n: string) => string; joinedText: (main: string) => string;
}

const TEXTS: Record<string, ReporterTexts> = {
  es: {
    received: (n) => `Aviso recibido · ${n}`,
    receivedText: 'El centro de despacho tiene su aviso. Le diremos cuándo se envía una unidad. Si alguien está en peligro, llame también por teléfono.',
    update: (n) => `Novedades de su aviso · ${n}`,
    changed: 'Su aviso ha cambiado de estado.',
    steps: {
      reported: 'El centro de despacho tiene su aviso.',
      dispatched: 'Se ha enviado una unidad.',
      responding: 'La unidad está en camino.',
      on_scene: 'La unidad ha llegado al lugar.',
      resolved: 'La emergencia ha terminado.',
      closed: 'La emergencia ha terminado.',
    },
    finished: (n) => `Emergencia terminada · ${n}`,
    finishedText: 'La emergencia ha terminado. Gracias por avisar.',
    joined: (n) => `Aviso unido a otro · ${n}`,
    joinedText: (main) => `Varias personas avisaron de lo mismo: su aviso sigue en el incidente ${main}.`,
  },
  en: {
    received: (n) => `Report received · ${n}`,
    receivedText: 'The dispatch centre has your report. We will tell you when a unit is sent. If someone is in danger, telephone as well.',
    update: (n) => `News of your report · ${n}`,
    changed: 'The status of your report has changed.',
    steps: {
      reported: 'The dispatch centre has your report.',
      dispatched: 'A unit has been sent.',
      responding: 'The unit is on its way.',
      on_scene: 'The unit has arrived.',
      resolved: 'The emergency is over.',
      closed: 'The emergency is over.',
    },
    finished: (n) => `Emergency over · ${n}`,
    finishedText: 'The emergency is over. Thank you for reporting it.',
    joined: (n) => `Report joined to another · ${n}`,
    joinedText: (main) => `Several people reported the same thing: your report continues as incident ${main}.`,
  },
  fr: {
    received: (n) => `Signalement reçu · ${n}`,
    receivedText: "Le centre de répartition a votre signalement. Nous vous dirons quand une unité est envoyée. Si quelqu'un est en danger, téléphonez aussi.",
    update: (n) => `Nouvelles de votre signalement · ${n}`,
    changed: "L'état de votre signalement a changé.",
    steps: {
      reported: 'Le centre de répartition a votre signalement.',
      dispatched: 'Une unité a été envoyée.',
      responding: "L'unité est en route.",
      on_scene: "L'unité est arrivée sur place.",
      resolved: "L'urgence est terminée.",
      closed: "L'urgence est terminée.",
    },
    finished: (n) => `Urgence terminée · ${n}`,
    finishedText: "L'urgence est terminée. Merci de l'avoir signalée.",
    joined: (n) => `Signalement joint à un autre · ${n}`,
    joinedText: (main) => `Plusieurs personnes ont signalé la même chose : votre signalement continue dans l'incident ${main}.`,
  },
};

const textsFor = (language: string | null): ReporterTexts => TEXTS[(language ?? '').slice(0, 2)] ?? TEXTS.es;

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
