// The steps of the ConEG Work tour (src/components/OnboardingWalkthrough.tsx),
// built from the person's menu so the tour always matches what they can open.
import { BarChart3, Inbox, Map, MapPin, Navigation, Package, Siren, Sparkles, User, type LucideIcon } from 'lucide-react';
import type { StaffMenuArea } from '@/lib/staffMenu';

/** Ask any open tour to start again from the first step */
export const showOnboarding = () => window.dispatchEvent(new Event('show-onboarding'));

interface TourStep {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  /** Menu labels shown under the text */
  items?: string[];
  /** Where "Go there now" leads */
  to?: string;
}

const AREA_ICONS: Record<string, LucideIcon> = {
  registry: MapPin,
  administration: BarChart3,
  emergency: Siren,
  postal: Package,
  yours: User,
};

export const buildTourSteps = (areas: StaffMenuArea[], t: (key: string) => string): TourStep[] => {
  const steps: TourStep[] = [{ id: 'welcome', icon: Sparkles, title: t('tour.welcomeTitle'), text: t('tour.welcomeText') }];
  const work = areas.find((a) => a.key === 'work');
  const workItem = (id: string) => work?.items.find((i) => i.id === id);
  const home = workItem('work:home');
  if (home) steps.push({ id: 'work', icon: Inbox, title: t('tour.workTitle'), text: t('tour.workText'), to: home.to });
  const map = workItem('work:map');
  if (map) steps.push({ id: 'map', icon: Map, title: t('tour.mapTitle'), text: t('tour.mapText'), to: map.to });
  const field = workItem('work:field');
  if (field) steps.push({ id: 'field', icon: Navigation, title: t('tour.fieldTitle'), text: t('tour.fieldText'), to: field.to });
  for (const area of areas) {
    if (area.key === 'work' || !AREA_ICONS[area.key]) continue;
    steps.push({
      id: area.key,
      icon: AREA_ICONS[area.key],
      title: t(area.label),
      text: t(`tour.${area.key}Text`),
      items: area.items.map((i) => t(i.label)),
      // "Yours" leads nowhere in particular: the items are listed instead
      to: area.key === 'yours' ? undefined : area.items[0]?.to,
    });
  }
  return steps;
};

