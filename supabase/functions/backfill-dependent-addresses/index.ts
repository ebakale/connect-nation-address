import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.55.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const caller = await requireCaller(req, ['admin', 'ndaa_admin'], { allowInternal: true });
    if (caller instanceof Response) return caller;

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting dependent address backfill...');

    // Get all active dependents
    const { data: dependents, error: dependentsError } = await supabase
      .from('household_dependents')
      .select('id, guardian_person_id, full_name')
      .eq('is_active', true)
      .eq('claimed_own_account', false);

    if (dependentsError) {
      console.error('Error fetching dependents:', dependentsError);
      throw dependentsError;
    }

    console.log(`Found ${dependents?.length || 0} active dependents`);

    let processed = 0;
    let alreadyHasAddress = 0;
    let assigned = 0;
    let noGuardianAddress = 0;
    let errors = 0;

    for (const dependent of dependents || []) {
      try {
        // Check if dependent already has an address
        const { data: existingAddress } = await supabase
          .from('citizen_address')
          .select('id')
          .eq('dependent_id', dependent.id)
          .maybeSingle();

        if (existingAddress) {
          console.log(`Dependent ${dependent.full_name} already has an address, skipping`);
          alreadyHasAddress++;
          processed++;
          continue;
        }

        // Get guardian's primary address
        const { data: guardianAddress, error: guardianAddressError } = await supabase
          .from('citizen_address')
          .select('*')
          .eq('person_id', dependent.guardian_person_id)
          .eq('address_kind', 'PRIMARY')
          .is('effective_to', null)
          .maybeSingle();

        if (guardianAddressError) {
          console.error(`Error fetching guardian address for ${dependent.full_name}:`, guardianAddressError);
          errors++;
          processed++;
          continue;
        }

        if (!guardianAddress) {
          console.log(`No guardian primary address found for dependent ${dependent.full_name}`);
          noGuardianAddress++;
          processed++;
          continue;
        }

        // Get guardian's user_id for created_by field
        const { data: guardianPerson } = await supabase
          .from('person')
          .select('auth_user_id')
          .eq('id', dependent.guardian_person_id)
          .single();

        // Assign guardian's address to dependent
        const { error: insertError } = await supabase
          .from('citizen_address')
          .insert({
            dependent_id: dependent.id,
            declared_by_guardian: true,
            guardian_person_id: dependent.guardian_person_id,
            address_kind: 'PRIMARY',
            scope: guardianAddress.scope,
            uac: guardianAddress.uac,
            unit_uac: guardianAddress.unit_uac || null,
            source: 'GUARDIAN_DECLARED',
            effective_from: new Date().toISOString().split('T')[0],
            status: 'SELF_DECLARED',
            created_by: guardianPerson?.auth_user_id || null
          });

        if (insertError) {
          console.error(`Error assigning address to ${dependent.full_name}:`, insertError);
          errors++;
        } else {
          console.log(`Successfully assigned address to ${dependent.full_name}`);
          assigned++;
        }

        processed++;
      } catch (error) {
        console.error(`Error processing dependent ${dependent.full_name}:`, error);
        errors++;
        processed++;
      }
    }

    const summary = {
      total_dependents: dependents?.length || 0,
      processed,
      already_has_address: alreadyHasAddress,
      addresses_assigned: assigned,
      no_guardian_address: noGuardianAddress,
      errors,
      timestamp: new Date().toISOString()
    };

    console.log('Backfill complete:', summary);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Dependent address backfill completed',
        summary
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Backfill error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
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
