// Government Postal Delivery Module Types

/** Who pays the postage: the sender at the counter, or the recipient on delivery or collection */
export type PostagePayer = 'sender' | 'recipient';

export type DeliveryStatus = 
  | 'pending_intake'
  | 'ready_for_assignment'
  | 'assigned'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed_delivery'
  | 'address_not_found'
  | 'returned_to_sender'
  | 'cancelled'
  // Mail for a PO box: put in the box, or waiting at the post office counter
  | 'in_po_box'
  | 'awaiting_collection'
  // Mail from abroad waiting for customs, or for its duty to be paid
  | 'held_at_customs';

export type PackageType = 
  | 'letter'
  | 'small_parcel'
  | 'medium_parcel'
  | 'large_parcel'
  | 'document'
  | 'registered_mail'
  | 'express'
  | 'government_document';

export type TimeWindow = 'morning' | 'afternoon' | 'evening' | 'any';

export interface DeliveryOrder {
  id: string;
  order_number: string;
  
  // Sender info
  sender_name: string;
  sender_address_uac: string | null;
  sender_branch: string | null;
  sender_phone: string | null;
  
  // Recipient info: an address or a PO box, never both
  recipient_name: string;
  recipient_address_uac: string | null;
  /** Floor and door inside the building, e.g. "3-B" (src/lib/units.ts) */
  recipient_unit?: string | null;
  recipient_po_box_id?: string | null;
  recipient_phone: string | null;
  recipient_email: string | null;

  // The post office that accepted the order, and the one that delivers it
  origin_office_id?: string | null;
  delivery_office_id?: string | null;
  /** Set when the order came from abroad */
  international_item?: InternationalItem | null;
  /** Payments for the order; only counter staff can read them */
  counter_payments?: Pick<CounterPayment, 'id' | 'kind' | 'voided_at'>[];
  
  // Package info
  package_type: PackageType;
  weight_grams: number | null;
  dimensions_cm: string | null;
  declared_value: number | null;
  notes: string | null;
  special_instructions: string | null;
  requires_signature: boolean;
  requires_id_verification: boolean;
  
  // Status
  status: DeliveryStatus;
  priority_level: number;
  
  // Tracking
  created_by: string;
  created_at: string;
  updated_at: string;
  
  // Delivery window
  scheduled_date: string | null;
  delivery_deadline: string | null;
  
  // Completion info
  completed_at: string | null;
  completed_by: string | null;
  
  // COD fields
  cod_required: boolean;
  cod_amount: number | null;

  /** Who pays the postage: the sender at the counter, or the recipient on delivery */
  postage_paid_by?: PostagePayer;
  
  // Delivery preferences
  preferred_time_window: TimeWindow;
  safe_drop_authorized: boolean;
  safe_drop_location: string | null;
  alternate_recipient_name: string | null;
  alternate_recipient_phone: string | null;
  
  // Label
  label_generated: boolean;
  notification_count: number;
  
  // Joined data
  recipient_address?: {
    street: string;
    city: string;
    region: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  assignment?: DeliveryAssignment;
  creator?: {
    full_name: string;
    email: string;
  };
}

export interface DeliveryAssignment {
  id: string;
  order_id: string;
  agent_id: string;
  assigned_by: string;
  assigned_at: string;
  route_sequence: number | null;
  estimated_delivery_time: string | null;
  acknowledged_at: string | null;
  started_at: string | null;
  notes: string | null;
  
  // Joined data
  agent?: {
    full_name: string;
    email: string;
    phone: string | null;
  };
  assigner?: {
    full_name: string;
  };
}

export interface DeliveryStatusLog {
  id: string;
  order_id: string;
  previous_status: DeliveryStatus | null;
  new_status: DeliveryStatus;
  changed_by: string;
  changed_at: string;
  reason: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
  
