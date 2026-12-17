// The addresses a field agent captured without a connection, still on the
// phone (src/lib/captureQueue.ts). They are sent on their own when the
// connection is back; the button sends them now.
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CloudOff, RefreshCw, Clock, Upload } from 'lucide-react';
import { useOffline } from '@/hooks/useOffline';
import { useAuth } from '@/hooks/useAuth';
import { onCaptureQueueChange, sendWaitingCaptures, waitingCaptures } from '@/lib/captureQueue';
import type { OfflineAddress } from '@/lib/offlineStorage';
import { formatPlace } from '@/lib/addressPlace';
import { cn } from '@/lib/utils';

export const OfflineSyncQueue = () => {
  const { t, i18n } = useTranslation('address');
  const { user } = useAuth();
  const { isOnline } = useOffline();
  const [items, setItems] = useState<OfflineAddress[]>([]);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    setItems(user ? await waitingCaptures(user.id) : []);
  }, [user]);

  const send = useCallback(async () => {
    setSending(true);
    try { await sendWaitingCaptures(); } finally {
      setSending(false);
      refresh();
    }
  }, [refresh]);

  useEffect(() => {
    refresh();
    return onCaptureQueueChange(refresh);
  }, [refresh]);

  // Send what is waiting as soon as the page opens with a connection, or the connection returns
  useEffect(() => {
    if (isOnline && user) send();
  }, [isOnline, user, send]);

  if (items.length === 0) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative gap-1.5 px-2" aria-label={t('phoneQueue.waiting', { count: items.length })} data-testid="capture-queue">
          <CloudOff className="h-4 w-4 text-amber-600" />
          <Badge variant="secondary" className="h-5 min-w-[20px] px-1 text-xs">{items.length}</Badge>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between gap-2 border-b p-3">
          <div>
            <h4 className="text-sm font-semibold">{t('phoneQueue.queueTitle')}</h4>
            <p className="text-xs text-muted-foreground">{t('phoneQueue.waiting', { count: items.length })}</p>
          </div>
          <Button variant="outline" size="sm" disabled={!isOnline || sending} onClick={send} className="gap-1 text-xs">
            {sending ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
            {t('phoneQueue.sendNow')}
          </Button>
        </div>
        <div className="max-h-60 overflow-y-auto">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 border-b px-3 py-2.5 last:border-0">
              <div className="rounded-md bg-muted p-1.5">
                <Clock className={cn('h-3.5 w-3.5 text-muted-foreground')} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{formatPlace(item)}, {item.city}</p>
                <p className="text-xs text-muted-foreground">
                  {t('phoneQueue.capturedAt', { when: new Date(item.created_at).toLocaleString(i18n.language) })}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t bg-amber-50 p-2 text-center text-xs text-amber-800">
          {isOnline ? t('phoneQueue.retryHelp') : t('phoneQueue.offlineHelp')}
        </div>
      </PopoverContent>
    </Popover>
  );
};
