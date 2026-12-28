// Messages between the dispatch centre and the units of the area: one button
// with what is unread, one box to write to a unit or to all of them.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DetailPanel } from '@/components/staff/DetailPanel';
import { supabase } from '@/integrations/supabase/client';
import { useNotificationSound } from '@/hooks/useNotificationSound';
import { OUT_OF_SERVICE } from '@/lib/unitStatus';
import type { AreaUnit } from '@/components/supervision/useSupervision';

interface Message {
  id: string;
  from_user_id: string;
  from_unit_id: string | null;
  message_content: string;
  priority_level: number | null;
  acknowledged: boolean | null;
  created_at: string;
  metadata: { target_unit_id?: string } | null;
}

const ALL = 'all';
const KEY = ['dispatch', 'messages'];
const call = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('unit-communications', { body });
  if (error) throw error;
  return data;
};

export const DispatchMessages = ({ units, userId }: { units: AreaUnit[]; userId: string }) => {
  const { t } = useTranslation('emergency');
  const client = useQueryClient();
  const { soundEnabled, setSoundEnabled, playNotificationSound } = useNotificationSound();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState('');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Message[]> => (await call({ action: 'get_messages' }))?.messages ?? [],
    refetchInterval: 15_000,
  });
  useEffect(() => {
    const channel = supabase
      .channel('dispatch-messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'unit_communications' }, () => { void client.invalidateQueries({ queryKey: KEY }); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client]);

  const names = useMemo(() => new Map(units.map((u) => [u.id, `${u.unit_code} · ${u.unit_name}`])), [units]);
  // Those of the area's units
  const messages = (query.data ?? []).filter((m) => names.has(m.from_unit_id ?? m.metadata?.target_unit_id ?? ''));
  const isUnread = (m: Message) => !!m.from_unit_id && m.from_user_id !== userId && !m.acknowledged;
  const unread = messages.filter(isUnread);

  // A sound for what comes in, not for what was already there
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!query.data || names.size === 0) return;
    const fresh = heard.current && unread.filter((m) => !heard.current!.has(m.id));
    if (fresh?.length) playNotificationSound(Math.min(...fresh.map((m) => m.priority_level ?? 3)));
    heard.current = new Set(query.data.map((m) => m.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each reading
  }, [query.data, names]);

  const working = units.filter((u) => !OUT_OF_SERVICE.includes(u.status ?? ''));
  const run = async (body: Record<string, unknown>) => {
    setSaving(true);
    try {
      const data = await call(body);
      if (!data?.success) throw new Error('No confirmation');
      await query.refetch();
      return true;
    } catch (error) {
      console.error('Message not saved:', error);
      toast.error(t('dispatchBoard.messageFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const send = async () => {
    const targets = to === ALL ? working.map((u) => u.id) : [to];
    if (await run({ action: 'send_message', message_content: text.trim(), message_type: 'text', priority_level: 2, to_unit_ids: targets })) {
      toast.success(t('dispatchBoard.messageSent', { to: to === ALL ? t('dispatchBoard.allUnits', { count: targets.length }) : names.get(to) }));
      setText('');
    }
  };

  return (
    <>
      <Button variant="outline" className="h-11" onClick={() => setOpen(true)}>
        <MessageSquare className="mr-2 h-5 w-5" aria-hidden="true" />{t('dispatchBoard.messages')}
        {unread.length > 0 && <Badge variant="destructive" className="ml-2">{unread.length}</Badge>}
      </Button>
      {open && (
        <DetailPanel open onOpenChange={setOpen} title={t('dispatchBoard.messages')}>
          <div className="space-y-4" data-testid="dispatch-messages">
            <form className="space-y-3 rounded-lg border p-3" onSubmit={(e) => { e.preventDefault(); if (to && text.trim()) void send(); }}>
              <div className="space-y-1">
                <Label htmlFor="message-to">{t('dispatchBoard.to')}</Label>
                <Select value={to} onValueChange={setTo}>
                  <SelectTrigger id="message-to" className="h-11"><SelectValue placeholder={t('dispatchBoard.chooseUnit')} /></SelectTrigger>
                  <SelectContent>
                    {working.length > 0 && <SelectItem value={ALL}>{t('dispatchBoard.allUnits', { count: working.length })}</SelectItem>}
                    {units.map((u) => <SelectItem key={u.id} value={u.id}>{names.get(u.id)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} aria-label={t('dispatchBoard.message')} placeholder={t('dispatchBoard.message')} />
              <Button type="submit" className="h-11 w-full" disabled={saving || !to || !text.trim()}>{t('leadPage.send')}</Button>
            </form>
            {query.isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
            {query.isSuccess && messages.length === 0 && <p className="text-sm text-muted-foreground">{t('leadPage.noMessages')}</p>}
            <ul className="space-y-2">
              {[...unread, ...messages.filter((m) => !isUnread(m))].map((m) => {
                const unit = names.get(m.from_unit_id ?? m.metadata?.target_unit_id ?? '');
                return (
                  <li key={m.id} className={`space-y-2 rounded-md p-3 text-sm ${isUnread(m) ? 'border border-primary bg-primary/5' : 'bg-muted/50'}`}>
                    <p className="text-xs text-muted-foreground">
                      {m.from_unit_id ? unit : t('dispatchBoard.toUnit', { unit })} · {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {m.acknowledged && ` · ${t('leadPage.seen')}`}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{m.message_content}</p>
                    {m.from_unit_id && (
                      <div className="flex gap-2">
                        {isUnread(m) && <Button size="sm" disabled={saving} onClick={() => void run({ action: 'acknowledge_message', message_id: m.id })}>{t('leadPage.confirm')}</Button>}
                        <Button size="sm" variant="outline" onClick={() => setTo(m.from_unit_id!)}>{t('dispatchBoard.reply')}</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <Button variant="ghost" size="sm" onClick={() => setSoundEnabled(!soundEnabled)}>
              {soundEnabled ? <Bell className="mr-2 h-4 w-4" aria-hidden="true" /> : <BellOff className="mr-2 h-4 w-4" aria-hidden="true" />}
              {t(soundEnabled ? 'dispatchBoard.soundOn' : 'dispatchBoard.soundOff')}
            </Button>
          </div>
        </DetailPanel>
      )}
    </>
  );
};
