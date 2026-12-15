// Texts sent to the ConEG number to look up addresses (kept 90 days): how many
// in the last week by outcome, and the latest ones, to spot misuse such as one
// phone trying many codes. Only system admins can read them.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

type Lookup = Tables<'sms_lookups'>;
const OUTCOMES = ['found', 'not_found', 'wrong_digit', 'unreadable', 'help', 'limited'] as const;
const TONE: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  found: 'default', not_found: 'secondary', wrong_digit: 'secondary', unreadable: 'outline', help: 'outline', limited: 'destructive',
};

export function SmsLookupLog() {
  const { t, i18n } = useTranslation('admin');
  const [rows, setRows] = useState<Lookup[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [phone, setPhone] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    let query = supabase.from('sms_lookups').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(500);
    const wanted = phone.replace(/[^0-9+]/g, '');
    if (wanted) query = query.ilike('phone', `%${wanted}%`);
    const { data, error } = await query;
    setFailed(!!error);
    setRows(data ?? []);
    setLoading(false);
  }, [phone]);

  // Wait for typing in the phone filter to pause
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of rows) c[r.outcome] = (c[r.outcome] ?? 0) + 1;
    return c;
  }, [rows]);
  const phones = useMemo(() => new Set(rows.map((r) => r.phone)).size, [rows]);
  const time = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          {t('smsLookups.title')}
        </CardTitle>
        <CardDescription>{t('smsLookups.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sms-lookup-phone">{t('smsLookups.phone')}</Label>
            <Input id="sms-lookup-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+240…" className="w-56 font-mono" inputMode="tel" />
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {t('smsLookups.refresh')}
          </Button>
        </div>

        {failed ? (
          <p className="text-sm text-destructive">{t('smsLookups.failed')}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2" aria-label={t('smsLookups.lastWeek')}>
              <Badge variant="outline">{t('smsLookups.phones', { count: phones })}</Badge>
              {OUTCOMES.map((o) => (
                <Badge key={o} variant={TONE[o]}>{t(`smsLookups.outcomes.${o}`)}: {counts[o] ?? 0}</Badge>
              ))}
            </div>
            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">{loading ? t('smsLookups.loading') : t('smsLookups.none')}</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('smsLookups.when')}</TableHead>
                      <TableHead>{t('smsLookups.phone')}</TableHead>
                      <TableHead>{t('smsLookups.text')}</TableHead>
                      <TableHead>{t('smsLookups.outcome')}</TableHead>
                      <TableHead>{t('smsLookups.address')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 100).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="whitespace-nowrap text-xs">{time.format(new Date(r.created_at))}</TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs">
                          <button type="button" className="underline-offset-2 hover:underline" onClick={() => setPhone(r.phone)}>{r.phone}</button>
                        </TableCell>
                        <TableCell className="max-w-[16rem] truncate text-xs" title={r.query}>{r.query}</TableCell>
                        <TableCell><Badge variant={TONE[r.outcome] ?? 'outline'}>{t(`smsLookups.outcomes.${r.outcome}`)}</Badge></TableCell>
                        <TableCell className="font-mono text-xs">{r.uac ?? ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
