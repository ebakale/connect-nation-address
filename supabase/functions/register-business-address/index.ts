import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/** Trimmed text, or null when empty or not text */
const optionalText = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/** Floor and door as the registry keeps them: "3-B", "0-2", "5" (normalize_unit_code) */
const UNIT = /^(?:-?[0-9]{1,2}-)?[A-Z0-9]{1,6}$/;

// Whoever registers one of these must send proof that they may act for it.
// The same list is in src/lib/organizations.ts.
const INSTITUTIONS = ['HOSPITAL', 'SCHOOL', 'UNIVERSITY', 'GOVERNMENT_OFFICE', 'POLICE_STATION', 'FIRE_STATION', 'EMBASSY', 'AIRPORT', 'PORT'];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const requestData = await req.json();
    
    const name = optionalText(requestData.organizationName);
    const category = optionalText(requestData.businessCategory)?.toUpperCase();
    if (!name || !category) return answer({ error: 'The name and the kind of organisation are required' }, 400);

    const unit = optionalText(requestData.unit);
    if (unit && !UNIT.test(unit)) return answer({ error: 'Not a floor and door' }, 400);

    // Only a document this person stored themselves
    const proofPath = optionalText(requestData.proofPath);
    if (proofPath && !proofPath.startsWith(`${user.id}/`)) return answer({ error: 'Not your document' }, 400);
    if (INSTITUTIONS.includes(category) && !proofPath) {
      return answer({ error: 'A document is needed to register an institution' }, 400);
    }

    // Where it is: a registered building, whose place is copied, or a new place
    const uac = optionalText(requestData.uac)?.toUpperCase();
    let place;
    if (uac) {
      const { data: building, error: buildingError } = await supabaseClient
        .from('addresses')
        .select('uac, latitude, longitude, street, neighbourhood, landmark, city, region, country, building')
        .eq('uac', uac)
        .eq('verified', true)
        .maybeSingle();
      if (buildingError) throw buildingError;
      if (!building) return answer({ error: 'No verified building has that code' }, 404);
      const { uac: code, ...rest } = building;
      place = { ...rest, requested_building_uac: code };
    } else {
      const { latitude, longitude } = requestData;
      const street = optionalText(requestData.street);
      const landmark = optionalText(requestData.landmark);
      const city = optionalText(requestData.city);
      const region = optionalText(requestData.region);
      if (typeof latitude !== 'number' || typeof longitude !== 'number' || !city || !region || !(street || landmark)) {
        return answer({ error: 'The position, town, region and a street or landmark are required' }, 400);
      }
      place = {
        latitude, longitude, street, landmark, city, region,
        neighbourhood: optionalText(requestData.neighbourhood),
        country: optionalText(requestData.country) ?? 'Equatorial Guinea',
        building: optionalText(requestData.building),
      };
    }

    // Prepare organization metadata
    const organizationMetadata = {
      organization_name: name,
      business_category: category,
      business_address_type: requestData.businessAddressType || 'COMMERCIAL',
      business_registration_number: requestData.registrationNumber || null,
      tax_identification_number: requestData.taxId || null,
      primary_contact_name: requestData.primaryContactName || null,
      primary_contact_phone: requestData.primaryContactPhone || null,
      primary_contact_email: requestData.primaryContactEmail || null,
      secondary_contact_phone: requestData.secondaryContactPhone || null,
      website_url: requestData.websiteUrl || null,
      employee_count: requestData.employeeCount || null,
      customer_capacity: requestData.customerCapacity || null,
      parking_available: requestData.parkingAvailable || false,
      parking_capacity: requestData.parkingCapacity || null,
      wheelchair_accessible: requestData.wheelchairAccessible || false,
      is_public_service: requestData.publicService || false,
      appointment_required: requestData.appointmentRequired || false,
      services_offered: requestData.servicesOffered || [],
      languages_spoken: requestData.languagesSpoken || ['Spanish'],
      operating_hours: requestData.operatingHours || null,
      publicly_visible: requestData.publiclyVisible !== false,
      show_on_maps: requestData.showOnMaps !== false,
      show_contact_info: requestData.showContactInfo !== false,
    };

    // Create address request for verification with business data in verification_analysis
    const { data: addressData, error: addressError } = await supabaseClient
      .from('address_requests')
      .insert({
        requester_id: user.id,
        ...place,
        requested_unit: unit,
        proof_path: proofPath,
        claimant_type: 'representative',
        address_type: 'business',
        description: requestData.description || null,
        justification: `Business registration for ${organizationMetadata.organization_name}`,
        photo_url: optionalText(requestData.photoUrl),
        status: 'pending',
        verification_analysis: {
          organization: organizationMetadata
        }
      })
      .select()
      .single();

    if (addressError) {
      console.error('Address request creation error:', addressError);
      throw addressError;
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        requestId: addressData.id,
        status: 'pending',
        message: 'Business address registration submitted for verification'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in register-business-address:', error);
    return new Response(
      JSON.stringify({ error: message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
