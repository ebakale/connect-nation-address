// Centre manager, "Access": who opened the protected details of which call.
// The manager sees who read them, never the details themselves.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { shownRole } from '@/lib/emergencyServices';
import { placeKey } from '@/lib/places';
import { PeriodSelect } from './PeriodSelect';
import { useAccessLog } from './useCentre';

/** What the database returns at most */
const LIMIT = 500;

export const AccessSection = () => {
  const { t, i18n } = useTranslation('emergency');
  const [days, setDays] = useState(7);
  const [search, setSearch] = useState('');
  const { data, isError, isLoading } = useAccessLog(days);
  const roleName = (role: string | null, service: string | null) =>
    !role ? '—' : role === 'admin' ? t('centre.access.admin') : t(`responseServices.roles.${shownRole(role, service)}`);
  const rows = (data ?? []).filter((r) => placeKey(`${r.full_name} ${r.incident_number} ${r.city}`).includes(placeKey(search)));

  return (
    <Card data-testid="centre-access">
      <CardHeader>
        <CardTitle className="text-lg">{t('centre.access.title')}</CardTitle>
        <CardDescription>{t('centre.access.hint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <PeriodSelect days={days} onChange={setDays} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full sm:w-72"
            placeholder={t('centre.access.search')} aria-label={t('centre.access.search')} />
        </div>
        {isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
        {data?.length === LIMIT && <p className="text-sm text-muted-foreground">{t('centre.access.limit', { count: LIMIT })}</p>}
        {!isLoading && !isError && rows.length === 0 ? <p className="text-sm text-muted-foreground">{t('centre.access.none')}</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('centre.access.person')}</TableHead>
                <TableHead>{t('centre.access.incident')}</TableHead>
                <TableHead>{t('centre.access.last')}</TableHead>
                <TableHead className="text-right">{t('centre.access.times')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={`${r.user_id}${r.incident_id}${r.last_at}`}>
                  <TableCell>
                    <span className="block font-medium">{r.full_name ?? '—'}</span>
                    <span className="text-xs text-muted-foreground">{roleName(r.role, r.service)}</span>
                  </TableCell>
                  <TableCell>{r.incident_number}<span className="text-muted-foreground"> · {r.city ?? t('centre.noCity')}</span></TableCell>
                  <TableCell>{new Date(r.last_at).toLocaleString(i18n.language)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.times}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
