// PO boxes (apartados): how a box is written, and whether its rent has run out.
import type { PoBox, PoBoxStatus } from '@/types/postal';
import type { StatusTone } from '@/lib/statusTone';

type BoxLike = Pick<PoBox, 'box_number'> & { post_office?: { name?: string; city?: string } | null };

/** Today as YYYY-MM-DD in local time, to compare with paid_until dates */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Whether the box's rent has run out (no date means it is not tracked) */
export const isRentExpired = (box: Pick<PoBox, 'paid_until'>): boolean =>
  !!box.paid_until && box.paid_until < today();

/** The town of the box's post office, used in the written address */
export const poBoxTown = (box: BoxLike): string => box.post_office?.city || box.post_office?.name || '';

/** The parts of a box address, for the translated line "PO Box {{number}}, {{town}}" */
export const poBoxLineParams = (box: BoxLike) => ({ number: box.box_number, town: poBoxTown(box) });

/** Mail for a box goes into it or waits at the counter; it never goes out with an agent */
export const PO_BOX_STATUSES = ['in_po_box', 'awaiting_collection'] as const;

/** The select string for an order's box and office */
export const PO_BOX_JOIN = 'po_box:po_boxes(id, box_number, status, paid_until, holder_name, post_office:post_offices(id, code, name, city))';

/** The tone of a box's status; a box whose rent ran out shows as needing attention */
const BOX_TONES: Record<PoBoxStatus, StatusTone> = { available: 'info', active: 'success', suspended: 'warning', closed: 'muted' };
export const poBoxTone = (box: Pick<PoBox, 'status' | 'paid_until'>): StatusTone =>
  box.status === 'active' && isRentExpired(box) ? 'warning' : BOX_TONES[box.status];
