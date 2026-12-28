// Several reports of the same emergency: possible duplicates, merging one
// report into another, the reports merged here, and undoing a merge.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Copy, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useIncidentMerges } from '@/hooks/useIncidentMerges';
import type { EmergencyIncident } from './types';

interface PendingMerge {
  duplicate: { id: string; number: string };
  main: { id: string; number: string };
}

const time = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
const OPEN = (status: string) => status !== 'resolved' && status !== 'closed';

interface MergeCardProps {
  incident: EmergencyIncident;
  onChanged?: () => void;
  /** Only when there are reports to compare or already merged, or only when there are none */
  when?: 'found' | 'notFound';
}

export const MergeCard = ({ incident, onChanged, when }: MergeCardProps) => {
  const { t } = useTranslation('emergency');
  const merges = useIncidentMerges(incident);
  const { canMerge, mergedInto, mergedReports, suggestions } = merges;
  const [pending, setPending] = useState<PendingMerge | null>(null);
  const [reason, setReason] = useState('');
  const [undoing, setUndoing] = useState<{ id: string; number: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [otherNumber, setOtherNumber] = useState('');
  const [otherError, setOtherError] = useState('');

  const isOpen = OPEN(incident.status) && !incident.merged_into_id;
  const self = { id: incident.id, number: incident.incident_number };
  const showFind = canMerge && isOpen;
  if (!merges.loaded) return null;
  const found = !!mergedInto || mergedReports.length > 0 || suggestions.length > 0;
  if (when && found !== (when === 'found')) return null;
  if (!mergedInto && mergedReports.length === 0 && suggestions.length === 0 && !showFind) return null;

  const fail = (err: unknown) =>
    toast.error(t('merge.failed'), { description: err instanceof Error ? err.message : (err as { message?: string })?.message });

  const confirmMerge = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await merges.merge(pending.duplicate.id, pending.main.id, reason);
      toast.success(t('merge.merged', { duplicate: pending.duplicate.number, main: pending.main.number }));
      setPending(null);
      setReason('');
      await merges.refresh();
      onChanged?.();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const confirmUndo = async () => {
    if (!undoing) return;
    setBusy(true);
    try {
      await merges.unmerge(undoing.id);
      toast.success(t('merge.undone', { number: undoing.number }));
      setUndoing(null);
      await merges.refresh();
      onChanged?.();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const mergeIntoOther = async () => {
    setOtherError('');
    const found = await merges.findOpenIncident(otherNumber);
    if (!found || found.id === incident.id) return setOtherError(t('merge.notFound'));
    if (found.merged_into_id || !OPEN(found.status)) return setOtherError(t('merge.notOpen', { number: found.incident_number }));
    setPending({ duplicate: self, main: { id: found.id, number: found.incident_number } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Copy className="h-4 w-4" />
          {t('merge.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {/* This report was merged into another incident */}
        {mergedInto && (
          <div className="space-y-2">
            <p>
              {t('merge.mergedInto', { number: mergedInto.incident_number })}
              {mergedInto.merged_at && <span className="text-muted-foreground"> · {time(mergedInto.merged_at)}</span>}
            </p>
            {mergedInto.reason && <p className="text-muted-foreground">{t('merge.reasonShown', { reason: mergedInto.reason })}</p>}
            <p className="text-muted-foreground">{t('merge.followsMain')}</p>
            {canMerge && (OPEN(mergedInto.status) ? (
              <Button variant="outline" size="sm" onClick={() => setUndoing(self)}>
                <Undo2 className="h-4 w-4 mr-1" />{t('merge.undo')}
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">{t('merge.mainClosed')}</p>
            ))}
          </div>
        )}

        {/* Reports merged into this incident */}
        {mergedReports.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">{t('merge.reportsHere', { count: mergedReports.length })}</h4>
            <ul className="space-y-2">
              {mergedReports.map((r) => (
                <li key={r.id} className="rounded border p-2 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono font-medium">{r.incident_number}</span>
                    <span className="text-xs text-muted-foreground">{time(r.reported_at)}</span>
                  </div>
                  {r.incident_message && <p>“{r.incident_message}”</p>}
                  {r.location_address && <p className="text-xs text-muted-foreground">{r.location_address}</p>}
                  {r.reporter_contact_info && <p className="text-xs text-muted-foreground">{t('merge.caller', { contact: r.reporter_contact_info })}</p>}
                  {canMerge && OPEN(incident.status) && (
                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setUndoing({ id: r.id, number: r.incident_number })}>
                      <Undo2 className="h-3.5 w-3.5 mr-1" />{t('merge.undo')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Open reports that may be the same emergency */}
        {canMerge && isOpen && suggestions.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium flex items-center gap-2">
              <Badge variant="warning">{t('merge.possibleDuplicate')}</Badge>
              <span className="text-xs text-muted-foreground font-normal">{t('merge.suggestionRule')}</span>
            </h4>
            <ul className="space-y-2">
              {suggestions.map((s) => (
                <li key={s.id} className="rounded border p-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono font-medium">{s.incident_number}</span>
                    <span className="text-xs text-muted-foreground">
                      {t('merge.distance', { metres: s.distance_m })} · {time(s.reported_at)} · {t(`statusLabels.${s.status}`, { defaultValue: s.status })}
                    </span>
                  </div>
                  {s.location_address && <p className="text-xs text-muted-foreground">{s.location_address}</p>}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline"
                      onClick={() => setPending({ duplicate: self, main: { id: s.id, number: s.incident_number } })}>
                      {t('merge.mergeThisInto', { number: s.incident_number })}
                    </Button>
                    <Button size="sm" variant="outline"
                      onClick={() => setPending({ duplicate: { id: s.id, number: s.incident_number }, main: self })}>
                      {t('merge.mergeHere', { number: s.incident_number })}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Any other incident, by its number */}
        {showFind && (
          <div className="space-y-1">
            <Label htmlFor={`merge-other-${incident.id}`}>{t('merge.otherLabel')}</Label>
            <div className="flex gap-2">
              <Input id={`merge-other-${incident.id}`} value={otherNumber} placeholder="INC-2026-000123"
                onChange={(e) => { setOtherNumber(e.target.value); setOtherError(''); }} className="font-mono" />
              <Button variant="outline" disabled={!otherNumber.trim()} onClick={mergeIntoOther}>{t('merge.mergeButton')}</Button>
            </div>
            {otherError && <p className="text-xs text-destructive">{otherError}</p>}
          </div>
        )}
      </CardContent>

      <AlertDialog open={!!pending} onOpenChange={(open) => { if (!open && !busy) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending && t('merge.confirmTitle', { duplicate: pending.duplicate.number, main: pending.main.number })}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>{pending && t('merge.confirmClosed', { duplicate: pending.duplicate.number })}</li>
                <li>{pending && t('merge.confirmUnits', { main: pending.main.number })}</li>
                <li>{pending && t('merge.confirmReporter', { main: pending.main.number })}</li>
                <li>{t('merge.confirmUndo')}</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1">
            <Label htmlFor="merge-reason">{t('merge.reasonLabel')}</Label>
            <Textarea id="merge-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t('merge.cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); confirmMerge(); }}>
              {t('merge.confirmButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!undoing} onOpenChange={(open) => { if (!open && !busy) setUndoing(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{undoing && t('merge.undoTitle', { number: undoing.number })}</AlertDialogTitle>
            <AlertDialogDescription>{t('merge.undoText')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t('merge.cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); confirmUndo(); }}>
              {t('merge.undo')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
