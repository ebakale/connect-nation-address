// Dispatch centre: the page of the centre manager, who leads the dispatchers of
// the three services. They oversee: units are sent and statuses changed by the
// dispatchers, and the caller's details stay hidden.
// The open section is in the page address (?section=...).
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Link, useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { AccessSection } from '@/components/centre/AccessSection';
import { DispatchersSection } from '@/components/centre/DispatchersSection';
import { NowSection } from '@/components/centre/NowSection';
import { ResultsSection } from '@/components/centre/ResultsSection';
import { citiesInArea } from '@/lib/roleArea';
import type { PoliceDashboardContext } from './usePoliceDashboard';

const SECTIONS = ['now', 'dispatchers', 'results', 'access'] as const;

export const CentreTab = ({ police }: { police: PoliceDashboardContext }) => {
  const { isCentreManager, seesWholeCountry, supervisedArea, t } = police;
  const [searchParams, setSearchParams] = useSearchParams();
  if (!isCentreManager) return null;

  const requested = searchParams.get('section');
  const section = SECTIONS.find((s) => s === requested) ?? 'now';
  // Replaces the address, so Back leaves the page rather than stepping through sections
  const setSection = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('incident');
    if (value === 'now') next.delete('section'); else next.set('section', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <TabsContent value="centre" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <Badge variant="outline" className="w-fit">{seesWholeCountry ? t('wholeCountry') : supervisedArea?.scope_value ?? '…'}</Badge>
        <p className="flex-1 text-sm text-muted-foreground">{t('responseServices.centreDescription')}</p>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to="/units-profiles"><Users className="mr-2 h-4 w-4" />{t('centre.accounts')}</Link>
        </Button>
      </div>
      <Tabs value={section} onValueChange={setSection} className="space-y-4">
        <ResponsiveTabsList tabs={SECTIONS.map((value) => ({ value, label: t(`centre.sections.${value}`) }))} value={section} onValueChange={setSection} />
        <TabsContent value="now"><NowSection police={police} cities={seesWholeCountry ? null : citiesInArea(supervisedArea)} /></TabsContent>
        <TabsContent value="dispatchers"><DispatchersSection police={police} /></TabsContent>
        <TabsContent value="results"><ResultsSection police={police} /></TabsContent>
        <TabsContent value="access"><AccessSection /></TabsContent>
      </Tabs>
    </TabsContent>
  );
};
