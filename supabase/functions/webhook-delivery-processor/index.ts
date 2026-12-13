import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.55.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WebhookDelivery {
  id: string;
  url: string;
  event_type: string;
  payload: any;
  attempts: number;
  max_attempts: number;
  status: string;
  last_error?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  try {
    const caller = await requireCaller(req, ['admin', 'ndaa_admin'], { allowInternal: true });
    if (caller instanceof Response) return caller;

    console.log('Starting webhook delivery processor...');

    // Get pending webhook deliveries
    const { data: pendingDeliveries, error: fetchError } = await supabase
      .from('webhook_delivery')
      .select('*')
      .eq('status', 'PENDING')
      .lte('next_retry_at', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(50);

    if (fetchError) {
      console.error('Error fetching pending deliveries:', fetchError);
      throw fetchError;
    }

    const results = {
      processed: 0,
      successful: 0,
      failed: 0,
      retries: 0
    };

    for (const delivery of pendingDeliveries || []) {
      results.processed++;
      
      try {
        console.log(`Processing webhook delivery ${delivery.id} to ${delivery.url}`);
        
        const success = await deliverWebhook(delivery);
        
        if (success) {
          results.successful++;
          // Mark as delivered
          await supabase
            .from('webhook_delivery')
            .update({
              status: 'DELIVERED',
              delivered_at: new Date().toISOString()
            })
            .eq('id', delivery.id);
            
          console.log(`Webhook ${delivery.id} delivered successfully`);
        } else {
          results.failed++;
          const newAttempts = delivery.attempts + 1;
          
          if (newAttempts >= delivery.max_attempts) {
            // Mark as failed permanently
            await supabase
              .from('webhook_delivery')
              .update({
                status: 'FAILED',
                attempts: newAttempts
              })
              .eq('id', delivery.id);
              
            console.log(`Webhook ${delivery.id} failed permanently after ${newAttempts} attempts`);
          } else {
            results.retries++;
            // Schedule retry with exponential backoff
            const nextRetryAt = new Date(Date.now() + Math.pow(2, newAttempts) * 60000);
            
            await supabase
              .from('webhook_delivery')
              .update({
                attempts: newAttempts,
                next_retry_at: nextRetryAt.toISOString()
              })
              .eq('id', delivery.id);
              
            console.log(`Webhook ${delivery.id} scheduled for retry ${newAttempts} at ${nextRetryAt}`);
          }
        }
      } catch (error) {
        console.error(`Error processing webhook ${delivery.id}:`, error);
        results.failed++;
        
        // Update with error details
        await supabase
          .from('webhook_delivery')
          .update({
            attempts: delivery.attempts + 1,
            last_error: (error instanceof Error ? error.message : String(error)),
            next_retry_at: new Date(Date.now() + 300000).toISOString() // 5 minutes
          })
          .eq('id', delivery.id);
      }
    }

    console.log('Webhook delivery processor completed:', results);

    return new Response(JSON.stringify({
      success: true,
      results
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Webhook delivery processor error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: (error instanceof Error ? error.message : String(error))
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function deliverWebhook(delivery: WebhookDelivery): Promise<boolean> {
  try {
    const response = await fetch(delivery.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'ConnectNation-Webhook/1.0',
        'X-Event-Type': delivery.event_type,
        'X-Delivery-ID': delivery.id,
        'X-Attempt': (delivery.attempts + 1).toString()
      },
      body: JSON.stringify(delivery.payload),
    });

    console.log(`Webhook response: ${response.status} ${response.statusText}`);
    
    // Consider 2xx status codes as successful
    return response.ok;
    
  } catch (error) {
    console.error(`Webhook delivery failed:`, error);
    return false;
  }
}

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
