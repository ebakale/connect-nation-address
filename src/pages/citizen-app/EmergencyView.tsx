// Emergency, open to everyone, signed in or not.
import { useTranslation } from 'react-i18next';
import { EmergencyReport } from '@/components/emergency-report/EmergencyReport';
import type { CitizenAppContext } from './parts';

export const EmergencyView = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const home = app.primaryAddress;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-destructive">{t('citizenApp.emergency')}</h1>
      <EmergencyReport
        home={home ? {
          uac: home.uac, unit: home.unit_uac, street: home.street ?? null, city: home.city ?? '', region: home.region ?? '',
          latitude: home.latitude, longitude: home.longitude,
        } : undefined}
      />
    </div>
  );
};
