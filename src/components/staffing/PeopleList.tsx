// The people of the service: what they do, their unit and their phone.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { telLink } from '@/lib/utils';
import { usePeople } from './useStaffing';

const PAGE = 50;

export const PeopleList = () => {
  const { t } = useTranslation(['dashboard', 'emergency']);
  const { people, isError } = usePeople();
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const words = search.trim().toLowerCase();
  const found = (people ?? []).filter((p) => !words
    || [p.name, p.phone, p.email, ...p.units.flatMap((u) => [u.unit_code, u.unit_name])].some((x) => x?.toLowerCase().includes(words)));

  return (
    <div className="space-y-4">
      <Input className="h-11 max-w-md" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} aria-label={t('unitsProfiles.search')} placeholder={t('unitsProfiles.search')} />
      {isError && <p role="alert" className="text-sm text-destructive">{t('emergency:centre.loadFailed')}</p>}
      {people && found.length === 0 && <p className="text-sm text-muted-foreground">{t('unitsProfiles.noPeople')}</p>}
      <ul className="divide-y rounded-lg border bg-card" data-testid="people-list">
        {found.slice(0, shown).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-muted-foreground">
                {[...new Set(p.roles)].map((r) => t(`emergency:responseServices.roles.${r}`, { defaultValue: r })).join(', ')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {p.units.map((u) => (
                <span key={u.id} className="flex items-center gap-1">
                  {u.unit_code} · {u.unit_name}
                  {u.isLead && <Star className="h-4 w-4 text-gold" aria-label={t('emergency:unitMemberManager.unitLead')} />}
                </span>
              ))}
              {p.respondsFor && p.units.length === 0 && <Badge variant="outline">{t('unitsProfiles.withoutUnit')}</Badge>}
            </div>
            {p.phone && (
              <Button asChild variant="outline" size="icon">
                <a href={telLink(p.phone)} aria-label={t('emergency:supervisorPage.callLead', { name: p.name })}><Phone className="h-4 w-4" /></a>
              </Button>
            )}
          </li>
        ))}
      </ul>
      {found.length > shown && <Button variant="outline" onClick={() => setShown(shown + PAGE)}>{t('unitsProfiles.showMore')}</Button>}
    </div>
  );
};