  // Joined data
  changer?: {
    full_name: string;
  };
}

export interface DeliveryProof {
  id: string;
  order_id: string;
  proof_type: 'signature' | 'photo' | 'id_verification' | 'recipient_absent_note';
  signature_data: string | null;
  photo_url: string | null;
  recipient_id_type: string | null;
  recipient_id_last_digits: string | null;
  received_by_name: string | null;
  relationship_to_recipient: string | null;
  latitude: number | null;
  longitude: number | null;
  captured_by: string;
  captured_at: string;
  notes: string | null;
}

export interface PostalAgent {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  active_deliveries: number;
  completed_today: number;
}

export interface DeliveryStats {
  total_orders: number;
  pending_intake: number;
  ready_for_assignment: number;
  assigned: number;
  out_for_delivery: number;
  delivered: number;
  failed: number;
  returned: number;
  /** Box mail: put in a PO box, and waiting at the post office counter */
  in_po_box: number;
  awaiting_collection: number;
  held_at_customs: number;
  today_deliveries: number;
  today_completed: number;
}

// Form input types
export interface CreateDeliveryOrderInput {
  sender_name: string;
  sender_address_uac?: string;
  sender_branch?: string;
  sender_phone?: string;
  recipient_name: string;
  /** Who pays the postage; the sender if left out */
  postage_paid_by?: PostagePayer;
  /** An address, or a PO box (recipient_po_box_id), not both */
  recipient_address_uac?: string | null;
  recipient_unit?: string | null;
  recipient_po_box_id?: string | null;
  recipient_phone?: string;
  /** Left out, the database fills them in (see the post offices migration) */
  origin_office_id?: string | null;
  delivery_office_id?: string | null;
  recipient_email?: string;
  package_type: PackageType;
  weight_grams?: number;
  dimensions_cm?: string;
  declared_value?: number;
  notes?: string;
  special_instructions?: string;
  requires_signature?: boolean;
  requires_id_verification?: boolean;
  priority_level?: number;
  scheduled_date?: string;
  delivery_deadline?: string;
  // COD fields
  cod_required?: boolean;
  cod_amount?: number;
  // Delivery preferences
  preferred_time_window?: TimeWindow;
  safe_drop_authorized?: boolean;
  safe_drop_location?: string;
  alternate_recipient_name?: string;
  alternate_recipient_phone?: string;
}

export interface UpdateDeliveryStatusInput {
  order_id: string;
  new_status: DeliveryStatus;
  reason?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
}

export interface AssignDeliveryInput {
  order_id: string;
  agent_id: string;
  route_sequence?: number;
  estimated_delivery_time?: string;
  notes?: string;
}

// PO boxes (apartados) at post offices

export interface PostOffice {
  id: string;
  code: string;
  name: string;
  city: string;
  region: string;
  address_uac: string | null;
  /** Where it is, in words */
  street_address: string | null;
  opening_hours: string | null;
  phone: string | null;
  active: boolean;
}

/** The office a postal staff member works at */
export interface PostalStaffOffice {
  user_id: string;
  post_office_id: string;
}

export type PoBoxStatus = 'available' | 'active' | 'suspended' | 'closed';

export interface PoBox {
  id: string;
  /** Text the holder when box mail arrives (default on) */
  sms_notifications?: boolean;
  post_office_id: string;
  box_number: string;
  status: PoBoxStatus;
  holder_name: string | null;
  holder_organization: string | null;
  holder_phone: string | null;
  holder_email: string | null;
  /** Set by the database when the holder's email belongs to a ConEG account */
  holder_user_id: string | null;
  paid_until: string | null;
  opened_at: string | null;
  notes: string | null;
  post_office?: Pick<PostOffice, 'id' | 'code' | 'name' | 'city'> | null;
}

export interface PoBoxCollector {
  id: string;
  po_box_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  user_id: string | null;
}

// Tariffs and counter payments (see the counter tariffs migration)
export interface PostageRate {
  id: string;
  package_type: PackageType;
  /** Weights up to this many grams; null means no upper limit */
  max_weight_grams: number | null;
  /** In CFA francs (XAF) */
  price: number;
}

export type PaymentMethod = 'cash' | 'mobile_money' | 'waived';

export interface CounterPayment {
  id: string;
  receipt_number: string;
  post_office_id: string;
  kind: 'postage' | 'po_box_rent' | 'customs_duty';
  order_id: string | null;
  po_box_id: string | null;
  /** The tariff price, and what was taken (0 when waived) */
  price: number;
  amount: number;
  currency: string;
  method: PaymentMethod;
  waiver_reason: string | null;
  payer_name: string | null;
  reference: string | null;
  paid_until_before: string | null;
  paid_until_after: string | null;
  received_by: string;
  received_at: string;
  voided_at: string | null;
  void_reason: string | null;
}

// Mail from abroad (see the international mail migration)
export type CustomsStatus = 'not_held' | 'held' | 'duty_due' | 'released' | 'seized' | 'returned';

export interface InternationalItem {
  order_id: string;
  /** UPU S10 number, e.g. RR473124829FR */
  tracking_number: string;
  /** ISO country code */
  origin_country: string;
  contents: string;
  declared_value: number | null;
  declared_currency: string;
  received_office_id: string;
  received_at: string;
  customs_status: CustomsStatus;
  /** In CFA francs, set by customs */
  duty_amount: number | null;
  customs_reference: string | null;
  customs_note: string | null;
  customs_decided_at: string | null;
}

// Text messages about orders (see the arrival SMS migration)
export type SmsEvent = 'ready_to_collect' | 'held_at_customs' | 'duty_due' | 'customs_released' | 'out_for_delivery' | 'delivered';

export interface SmsMessage {
  id: string;
  order_id: string;
  event: SmsEvent;
  /** International form, e.g. +240222123456; null when there was none */
  phone: string | null;
  language: 'es' | 'fr' | 'en';
  body: string | null;
  /** skipped: not sent on purpose (no phone, switched off, SMS not set up…) */
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
}
