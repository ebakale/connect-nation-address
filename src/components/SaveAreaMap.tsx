import { useEffect, useState } from 'react';
import { CloudOff, Download, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useOffline } from '@/hooks/useOffline';
import { canSaveMaps, saveAreaMap, savedTileCount, type Bounds } from '@/lib/offlineMap';

/**
 * "Save the map of this area" for the field maps, Google Maps and OpenStreetMap alike.
 * It saves OpenStreetMap tiles of the area on screen (src/lib/offlineMap.ts): without a
 * connection the field map switches to OpenStreetMap and shows them (UniversalFieldMap).
 * getBounds gives the area on screen, or null while the map is not ready.
 */
export const useSaveAreaMap = (getBounds: () => Bounds | null) => {
  const { t } = useTranslation('dashboard');
  const { isOnline } = useOffline();
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
  const [savedTiles, setSavedTiles] = useState(0);
  useEffect(() => { savedTileCount().then(setSavedTiles); }, []);

  const saveArea = async () => {
    const bounds = getBounds();
    if (!bounds || saving) return;
    try {
      const result = await saveAreaMap(bounds, (done, total) => setSaving({ done, total }));
      if (result.failed) toast.warning(t('fieldMap.offlineMap.partly', { count: result.failed }));
      else if (result.shrunk) toast.success(t('fieldMap.offlineMap.savedCentre', { km: Math.max(1, result.sideKm) }));
      else toast.success(t('fieldMap.offlineMap.saved'));
    } catch {
      toast.error(t('fieldMap.offlineMap.failed'));
    } finally {
      setSaving(null);
      setSavedTiles(await savedTileCount());
    }
  };

  const saveButton = canSaveMaps() ? (
    <Button variant="outline" size="sm" onClick={saveArea} disabled={!isOnline || !!saving} data-testid="save-area-map">
      {saving ? <RefreshCw className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
      {saving ? t('fieldMap.offlineMap.saving', { done: saving.done, total: saving.total }) : t('fieldMap.offlineMap.save')}
    </Button>
  ) : null;

  const helpLine = (
    <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
      <CloudOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>
        {isOnline ? t('fieldMap.offlineMap.help') : t('fieldMap.offlineMap.offlineNow')}
        {savedTiles > 0 && <> {t('fieldMap.offlineMap.savedCount', { count: savedTiles })}</>}
      </span>
    </p>
  );

  return { saveButton, helpLine };
};
