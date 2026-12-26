/// <reference types="google.maps" />
// Choosing a point on Google Maps. Opened by UniversalLocationPicker, which has
// already loaded Google Maps and uses OpenStreetMap when it cannot be loaded.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { OSM_CONFIG } from '@/lib/osmConfig';

interface MapLocationPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (lat: number, lng: number) => void | Promise<void>;
  /** Latitude, longitude */
  initialCenter?: [number, number];
}

export default function MapLocationPicker({ open, onOpenChange, onConfirm, initialCenter }: MapLocationPickerProps) {
  const { t } = useTranslation(['dashboard', 'common']);
  // State, not a ref: the window's contents appear after this component does
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const start = useRef(initialCenter);
  start.current = initialCenter;

  useEffect(() => {
    if (!container) return;
    setSelected(null);
    const [lat, lng] = start.current ?? OSM_CONFIG.defaultCenter;
    const map = new google.maps.Map(container, { center: { lat, lng }, zoom: 14, streetViewControl: false });
    let marker: google.maps.Marker | null = null;
    const choose = (event: google.maps.MapMouseEvent) => {
      if (!event.latLng) return;
      const point = { lat: event.latLng.lat(), lng: event.latLng.lng() };
      setSelected(point);
      if (marker) marker.setPosition(point);
      else {
        marker = new google.maps.Marker({ position: point, map, draggable: true });
        marker.addListener('dragend', choose);
      }
    };
    map.addListener('click', choose);
    return () => {
      marker?.setMap(null);
      google.maps.event.clearInstanceListeners(map);
    };
  }, [container]);

  const confirm = async () => {
    if (!selected) return;
    setConfirming(true);
    try {
      await onConfirm(selected.lat, selected.lng);
      onOpenChange(false);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('dashboard:map.selectLocation')}</DialogTitle>
          <DialogDescription>
            {selected ? `${t('dashboard:map.selectedCoordinates')}: ${selected.lat.toFixed(6)}, ${selected.lng.toFixed(6)}` : t('dashboard:map.clickToSelect')}
          </DialogDescription>
        </DialogHeader>
        <div ref={setContainer} className="h-[55vh] min-h-[280px] overflow-hidden rounded-lg border border-border" data-testid="google-location-map" />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common:cancel')}</Button>
          <Button type="button" onClick={confirm} disabled={!selected || confirming}>{t('dashboard:map.confirmLocation')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
