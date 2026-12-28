// Accounts: the staff, what each one does and where. The system administrator
// looks after everyone; each area's lead, their own staff (useRoleChoices).
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Download, Loader2, Upload, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RETIRED_ROLES, ROLE_AREAS, areaOfRole, findAccounts, listAccounts, loadStaff, storedRoles, useRoleChoices, useRoleText, type Account, type AccountList, type RoleAreaKey } from '@/lib/staffAccounts';
import { DownloadAccounts } from './DownloadAccounts';
import { ImportAccounts } from './ImportAccounts';
import { NewAccountDialog } from './NewAccountDialog';
import { PersonDialog } from './PersonDialog';

type Filter = 'all' | 'everyone' | 'citizens' | 'retired' | RoleAreaKey;
const PAGE = 50;

export const Accounts = () => {
  const { t } = useTranslation('system');
  const { roleName, scopeText } = useRoleText();
  const { choices, everyAccount, allowed } = useRoleChoices();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [settled, setSettled] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<'new' | 'import' | 'download' | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);

  // Wait for typing to pause before asking the database
  useEffect(() => {
    const timer = setTimeout(() => setSettled(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const staff = useQuery({ queryKey: ['accounts', 'staff', everyAccount, choices], queryFn: () => loadStaff(choices, everyAccount), enabled: allowed });
  // People without a staff role: only found by looking for them
  const others = useQuery({ queryKey: ['accounts', 'find', settled], queryFn: () => findAccounts(settled), enabled: everyAccount && filter === 'all' && settled.length >= 3 });
  // Citizens and the whole list come page by page: there may be thousands
  const whole = filter === 'everyone' || filter === 'citizens' ? filter : null;
  const counts = useQuery({ queryKey: ['accounts', 'counts'], queryFn: () => listAccounts('everyone', '', 1), enabled: everyAccount, retry: false });
  const list = useQuery({
    queryKey: ['accounts', 'list', whole, settled, shown], enabled: everyAccount && !!whole, queryFn: () => listAccounts(whole!, settled, shown),
    // Keeps the page while more of the same list arrives
    placeholderData: (before, query) => (query?.queryKey[2] === whole ? before : undefined),
  });
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['accounts'] }),
    queryClient.invalidateQueries({ queryKey: ['registry-team'] }),
  ]);

  if (!allowed) return <p className="py-10 text-center text-muted-foreground">{t('accounts.notForYou')}</p>;
  if (staff.isError) return <div role="alert" className="space-y-3 py-8 text-center"><p>{t('accounts.loadFailed')}</p><Button variant="outline" onClick={() => staff.refetch()}>{t('retry')}</Button></div>;
  if (!staff.data) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;

  const inFilter = (a: Account, f: Filter) => f === 'all' || a.roles.some((r) => (f === 'retired' ? RETIRED_ROLES.includes(r.role) : areaOfRole(r.role) === f));
  const filters = (['all', 'registry', 'emergency', 'postal', 'administration', 'retired'] as const)
    .map((f) => ({ f, count: staff.data.filter((a) => inFilter(a, f)).length })).filter((x) => x.f === 'all' || x.count > 0);

  const words = search.trim().toLowerCase();
  const found = whole ? list.data?.accounts ?? [] : staff.data.filter((a) => inFilter(a, filter) && (!words
    || [a.name, a.email, a.phone, ...a.roles.flatMap((r) => [roleName(r.role), scopeText(r)])].some((x) => x.toLowerCase().includes(words))));
  const known = new Set(staff.data.map((a) => a.userId));
  const extra = words.length >= 3 && filter === 'all' ? (others.data ?? []).filter((a) => !known.has(a.userId)) : [];
  const person = [...staff.data, ...(others.data ?? []), ...(list.data?.accounts ?? [])].find((a) => a.userId === personId);

  const total = whole ? list.data?.total ?? 0 : found.length;
  // The file has the whole filter, whatever is written in the search box
  const toDownload: AccountList = whole ? { show: whole } : filter === 'all' ? { show: 'staff' }
    : { show: 'roles', roles: storedRoles(filter === 'retired' ? RETIRED_ROLES : ROLE_AREAS[filter as RoleAreaKey]) };
  const inList = whole ? counts.data?.[whole] ?? null : staff.data.filter((a) => inFilter(a, filter)).length;

  const row = (a: Account) => (
    <li key={a.userId}>
      <button type="button" className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted" onClick={() => setPersonId(a.userId)}>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-medium">{a.name}</span>
          {/* What tells two people with the same name apart */}
          <span className="block break-all text-sm text-muted-foreground">{[a.email, a.phone].filter(Boolean).join(' · ')}</span>
          {a.roles.map((r) => <span key={r.id} className={`block text-sm ${RETIRED_ROLES.includes(r.role) ? 'text-destructive' : 'text-muted-foreground'}`}>{[roleName(r.role), scopeText(r)].filter(Boolean).join(' · ')}</span>)}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input className="h-11 flex-1" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} placeholder={t('accounts.search')} aria-label={t('accounts.search')} />
        <Button className="h-11" onClick={() => setOpen('new')}><UserPlus className="mr-2 h-4 w-4" />{t('accounts.new')}</Button>
      </div>
      {everyAccount && filter === 'all' && <p className="text-sm text-muted-foreground">{t('accounts.findCitizen')}</p>}
      {(everyAccount || filters.length > 2) && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('accounts.show')}>
          {filters.map(({ f, count }) => (
            <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE); }}>{t(`accounts.areas.${f}`)} ({count})</Button>
          ))}
          {everyAccount && (['citizens', 'everyone'] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE); }}>{t(`accounts.areas.${f}`)}{counts.data && ` (${counts.data[f]})`}</Button>
          ))}
        </div>
      )}
      {filter === 'retired' && <p className="text-sm text-muted-foreground">{t('accounts.retiredHint')}</p>}
      {whole && list.isError ? (
        <div role="alert" className="space-y-3 py-6 text-center"><p>{t('accounts.loadFailed')}</p><Button variant="outline" onClick={() => list.refetch()}>{t('retry')}</Button></div>
      ) : whole && !list.data ? <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-muted-foreground" />
        : found.length + extra.length === 0
          ? <p className="text-sm text-muted-foreground">{others.isFetching ? t('accounts.searching') : t('accounts.nobody')}</p>
          : found.length > 0 && <ul className="divide-y rounded-lg border bg-card" data-testid="accounts">{found.slice(0, shown).map(row)}</ul>}
      {total > shown && <Button variant="outline" className="w-full" disabled={!!whole && list.isFetching} onClick={() => setShown(shown + PAGE)}>{t('accounts.showMore', { count: Math.min(PAGE, total - shown) })}</Button>}
      {extra.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{t('accounts.others')}</h3>
          <ul className="divide-y rounded-lg border bg-card" data-testid="other-accounts">{extra.map(row)}</ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {everyAccount && <Button variant="outline" size="sm" onClick={() => setOpen('download')}><Download className="mr-2 h-4 w-4" />{t('accounts.download.title')}</Button>}
        <Button variant="ghost" size="sm" onClick={() => setOpen('import')}><Upload className="mr-2 h-4 w-4" />{t('accounts.import.title')}</Button>
      </div>

      {open === 'new' && <NewAccountDialog choices={choices} onClose={() => setOpen(null)} onDone={refresh} />}
      {open === 'download' && <DownloadAccounts list={toDownload} name={t(`accounts.areas.${filter}`)} count={inList} onClose={() => setOpen(null)} onDone={() => queryClient.invalidateQueries({ queryKey: ['account-downloads'] })} />}
      {open === 'import' && <ImportAccounts choices={choices} onClose={() => setOpen(null)} onDone={refresh} />}
      {person && <PersonDialog key={person.userId} account={person} choices={choices} onClose={() => setPersonId(null)} onChanged={refresh} />}
    </div>
  );
};
