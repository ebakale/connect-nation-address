import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import { EmergencyReport, type ReportAddress } from '@/components/emergency-report/EmergencyReport';

/** /emergency: reporting an emergency. /search can pass an address in the route state. */
const EmergencyPage = () => {
  const { t } = useTranslation('common');
  const address = (useLocation().state as { address?: ReportAddress } | null)?.address;

  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.emergency.eyebrow')} title={t('site.emergency.title')} />
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12">
        <EmergencyReport searched={address} />
      </div>
    </SiteLayout>
  );
};

export default EmergencyPage;
