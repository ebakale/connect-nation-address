// Two ways to add a photo: take it now, or choose one taken before. On a phone
// the first opens its own camera app, which works without a connection. A
// computer would open its files instead, so there the camera is shown here.
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Image } from 'lucide-react';
import CameraCapture from '@/components/CameraCapture';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

interface PhotoSource { takePhoto: () => void; choosePhoto: () => void; fields: ReactNode }

/** The two actions, for a page with its own buttons. `fields` must be rendered */
export const usePhotoSource = (onPhoto: (file: File) => void, accept = 'image/*'): PhotoSource => {
  const { t } = useTranslation('address');
  const [touch] = useState(isTouchDevice);
  const [open, setOpen] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const picked = (e: ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) onPhoto(file); e.target.value = ''; };
  return {
    takePhoto: () => (touch ? camera.current?.click() : setOpen(true)),
    choosePhoto: () => files.current?.click(),
    fields: (
      <>
        <input ref={files} type="file" accept={accept} className="hidden" aria-label={t('photoSource.choose')} onChange={picked} />
        {touch
          ? <input ref={camera} type="file" accept={accept} capture="environment" className="hidden" aria-label={t('photoSource.take')} onChange={picked} />
          : (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent aria-describedby={undefined}>
                <DialogHeader><DialogTitle>{t('photoSource.take')}</DialogTitle></DialogHeader>
                <CameraCapture onCapture={onPhoto} onClose={() => setOpen(false)} />
              </DialogContent>
            </Dialog>
          )}
      </>
    ),
  };
};

export const PhotoPicker = ({ accept, onPhoto }: { accept?: string; onPhoto: (file: File) => void }) => {
  const { t } = useTranslation('address');
  const { takePhoto, choosePhoto, fields } = usePhotoSource(onPhoto, accept);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {fields}
      <Button type="button" size="lg" variant="outline" onClick={takePhoto}><Camera className="mr-2 h-5 w-5" aria-hidden="true" />{t('photoSource.take')}</Button>
      <Button type="button" size="lg" variant="outline" onClick={choosePhoto}><Image className="mr-2 h-5 w-5" aria-hidden="true" />{t('photoSource.choose')}</Button>
    </div>
  );
};
