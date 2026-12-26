// For a resident: the documents a verifier asked for before confirming their
// home in a building, or the home of someone in their care, and a button to
// send each one. Shows nothing when no document is asked for.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { HOME_FILE_ACCEPT, homeFileAllowed, uploadHomeFile } from '@/lib/homeFiles';
import { formatUnit } from '@/lib/units';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const HomeDocumentRequests = () => {
  const { t } = useTranslation('address');
  const { user } = useAuth();
  const [sending, setSending] = useState<string | null>(null);
  const { data, refetch } = useQuery({
    queryKey: ['my-home-documents', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_home_documents');
      if (error) throw error;
      return data ?? [];
    },
  });

  const send = async (id: string, file: File | undefined) => {
    if (!file || !user) return;
    if (!homeFileAllowed(file)) {
      toast.error(t('units.document.badFile'));
      return;
    }
    setSending(id);
    try {
      const path = await uploadHomeFile(user.id, `document-${id}`, file);
      const { error } = await supabase.rpc('send_home_document', { p_address_id: id, p_path: path });
      if (error) throw error;
      toast.success(t('units.document.sent'));
      await refetch();
    } catch (error) {
      console.error('Document not sent:', error);
      toast.error(t('units.document.sendFailed'));
    } finally {
      setSending(null);
    }
  };

  return (
    <>
      {data?.map((d) => (
        <Card key={d.id} data-testid="document-request" className={d.sent_at ? undefined : 'border-warning'}>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              {d.sent_at
                ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                : <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{d.sent_at ? t('units.document.sentTitle') : t('units.document.neededTitle')}</p>
                <p className="text-sm text-muted-foreground">{formatUnit(d.unit, t)} · <span className="font-mono">{d.uac}</span></p>
                <p className="whitespace-pre-wrap break-words text-sm">{d.message}</p>
                <p className="text-xs text-muted-foreground">{t('units.document.whoSees')}</p>
              </div>
            </div>
            <Button asChild variant={d.sent_at ? 'outline' : 'default'} className="min-h-[44px] w-full">
              <label className="cursor-pointer focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                {sending === d.id
                  ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  : <Upload className="mr-2 h-4 w-4" aria-hidden="true" />}
                {d.sent_at ? t('units.document.sendOther') : t('units.document.choose')}
                <input type="file" className="sr-only" accept={HOME_FILE_ACCEPT} disabled={sending !== null}
                  onChange={(e) => { send(d.id, e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </Button>
          </CardContent>
        </Card>
      ))}
    </>
  );
};
