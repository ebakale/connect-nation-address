import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

// The box and its post office, as the tracking page shows them
// deno-lint-ignore no-explicit-any
function boxForTracking(box: any) {
  const one = Array.isArray(box) ? box[0] : box;
  if (!one) return null;
  const office = Array.isArray(one.post_office) ? one.post_office[0] : one.post_office;
  return { box_number: one.box_number, office_name: office?.name ?? '', town: office?.city ?? office?.name ?? '' };
}

// deno-lint-ignore no-explicit-any
function intlForTracking(raw: any, verified: boolean) {
  const item = Array.isArray(raw) ? raw[0] : raw;
  if (!item) return null;
  const office = Array.isArray(item.office) ? item.office[0] : item.office;
  return {
    tracking_number: item.tracking_number,
    origin_country: item.origin_country,
    customs_status: item.customs_status,
    ...(verified ? { duty_amount: item.duty_amount == null ? null : Number(item.duty_amount), office: office ? { name: office.name, city: office.city } : null } : {}),
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { order_number, phone } = await req.json();

    if (!order_number) {
      return new Response(
        JSON.stringify({ success: false, error: 'Order number is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log(`Tracking request for order: ${order_number}`);

    // Fetch order with full details for citizen view: by our order number,
    // or by the international tracking number of an item from abroad
    const wanted = String(order_number).trim().toUpperCase();
    const s10 = wanted.replace(/\s+/g, '');
    const fields = `
        id,
        order_number,
        status,
        recipient_name,
        recipient_phone,
        recipient_address_uac,
        recipient_po_box_id,
        po_box:po_boxes(box_number, post_office:post_offices(name, city)),
        package_type,
        created_at,
        scheduled_date,
        completed_at,
        sender_name,
        sender_address_uac,
        weight_grams,
        dimensions_cm,
        declared_value,
        priority_level,
        requires_signature,
        requires_id_verification,
        preferred_time_window,
        special_instructions,
        cod_required,
        cod_amount,
        international_item:international_items(tracking_number, origin_country, customs_status, duty_amount, office:post_offices(name, city))
      `;
    let { data: order, error: orderError } = await supabase
      .from('delivery_orders').select(fields).eq('order_number', wanted).maybeSingle();
    if (!order && /^[A-Z]{2}[0-9]{9}[A-Z]{2}$/.test(s10)) {
      const { data: item } = await supabase
        .from('international_items').select('order_id').eq('tracking_number', s10).maybeSingle();
      if (item) {
        ({ data: order, error: orderError } = await supabase
          .from('delivery_orders').select(fields).eq('id', item.order_id).maybeSingle());
      }
    }

    if (orderError || !order) {
      console.log(`Order not found: ${order_number}`);
      return new Response(
        JSON.stringify({ success: false, error: 'Order not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    // Phone verification. The order number alone only reveals the delivery
    // status and timeline; names, addresses, value, instructions and the
    // delivery proof are returned only when the recipient's phone matches.
    let phoneVerified = false;
    if (phone && order.recipient_phone) {
      const normalizedInputPhone = String(phone).replace(/\D/g, '').slice(-4);
      const normalizedOrderPhone = order.recipient_phone.replace(/\D/g, '').slice(-4);

      if (normalizedInputPhone.length < 4 || normalizedInputPhone !== normalizedOrderPhone) {
        console.log(`Phone verification failed for order: ${order_number}`);
        return new Response(
          JSON.stringify({ success: false, error: 'Phone verification failed' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
        );
      }
      phoneVerified = true;
    }

    // Fetch status logs for timeline
    const { data: statusLogs } = await supabase
      .from('delivery_status_logs')
      .select('new_status, changed_at')
      .eq('order_id', order.id)
      .order('changed_at', { ascending: true });

    // Fetch delivery proof if delivered (only shown to a verified recipient)
    let proof = null;
    if (phoneVerified && order.status === 'delivered') {
      const { data: proofData } = await supabase
        .from('delivery_proof')
        .select('proof_type, photo_url, received_by_name, captured_at')
        .eq('order_id', order.id)
        .order('captured_at', { ascending: false })
        .limit(1)
        .single();
      
      proof = proofData;
    }

    // Public part: safe to show to anyone who has the order number
    const publicData = {
      order_number: order.order_number,
      status: order.status,
      package_type: order.package_type,
      created_at: order.created_at,
      scheduled_date: order.scheduled_date,
      completed_at: order.completed_at,
      weight_grams: order.weight_grams,
      dimensions_cm: order.dimensions_cm,
      priority_level: order.priority_level,
      requires_signature: order.requires_signature,
      requires_id_verification: order.requires_id_verification,
      status_logs: (statusLogs || []).map(log => ({
        status: log.new_status,
        changed_at: log.changed_at
      })),
      // Whether it goes to a PO box: the timeline differs; which box is private
      to_po_box: !!order.recipient_po_box_id,
      details_locked: !phoneVerified,
      // Mail from abroad: where from and its customs state; the duty and
      // where to pay it only for the verified recipient
      international: intlForTracking(order.international_item, phoneVerified),
    };

    // Personal details: only after the recipient's phone was verified
    const trackingData = !phoneVerified ? publicData : {
      ...publicData,
      recipient_name: order.recipient_name,
      recipient_address_uac: order.recipient_address_uac,
      po_box: boxForTracking(order.po_box),
      sender_name: order.sender_name,
      sender_address_uac: order.sender_address_uac,
      declared_value: order.declared_value,
      preferred_time_window: order.preferred_time_window,
      special_instructions: order.special_instructions,
      cod_required: order.cod_required,
      cod_amount: order.cod_amount,
      proof: proof ? {
        proof_type: proof.proof_type,
        photo_url: proof.photo_url,
        received_by_name: proof.received_by_name,
        captured_at: proof.captured_at
      } : undefined
    };

    console.log(`Successfully retrieved tracking data for: ${order_number}`);

    return new Response(
      JSON.stringify({ success: true, order: trackingData }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Track delivery error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
