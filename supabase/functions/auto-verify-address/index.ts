// Checks address requests against clear rules and records the result for the
// reviewer. It never approves, rejects or flags a request: a verifier,
// registrar or administrator always decides. The rules are in rules.ts.
//
// Body: { requestId } for one request, or { mode: 'batch', requestIds? } for
// several (without ids: up to 10 pending requests not checked yet).
// Only verifiers, registrars and administrators may call it.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.55.0';
import { checkRequest, type AddressCheck, type CheckLevel } from './rules.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const MAX_BATCH = 50;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Who is calling, and may they review address requests?
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Sign in to check address requests' }, 401);
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: 'Sign in to check address requests' }, 401);
    const { data: allowed, error: roleError } = await admin.rpc('can_approve_address_requests', { _user_id: user.id });
    if (roleError) throw roleError;
    if (allowed !== true) return json({ error: 'Only verifiers, registrars and administrators can check address requests' }, 403);

    const body = await req.json().catch(() => ({}));
    const { requestId, mode = 'single', requestIds } = body ?? {};

    if (mode === 'batch') {
      const ids = Array.isArray(requestIds) ? requestIds.filter((x: unknown) => typeof x === 'string').slice(0, MAX_BATCH) : [];
      let query = admin.from('address_requests').select('*').eq('status', 'pending');
      query = ids.length > 0 ? query.in('id', ids) : query.is('auto_verified_at', null).order('created_at', { ascending: true }).limit(10);
      const { data: requests, error } = await query;
      if (error) throw error;

      const counts: Record<CheckLevel, number> = { ok: 0, review: 0, problem: 0 };
      const results: Array<{ requestId: string; level: CheckLevel | 'error' }> = [];
      for (const request of requests ?? []) {
        try {
          const check = await checkAndSave(admin, request, user.id);
          counts[check.level]++;
          results.push({ requestId: request.id, level: check.level });
        } catch (e) {
          console.error('Check failed for', request.id, e);
          results.push({ requestId: request.id, level: 'error' });
        }
      }
      return json({ checked: results.filter((r) => r.level !== 'error').length, ...counts, results });
    }

    if (typeof requestId !== 'string') return json({ error: 'requestId is required' }, 400);
    const { data: request, error } = await admin
      .from('address_requests')
      .select('*')
      .eq('id', requestId)
      .eq('status', 'pending')
      .maybeSingle();
    if (error) throw error;
    if (!request) return json({ error: 'Request not found or not pending' }, 404);

    const check = await checkAndSave(admin, request, user.id);
    return json({ requestId, check });
  } catch (error) {
    console.error('Error in auto-verify-address:', error);
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});

// deno-lint-ignore no-explicit-any
async function checkAndSave(admin: any, request: any, checkedBy: string): Promise<AddressCheck> {
  let duplicates = null;
  if (request.latitude !== null && request.longitude !== null) {
    const { data, error } = await admin.rpc('check_address_duplicates', {
      p_latitude: request.latitude,
      p_longitude: request.longitude,
      p_street: request.street,
      p_city: request.city,
      p_region: request.region,
      p_country: request.country,
    });
    if (error) console.error('Duplicate search failed for', request.id, error);
    else duplicates = data;
  }

  const check = checkRequest(request, duplicates, checkedBy);
  // Only the check's own fields: verification_analysis holds other data, such
  // as a business's organisation details, and must not be overwritten.
  // The old score is cleared, so no earlier AI score is shown next to the result.
  const { error } = await admin
    .from('address_requests')
    .update({
      auto_verification_analysis: { ...check, duplicateCheck: duplicates },
      auto_verification_score: null,
      auto_verified_at: check.checkedAt,
      requires_manual_review: true,
    })
    .eq('id', request.id)
    .eq('status', 'pending');
  if (error) throw error;
  return check;
}
