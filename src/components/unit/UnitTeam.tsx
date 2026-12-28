// The people of a unit, with their phones.
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Phone, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { telLink } from '@/lib/utils';

export const useUnitTeam = (unitId: string | undefined) => useQuery({
  queryKey: ['unit-team', unitId],
  enabled: !!unitId,
  queryFn: async () => {
    const { data, error } = await supabase
      .from('emergency_unit_members')
      .select('id, officer_id, is_lead, profiles!emergency_unit_members_officer_id_fkey(full_name, phone)')
      .eq('unit_id', unitId!);
    if (error) throw error;
    return [...(data ?? [])].sort((a, b) => Number(b.is_lead) - Number(a.is_lead));
  },
});

export const UnitTeam = ({ unitId, userId }: { unitId: string; userId: string }) => {
  const { t } = useTranslation('emergency');
  const team = useUnitTeam(unitId);
  return (
    <div data-testid="unit-team">
      {team.isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
      {team.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('unitMemberManager.noMembers')}</p>}
      <ul className="divide-y">
        {team.data?.map((m) => (
          <li key={m.id ?? m.officer_id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium">{m.profiles?.full_name ?? '—'}</span>
              {m.is_lead && <Star className="h-4 w-4 shrink-0 text-gold" aria-label={t('unitMemberManager.unitLead')} />}
            </span>
            {m.officer_id !== userId && m.profiles?.phone && (
              <Button asChild variant="outline" className="h-11">
                <a href={telLink(m.profiles.phone)} aria-label={t('supervisorPage.callLead', { name: m.profiles.full_name ?? '' })}>
                  <Phone className="mr-1 h-4 w-4" aria-hidden="true" />{t('leadPage.call')}
                </a>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
