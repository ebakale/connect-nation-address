// On a home waiting for approval, for its reviewer: ask the person for a
// document (e.g. a rental contract or a water bill) and open the one they sent.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNowStrict } from 'date-fns';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { openHomeFile } from '@/lib/homeFiles';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface Props {
  applicant: {
    id: string;
    document_message: string | null;
    document_requested_at: string | null;
    document_path: string | null;
    document_sent_at: string | null;
  };
  onChanged: () => void;
}

export const HomeDocumentPanel = ({ applicant, onChanged }: Props) => {
  const { t } = useTranslation(['address', 'common']);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const ago = (iso: string | null) => (iso ? formatDistanceToNowStrict(new Date(iso), { addSuffix: true }) : '');

  const ask = async () => {
    setBusy(true);
    const { error } = await supabase.rpc('request_home_document', { p_address_id: applicant.id, p_message: message.trim() });
    setBusy(false);
    if (error) {
      console.error('Document not asked for:', error);
      toast.error(t('address:units.document.askFailed'));
      return;
    }
    toast.success(t('address:units.document.asked'));
    setAsking(false);
    setMessage('');
    onChanged();
  };

  const open = () => openHomeFile(applicant.document_path!).catch((error) => {
    console.error('Document not opened:', error);
    toast.error(t('address:units.document.openFailed'));
  });

  return (
    <div className="space-y-2" data-testid={`home-document-${applicant.id}`}>
      {applicant.document_message && (
        <div className="space-y-1 rounded-md border p-3 text-sm">
          <p className="font-medium">
            {applicant.document_path
              ? t('address:units.document.received', { time: ago(applicant.document_sent_at) })
              : t('address:units.document.waiting', { time: ago(applicant.document_requested_at) })}
          </p>
          <p className="whitespace-pre-wrap text-muted-foreground">{applicant.document_message}</p>
          {applicant.document_path && (
            <Button size="sm" variant="outline" onClick={open}>
              <FileText className="mr-1 h-4 w-4" aria-hidden="true" />
              {t('address:units.document.open')}
            </Button>
          )}
        </div>
      )}
      {asking ? (
        <div className="space-y-2 rounded-md border p-3">
          <Label htmlFor={`document-${applicant.id}`}>{t('address:units.document.which')}</Label>
          <Textarea id={`document-${applicant.id}`} rows={2} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder={t('address:units.document.placeholder')} />
          <p className="text-xs text-muted-foreground">{t('address:units.document.theySee')}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={ask} disabled={busy || !message.trim()}>{t('address:units.document.send')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)} disabled={busy}>{t('common:buttons.cancel')}</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setAsking(true)}>
          <FileText className="mr-1 h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
          {applicant.document_message ? t('address:units.document.askAgain') : t('address:units.document.ask')}
        </Button>
      )}
    </div>
  );
};
