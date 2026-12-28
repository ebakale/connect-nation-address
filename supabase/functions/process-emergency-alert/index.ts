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

// How urgent each kind usually is, as in the call form; the dispatcher can change it
const USUAL_PRIORITY: Record<string, number> = {
  fire: 1, medical: 1, rescue: 1, natural_disaster: 1, police: 2, accident: 2, other: 3,
};

// The centre's notices are in Spanish, the language its staff work in
const TYPE_IN_SPANISH: Record<string, string> = {
  fire: 'Incendio', medical: 'Emergencia médica', rescue: 'Rescate', natural_disaster: 'Desastre natural',
  police: 'Emergencia policial', accident: 'Accidente de tráfico', other: 'Otra emergencia',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
      language = 'es'
    } = body;
    let { emergencyType = 'other', latitude, longitude, contactInfo } = body;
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
    let priority = 3;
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
    } else {
      // A kind this list does not have would be taken for a police matter without
      // the fire brigade or ambulances ever seeing it, so it is said to be "other"
      if (!(typeof emergencyType === 'string' && emergencyType in USUAL_PRIORITY)) emergencyType = 'other';
      priority = USUAL_PRIORITY[emergencyType];
      placeDescription = typeof body.placeDescription === 'string' && body.placeDescription.trim()
        ? body.placeDescription.trim().slice(0, 500) : null;
      if (latitude === undefined || latitude === null || latitude === '') { latitude = null; longitude = null; }
      if (latitude !== null && !validCoordinates(latitude, longitude)) { latitude = null; longitude = null; }

      // Without a position, an address code gives the place. A code nobody knows
      // does not stop the report: the dispatcher reads what was typed.
      if (latitude === null && typeof body.uac === 'string' && body.uac.trim()) {
        const { data: resolved } = await supabase.rpc('resolve_address_code', { p_text: body.uac.trim() });
        const { data: address } = await supabase
          .from('addresses')
          .select('uac, latitude, longitude, street, city, region, country')
          .eq('uac', typeof resolved === 'string' ? resolved : body.uac.trim().toUpperCase())
          .maybeSingle();
        if (address && validCoordinates(Number(address.latitude), Number(address.longitude))) {
          knownAddress = address;
          latitude = Number(address.latitude);
          longitude = Number(address.longitude);
        } else if (!placeDescription) {
          placeDescription = body.uac.trim().slice(0, 100);
        }
      }
      if (latitude === null && !placeDescription) return badRequest('Say where the emergency is');
    }
    const hasPosition = latitude !== null && latitude !== undefined;

    // Someone reporting from their registered home names its code. Where houses
    // stand close together the nearest address could be the neighbour's, so the
    // code is used as long as the position agrees with it.
    if (!isPhoneCall && !knownAddress && typeof body.uac === 'string' && body.uac.trim()) {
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
    const encryptedMessage = await encryptAES256GCM(typeof message === 'string' && message.trim() ? message.trim().slice(0, 4000) : TYPE_IN_SPANISH[emergencyType] ?? '');
    const encryptedLatitude = hasPosition ? await encryptAES256GCM(latitude.toString()) : null;
    const encryptedLongitude = hasPosition ? await encryptAES256GCM(longitude.toString()) : null;
    const encryptedContactInfo = typeof contactInfo === 'string' && contactInfo.trim() ? await encryptAES256GCM(contactInfo.trim().slice(0, 200)) : null;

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

    // The phone names its own report, so sending it again after a lost answer
    // gives the same incident instead of a second one
    const reportId: string = !isPhoneCall && typeof body.reportId === 'string' && UUID.test(body.reportId)
      ? body.reportId.toLowerCase() : crypto.randomUUID();
    const tempIncidentId = reportId;
    const uacResult = knownAddress
      ? { uac: knownAddress.uac, addressData: knownAddress }
      : hasPosition
        ? await findNearbyAddressAndGenerateUAC(latitude, longitude, tempIncidentId)
        : { uac: null, addressData: null };
    let incidentCity: string | null = uacResult.addressData?.city || (typeof body.city === 'string' && body.city.trim() ? body.city.trim() : null);
    let incidentRegion: string | null = uacResult.addressData?.region || (typeof body.region === 'string' && body.region.trim() ? body.region.trim() : null);
    
    // The call-taker keeps a phone call. An app report goes to the dispatcher on
    // duty who covers the place and has the fewest open cases (pick_dispatcher,
    // migration 20270110120000); with nobody on duty it stays unassigned and
    // every dispatcher of the city sees it.
    let assignedDispatcherId: string | null = callTakerId;
    // The town the report comes from, when another town's dispatchers deal with it
    let realTown: string | null = null;
    if (!isPhoneCall) {
      const { data: places, error: placeError } = await supabase.rpc('dispatch_place', {
        p_latitude: latitude, p_longitude: longitude, p_city: incidentCity, p_region: incidentRegion,
      });
      if (placeError) console.error('Could not work out the town:', placeError);
      const place = places?.[0];
      if (place?.city) {
        if (place.town && place.town !== place.city) realTown = place.town;
        incidentCity = place.city;
        incidentRegion = place.region ?? incidentRegion;
      }
      const { data: pickedId, error: pickError } = await supabase
        .rpc('pick_dispatcher', { p_city: incidentCity, p_region: incidentRegion });
      if (pickError) console.error('Could not choose a dispatcher:', pickError);
      assignedDispatcherId = pickedId ?? null;
    }

    // Store sensitive data ONLY in encrypted fields — no plaintext duplicates
    const { data: incident, error: incidentError } = await supabase
      .from('emergency_incidents')
      .insert({
        id: reportId,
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
        location_address: [
          placeDescription ?? (hasPosition ? `GPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}` : incidentCity),
          realTown,
        ].filter(Boolean).join(' · '),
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

    // Sent again: the first one arrived after all
    if (incidentError?.code === '23505' && !isPhoneCall) {
      const { data: first } = await supabase
        .from('emergency_incidents').select('id, incident_number').eq('id', reportId).maybeSingle();
      if (first) {
        return new Response(
          JSON.stringify({ success: true, incidentId: first.id, incidentNumber: first.incident_number }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 },
        );
      }
    }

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

    // Every app report is announced, whatever its priority. A phone call is not:
    // whoever took it is already dealing with it.
    let onDuty: number | null = null;
    if (!isPhoneCall) {
      const { data: told, error: announceError } = await supabase.rpc('announce_incident', {
        p_incident: incident.id,
        p_title: `Nuevo aviso · ${TYPE_IN_SPANISH[emergencyType]} · ${incident.incident_number}`,
        p_message: [incidentCity, realTown].filter(Boolean).join(' · ') || 'Lugar sin localidad',
      });
      if (announceError) console.error('Could not tell the dispatchers:', announceError);
      else onDuty = told?.[0]?.dispatchers_on_duty ?? null;
    }

    // Reporters with an account get an acknowledgment in the app
    if (!isPhoneCall && reporterId) {
      console.log('Sending acknowledgment notification to reporter');

      const acknowledgmentResponse = await supabase.functions.invoke('notify-incident-reporter', {
        body: {
          incidentId: incident.id,
          type: 'acknowledgment'
        }
      });

      console.log('Acknowledgment notification response:', acknowledgmentResponse);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        incidentId: incident.id,
        incidentNumber: incident.incident_number,
        priority: priority,
        // 0: nobody is at their desk, and the person is asked to telephone
        dispatchersOnDuty: onDuty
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
