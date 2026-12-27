// Field visits: the address requests a reviewer asked a field agent to check on
// site (see migration 20261228130000). The agent goes to the place, says whether
// what is there matches the request, and records where they stood and a photo.
// The visit never decides the request: the reviewer still does.
// The database shows an agent only the visits asked for in their area.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { Camera, CheckCircle2, Loader2, LocateFixed, MapPinned, XCircle, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useWorkRoles } from '@/lib/workRoles';
import { formatPlace } from '@/lib/addressPlace';
import { distanceMetres } from '@/lib/fieldVisit';
import { HOME_PHOTO_ACCEPT, homeFileAllowed, uploadHomeFile } from '@/lib/homeFiles';
import { formatUnit } from '@/lib/units';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { BuildingUnits } from '@/components/AddressUnits';
import { webLink } from '@/lib/safeHtml';
import { useMapWindow } from '@/hooks/useMapWindow';

interface VisitRequest {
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
  /** Set when the visit is to a home inside a building */
  home?: { uac: string; unit: string; people: string | null };
}

const COLUMNS = 'id, street, neighbourhood, landmark, building, city, region, latitude, longitude, photo_url, field_visit_question, field_visit_requested_at';
type Result = 'matches' | 'differs' | 'not_found';
const RESULTS: { value: Result; icon: typeof CheckCircle2 }[] = [
  { value: 'matches', icon: CheckCircle2 },
  { value: 'differs', icon: HelpCircle },
  { value: 'not_found', icon: XCircle },
];

export const FieldVisits = () => {
  const { t } = useTranslation(['dashboard', 'common']);
  const { user } = useAuth();
  const work = useWorkRoles();
  const linked = useSearchParams()[0].get('request');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['field-visits', user?.id],
    enabled: !!user && work.fieldVisits,
    queryFn: async () => {
      const [requests, homes] = await Promise.all([
        supabase
          .from('address_requests')
          .select(COLUMNS)
          .eq('field_visit_status', 'requested')
          .order('field_visit_requested_at', { ascending: true }),
        supabase.rpc('home_visits_for_agent'),
      ]);
      if (requests.error) throw requests.error;
      if (homes.error) throw homes.error;
      const toHomes = (homes.data ?? []).map(({ uac, unit, people, question, requested_at, ...place }): VisitRequest => ({
        ...place, photo_url: null, field_visit_question: question, field_visit_requested_at: requested_at, home: { uac, unit, people },
      }));
      return [...((requests.data ?? []) as VisitRequest[]), ...toHomes]
        .sort((a, b) => (a.field_visit_requested_at ?? '').localeCompare(b.field_visit_requested_at ?? ''));
    },
  });

  if (!work.fieldVisits) {
    return (
      <Card><CardContent className="py-10 text-center text-muted-foreground">{t('dashboard:fieldVisits.notForYou')}</CardContent></Card>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">{t('dashboard:fieldVisits.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('dashboard:fieldVisits.intro')}</p>
      </div>
      {isLoading && [0, 1].map((i) => <Skeleton key={i} className="h-40 w-full" />)}
      {isError && <p className="text-sm text-destructive">{t('dashboard:fieldVisits.couldNotLoad')}</p>}
      {data && data.length === 0 && (
        <Card><CardContent className="py-10 text-center text-muted-foreground">{t('dashboard:fieldVisits.none')}</CardContent></Card>
      )}
      {data?.map((request) => (
        <VisitCard key={request.id} request={request} startOpen={linked === request.id} onDone={() => refetch()} />
      ))}
      <BuildingUnits />
    </div>
  );
};

