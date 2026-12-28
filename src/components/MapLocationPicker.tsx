/// <reference types="google.maps" />
// Choosing a point on Google Maps. Opened by UniversalLocationPicker, which has
// already loaded Google Maps and uses OpenStreetMap when it cannot be loaded.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BUILDING_ICON, BuildingOnMap, CHOSEN_BUILDING_ICON, buildingName } from '@/components/BuildingOnMap';
import { useBuildingsOnMap, type MapBuilding } from '@/hooks/useBuildingsOnMap';
import { OSM_CONFIG } from '@/lib/osmConfig';

interface MapLocationPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (lat: number, lng: number) => void | Promise<void>;
  /** Latitude, longitude */
  initialCenter?: [number, number];
  /** Shows registered buildings, and is called when the person chooses one instead of a point */
  onBuilding?: (building: MapBuilding) => void;
}

export default function MapLocationPicker({ open, onOpenChange, onConfirm, initialCenter, onBuilding }: MapLocationPickerProps) {
  const { t } = useTranslation(['dashboard', 'common']);
  // State, not a ref: the window's contents appear after this component does
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [building, setBuilding] = useState<MapBuilding | null>(null);
  const { buildings, status, load } = useBuildingsOnMap();
  const showBuildings = !!onBuilding;
  const [confirming, setConfirming] = useState(false);
  const start = useRef(initialCenter);
  start.current = initialCenter;

  useEffect(() => {
    if (!container) return;
    setSelected(null);
    setBuilding(null);
    const [lat, lng] = start.current ?? OSM_CONFIG.defaultCenter;
    const map = new google.maps.Map(container, { center: { lat, lng }, streetViewControl: false,
      // Near a known place: close, and from the air, to point at one entrance
      ...(start.current ? { zoom: 19, mapTypeId: 'hybrid' } : { zoom: 14 }) });
    setMap(map);
    const choose = (event: google.maps.MapMouseEvent) => {
      if (!event.latLng) return;
      const point = { lat: event.latLng.lat(), lng: event.latLng.lng() };
      setBuilding(null);
      setSelected(point);
    };
    map.addListener('click', choose);
    return () => {
      google.maps.event.clearInstanceListeners(map);
      setMap(null);
    };
  }, [container]);

  // The chosen point, which can be dragged
  useEffect(() => {
    if (!map || !selected) return;
    const marker = new google.maps.Marker({ position: selected, map, draggable: true });
    marker.addListener('dragend', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) setSelected({ lat: event.latLng.lat(), lng: event.latLng.lng() });
    });
    return () => marker.setMap(null);
  }, [map, selected]);

  useEffect(() => {
    if (!map || !showBuildings) return;
    const moved = map.addListener('idle', () => {
      const area = map.getBounds()?.toJSON();
      if (area) load(area);
    });
    return () => moved.remove();
  }, [map, showBuildings, load]);

  useEffect(() => {
    if (!map) return;
    const markers = buildings.map((b) => {
      const chosen = b.uac === building?.uac;
      const size = chosen ? 38 : 28;
      const marker = new google.maps.Marker({
        position: { lat: b.latitude, lng: b.longitude }, map, title: buildingName(b),
        icon: { url: chosen ? CHOSEN_BUILDING_ICON : BUILDING_ICON, scaledSize: new google.maps.Size(size, size), anchor: new google.maps.Point(size / 2, size / 2) },
      });
      marker.addListener('click', () => { setSelected(null); setBuilding(b); });
      return marker;
    });
    return () => markers.forEach((marker) => marker.setMap(null));
  }, [map, buildings, building?.uac]);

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
        {onBuilding && <BuildingOnMap building={building} status={status} onChoose={onBuilding} />}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common:cancel')}</Button>
          <Button type="button" onClick={confirm} disabled={!selected || confirming}>{t('dashboard:map.confirmLocation')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
