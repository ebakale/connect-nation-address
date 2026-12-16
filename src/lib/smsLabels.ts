// Text message (SMS) states and reasons, for the order panel and postal administration.
import type { SmsMessage } from '@/types/postal';

// Reasons the database gives, in the reader's language
export const REASONS: Record<string, string> = {
  'No phone number': 'noPhone',
  'Not a valid phone number': 'badPhone',
  'Switched off for this PO box': 'offForBox',
  'Switched off in delivery preferences': 'offInPreferences',
  'SMS not set up': 'notSetUp',
  'Too old to send': 'tooOld',
};

export const TONE: Record<SmsMessage['status'], 'success' | 'warning' | 'destructive' | 'muted'> = {
  sent: 'success', pending: 'warning', sending: 'warning', failed: 'destructive', skipped: 'muted',
};