const VisitCard = ({ request, startOpen, onDone }: { request: VisitRequest; startOpen: boolean; onDone: () => void }) => {
  const { t } = useTranslation(['dashboard', 'address', 'common']);
  const { showPlace } = useMapWindow();
  const { user } = useAuth();
  const { home } = request;
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(startOpen);
  const [result, setResult] = useState<Result | null>(null);
  const [report, setReport] = useState('');
  const [position, setPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  // Opened from My work: bring it into view
  useEffect(() => {
    if (startOpen) card.current?.scrollIntoView({ block: 'start' });
  }, [startOpen]);

  const hasPoint = request.latitude != null && request.longitude != null;
  const away = position && hasPoint ? distanceMetres(position, { lat: request.latitude!, lng: request.longitude! }) : null;
  // A report is needed unless the place matches
  const needsReport = result !== null && result !== 'matches';
  const canSave = !!result && (!needsReport || report.trim().length > 0) && !saving;

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error(t('common:notices.locationUnsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
        setLocating(false);
      },
      () => {
        toast.error(t('common:notices.gpsFailed'));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 20000 },
    );
  };

  // Inside a building the photo is private: it shows someone's door
  const saveHome = async (visitResult: Result, userId: string) => {
    const path = photo ? await uploadHomeFile(userId, `visit-${request.id}`, photo) : undefined;
    const { error } = await supabase.rpc('record_home_visit', {
      p_visit_id: request.id,
      p_result: visitResult,
      p_report: report.trim() || undefined,
      p_latitude: position?.lat,
      p_longitude: position?.lng,
      p_photo_path: path,
    });
    if (error) throw error;
  };

  const save = async () => {
    if (!result || !user) return;
    if (home && photo && !homeFileAllowed(photo)) {
      toast.error(t('address:units.document.badFile'));
      return;
    }
    setSaving(true);
    try {
      if (home) {
        await saveHome(result, user.id);
        toast.success(t('dashboard:fieldVisits.saved'));
        onDone();
        return;
      }
      let photoUrl: string | null = null;
      if (photo) {
        const ext = (photo.name.split('.').pop() || 'jpg').toLowerCase();
        const path = `${user.id}/visit-${request.id}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('address-photos').upload(path, photo);
        if (uploadError) throw uploadError;
        photoUrl = supabase.storage.from('address-photos').getPublicUrl(path).data.publicUrl;
      }
      // The generated types mark every argument as required; the function takes
      // null for a visit with no notes, position or photo
      const { error } = await supabase.rpc('record_field_visit', {
        p_request_id: request.id,
        p_result: result,
        p_report: (report.trim() || null) as string,
        p_latitude: (position?.lat ?? null) as number,
        p_longitude: (position?.lng ?? null) as number,
        p_photo_url: photoUrl as string,
      });
      if (error) throw error;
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
    <Card ref={card} id={`visit-${request.id}`} className={cn(startOpen && 'ring-2 ring-primary')}>
      <CardHeader className="space-y-1 pb-3">
        <CardTitle className="flex items-start gap-2 text-base">
          <MapPinned className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="break-words">{[home && formatUnit(home.unit, t), formatPlace(request)].filter(Boolean).join(' · ')}</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {[request.building, request.city, request.region].filter(Boolean).join(' · ')}
        </p>
        {home && <p className="font-mono text-xs">{home.uac}</p>}
        {home?.people && <p className="text-sm">{t('address:units.saysLivesHere', { name: home.people })}</p>}
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
          <p className="text-xs font-medium text-muted-foreground">{t('dashboard:fieldVisits.question')}</p>
          <p className="whitespace-pre-wrap text-sm">{request.field_visit_question}</p>
          {request.field_visit_requested_at && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t('dashboard:fieldVisits.askedAgo', { time: formatDistanceToNowStrict(new Date(request.field_visit_requested_at), { addSuffix: true }) })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {hasPoint && (
            <Button variant="outline" size="sm" onClick={() => showPlace({
              lat: request.latitude!, lng: request.longitude!, title: request.building || formatPlace(request), subtitle: `${request.city}, ${request.region}`,
            })}>
              <MapPinned className="mr-2 h-4 w-4" aria-hidden="true" />
              {t('dashboard:fieldVisits.openMap')}
            </Button>
          )}
          {request.photo_url && (
            <Button asChild variant="outline" size="sm">
              <a href={webLink(request.photo_url)} target="_blank" rel="noopener noreferrer">
                <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
                {t('dashboard:fieldVisits.applicantPhoto')}
              </a>
            </Button>
          )}
          {!open && (
            <Button size="sm" onClick={() => setOpen(true)}>{t('dashboard:fieldVisits.record')}</Button>
          )}
        </div>

        {open && (
          <div className="space-y-4 border-t pt-4" data-testid="field-visit-form">
            <div className="space-y-2">
              <Label>{t('dashboard:fieldVisits.whatDidYouFind')}</Label>
              <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t('dashboard:fieldVisits.whatDidYouFind')}>
                {RESULTS.map(({ value, icon: Icon }) => (
                  <Button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={result === value}
                    variant={result === value ? 'default' : 'outline'}
                    className="h-auto justify-start whitespace-normal py-2 text-left"
                    onClick={() => setResult(value)}
                  >
                    <Icon className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                    {t(`dashboard:fieldVisits.result.${value}`)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`report-${request.id}`}>
                {needsReport ? t('dashboard:fieldVisits.reportNeeded') : t('dashboard:fieldVisits.reportOptional')}
              </Label>
              <Textarea id={`report-${request.id}`} value={report} onChange={(e) => setReport(e.target.value)} rows={3}
                placeholder={t('dashboard:fieldVisits.reportPlaceholder')} />
            </div>
            <div className="space-y-2">
              <Button type="button" variant="outline" size="sm" onClick={locate} disabled={locating}>
                {locating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <LocateFixed className="mr-2 h-4 w-4" aria-hidden="true" />}
                {position ? t('dashboard:fieldVisits.positionAgain') : t('dashboard:fieldVisits.position')}
              </Button>
              {position && (
                <p className="text-xs text-muted-foreground" data-testid="field-visit-position">
                  {position.lat.toFixed(6)}, {position.lng.toFixed(6)} · ±{Math.round(position.accuracy)} m
                  {away !== null && <> · {t('dashboard:fieldVisits.fromRequested', { metres: Math.round(away) })}</>}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`photo-${request.id}`}>{t('dashboard:fieldVisits.photo')}</Label>
              <input id={`photo-${request.id}`} type="file" accept={home ? HOME_PHOTO_ACCEPT : 'image/*'} capture="environment"
                className="block w-full text-sm" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={save} disabled={!canSave}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {t('dashboard:fieldVisits.save')}
              </Button>
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>{t('common:buttons.cancel')}</Button>
            </div>
            {!position && <p className="text-xs text-muted-foreground">{t('dashboard:fieldVisits.positionHint')}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

