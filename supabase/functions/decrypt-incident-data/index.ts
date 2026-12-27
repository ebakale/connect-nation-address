import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.55.0";

// Lets emergency staff read the sensitive parts of emergency reports: what the
// caller said, how to reach them and where they are. process-emergency-alert
// stores these only encrypted (AES-256-GCM); every read is logged.
//
// Dispatchers read every incident. Each service reads the incidents it attends,
// with the caller's name and contact only while the incident is open. The centre
// manager reads none of it (incident_access, migration 20270108120000).

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STAFF_ROLES = ['police_operator', 'police_dispatcher', 'police_supervisor', 'admin'];
const MAX_INCIDENTS = 100;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// The key is the first 32 characters of ENCRYPTION_KEY, as in process-emergency-alert
let keyPromise: Promise<CryptoKey> | null = null;
function getKey(): Promise<CryptoKey> {
  const keyText = Deno.env.get('ENCRYPTION_KEY');
  if (!keyText || keyText.length < 32) throw new Error('ENCRYPTION_KEY must be set and at least 32 characters');
  keyPromise ??= crypto.subtle.importKey(
    'raw', new TextEncoder().encode(keyText.slice(0, 32)), { name: 'AES-GCM' }, false, ['decrypt'],
  );
  return keyPromise;
}

const isReadable = (text: string) => /^[\p{L}\p{N}\p{P}\p{S}\p{Zs}\n\r\t]*$/u.test(text);

/**
 * Reads one stored value. Values written by process-emergency-alert are
 * base64(iv + AES-GCM ciphertext). Older rows may hold plain base64 text or
 * plain text (the old phone-call dialog), which are returned as they are.
 */
async function readValue(stored: string | null): Promise<string | null> {
  if (!stored) return null;
  let bytes: Uint8Array | null = null;
  try {
    bytes = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
  } catch {
    return isReadable(stored) ? stored : null;
  }
  if (bytes.length > 12 + 16) {
    try {
      const plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: bytes.slice(0, 12) }, await getKey(), bytes.slice(12),
      );
      return new TextDecoder().decode(plain);
    } catch {
      // Not AES-GCM with this key: fall through to the older formats
    }
  }
  const decoded = new TextDecoder().decode(bytes);
  if (isReadable(decoded)) return decoded;
  return isReadable(stored) ? stored : null;
}

const toNumber = (text: string | null) => {
  if (text === null) return null;
  const n = parseFloat(text);
  return Number.isFinite(n) ? n : null;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Authorization header required' }, 401);
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return json({ error: 'Invalid authorization' }, 401);

    const { data: userRoles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
    if (!userRoles?.some((r: { role: string }) => STAFF_ROLES.includes(r.role))) {
      return json({ error: 'Insufficient permissions' }, 403);
    }

    // One incident ({ incidentId }) or several at once ({ incidentIds })
    const body = await req.json();
    const ids: string[] = Array.isArray(body.incidentIds) ? body.incidentIds : body.incidentId ? [body.incidentId] : [];
    const uniqueIds = [...new Set(ids.filter((id) => typeof id === 'string'))];
    if (uniqueIds.length === 0) return json({ error: 'incidentId or incidentIds required' }, 400);
    if (uniqueIds.length > MAX_INCIDENTS) return json({ error: `At most ${MAX_INCIDENTS} incidents at a time` }, 400);

    const { data: access, error: accessError } = await supabase
      .rpc('incident_access', { p_user: user.id, p_incidents: uniqueIds });
    if (accessError) throw accessError;
    type Access = { id: string; can_read_details: boolean; can_read_caller: boolean };
    const readable = new Map(((access ?? []) as Access[]).filter((a) => a.can_read_details).map((a) => [a.id, a]));
    if (readable.size === 0) return json({ error: 'These incidents belong to another service' }, 403);

    const { data: rows, error } = await supabase
      .from('emergency_incidents')
      .select('id, reporter_id, encrypted_message, encrypted_contact_info, encrypted_latitude, encrypted_longitude, encrypted_address')
      .in('id', [...readable.keys()]);
    if (error) throw error;

    // The caller's name, for reports sent from an account
    const reporterIds = (rows ?? []).filter((r) => r.reporter_id && readable.get(r.id)?.can_read_caller).map((r) => r.reporter_id);
    const { data: reporters } = reporterIds.length
      ? await supabase.from('profiles').select('user_id, full_name, email').in('user_id', reporterIds)
      : { data: [] };
    const reporterOf = new Map((reporters ?? []).map((p: any) => [p.user_id, p]));

    const incidents: Record<string, unknown> = {};
    for (const row of rows ?? []) {
      const caller = readable.get(row.id)?.can_read_caller === true;
      const reporter = caller ? reporterOf.get(row.reporter_id) : undefined;
      incidents[row.id] = {
        message: await readValue(row.encrypted_message),
        contact_info: caller ? await readValue(row.encrypted_contact_info) : null,
        reporter_name: reporter?.full_name ?? null,
        reporter_email: reporter?.email ?? null,
        latitude: toNumber(await readValue(row.encrypted_latitude)),
        longitude: toNumber(await readValue(row.encrypted_longitude)),
        address: await readValue(row.encrypted_address),
      };
    }

    // Log every read for the audit trail
    if (rows?.length) {
      const at = new Date().toISOString();
      const { error: logError } = await supabase.from('emergency_incident_logs').insert(
        rows.map((row: { id: string }) => ({
          incident_id: row.id,
          user_id: user.id,
          action: 'data_accessed',
          details: { access_type: 'decrypt_sensitive_data', timestamp: at },
        })),
      );
      if (logError) console.error('Failed to log decrypt access:', logError);
    }

    // Single-incident callers get { incident }, as before
    return json(body.incidentId && !body.incidentIds
      ? { success: true, incident: incidents[body.incidentId] ?? null }
      : { success: true, incidents });
  } catch (error) {
    console.error('Error decrypting incident data:', error);
    return json({ error: 'Failed to decrypt incident data' }, 500);
  }
});
