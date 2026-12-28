// The units of the dispatcher's area by service: the free ones in sight, the
// rest one tap away, each with its lead's phone.
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EMERGENCY_SERVICES, serviceOf } from '@/lib/emergencyServices';
import type { AreaUnit } from '@/components/supervision/useSupervision';

const UnitRow = ({ unit }: { unit: AreaUnit }) => {
  const { t } = useTranslation('emergency');
  const lead = unit.emergency_unit_members?.find((m) => m.is_lead)?.profiles;
  return (
    <li className="flex items-center justify-between gap-2 py-2 text-sm">
      <span className="min-w-0">
        <span className="block truncate font-medium">{unit.unit_code} · {unit.unit_name}</span>
        <span className="block truncate text-xs text-muted-foreground">{[unit.coverage_city, lead?.full_name ?? t('supervisorPage.noLead')].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {unit.status !== 'available' && <Badge variant="secondary">{t(`centre.unitStatus.${unit.status}`, { defaultValue: unit.status ?? '—' })}</Badge>}
        {lead?.phone && (
          <Button asChild size="icon" variant="outline">
            <a href={`tel:${lead.phone.replace(/[^+\d]/g, '')}`} aria-label={t('supervisorPage.callLead', { name: lead.full_name ?? unit.unit_name })}><Phone className="h-4 w-4" /></a>
          </Button>
        )}
      </span>
    </li>
  );
};

export const UnitsList = ({ units, loading, failed }: { units: AreaUnit[]; loading: boolean; failed: boolean }) => {
  const { t } = useTranslation('emergency');
  const busy = units.filter((u) => u.status !== 'available');
  return (
    <Card data-testid="dispatch-units-list">
      <CardHeader className="pb-3"><CardTitle className="text-lg">{t('dispatchBoard.freeUnits')}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {failed && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
        {!failed && !loading && (
          <>
            {EMERGENCY_SERVICES.map((service) => {
              const free = units.filter((u) => serviceOf(u) === service && u.status === 'available');
              return (
                <section key={service}>
                  <h3 className="flex items-center justify-between text-sm font-semibold">
                    {t(`responseServices.names.${service}`)}<Badge variant={free.length ? 'default' : 'destructive'}>{free.length}</Badge>
                  </h3>
                  <ul className="divide-y">{free.map((u) => <UnitRow key={u.id} unit={u} />)}</ul>
                </section>
              );
            })}
            {busy.length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm font-medium">{t('dispatchBoard.otherUnits', { count: busy.length })}</summary>
                <ul className="divide-y">{busy.map((u) => <UnitRow key={u.id} unit={u} />)}</ul>
              </details>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};
