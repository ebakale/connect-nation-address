import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, FileText, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import CameraCapture from '@/components/CameraCapture';

interface FileFieldProps {
  label: string;
  hint: string;
  accept: string;
  allowed: (file: File) => boolean;
  /** Shown when a file of the wrong kind or size is chosen */
  notAllowed: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Offer to take the picture with the camera */
  camera?: boolean;
  error?: string;
  testId?: string;
}

/** One file, chosen or photographed. Nothing is sent until the form is */
export const FileField = ({ label, hint, accept, allowed, notAllowed, file, onChange, camera, error, testId }: FileFieldProps) => {
  const { t } = useTranslation('address');
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file?.type.startsWith('image/')) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const choose = (next: File | undefined) => {
    if (!next) return;
    if (allowed(next)) onChange(next);
    else toast.error(notAllowed);
  };

  return (
    <div className="space-y-2" data-testid={testId}>
      <Label htmlFor={id}>{label}</Label>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>
      {file ? (
        <div className="flex items-center gap-3 rounded-md border border-border p-3">
          {preview
            ? <img src={preview} alt="" className="h-16 w-16 rounded object-cover" />
            : <FileText className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
          <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
          <Button type="button" variant="ghost" size="icon" aria-label={t('request.removeFile')} onClick={() => onChange(null)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => input.current?.click()}>
            <Upload className="mr-2 h-4 w-4" />{t('request.chooseFile')}
          </Button>
          {camera && (
            <Button type="button" variant="outline" onClick={() => setCameraOpen(true)}>
              <Camera className="mr-2 h-4 w-4" />{t('takePhoto')}
            </Button>
          )}
        </div>
      )}
      <input ref={input} id={id} type="file" accept={accept} className="hidden" aria-describedby={`${id}-hint`}
        onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} />
      {error && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}
      {camera && (
        <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>{t('takePhotoTitle')}</DialogTitle></DialogHeader>
            <CameraCapture onCapture={(taken) => { choose(taken); setCameraOpen(false); }} onClose={() => setCameraOpen(false)} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
