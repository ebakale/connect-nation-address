import React from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { 
  Package, 
  CheckCircle2, 
  Clock, 
  Truck, 
  MapPin, 
  XCircle,
  RotateCcw,
  Globe,
  ArrowLeft,
  Calendar,
  User,
  Scale,
  Ruler,
  DollarSign,
  FileSignature,
  IdCard,
  Info,
  CreditCard,
  Send,
  Lock,
  Inbox,
  Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { statusTone } from '@/lib/statusTone';
import { CustomsNotice, type CustomsNoticeItem } from './CustomsNotice';

interface TrackingData {
  order_number: string;
  status: string;
  recipient_name?: string;
  recipient_address_uac?: string | null;
  /** Mail for a PO box: shown only after the phone check */
  po_box?: { box_number: string; office_name: string; town: string } | null;
  /** Whether the order goes to a PO box (shown to anyone with the number) */
  to_po_box?: boolean;
  package_type: string;
  created_at: string;
  scheduled_date: string | null;
  completed_at: string | null;
  // Sender info
  sender_name?: string;
  sender_address_uac?: string | null;
  // Package details
  weight_grams?: number | null;
  dimensions_cm?: string | null;
  declared_value?: number | null;
  priority_level?: number;
  // Delivery requirements
  requires_signature?: boolean;
  requires_id_verification?: boolean;
  preferred_time_window?: string | null;
  special_instructions?: string | null;
  // COD info
  cod_required?: boolean;
  cod_amount?: number | null;
  /** Mail from abroad (the duty and office only after the phone check) */
  international?: CustomsNoticeItem | null;
  // True when no matching phone was given: personal details are withheld
  details_locked?: boolean;
  status_logs: Array<{
    status: string;
    changed_at: string;
  }>;
  proof?: {
    proof_type: string;
    photo_url: string | null;
    received_by_name: string | null;
    captured_at: string;
  };
}

interface DeliveryTrackingResultProps {
  data: TrackingData;
  onNewSearch: () => void;
}

const STATUS_FLOW = [
  'pending_intake',
  'ready_for_assignment',
  'assigned',
  'out_for_delivery',
  'delivered'
];

// Mail for a PO box is sorted at the post office instead of going out with an agent
const BOX_FLOW = ['pending_intake', 'awaiting_collection', 'delivered'];
const BOX_PLACED_FLOW = ['pending_intake', 'in_po_box'];

const TERMINAL_STATUSES = ['delivered', 'in_po_box', 'failed_delivery', 'address_not_found', 'returned_to_sender', 'cancelled'];

export const DeliveryTrackingResult: React.FC<DeliveryTrackingResultProps> = ({ data, onNewSearch }) => {
  const { t, i18n } = useTranslation('postal');

  const getStatusIcon = (status: string, isActive: boolean, isCompleted: boolean) => {
    const iconClass = isCompleted 
      ? 'text-primary' 
      : isActive 
        ? 'text-primary animate-pulse' 
        : 'text-muted-foreground';

    switch (status) {
      case 'pending_intake':
        return <Package className={`h-5 w-5 ${iconClass}`} />;
      case 'ready_for_assignment':
        return <Clock className={`h-5 w-5 ${iconClass}`} />;
      case 'assigned':
        return <User className={`h-5 w-5 ${iconClass}`} />;
      case 'out_for_delivery':
        return <Truck className={`h-5 w-5 ${iconClass}`} />;
      case 'delivered':
        return <CheckCircle2 className={`h-5 w-5 ${iconClass}`} />;
      case 'failed_delivery':
      case 'address_not_found':
        return <XCircle className={`h-5 w-5 text-destructive`} />;
      case 'returned_to_sender':
        return <RotateCcw className={`h-5 w-5 text-warning`} />;
      case 'in_po_box':
        return <Inbox className={`h-5 w-5 ${iconClass}`} />;
      case 'awaiting_collection':
        return <Building2 className={`h-5 w-5 ${iconClass}`} />;
      case 'held_at_customs':
        return <Globe className={`h-5 w-5 ${iconClass}`} />;
      default:
        return <MapPin className={`h-5 w-5 ${iconClass}`} />;
    }
  };

  const getStatusBadgeVariant = (status: string) => statusTone(status);

  const getPriorityLabel = (level: number) => {
    switch (level) {
      case 1: return t('tracking.priorityUrgent', 'Urgent');
      case 2: return t('tracking.priorityHigh', 'High');
      case 3: return t('tracking.priorityNormal', 'Normal');
      default: return t('tracking.priorityNormal', 'Normal');
    }
  };

  const getPriorityVariant = (level: number): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (level) {
      case 1: return 'destructive';
      case 2: return 'default';
      default: return 'secondary';
    }
  };

  const formatWeight = (grams: number) => {
    if (grams >= 1000) {
      return `${(grams / 1000).toFixed(2)} kg`;
    }
    return `${grams} g`;
  };

  const baseFlow = !data.to_po_box ? STATUS_FLOW : data.status === 'in_po_box' ? BOX_PLACED_FLOW : BOX_FLOW;
  // Mail from abroad that was held starts at customs
  const wasHeld = !!data.international && data.international.customs_status !== 'not_held';
  const flow = wasHeld ? ['held_at_customs', ...baseFlow] : baseFlow;
  const currentStatusIndex = flow.indexOf(data.status);
  const isTerminal = TERMINAL_STATUSES.includes(data.status);

  // Build timeline from status logs
  const getTimeForStatus = (status: string) => {
    const log = data.status_logs.find(l => l.status === status);
    return log ? format(new Date(log.changed_at), 'MMM d, yyyy h:mm a') : null;
  };

  return (
    <div className="space-y-6" key={i18n.resolvedLanguage}>
      {/* Back button */}
      <Button variant="ghost" onClick={onNewSearch} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        {t('tracking.newSearch')}
      </Button>

      {/* Order Summary Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-3">
              <CardTitle className="text-lg font-mono">{data.order_number}</CardTitle>
              {data.priority_level && data.priority_level < 3 && (
                <Badge variant={getPriorityVariant(data.priority_level)}>
                  {getPriorityLabel(data.priority_level)}
                </Badge>
              )}
            </div>
            <Badge variant={getStatusBadgeVariant(data.status)}>
              {t(`status.${data.status}`)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{t('tracking.created')}:</span>
              <span className="font-medium">
                {format(new Date(data.created_at), 'MMM d, yyyy')}
              </span>
            </div>
            {data.scheduled_date && (
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('tracking.scheduledDate')}:</span>
                <span className="font-medium">
                  {format(new Date(data.scheduled_date), 'MMM d, yyyy')}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {data.international && <CustomsNotice item={data.international} />}

      {/* Package Details Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-5 w-5" />
            {t('tracking.packageDetails', 'Package Details')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{t('tracking.packageType')}:</span>
              <span className="font-medium">{t(`package.types.${data.package_type}`)}</span>
            </div>
            {data.weight_grams && (
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('tracking.weight', 'Weight')}:</span>
                <span className="font-medium">{formatWeight(data.weight_grams)}</span>
              </div>
            )}
            {data.dimensions_cm && (
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('tracking.dimensions', 'Dimensions')}:</span>
                <span className="font-medium">{data.dimensions_cm}</span>
              </div>
            )}
            {data.declared_value && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('tracking.declaredValue', 'Declared Value')}:</span>
                <span className="font-medium">${data.declared_value.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Delivery Requirements */}
          {(data.requires_signature || data.requires_id_verification) && (
            <>
              <Separator className="my-4" />
              <div className="flex flex-wrap gap-2">
                {data.requires_signature && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <FileSignature className="h-3 w-3" />
                    {t('tracking.requiresSignature', 'Signature Required')}
                  </Badge>
                )}
                {data.requires_id_verification && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <IdCard className="h-3 w-3" />
                    {t('tracking.requiresId', 'ID Verification Required')}
                  </Badge>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Personal details are withheld until the recipient's phone is verified */}
      {data.details_locked && (
        <Card>
          <CardContent className="py-4 flex items-start gap-3 text-sm">
            <Lock className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-muted-foreground">
              {t('tracking.detailsLocked', 'Sender, recipient and delivery details are hidden. Search again with the last 4 digits of the recipient\'s phone number to see them.')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Sender & Recipient Card */}
      {!data.details_locked && (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="h-5 w-5" />
            {t('tracking.senderRecipient', 'Sender & Recipient')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Sender Info */}
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">{t('tracking.from', 'From')}</p>
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{data.sender_name}</span>
              </div>
              {data.sender_address_uac && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-mono text-muted-foreground">{data.sender_address_uac}</span>
                </div>
              )}
            </div>
          </div>

          {/* Recipient Info */}
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">{t('tracking.to', 'To')}</p>
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{data.recipient_name}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                {data.po_box ? (
                  <>
                    <Inbox className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {t('poBox.line', { number: data.po_box.box_number, town: data.po_box.town })} · {data.po_box.office_name}
                    </span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="font-mono text-muted-foreground">{data.recipient_address_uac}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Preferred Time Window */}
          {data.preferred_time_window && data.preferred_time_window !== 'any' && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{t('tracking.preferredTime', 'Preferred Time')}:</span>
              <span className="font-medium">{t(`timeWindows.${data.preferred_time_window}`, data.preferred_time_window)}</span>
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* COD Card (if applicable) */}
      {data.cod_required && data.cod_amount && (
        <Card className="border-warning/50 bg-warning/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-warning">
              <CreditCard className="h-5 w-5" />
              {t('tracking.codPayment', 'Cash on Delivery')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t('tracking.amountDue', 'Amount Due')}:</span>
              <span className="text-2xl font-bold">${data.cod_amount.toFixed(2)}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {t('tracking.codNote', 'Please have exact payment ready upon delivery')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Special Instructions (if any) */}
      {data.special_instructions && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="h-5 w-5" />
              {t('tracking.specialInstructions', 'Special Instructions')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm bg-muted/50 rounded-lg p-3">{data.special_instructions}</p>
          </CardContent>
        </Card>
      )}

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('tracking.statusTimeline')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {flow.map((status, index) => {
              const isCompleted = index < currentStatusIndex || (index === currentStatusIndex && isTerminal && data.status === 'delivered');
              const isActive = index === currentStatusIndex && !isTerminal;
              const isPending = index > currentStatusIndex;
              const statusTime = getTimeForStatus(status);

              return (
                <div key={status} className="relative flex gap-4 pb-6 last:pb-0">
                  {/* Vertical line */}
                  {index < flow.length - 1 && (
                    <div 
                      className={`absolute left-[9px] top-6 w-0.5 h-full ${
                        isCompleted ? 'bg-primary' : 'bg-border'
                      }`}
                    />
                  )}
                  
                  {/* Icon */}
                  <div className={`
                    relative z-10 flex items-center justify-center w-5 h-5 rounded-full
                    ${isCompleted ? 'bg-primary/10' : isActive ? 'bg-primary/20' : 'bg-muted'}
                  `}>
                    {getStatusIcon(status, isActive, isCompleted)}
                  </div>
                  
                  {/* Content */}
                  <div className={`flex-1 min-w-0 ${isPending ? 'opacity-50' : ''}`}>
                    <p className={`font-medium ${isActive ? 'text-primary' : ''}`}>
                      {t(`status.${status}`)}
                    </p>
                    {statusTime && (
                      <p className="text-sm text-muted-foreground">
                        {statusTime}
                      </p>
                    )}
                    {isPending && (
                      <p className="text-sm text-muted-foreground italic">
                        {t('tracking.pending')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Show terminal status if not delivered */}
            {isTerminal && data.status !== 'delivered' && (
              <div className="relative flex gap-4 pt-2 border-t mt-4">
                <div className="relative z-10 flex items-center justify-center w-5 h-5">
                  {getStatusIcon(data.status, true, false)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-destructive">
                    {t(`status.${data.status}`)}
                  </p>
                  {data.completed_at && (
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(data.completed_at), 'MMM d, yyyy h:mm a')}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delivery Proof (if delivered) */}
      {data.status === 'delivered' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('tracking.deliveryProof')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.proof ? (
              <>
                {data.proof.received_by_name && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{t('tracking.receivedBy')}:</span>
                    <span className="font-medium">{data.proof.received_by_name}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{t('tracking.deliveredAt')}:</span>
                  <span className="font-medium">
                    {format(new Date(data.proof.captured_at), 'MMM d, yyyy h:mm a')}
                  </span>
                </div>
                {data.proof.photo_url && (
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-2">{t('tracking.proofPhoto')}:</p>
                    <img 
                      src={data.proof.photo_url} 
                      alt="Delivery proof" 
                      className="rounded-lg max-w-xs border"
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-4">
                <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">{t('tracking.proofNotAvailable')}</p>
                <p className="text-sm text-muted-foreground mt-1">{t('tracking.proofPending')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};