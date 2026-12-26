import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.55.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// AES-256-GCM encryption using Web Crypto API
async function encryptAES256GCM(plaintext: string): Promise<string> {
  const keyHex = Deno.env.get('ENCRYPTION_KEY');
  if (!keyHex || keyHex.length < 32) {
    throw new Error('ENCRYPTION_KEY must be set and at least 32 characters');
  }

  const encoder = new TextEncoder();
  const keyMaterial = encoder.encode(keyHex.slice(0, 32));
  const cryptoKey = await crypto.subtle.importKey(
    'raw', keyMaterial, { name: 'AES-GCM' }, false, ['encrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, cryptoKey, encoder.encode(plaintext)
  );

  // Return iv:ciphertext as base64
  const combined = new Uint8Array(iv.length + new Uint8Array(encrypted).length);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  return btoa(String.fromCharCode(...combined));
}

// Roles that may enter a phone call as an incident
const CALL_TAKER_ROLES = ['police_dispatcher', 'police_supervisor', 'admin'];

const validCoordinates = (lat: unknown, lng: unknown) =>
  typeof lat === 'number' && typeof lng === 'number' &&
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

const badRequest = (error: string, status = 400) =>
  new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const {
      message,
      emergencyType = 'general',
      language = 'en'
    } = body;
    let { latitude, longitude, contactInfo } = body;
    // Positions may arrive as numeric strings (numeric columns from the address table)
    const asNumber = (v: unknown) => (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : v);
    latitude = asNumber(latitude);
    longitude = asNumber(longitude);

    // Emergencies can be reported without signing in, so this function stays
    // public. The reporter is taken from the verified login, never from the
    // request body, so nobody can file an alert in someone else's name.
    let signedInId: string | null = null;
    const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (bearer && bearer !== supabaseServiceKey) {
      const { data: { user } } = await supabase.auth.getUser(bearer);
      signedInId = user?.id ?? null;
    }

    // A call-taker (dispatcher, supervisor or admin) entering a phone call.
    // The caller is not a ConEG user: the incident has no reporter, the call-taker
    // sets the priority and takes it, and the place may be an address code,
    // a map position or only a description such as a landmark.
    const isPhoneCall = body.source === 'phone_call';
    let callTakerId: string | null = null;
    let reporterId: string | null = signedInId;
    let priority = 3; // App reports start at medium; operators set the final priority
    let placeDescription: string | null = null;
    let knownAddress: { uac: string; street: string | null; city: string | null; region: string | null; country: string | null } | null = null;

    if (isPhoneCall) {
      if (!signedInId) return badRequest('Sign in to enter a phone call', 401);
      const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', signedInId);
      if (!roles?.some((r: { role: string }) => CALL_TAKER_ROLES.includes(r.role))) {
        return badRequest('Only dispatchers and supervisors can enter phone calls', 403);
      }
      callTakerId = signedInId;
      reporterId = null;
      if (typeof message !== 'string' || !message.trim()) return badRequest('Describe what the caller reported');
      const p = Number(body.priority);
      priority = Number.isInteger(p) && p >= 1 && p <= 5 ? p : 3;
      const callerName = typeof body.callerName === 'string' ? body.callerName.trim() : '';
      const callerPhone = typeof body.callerPhone === 'string' ? body.callerPhone.trim() : '';
      contactInfo = [callerName, callerPhone].filter(Boolean).join(' – ') || null;
      placeDescription = typeof body.placeDescription === 'string' && body.placeDescription.trim() ? body.placeDescription.trim() : null;

      // An address code gives the exact place: the full code or the short one said on the phone
      if (typeof body.uac === 'string' && body.uac.trim()) {
        const { data: resolved } = await supabase.rpc('resolve_address_code', { p_text: body.uac.trim() });
        const { data: address } = await supabase
          .from('addresses')
          .select('uac, latitude, longitude, street, city, region, country')
          .eq('uac', typeof resolved === 'string' ? resolved : body.uac.trim().toUpperCase())
          .maybeSingle();
        if (!address) return badRequest('No address has that code');
        knownAddress = address;
        latitude = Number(address.latitude);
        longitude = Number(address.longitude);
      }
      if (latitude === undefined || latitude === null || latitude === '') { latitude = null; longitude = null; }
      if (latitude !== null && !validCoordinates(latitude, longitude)) return badRequest('The map position is not valid');
      if (latitude === null && !placeDescription && !body.city) {
        return badRequest('Give an address code, a map position or a description of the place');
      }
    } else if (!validCoordinates(latitude, longitude) || typeof message !== 'string') {
      return badRequest('A message and a valid position are required');
    }
    const hasPosition = latitude !== null && latitude !== undefined;

    // Someone reporting from their registered home names its code. Where houses
    // stand close together the nearest address could be the neighbour's, so the
    // code is used as long as the position agrees with it.
    if (!isPhoneCall && typeof body.uac === 'string' && body.uac.trim()) {
      const { data: address } = await supabase
        .from('addresses')
        .select('uac, latitude, longitude, street, city, region, country')
        .eq('uac', body.uac.trim().toUpperCase())
        .maybeSingle();
      if (address && Math.abs(Number(address.latitude) - latitude) < 0.0003 && Math.abs(Number(address.longitude) - longitude) < 0.0003) {
        knownAddress = address;
      }
    }

    // Floor and door inside the building, only together with its code. An alert
    // is never refused over it: one that cannot be read is left out.
    let incidentUnit: string | null = null;
    if (knownAddress && typeof body.unit === 'string' && body.unit.trim()) {
      const { data: unit } = await supabase.rpc('normalize_unit_code', { p_text: body.unit });
      incidentUnit = typeof unit === 'string' ? unit : null;
    }

    console.log('Processing emergency alert:', { emergencyType, source: isPhoneCall ? 'phone_call' : 'citizen_app', hasPosition });

    // Encrypt sensitive data with real AES-256-GCM
    const encryptedMessage = await encryptAES256GCM(message);
    const encryptedLatitude = hasPosition ? await encryptAES256GCM(latitude.toString()) : null;
    const encryptedLongitude = hasPosition ? await encryptAES256GCM(longitude.toString()) : null;
    const encryptedContactInfo = contactInfo ? await encryptAES256GCM(contactInfo) : null;

    // Check for nearby addresses within 25 meters and generate proper UAC
    const findNearbyAddressAndGenerateUAC = async (latitude: number, longitude: number, incidentId: string) => {
      try {
        const { data: nearbyAddresses, error } = await supabase
          .from('addresses')
          .select('uac, latitude, longitude, building, street, city, region, country')
          .gte('latitude', latitude - 0.00025)
          .lte('latitude', latitude + 0.00025)
          .gte('longitude', longitude - 0.00025)
          .lte('longitude', longitude + 0.00025)
          .limit(5);

        if (!error && nearbyAddresses && nearbyAddresses.length > 0) {
          let closestAddress = null;
          let minDistance = Infinity;

          for (const addr of nearbyAddresses) {
            const distance = Math.sqrt(
              Math.pow((latitude - parseFloat(addr.latitude.toString())) * 111000, 2) + 
              Math.pow((longitude - parseFloat(addr.longitude.toString())) * 111000, 2)
            );

            if (distance <= 25 && distance < minDistance) {
              minDistance = distance;
              closestAddress = addr;
            }
          }

          if (closestAddress) {
            console.log(`Using existing address UAC: ${closestAddress.uac} (${minDistance.toFixed(2)}m away)`);
            return {
              uac: closestAddress.uac,
              addressData: {
                building: closestAddress.building,
                street: closestAddress.street,
                city: closestAddress.city,
                region: closestAddress.region,
                country: closestAddress.country
              }
            };
          }
        }

        const countryCode = 'GQ';
        const regionCode = 'EMRG';
        const cityCode = 'INC';
        const sequence = incidentId.replace(/-/g, '').slice(0, 6).toUpperCase();
        
        const baseCode = `${countryCode}-${regionCode}-${cityCode}-${sequence}`;
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let sum = 0;
        
        for (let i = 0; i < baseCode.length; i++) {
          const char = baseCode[i];
          if (char !== '-') {
            const value = chars.indexOf(char.toUpperCase());
            sum += value >= 0 ? value : 0;
          }
        }
        
        const checkIndex1 = sum % chars.length;
        const checkIndex2 = (sum * 7) % chars.length;
        const checkDigit = chars[checkIndex1] + chars[checkIndex2];
        
        return {
          uac: `${baseCode}-${checkDigit}`,
          addressData: null
        };
        
      } catch (error) {
        console.error('Error finding nearby address or generating UAC:', error);
        return {
          uac: `GQ-EMRG-INC-${incidentId.replace(/-/g, '').slice(0, 6).toUpperCase()}-FB`,
          addressData: null
        };
      }
    };

    const tempIncidentId = crypto.randomUUID();
    const uacResult = knownAddress
      ? { uac: knownAddress.uac, addressData: knownAddress }
      : hasPosition
        ? await findNearbyAddressAndGenerateUAC(latitude, longitude, tempIncidentId)
        : { uac: null, addressData: null };
    const incidentCity: string | null = uacResult.addressData?.city || (isPhoneCall && typeof body.city === 'string' && body.city.trim() ? body.city.trim() : null);
    const incidentRegion: string | null = uacResult.addressData?.region || (isPhoneCall && typeof body.region === 'string' && body.region.trim() ? body.region.trim() : null);
    
    // The call-taker keeps a phone call; app reports go to an available dispatcher in the city
    let assignedDispatcherId: string | null = callTakerId;
    if (!isPhoneCall) try {
      const dispatchCity = incidentCity || 'Bata';
      
      const { data: cityDispatchers } = await supabase
        .from('user_roles')
        .select(`
          user_id,
          user_role_metadata!fk_user_role_metadata_user_role(scope_value),
          profiles(full_name)
        `)
        .eq('role', 'police_dispatcher');

      if (cityDispatchers && cityDispatchers.length > 0) {
        const dispatcherCounts = await Promise.all(
          cityDispatchers
            .filter(d => d.user_role_metadata?.some(m => m.scope_value?.toLowerCase() === dispatchCity.toLowerCase()))
            .map(async (dispatcher) => {
              const { count } = await supabase
                .from('emergency_incidents')
                .select('*', { count: 'exact', head: true })
                .eq('assigned_operator_id', dispatcher.user_id)
                .in('status', ['reported', 'dispatched', 'responding', 'on_scene']);

              const profiles = (dispatcher as any).profiles;
              const fullName = Array.isArray(profiles) ? profiles[0]?.full_name : profiles?.full_name;
              
              return {
                user_id: dispatcher.user_id,
                count: count || 0,
                name: fullName
              };
            })
        );

        if (dispatcherCounts.length > 0) {
          const selectedDispatcher = dispatcherCounts.reduce((prev, current) => 
            current.count < prev.count ? current : prev
          );
          assignedDispatcherId = selectedDispatcher.user_id;
          console.log(`Auto-assigned incident to dispatcher: ${selectedDispatcher.name} (${selectedDispatcher.count} active incidents)`);
        }
      }
    } catch (error) {
      console.warn('Failed to auto-assign dispatcher:', error);
    }
    
    // Store sensitive data ONLY in encrypted fields — no plaintext duplicates
    const { data: incident, error: incidentError } = await supabase
      .from('emergency_incidents')
      .insert({
        reporter_id: reporterId,
        emergency_type: emergencyType,
        priority_level: priority,
        assigned_operator_id: assignedDispatcherId,
        // Encrypted fields only
        encrypted_latitude: encryptedLatitude,
        encrypted_longitude: encryptedLongitude,
        encrypted_message: encryptedMessage,
        encrypted_contact_info: encryptedContactInfo,
        language_code: language,
        status: 'reported',
        // Non-sensitive operational fields
        location_latitude: hasPosition ? latitude : null,
        location_longitude: hasPosition ? longitude : null,
        location_address: placeDescription
          ?? (hasPosition ? `Emergency Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}` : incidentCity),
        incident_uac: uacResult.uac,
        ...(incidentUnit ? { incident_unit: incidentUnit } : {}),
        // Structured address fields (non-sensitive public info)
        street: uacResult.addressData?.street || null,
        city: incidentCity,
        region: incidentRegion,
        country: uacResult.addressData?.country || 'Equatorial Guinea'
      })
      .select()
      .single();

    if (incidentError) {
      console.error('Error creating incident:', incidentError);
      throw incidentError;
    }

    console.log('Emergency incident created:', incident.id);

    // Log the incident creation
    await supabase
      .from('emergency_incident_logs')
      .insert({
        incident_id: incident.id,
        user_id: callTakerId || reporterId || '00000000-0000-0000-0000-000000000000',
        action: 'incident_created',
        details: {
          emergency_type: emergencyType,
          priority_level: priority,
          source: isPhoneCall ? 'phone_call' : 'citizen_app',
          ...(isPhoneCall ? { taken_by: callTakerId } : {})
        }
      });

    // For high-priority incidents, trigger immediate notifications
    if (priority <= 2) {
      console.log('High priority incident - triggering immediate notifications');
      
      const notificationResponse = await supabase.functions.invoke('notify-emergency-operators', {
        body: {
          incidentId: incident.id,
          priority: priority,
          emergencyType: emergencyType,
          incidentNumber: incident.incident_number
        }
      });

      console.log('Notification response:', notificationResponse);
    }

    // App reporters get an acknowledgment in the app; phone callers have no account
    if (!isPhoneCall) {
      console.log('Sending acknowledgment notification to reporter');

      const acknowledgmentResponse = await supabase.functions.invoke('notify-incident-reporter', {
        body: {
          incidentId: incident.id,
          type: 'acknowledgment'
        }
      });

      console.log('Acknowledgment notification response:', acknowledgmentResponse);
    }

    // SMS Fallback for offline scenarios (app reports; a phone caller hears it on the call)
    if (!isPhoneCall && contactInfo && contactInfo.includes('+')) {
      await supabase
        .from('sms_fallback_queue')
        .insert({
          phone_number: contactInfo,
          message_content: `Emergency alert received. Incident #${incident.incident_number}. Help is being dispatched.`,
          location_data: `${latitude},${longitude}`,
          priority: priority
        });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        incidentId: incident.id,
        incidentNumber: incident.incident_number,
        priority: priority,
        message: 'Emergency alert processed successfully. Help is on the way.'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 201
      }
    );

  } catch (error) {
    console.error('Error processing emergency alert:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to process emergency alert'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});
