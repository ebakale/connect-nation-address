// One colour per kind of status, shared by every module, so an address request,
// an incident and a parcel that are all "waiting" look the same.
// Each area keeps its own wording (Dispatched, Out for delivery...); only the colour
// comes from here. The tones are Badge variants (src/components/ui/badge.tsx).

export type StatusTone = 'warning' | 'info' | 'success' | 'error' | 'muted';

const TONES: Record<StatusTone, readonly string[]> = {
  // Waiting for someone to act
  warning: [
    'pending', 'pending_intake', 'ready_for_assignment', 'scheduled', 'submitted', 'initiated',
    'self_declared', 'needs_review', 'document_review', 'field_verification', 'legal_review',
    'requires_additional_documents', 'awaiting_approval', 'draft', 'awaiting_collection',
    'held_at_customs',
  ],
  // Someone is working on it
  info: [
    'in_progress', 'assigned', 'dispatched', 'en_route', 'responding', 'on_scene', 'investigating',
    'under_review', 'under_investigation', 'out_for_delivery', 'in_transit', 'label_generated',
    'collected', 'acknowledged', 'partially_fulfilled', 'processing',
  ],
  // Finished successfully
  success: [
    'completed', 'resolved', 'delivered', 'approved', 'verified', 'confirmed', 'received',
    'processed', 'remitted', 'fulfilled', 'published', 'in_po_box',
  ],
  // Needs attention now: new emergencies and things that went wrong
  error: [
    'reported', 'failed', 'failed_delivery', 'address_not_found', 'rejected', 'denied',
    'escalated', 'flagged', 'error',
  ],
  // Over, nothing more to do
  muted: ['closed', 'cancelled', 'returned', 'returned_to_sender', 'archived', 'expired'],
};

const TONE_BY_STATUS = new Map<string, StatusTone>(
  (Object.entries(TONES) as [StatusTone, readonly string[]][]).flatMap(([tone, statuses]) =>
    statuses.map((s) => [s, tone] as const),
  ),
);

/** The tone of a status from any module; unknown statuses are muted. */
export function statusTone(status: string | null | undefined): StatusTone {
  return TONE_BY_STATUS.get((status ?? '').toLowerCase()) ?? 'muted';
}

// Same colours as the Badge variants, for elements that are not a Badge
const TONE_CLASSES: Record<StatusTone, string> = {
  warning: 'bg-warning-light text-warning-foreground border-warning/20',
  info: 'bg-info-light text-info border-info/20',
  success: 'bg-success-light text-success border-success/20',
  error: 'bg-destructive-light text-destructive border-destructive/20',
  muted: 'bg-muted text-muted-foreground border-border',
};

/** Background, text and border classes for a status. */
export function statusToneClass(status: string | null | undefined): string {
  return TONE_CLASSES[statusTone(status)];
}
