// Emergency: call the police first, report online second, other numbers last.
// Open to everyone, signed in or not.
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import EmergencyAlertProcessor from '@/components/EmergencyAlertProcessor';
import EmergencyContacts from '@/components/EmergencyContacts';
import { SectionTitle, type CitizenAppContext } from './parts';
import { EMERGENCY_NUMBERS } from '@/lib/emergencyNumbers';

export const EmergencyView = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const home = app.primaryAddress;
  const prefilledAddress =
    home && home.latitude != null && home.longitude != null
      ? { uac: home.uac, unit: home.unit_uac, street: home.street ?? '', city: home.city ?? '', region: home.region ?? '', latitude: home.latitude, longitude: home.longitude }
      : undefined;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-destructive">{t('citizenApp.emergency')}</h1>

      <section className="space-y-3 rounded-md border border-destructive/30 bg-destructive/5 p-5">
        <p className="text-sm font-medium">{t('citizenApp.callHint')}</p>
        <a
          href={`tel:${EMERGENCY_NUMBERS.police}`}
          className="flex h-14 items-center justify-center gap-2 rounded-md bg-destructive text-lg font-bold text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
          {t('citizenApp.callNow', { number: EMERGENCY_NUMBERS.police })}
        </a>
      </section>

      <section className="space-y-2">
        <SectionTitle>{t('citizenApp.reportOnline')}</SectionTitle>
        <p className="px-1 text-sm text-muted-foreground">{t('citizenApp.reportHint')}</p>
        <EmergencyAlertProcessor prefilledAddress={prefilledAddress} />
      </section>

      <section className="space-y-2">
        <SectionTitle>{t('citizenApp.emergencyNumbers')}</SectionTitle>
        <Card>
          <CardContent className="pt-6">
            <EmergencyContacts />
          </CardContent>
        </Card>
      </section>
    </div>
  );
};
