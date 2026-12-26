// On an address request, for its reviewer: ask a field agent to check the place
// on site, and read what they found (see migration 20261228130000). The visit
// informs the decision; it never makes it.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNowStrict } from 'date-fns';
import { Camera, MapPinned } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { distanceMetres, type FieldVisitFields } from '@/lib/fieldVisit';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { webLink } from '@/lib/safeHtml';

interface Props {
  request: FieldVisitFields & { id: string; latitude?: number | null; longitude?: number | null };
  onChanged: () => void;
  /** Sends the question; by default for an address request */
  send?: (question: string) => PromiseLike<{ error: unknown }>;
  /** Opens a photo that has no public address */
  openPhoto?: () => void;
}

const RESULT_TONE: Record<string, string> = {
  matches: 'border-success/40 bg-success/10 text-success',
  differs: 'border-warning/40 bg-warning/10 text-warning',
  not_found: 'border-destructive/40 bg-destructive/10 text-destructive',
};

export const FieldVisitPanel = ({ request, onChanged, send, openPhoto }: Props) => {
  const { t } = useTranslation(['dashboard', 'common']);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [saving, setSaving] = useState(false);
  const ago = (iso?: string | null) => (iso ? formatDistanceToNowStrict(new Date(iso), { addSuffix: true }) : '');

  const ask = async () => {
    setSaving(true);
    const { error } = await (send
      ? send(question.trim())
      : supabase.rpc('request_field_visit', { p_request_id: request.id, p_question: question.trim() }));
    setSaving(false);
    if (error) {
      console.error('Asking for a field visit failed', error);
      toast.error(t('dashboard:fieldVisits.askFailed'));
      return;
    }
    toast.success(t('dashboard:fieldVisits.asked'));
    setAsking(false);
    setQuestion('');
    onChanged();
  };

  const done = request.field_visit_status === 'done';
  const waiting = request.field_visit_status === 'requested';
  const away = done && request.field_visit_latitude != null && request.field_visit_longitude != null
    && request.latitude != null && request.longitude != null
    ? Math.round(distanceMetres(
      { lat: request.field_visit_latitude, lng: request.field_visit_longitude },
      { lat: request.latitude, lng: request.longitude },
    ))
    : null;

  return (
    <div className="space-y-2" data-testid={`field-visit-${request.id}`}>
      {waiting && (
        <div className="rounded-md border p-3 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <MapPinned className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            {t('dashboard:fieldVisits.waiting', { time: ago(request.field_visit_requested_at) })}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{request.field_visit_question}</p>
        </div>
      )}
      {done && request.field_visit_result && (
        <div className="space-y-1 rounded-md border p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{t('dashboard:fieldVisits.doneTitle', { time: ago(request.field_visit_at) })}</span>
            <Badge variant="outline" className={RESULT_TONE[request.field_visit_result]}>
              {t(`dashboard:fieldVisits.result.${request.field_visit_result}`)}
            </Badge>
          </div>
          {request.field_visit_question && (
            <p className="text-xs text-muted-foreground">{t('dashboard:fieldVisits.youAsked', { question: request.field_visit_question })}</p>
          )}
          {request.field_visit_report && <p className="whitespace-pre-wrap">{request.field_visit_report}</p>}
          <p className="text-xs text-muted-foreground">
            {away !== null ? t('dashboard:fieldVisits.agentWasAway', { metres: away }) : t('dashboard:fieldVisits.noPosition')}
          </p>
          {request.field_visit_photo_url && (
            <a href={webLink(request.field_visit_photo_url)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Camera className="h-3 w-3" aria-hidden="true" />
              {t('dashboard:fieldVisits.visitPhoto')}
            </a>
          )}
          {openPhoto && (
            <Button size="sm" variant="outline" onClick={openPhoto}>
              <Camera className="mr-1 h-4 w-4" aria-hidden="true" />
              {t('dashboard:fieldVisits.visitPhoto')}
            </Button>
          )}
        </div>
      )}

      {asking ? (
        <div className="space-y-2 rounded-md border p-3">
          <Label htmlFor={`visit-question-${request.id}`}>{t('dashboard:fieldVisits.whatToCheck')}</Label>
          <Textarea id={`visit-question-${request.id}`} rows={3} value={question} onChange={(e) => setQuestion(e.target.value)}
            placeholder={t('dashboard:fieldVisits.whatToCheckPlaceholder')} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={ask} disabled={saving || !question.trim()}>{t('dashboard:fieldVisits.send')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)} disabled={saving}>{t('common:buttons.cancel')}</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setAsking(true)}>
          <MapPinned className="mr-1 h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
          {waiting || done ? t('dashboard:fieldVisits.askAgain') : t('dashboard:fieldVisits.ask')}
        </Button>
      )}
    </div>
  );
};
