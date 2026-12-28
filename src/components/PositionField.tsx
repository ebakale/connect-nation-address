import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Loader2, MapPinned, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UniversalLocationPicker } from '@/components/UniversalLocationPicker';
import type { MapBuilding } from '@/hooks/useBuildingsOnMap';
import { usePrecisePosition } from '@/hooks/usePrecisePosition';
import { PositionProgress, PositionWarning } from '@/components/PrecisePositionStatus';

export interface Position { latitude: number; longitude: number }

interface PositionFieldProps {
  value: Position | null;
  onChange: (position: Position | null) => void;
  error?: string;
  /** The person found their building on the map: it has its code already */
  onBuilding: (building: MapBuilding) => void;
}

const inRange = (text: string, limit: number) => text.trim() !== '' && Math.abs(Number(text)) <= limit;

/** Where the building is: the phone's location, a point on the map, or typed coordinates */
export const PositionField = ({ value, onChange, error, onBuilding }: PositionFieldProps) => {
  const { t } = useTranslation(['address', 'common']);
  const [mapOpen, setMapOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState({ latitude: '', longitude: '' });

  // How far off the phone's position may be; unknown for a point chosen on the map
  const [accuracy, setAccuracy] = useState<number>();
  const { locating, best, start, useNow } = usePrecisePosition(
    (here) => { setAccuracy(here.accuracy); onChange({ latitude: here.lat, longitude: here.lng }); },
    () => toast.error(t('address:locationErrorDesc')),
  );

  const type = (next: typeof typed) => {
    setTyped(next);
    setAccuracy(undefined);
    onChange(inRange(next.latitude, 90) && inRange(next.longitude, 180)
      ? { latitude: Number(next.latitude), longitude: Number(next.longitude) } : null);
  };

  return (
    <div className="space-y-3 rounded-md border border-border p-4" data-testid="position-field">
      <div>
        <p className="text-sm font-medium">{t('address:request.position')} *</p>
        <p className="text-xs text-muted-foreground">{t('address:request.positionHint')}</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" onClick={start} disabled={locating} className="flex-1">
          {locating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Navigation className="mr-2 h-4 w-4" />}
          {t('address:request.useMyLocation')}
        </Button>
        <Button type="button" variant="outline" onClick={() => setMapOpen(true)} className="flex-1">
          <MapPinned className="mr-2 h-4 w-4" />{t('common:pickOnMap')}
        </Button>
      </div>
      {locating && <PositionProgress best={best} onUse={useNow} />}
      {value && !locating && (
        <p className="flex items-center gap-2 text-sm" role="status">
          <CheckCircle className="h-4 w-4 text-success" aria-hidden="true" />
          {t('address:request.positionSet')} ({value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}){accuracy !== undefined && ` · ±${Math.round(accuracy)} m`}
        </p>
      )}
      {value && !locating && <PositionWarning accuracy={accuracy} onMap={() => setMapOpen(true)} />}
      {typing ? (
        <div className="grid grid-cols-2 gap-3">
          {(['latitude', 'longitude'] as const).map((part) => (
            <div key={part} className="space-y-1.5">
              <Label htmlFor={`position-${part}`}>{t(`address:${part}`)}</Label>
              <Input id={`position-${part}`} type="number" step="any" value={typed[part]} onChange={(e) => type({ ...typed, [part]: e.target.value })} />
            </div>
          ))}
        </div>
      ) : (
        <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => setTyping(true)}>{t('common:enterCoordinates')}</Button>
      )}
      {error && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}
      <UniversalLocationPicker open={mapOpen} onOpenChange={setMapOpen}
        initialCenter={value ? [value.latitude, value.longitude] : undefined}
        onBuilding={(building) => { setMapOpen(false); onBuilding(building); }}
        onConfirm={(latitude, longitude) => { setMapOpen(false); setAccuracy(undefined); onChange({ latitude, longitude }); }} />
    </div>
  );
};
