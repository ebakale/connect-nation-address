import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create a Supabase client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { operation, userId, data, userData } = await req.json()

    // Verify the requesting user has admin access
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user has admin role
    const { data: userRoles } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
    
    // System admins manage every account. Each area's lead manages that area's
    // staff only: registry (NDAA) admins, postal supervisors, the country-wide
    // supervisor of each emergency service and the dispatch centre manager.
    // Emergency roles go by service (can_manage_emergency_role, migration 20270108120000).
    const callerRoles: string[] = (userRoles || []).map((r: any) => r.role)
    const isSystemAdmin = callerRoles.includes('admin')
    const manageable = new Set<string>([
      ...(callerRoles.includes('ndaa_admin') ? REGISTRY_ROLES : []),
      ...(callerRoles.includes('postal_supervisor') ? POSTAL_ROLES : []),
    ])

    const leadsEmergencyStaff = await managesEmergencyRole(supabaseAdmin, user.id, 'police_dispatcher', null)
      || (await supabaseAdmin.rpc('national_supervisor_service', { p_user: user.id })).data != null

    if (!isSystemAdmin && manageable.size === 0 && !leadsEmergencyStaff) {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!isSystemAdmin) {
      const allowed = operation === 'createUser'
        ? manageable.has(userData?.role) || await managesEmergencyRole(supabaseAdmin, user.id, userData?.role, userData?.service)
        : await holdsOnlyManageableRoles(supabaseAdmin, user.id, userId, manageable)
      if (!allowed) {
        return new Response(
          JSON.stringify({ error: 'You can only manage staff in your own area' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    let result
    switch (operation) {
      case 'createUser': {
        // Create user in auth
        const { data: newUser, error: signUpError } = await supabaseAdmin.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true // Auto-confirm email
        })

        if (signUpError) throw signUpError

        try {
          // The database already made the profile and the citizen role when the
          // account was created (handle_new_user), so both are completed, not repeated
          const { error: profileInsertError } = await supabaseAdmin
            .from('profiles')
            .upsert({
              user_id: newUser.user.id,
              full_name: userData.full_name,
              email: userData.email,
              organization: userData.organization,
              phone: userData.phone
            }, { onConflict: 'user_id' })

          if (profileInsertError) throw profileInsertError

          // Assign role
          const { data: roleData, error: roleError } = await supabaseAdmin
            .from('user_roles')
            .upsert({
              user_id: newUser.user.id,
              role: userData.role,
              // Emergency responders and supervisors belong to one service
              ...(userData.service ? { service: userData.service } : {})
            }, { onConflict: 'user_id,role' })
            .select('id')
            .single()

          if (roleError) throw roleError

          // Add scope if provided
          if (roleData && userData.scope_type && userData.scope_value) {
            const { error: scopeError } = await supabaseAdmin
              .from('user_role_metadata')
              .insert({
                user_role_id: roleData.id,
                scope_type: userData.scope_type,
                scope_value: userData.scope_value
              })

            if (scopeError) throw scopeError
          }
        } catch (error) {
          // Not half an account: otherwise trying again says the email is taken
          await supabaseAdmin.auth.admin.deleteUser(newUser.user.id)
          throw error
        }

        result = { 
          success: true, 
          message: 'User created successfully',
          user_id: newUser.user.id
        }
        break
      }

      case 'updateUser': {
        // Update user in auth
        if (data.password) {
          const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(
            userId,
            { password: data.password }
          )
          if (passwordError) throw passwordError
        }

        if (data.email) {
          const { error: emailError } = await supabaseAdmin.auth.admin.updateUserById(
            userId,
            { email: data.email }
          )
          if (emailError) throw emailError
        }

        // Update profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .update({
            full_name: data.full_name,
            email: data.email,
            organization: data.organization,
            phone: data.phone
          })
          .eq('user_id', userId)

        if (profileError) throw profileError
        
        result = { success: true, message: 'User updated successfully' }
        break
      }

      case 'deleteUser': {
        if (userId === user.id) throw new Error('You cannot delete your own account')
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)
        if (deleteError) throw deleteError
        
        result = { success: true, message: 'User deleted successfully' }
        break
      }

      default:
        throw new Error('Invalid operation')
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Admin operation error:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// The roles each area's lead may give out, change or remove
const EMERGENCY_ROLES = ['police_operator', 'police_dispatcher', 'police_supervisor']
const REGISTRY_ROLES = ['field_agent', 'verifier', 'registrar', 'ndaa_admin']
const POSTAL_ROLES = ['postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor']

// Whether the caller may give out this emergency role in this service
async function managesEmergencyRole(client: any, callerId: string, role: string, service: string | null | undefined): Promise<boolean> {
  if (!EMERGENCY_ROLES.includes(role)) return false
  const { data, error } = await client.rpc('can_manage_emergency_role', { p_user: callerId, p_role: role, p_service: service ?? null })
  if (error) console.error('can_manage_emergency_role failed:', error)
  return data === true
}

// Whether a user holds at least one role the caller manages and nothing beyond
// them and the roles every account has
async function holdsOnlyManageableRoles(client: any, callerId: string, userId: string, manageable: Set<string>): Promise<boolean> {
  if (!userId) return false
  const { data } = await client.from('user_roles').select('role, service').eq('user_id', userId)
  let managed = 0
  for (const r of (data || []) as { role: string; service: string | null }[]) {
    if (manageable.has(r.role) || await managesEmergencyRole(client, callerId, r.role, r.service)) managed++
    else if (r.role !== 'citizen' && r.role !== 'user') return false
  }
  return managed > 0
}
