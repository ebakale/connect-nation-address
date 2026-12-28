// What the person sees while a position gets better, and what to do when it did not.
import { useTranslation } from 'react-i18next';
import { MapPinned } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PRECISE_METRES, type PrecisePosition } from '@/hooks/usePrecisePosition';

export const PositionProgress = ({ best, onUse }: { best: PrecisePosition | null; onUse: () => void }) => {
  const { t } = useTranslation('address');
  return (
    <div className="space-y-2 rounded-md border bg-muted/40 p-3 text-sm" data-testid="position-progress">
      <p role="status">{best ? t('precise.improving', { metres: Math.round(best.accuracy) }) : t('precise.waiting')}</p>
      {best && <Button type="button" size="sm" variant="outline" onClick={onUse}>{t('precise.useNow')}</Button>}
    </div>
  );
};

/** Nothing when the position is precise, or was chosen on the map (no accuracy) */
export const PositionWarning = ({ accuracy, onMap }: { accuracy?: number; onMap: () => void }) => {
  const { t } = useTranslation('address');
  if (accuracy === undefined || accuracy <= PRECISE_METRES) return null;
  return (
    <div role="alert" className="space-y-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
      <p>{t('precise.imprecise', { metres: Math.round(accuracy) })}</p>
      <Button type="button" onClick={onMap}><MapPinned className="mr-2 h-4 w-4" aria-hidden="true" />{t('precise.markOnMap')}</Button>
    </div>
  );
};
