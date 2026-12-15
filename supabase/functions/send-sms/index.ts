// Sends the text messages queued in sms_outbox, through Twilio.
//
// Called every minute by the database scheduler (see the arrival SMS
// migration). It takes no input: it only sends what the database queued, so
// calling it more often does no harm. Its answer holds counts, never numbers
// or texts.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and either
//   TWILIO_MESSAGING_SERVICE_SID or TWILIO_FROM (a number or sender name)
// Until they are set, messages are recorded as "SMS not set up" and not sent.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Queued {
  id: string;
  phone: string;
  body: string;
}

type Outcome = { outcome: 'sent'; id: string } | { outcome: 'failed' | 'skipped'; error: string; retry?: boolean };

async function sendThroughTwilio(message: Queued): Promise<Outcome> {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  const service = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
  const from = Deno.env.get('TWILIO_FROM');
  if (!sid || !token || (!service && !from)) {
    return { outcome: 'skipped', error: 'SMS not set up' };
  }

  const form = new URLSearchParams({ To: message.phone, Body: message.body });
  if (service) form.set('MessagingServiceSid', service);
  else form.set('From', from!);

  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${sid}:${token}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok && result.sid) {
      return { outcome: 'sent', id: String(result.sid) };
    }
    // Twilio's own reason, e.g. 21211 "invalid To number"; 4xx will not get better by retrying
    const reason = `Twilio ${response.status}${result.code ? ` (${result.code})` : ''}: ${result.message ?? 'no reason given'}`;
    const permanent = response.status >= 400 && response.status < 500 && response.status !== 429;
    return { outcome: 'failed', error: reason, retry: !permanent };
  } catch (error) {
    return { outcome: 'failed', error: error instanceof Error ? error.message : 'Network error' };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const counts = { sent: 0, failed: 0, skipped: 0 };

    // A few batches per call, so a busy minute still empties the queue
    for (let round = 0; round < 5; round++) {
      const { data: batch, error } = await supabase.rpc('claim_sms_batch', { p_limit: 20 });
      if (error) throw error;
      const messages = (batch ?? []) as Queued[];
      if (messages.length === 0) break;

      for (const message of messages) {
        const result = await sendThroughTwilio(message);
        const { error: finishError } = await supabase.rpc('finish_sms', {
          p_id: message.id,
          p_outcome: result.outcome,
          p_provider_message_id: result.outcome === 'sent' ? result.id : null,
          p_error: result.outcome === 'sent' ? null : result.error,
          p_retry: result.outcome === 'failed' ? result.retry ?? true : true,
        });
        if (finishError) console.error('Could not record the outcome of a message:', finishError.message);
        counts[result.outcome]++;
      }
    }

    if (counts.sent + counts.failed + counts.skipped > 0) {
      console.log(`Text messages: ${counts.sent} sent, ${counts.failed} to retry or failed, ${counts.skipped} not sent`);
    }
    return new Response(JSON.stringify({ success: true, ...counts }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('send-sms error:', error);
    return new Response(JSON.stringify({ success: false, error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
