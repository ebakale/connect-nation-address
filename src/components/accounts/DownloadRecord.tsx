// Who downloaded the list of accounts, when and why (System status)
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const DownloadRecord = () => {
  const { t, i18n } = useTranslation('system');
  const { data, isError } = useQuery({
    queryKey: ['account-downloads'],
    queryFn: async () => {
      const { data, error } = await supabase.from('account_downloads').select('*').order('downloaded_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  if (isError) return <p role="alert" className="text-sm text-destructive">{t('status.downloads.failed')}</p>;
  if (!data) return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  if (data.length === 0) return <p className="text-sm text-muted-foreground">{t('status.downloads.none')}</p>;
  return (
    <ul className="divide-y text-sm" data-testid="account-downloads">
      {data.map((d) => (
        <li key={d.id} className="space-y-0.5 py-2">
          <p className="font-medium">{d.downloaded_by_name ?? '—'} · {new Date(d.downloaded_at).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}</p>
          <p className="break-words text-muted-foreground">{d.list} · {t('accounts.download.people', { count: d.people })}</p>
          <p className="break-words">{d.reason}</p>
        </li>
      ))}
    </ul>
  );
};
