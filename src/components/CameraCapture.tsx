import { useEffect, useRef, useState } from "react";
import { useTranslation } from 'react-i18next';
import { Button } from "@/components/ui/button";

interface CameraCaptureProps {
  onCapture: (file: File, dataUrl: string) => void;
  onClose?: () => void;
}

export default function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const { t } = useTranslation(['address', 'common']);

  useEffect(() => {
    let closed = false;
    const start = async () => {
      try {
        const constraints: MediaStreamConstraints = {
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        // Closed while the person was still being asked for permission
        if (closed) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (e) {
        console.error("Camera error", e);
        if (!closed) setFailed(true);
      }
    };
    start();

    return () => {
      closed = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const capture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });
      const reader = new FileReader();
      reader.onload = () => {
        onCapture(file, reader.result as string);
        onClose?.();
      };
      reader.readAsDataURL(file);
    }, "image/jpeg", 0.9);
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full bg-muted rounded-lg overflow-hidden">
        <video ref={videoRef} playsInline muted onLoadedData={() => setReady(true)} className="w-full h-full object-cover" />
      </div>
      {failed && <p role="alert" className="text-destructive text-sm">{t('common:notices.cameraUnavailable')}</p>}
      <div className="flex gap-2 justify-center">
        <Button type="button" onClick={capture} disabled={!ready}>{t('address:photoSource.capture')}</Button>
        {onClose && (
          <Button type="button" variant="outline" onClick={onClose}>{t('address:photoSource.cancel')}</Button>
        )}
      </div>
    </div>
  );
}
