import { useCallback, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

/** A registered building shown on a map: never its residents, floors or doors */
export type MapBuilding = Database['public']['Functions']['buildings_on_map']['Returns'][number];
export interface MapArea { south: number; west: number; north: number; east: number }

/** The database answers for areas up to this many degrees wide or high (about 16 km) */
const WIDEST = 0.15;

/** The registered buildings in the part of the map on screen: call "load" each time the map stops moving */
export const useBuildingsOnMap = () => {
  const [buildings, setBuildings] = useState<MapBuilding[]>([]);
  const [status, setStatus] = useState<'ready' | 'zoomIn' | 'failed'>('ready');
  const latest = useRef(0);

  const load = useCallback(async ({ south, west, north, east }: MapArea) => {
    const mine = ++latest.current;
    if (north - south > WIDEST || east - west > WIDEST) {
      setBuildings([]);
      setStatus('zoomIn');
      return;
    }
    const { data, error } = await supabase.rpc('buildings_on_map', { p_south: south, p_west: west, p_north: north, p_east: east });
    // The map has moved on since this was asked
    if (mine !== latest.current) return;
    if (error) console.error('Buildings not loaded:', error);
    setBuildings(data ?? []);
    setStatus(error ? 'failed' : 'ready');
  }, []);

  return { buildings, status, load };
};
