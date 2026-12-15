// The text messages (SMS) sent, or not sent, about an order: for postal staff,
// so they can tell a recipient what reached them.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useOrderMessages } from '@/hooks/useOrderMessages';
import type { SmsMessage } from '@/types/postal';

// Reasons the database gives, in the reader's language
const REASONS: Record<string, string> = {
  'No phone number': 'noPhone',
  'Not a valid phone number': 'badPhone',
  'Switched off for this PO box': 'offForBox',
  'Switched off in delivery preferences': 'offInPreferences',
  'SMS not set up': 'notSetUp',
  'Too old to send': 'tooOld',
};

const TONE: Record<SmsMessage['status'], 'success' | 'warning' | 'destructive' | 'muted'> = {
  sent: 'success', pending: 'warning', sending: 'warning', failed: 'destructive', skipped: 'muted',
};

interface OrderMessagesProps {
  orderId: string;
  /** Changes when the order does, to look again */
  version: string;
}

export const OrderMessages = ({ orderId, version }: OrderMessagesProps) => {
  const { t } = useTranslation('postal');
  const { messages, loaded, refresh } = useOrderMessages(orderId);
  useEffect(() => { refresh(); }, [version, refresh]);
  if (!loaded || messages.length === 0) return null;

  const reason = (m: SmsMessage) => {
    if (!m.last_error) return null;
    const key = REASONS[m.last_error];
    return key ? t(`sms.reasons.${key}`) : m.last_error;
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <MessageSquare className="h-4 w-4" />
        {t('sms.title')}
      </h3>
      <ul className="bg-muted/50 rounded-lg p-3 space-y-3 text-sm">
        {messages.map((m) => (
          <li key={m.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-medium">{t(`sms.events.${m.event}`)}</span>
              <Badge variant={TONE[m.status]}>{t(`sms.status.${m.status}`)}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {format(new Date(m.sent_at ?? m.created_at), 'MMM d, HH:mm')}
              {m.phone && <> · <span className="font-mono">{m.phone}</span></>}
              {reason(m) && <> · {reason(m)}</>}
            </p>
            {m.body && <p className="text-xs italic">“{m.body}”</p>}
          </li>
        ))}
      </ul>
    </div>
  );
};
