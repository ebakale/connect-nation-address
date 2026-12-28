// A visit a reviewer asked for, in three steps: getting there, what is there,
// and the proof. The visit informs the reviewer; it never decides the request.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, CheckCircle2, HelpCircle, Loader2, Navigation, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { PlaceMap } from '@/components/PlaceMap';
import { Steps } from '@/components/review/ReviewSteps';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { useMapWindow } from '@/hooks/useMapWindow';
import { formatPlace } from '@/lib/addressPlace';
import { distanceMetres } from '@/lib/fieldVisit';
import { HOME_PHOTO_ACCEPT, homeFileAllowed, uploadHomeFile } from '@/lib/homeFiles';
import { webLink } from '@/lib/safeHtml';
import { formatUnit } from '@/lib/units';
import { PhotoButton, PositionButton } from './CaptureSteps';

export interface VisitRequest {
  id: string;
  street: string | null;
  neighbourhood: string | null;
  landmark: string | null;
  building: string | null;
  city: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  photo_url: string | null;
  field_visit_question: string | null;
  field_visit_requested_at: string | null;
  /** Set when the visit is about someone's home; its photo is then private */
  home?: { uac: string | null; unit: string | null; people: string | null };
}

type Result = 'matches' | 'differs' | 'not_found';
const RESULTS: { value: Result; icon: typeof CheckCircle2 }[] = [
  { value: 'matches', icon: CheckCircle2 },
  { value: 'differs', icon: HelpCircle },
  { value: 'not_found', icon: XCircle },
];

export const VisitSteps = ({ request, onDone, onLeave }: { request: VisitRequest; onDone: () => void; onLeave: () => void }) => {
  const { t } = useTranslation(['registry', 'dashboard', 'address']);
  const { showRoute } = useMapWindow();
  const { user } = useAuth();
  const { home } = request;
  const [result, setResult] = useState<Result | null>(null);
  const [report, setReport] = useState('');
  const [position, setPosition] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const point = request.latitude !== null && request.longitude !== null ? { lat: request.latitude, lng: request.longitude } : null;
  const title = [home?.unit && formatUnit(home.unit, t), formatPlace(request)].filter(Boolean).join(' · ');
  const needsReport = result !== null && result !== 'matches';

  const save = async () => {
    if (!result || !user) return;
    setSaving(true);
    try {
      if (home) {
        // The photo shows someone's door
        const path = photo ? await uploadHomeFile(user.id, `visit-${request.id}`, photo) : undefined;
        const { error } = await supabase.rpc('record_home_visit', {
          p_visit_id: request.id, p_result: result, p_report: report.trim() || undefined, p_latitude: position?.lat, p_longitude: position?.lng, p_photo_path: path,
        });
        if (error) throw error;
      } else {
        let photoUrl: string | null = null;
        if (photo) {
          const path = `${user.id}/visit-${request.id}-${Date.now()}.${(photo.name.split('.').pop() || 'jpg').toLowerCase()}`;
          const { error } = await supabase.storage.from('address-photos').upload(path, photo);
          if (error) throw error;
          photoUrl = supabase.storage.from('address-photos').getPublicUrl(path).data.publicUrl;
        }
        // The types mark every argument as required; the function takes null for what is missing
        const { error } = await supabase.rpc('record_field_visit', {
          p_request_id: request.id, p_result: result, p_report: (report.trim() || null) as string,
          p_latitude: (position?.lat ?? null) as number, p_longitude: (position?.lng ?? null) as number, p_photo_url: photoUrl as string,
        });
        if (error) throw error;
      }
      toast.success(t('dashboard:fieldVisits.saved'));
      onDone();
    } catch (error) {
      console.error('Recording the field visit failed', error);
      toast.error(t('dashboard:fieldVisits.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="field-visit-form">
      <h3 className="break-words text-lg font-semibold">{title}</h3>
      <Steps onLeave={onLeave} leaveLabel={t('registry:round.title')} steps={[
        {
          title: t('registry:visit.steps.go'),
          content: (
            <>
              <p className="text-sm text-muted-foreground">{[request.building, request.city, request.region].filter(Boolean).join(' · ')}</p>
              {home?.uac && <p className="break-all font-mono text-xs">{home.uac}</p>}
              {home?.people && <p className="text-sm">{t('address:units.saysLivesHere', { name: home.people })}</p>}
              <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
                <p className="text-xs font-medium text-muted-foreground">{t('dashboard:fieldVisits.question')}</p>
                <p className="whitespace-pre-wrap">{request.field_visit_question}</p>
              </div>
              {point && (
                <>
                  <PlaceMap className="h-56 rounded-md border" place={{ ...point, title }} />
                  <Button size="lg" variant="outline" className="w-full" onClick={() => showRoute({ ...point, title, subtitle: `${request.city}, ${request.region}` })}>
                    <Navigation className="mr-2 h-5 w-5" aria-hidden="true" />{t('registry:visit.route')}
                  </Button>
                </>
              )}
              {request.photo_url && (
                <Button asChild variant="outline" size="sm">
                  <a href={webLink(request.photo_url)} target="_blank" rel="noopener noreferrer"><Camera className="mr-2 h-4 w-4" aria-hidden="true" />{t('dashboard:fieldVisits.applicantPhoto')}</a>
                </Button>
              )}
            </>
          ),
        },
        {
          title: t('dashboard:fieldVisits.whatDidYouFind'), ready: !!result && (!needsReport || !!report.trim()),
          content: (
            <>
              <div className="grid gap-2" role="radiogroup" aria-label={t('dashboard:fieldVisits.whatDidYouFind')}>
                {RESULTS.map(({ value, icon: Icon }) => (
                  <Button key={value} type="button" role="radio" size="lg" aria-checked={result === value} variant={result === value ? 'default' : 'outline'}
                    className="h-auto min-h-12 justify-start whitespace-normal py-2 text-left" onClick={() => setResult(value)}>
                    <Icon className="mr-2 h-5 w-5 shrink-0" aria-hidden="true" />{t(`dashboard:fieldVisits.result.${value}`)}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <Label htmlFor="visit-report">{t(needsReport ? 'dashboard:fieldVisits.reportNeeded' : 'dashboard:fieldVisits.reportOptional')}</Label>
                <Textarea id="visit-report" rows={3} value={report} onChange={(e) => setReport(e.target.value)} placeholder={t('dashboard:fieldVisits.reportPlaceholder')} />
              </div>
            </>
          ),
        },
        {
          title: t('registry:visit.steps.send'),
          content: (
            <>
              <PositionButton position={position} onPosition={setPosition} />
              {position && point && <p className="text-sm text-muted-foreground">{t('dashboard:fieldVisits.fromRequested', { metres: Math.round(distanceMetres(position, point)) })}</p>}
              <PhotoButton label={t(photo ? 'registry:capture.photoAgain' : 'registry:capture.photo')} accept={home ? HOME_PHOTO_ACCEPT : 'image/*'} onPhoto={(file) => {
                if (home && !homeFileAllowed(file)) toast.error(t('address:units.document.badFile'));
                else setPhoto(file);
              }} />
              {photo && <p className="flex items-center gap-2 break-all text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />{photo.name}</p>}
              {!position && <p className="text-sm text-muted-foreground">{t('dashboard:fieldVisits.positionHint')}</p>}
              <Button size="lg" className="w-full" onClick={save} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{t('dashboard:fieldVisits.save')}
              </Button>
            </>
          ),
        },
      ]} />
    </div>
  );
};
