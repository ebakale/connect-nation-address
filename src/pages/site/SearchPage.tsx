import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import { PublicAccessPortal } from '@/components/PublicAccessPortal';

/** /search: the public address search. "Report an issue here" carries the address to /emergency. */
const SearchPage = () => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.search.eyebrow')} title={t('site.search.title')} lead={t('site.search.lead')} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-site-line p-4 sm:p-6">
          <PublicAccessPortal onNavigateToEmergency={(address) => navigate('/emergency', { state: { address } })} />
        </div>
      </div>
    </SiteLayout>
  );
};

export default SearchPage;
