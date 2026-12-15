// Answers texts sent to the ConEG number: someone sends an address code
// (MAL 4821 7, GQ-BN-MAL-001A00-AB) and gets the address and a map link back.
// The reply, limits and log are in the database (sms_address_lookup, see the
// SMS address lookup migration); this function only checks the text came
// from Twilio and passes the reply back as TwiML.
//
// Twilio setup: Phone Numbers → your number → Messaging → "A message comes
// in": Webhook, HTTP POST, https://<project>.supabase.co/functions/v1/sms-inbound
//
// Secrets (Supabase → Edge Functions → Secrets):
//   TWILIO_AUTH_TOKEN (already set for sending), and optionally
//   SMS_INBOUND_URL if Twilio calls another address than the one above
// Without TWILIO_AUTH_TOKEN every request is refused: texts cannot be checked.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const twiml = (message: string | null, status = 200) =>
  new Response(
    '<?xml version="1.0" encoding="UTF-8"?><Response>' +
      (message ? `<Message>${escapeXml(message)}</Message>` : '') +
      '</Response>',
    { status, headers: { 'Content-Type': 'text/xml; charset=utf-8' } },
  );

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// Twilio's signature: base64 HMAC-SHA1, keyed with the auth token, of the
// URL followed by every POST parameter name and value, sorted by name
export async function twilioSignature(token: string, url: string, params: URLSearchParams): Promise<string> {
  const names = Array.from(new Set(params.keys())).sort();
  let data = url;
  for (const name of names) for (const value of params.getAll(name)) data += name + value;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(token), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  let bin = '';
  for (const b of mac) bin += String.fromCharCode(b);
  return btoa(bin);
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  if (!token) {
    console.error('sms-inbound: TWILIO_AUTH_TOKEN is not set, refusing');
    return new Response('SMS not set up', { status: 503 });
  }

  const params = new URLSearchParams(await req.text());
  const url = Deno.env.get('SMS_INBOUND_URL') || `${Deno.env.get('SUPABASE_URL')}/functions/v1/sms-inbound`;
  const given = req.headers.get('X-Twilio-Signature') ?? '';
  if (!given || !sameText(given, await twilioSignature(token, url, params))) {
    console.warn('sms-inbound: bad or missing Twilio signature');
    return new Response('Forbidden', { status: 403 });
  }

  const from = params.get('From') ?? '';
  const body = params.get('Body') ?? '';

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await supabase.rpc('sms_address_lookup', { p_phone: from, p_text: body });
  if (error) {
    // Never the text or the number in the logs
    console.error('sms-inbound: lookup failed', error.code ?? '', error.message);
    return twiml('ConEG: servicio no disponible, intentelo mas tarde. / Service unavailable, try later.');
  }
  return twiml(typeof data === 'string' ? data : null);
});
