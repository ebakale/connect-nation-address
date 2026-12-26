import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePostalLabels } from '@/hooks/usePostalLabels';
import { DeliveryOrder } from '@/types/postal';
import { Printer, Download, QrCode, Loader2 } from 'lucide-react';
import QRCodeLib from 'qrcode';
import { OrderDestination } from './OrderDestination';
import { fetchPostOfficeCode } from '@/hooks/usePostOfficeStaff';

interface LabelPreviewProps {
  open: boolean;
  onClose: () => void;
  order: DeliveryOrder;
}

export const LabelPreview = ({ open, onClose, order }: LabelPreviewProps) => {
  const { t } = useTranslation('postal');
  const { generating, printLabel, downloadLabel } = usePostalLabels();
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [office, setOffice] = useState<{ code: string; name: string } | null>(null);

  useEffect(() => {
    let live = true;
    setOffice(null);
    if (order?.delivery_office_id) fetchPostOfficeCode(order.delivery_office_id).then((o) => { if (live) setOffice(o); });
    return () => { live = false; };
  }, [order?.delivery_office_id]);

  useEffect(() => {
    if (open && order) {
      generateQRForOrder();
    }
  }, [open, order]);

  const generateQRForOrder = async () => {
    try {
      const trackingUrl = `${window.location.origin}/track?order=${order.order_number}`;
      const qrUrl = await QRCodeLib.toDataURL(trackingUrl, {
        width: 150,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' }
      });
      setQrCodeUrl(qrUrl);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  };

  const handlePrint = async () => {
    await printLabel(order);
  };

  const handleDownload = async () => {
    await downloadLabel(order);
  };

  const getPriorityLabel = (level: number) => {
    const labels: Record<number, string> = {
      1: t('priority.urgent'),
      2: t('priority.high'),
      3: t('priority.normal'),
      4: t('priority.low'),
      5: t('priority.economy'),
    };
    return labels[level] || labels[3];
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            {t('labels.preview')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Label Preview */}
          <div className="border-2 border-dashed rounded-lg p-6 bg-white">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-muted-foreground">{t('labels.from')}</p>
                  <p className="font-medium">{order.sender_name}</p>
                  {order.sender_phone && <p className="text-sm">{order.sender_phone}</p>}
                </div>
                <Badge variant={order.priority_level <= 2 ? 'destructive' : 'secondary'}>
                  {getPriorityLabel(order.priority_level)}
                </Badge>
              </div>

              {/* Recipient */}
              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground">{t('labels.to')}</p>
                <p className="text-lg font-bold">{order.recipient_name}</p>
                <p className="text-sm"><OrderDestination uac={order.recipient_address_uac} poBoxId={order.recipient_po_box_id} unit={order.recipient_unit} /></p>
                {office && <p className="text-xs text-muted-foreground">{t('labels.deliveryOffice', { code: office.code, name: office.name })}</p>}
                {order.recipient_phone && <p className="text-sm">{order.recipient_phone}</p>}
              </div>

              {/* QR Code and Details */}
              <div className="flex justify-between items-end border-t pt-4">
                <div className="space-y-1">
                  <p className="font-mono font-bold">{order.order_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {t(`package.types.${order.package_type}`)}
                  </p>
                  <div className="flex gap-2 mt-2">
                    {order.requires_signature && (
                      <Badge variant="outline" className="text-xs">
                        {t('labels.signatureRequired')}
                      </Badge>
                    )}
                    {order.requires_id_verification && (
                      <Badge variant="outline" className="text-xs">
                        {t('labels.idRequired')}
                      </Badge>
                    )}
                  </div>
                </div>
                {qrCodeUrl ? (
                  <img src={qrCodeUrl} alt="QR Code" className="w-24 h-24" />
                ) : (
                  <div className="w-24 h-24 bg-muted animate-pulse rounded" />
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handlePrint} disabled={generating} className="flex-1">
              {generating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Printer className="h-4 w-4 mr-2" />
              )}
              {t('labels.print')}
            </Button>
            <Button variant="outline" onClick={handleDownload} disabled={generating} className="flex-1">
              <Download className="h-4 w-4 mr-2" />
              {t('labels.download')}
            </Button>
            <Button variant="outline" onClick={onClose}>
              {t('common:buttons.close')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
