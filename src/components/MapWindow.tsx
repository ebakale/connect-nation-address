import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import GoogleMapsDirectionsView from '@/components/GoogleMapsDirectionsView';
import type { ShownMap } from '@/components/MapWindowProvider';
import { PlaceMap } from '@/components/PlaceMap';

interface MapWindowProps {
  shown: ShownMap;
  onShow: (next: ShownMap | null) => void;
}

/** A place on a map, or the way to it over the whole screen */
export default function MapWindow({ shown, onShow }: MapWindowProps) {
  const { t } = useTranslation('common');
  const { place, route, origin } = shown;
  const close = () => onShow(null);

  if (route) {
    return (
      <DialogPrimitive.Root open onOpenChange={close}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content className="fixed inset-0 z-50 bg-background" aria-describedby={undefined} data-testid="route-window">
            <DialogPrimitive.Title className="sr-only">{t('directions.title')}</DialogPrimitive.Title>
            <GoogleMapsDirectionsView
              destination={{ uac: place.title, readable: place.subtitle ?? place.title, coordinates: { lat: place.lat, lng: place.lng } }}
              origin={origin} onClose={close} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  return (
    <Dialog open onOpenChange={close}>
      <DialogContent className="grid-rows-[auto_1fr_auto] sm:max-w-3xl" data-testid="place-window">
        <DialogHeader>
          <DialogTitle className="break-words pr-8">{place.title}</DialogTitle>
          <DialogDescription>{place.subtitle || `${place.lat.toFixed(6)}, ${place.lng.toFixed(6)}`}</DialogDescription>
        </DialogHeader>
        <PlaceMap place={place} className="h-full min-h-[280px] rounded-lg border border-border sm:h-[55vh]" />
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={close}>{t('buttons.close')}</Button>
          <Button type="button" onClick={() => onShow({ place, route: true })}>
            <Navigation className="mr-2 h-4 w-4" aria-hidden="true" />{t('directions.title')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
