// A unit's messages with the dispatch centre, for its crew.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

interface Message {
  id: string;
  from_user_id: string;
  message_content: string;
  acknowledged: boolean | null;
  created_at: string;
}

const call = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('unit-communications', { body });
  if (error) throw error;
  return data;
};

export const useUnitMessages = (unitId: string | undefined) => useQuery({
  queryKey: ['unit-messages', unitId],
  enabled: !!unitId,
  queryFn: async (): Promise<Message[]> => (await call({ action: 'get_messages' }))?.messages ?? [],
  refetchInterval: 15_000,
});

export const UnitMessages = ({ unitId, userId }: { unitId: string; userId: string }) => {
  const { t } = useTranslation('emergency');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const messages = useUnitMessages(unitId);

  const run = async (body: Record<string, unknown>) => {
    setSaving(true);
    try {
      const data = await call(body);
      if (!data?.success) throw new Error('No confirmation');
      await messages.refetch();
      return true;
    } catch (error) {
      console.error('Message not saved:', error);
      toast.error(t('unitSteps.failed'));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const send = async () => {
    if (await run({ action: 'send_message', message_content: text.trim(), message_type: 'text', priority_level: 3, unit_id: unitId })) setText('');
  };

  return (
    <div className="space-y-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void send(); }}>
        <Input className="h-11" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('leadPage.write')} aria-label={t('leadPage.write')} />
        <Button type="submit" className="h-11" disabled={saving || !text.trim()} aria-label={t('leadPage.send')}><Send className="h-5 w-5" /></Button>
      </form>
      {messages.isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
      {messages.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('leadPage.noMessages')}</p>}
      <ul className="max-h-72 space-y-2 overflow-y-auto">
        {messages.data?.map((m) => {
          const mine = m.from_user_id === userId;
          return (
            <li key={m.id} className="flex items-start justify-between gap-3 rounded-md bg-muted/50 p-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {t(mine ? 'leadPage.you' : 'leadPage.others')} · {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {m.acknowledged && ` · ${t('leadPage.seen')}`}
                </p>
                <p className="whitespace-pre-wrap break-words">{m.message_content}</p>
              </div>
              {!mine && !m.acknowledged && (
                <Button size="sm" variant="outline" disabled={saving} onClick={() => void run({ action: 'acknowledge_message', message_id: m.id })}>
                  {t('leadPage.confirm')}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
