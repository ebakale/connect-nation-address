// Supervision: one page for the supervisors of each service (police, fire brigade,
// ambulances), in place of the former
// Coordination, Leadership, Management and police Admin pages.
// A supervisor sees their city or region; a country-wide supervisor (formerly
// police admin) sees the whole country and also reads the audit log.
// Units, staff and their accounts are on Units & staff
// (/units-profiles). The open section is in the page address (?section=...).
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { PerformanceSection } from '@/components/supervision/PerformanceSection';
import { TodaySection } from '@/components/supervision/TodaySection';
import AuditLogViewer from '@/components/AuditLogViewer';
import { citiesInArea } from '@/lib/roleArea';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const SupervisionTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    isAdmin,
    isNationalPoliceSupervisor,
    isNationalSupervisor,
    isPoliceSupervisor,
    t,
    supervisedArea,
    userCity,
    userUnit,
  } = police;
  const [searchParams, setSearchParams] = useSearchParams();

  if (!isPoliceSupervisor && !isAdmin) return null;

  const area = isNationalSupervisor ? t('wholeCountry') : supervisedArea?.scope_value || userUnit?.coverage_city || userCity;
  const sections = [
    { value: 'today', label: t('supervisionSections.today') },
    { value: 'performance', label: t('supervisionSections.performance') },
    ...(isNationalPoliceSupervisor || isAdmin
      ? [{ value: 'audit', label: t('supervisionSections.audit') }]
      : []),
  ];
  const requested = searchParams.get('section');
  const section = sections.some((x) => x.value === requested) ? requested! : 'today';
  // Replaces the address, so Back leaves the page rather than stepping through sections
  const setSection = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'today') next.delete('section'); else next.set('section', value);
    setSearchParams(next, { replace: true });
  };
  return (
    <TabsContent value="supervision" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        {area && (
          <Badge variant="outline" className="w-fit">
            {area}
          </Badge>
        )}
        <p className="text-sm text-muted-foreground">{t('supervisionDescription')}</p>
      </div>

      <Tabs value={section} onValueChange={setSection} className="space-y-4">
        <ResponsiveTabsList tabs={sections} value={section} onValueChange={setSection} />

        <TabsContent value="today">
          <TodaySection police={police} />
        </TabsContent>

        <TabsContent value="performance">
          <PerformanceSection cities={isAdmin || isNationalSupervisor ? null : citiesInArea(supervisedArea) ?? (userCity ? [userCity] : null)} />
        </TabsContent>

        {(isNationalPoliceSupervisor || isAdmin) && <TabsContent value="audit"><AuditLogViewer /></TabsContent>}
      </Tabs>
    </TabsContent>
  );
};
