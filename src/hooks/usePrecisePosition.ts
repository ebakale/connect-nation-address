// The best position the device can give. The first answer usually comes from
// Wi-Fi or phone masts and may be 50 metres off or more; satellites need some
// seconds. So this keeps listening, keeps the best answer, and stops when it is
// good enough, when time is up, or when the person decides to use what there is.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';

export interface PrecisePosition { lat: number; lng: number; accuracy: number }

/** Metres: about the width of a house front */
export const PRECISE_METRES = 5;
const WAIT_MS = 45_000;
/** Computers have no satellite receiver: waiting longer does not help them */
const WAIT_WITHOUT_GPS_MS = 10_000;

export const usePrecisePosition = (onDone: (position: PrecisePosition) => void, onFail: () => void) => {
  const [locating, setLocating] = useState(false);
  const [best, setBest] = useState<PrecisePosition | null>(null);
  const finishRef = useRef<((cancelled?: boolean) => void) | null>(null);
  const handlers = useRef({ onDone, onFail });
  handlers.current = { onDone, onFail };

  // Leaving the page stops the receiver
  useEffect(() => () => finishRef.current?.(true), []);

  const start = useCallback(() => {
    if (finishRef.current) return;
    let found: PrecisePosition | null = null;
    let watch: string | null = null;
    let over = false;
    const stop = () => { if (watch !== null) void Geolocation.clearWatch({ id: watch }); };
    const finish = (cancelled = false) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      stop();
      finishRef.current = null;
      if (cancelled) return;
      setLocating(false);
      setBest(null);
      if (found) handlers.current.onDone(found);
      else handlers.current.onFail();
    };
    const timer = setTimeout(() => finish(), window.matchMedia('(pointer: coarse)').matches ? WAIT_MS : WAIT_WITHOUT_GPS_MS);
    finishRef.current = finish;
    setBest(null);
    setLocating(true);
    Geolocation.watchPosition({ enableHighAccuracy: true, timeout: WAIT_MS, maximumAge: 0 }, (p, error) => {
      if (over) return;
      if (!p) {
        // Permission refused: nothing more will come. Anything else may still pass
        if ((error as { code?: number } | undefined)?.code === 1) finish();
        return;
      }
      const { latitude: lat, longitude: lng, accuracy } = p.coords;
      if (found && accuracy >= found.accuracy) return;
      found = { lat, lng, accuracy };
      setBest(found);
      if (accuracy <= PRECISE_METRES) finish();
    }).then((id) => { watch = id; if (over) stop(); }).catch(() => finish());
  }, []);

  /** Use the best one so far */
  const useNow = useCallback(() => finishRef.current?.(), []);
  return { locating, best, start, useNow };
};
