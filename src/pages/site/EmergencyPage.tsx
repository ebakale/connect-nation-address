import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Phone } from 'lucide-react';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import EmergencyAlertProcessor from '@/components/EmergencyAlertProcessor';
import { EMERGENCY_NUMBERS, EMERGENCY_SERVICES } from '@/lib/emergencyNumbers';
import { formatPlace } from '@/lib/addressPlace';

type PrefilledAddress = React.ComponentProps<typeof EmergencyAlertProcessor>['prefilledAddress'];

/** /emergency: the public emergency alert form. /search can pass an address in the route state. */
const EmergencyPage = () => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const address = (useLocation().state as { address?: PrefilledAddress } | null)?.address;

  const numbers = EMERGENCY_SERVICES.map((service) => [EMERGENCY_NUMBERS[service], t(`platform.${service}`)]);

  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.emergency.eyebrow')} title={t('site.emergency.title')} lead={t('site.emergency.lead')} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 grid gap-8 lg:grid-cols-[1fr_340px] items-start">
        <div className="space-y-6 min-w-0">
          {address && (
            <div className="flex items-start gap-3 bg-white border border-site-line border-l-4 border-l-site-navy p-4">
              <MapPin className="h-5 w-5 text-site-navy shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-site-ink">{t('site.emergency.prefilled')}</p>
                <p className="text-sm text-slate-600 truncate">{formatPlace(address)}, {address.city}</p>
                <p className="text-xs text-slate-500 mt-0.5">UAC: {address.uac}</p>
              </div>
              <Link to="/search" className="text-xs font-semibold text-site-navy hover:underline shrink-0">
                {t('actions.change', { defaultValue: 'Change' })}
              </Link>
            </div>
          )}
          <EmergencyAlertProcessor
            onSuccess={() => navigate('/')}
            prefilledAddress={address}
            className="max-w-none mx-0 rounded-none border-site-line shadow-sm"
          />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20">
          <div className="bg-site-red text-white p-6">
            <h2 className="font-display text-2xl leading-snug">{t('site.emergency.callFirst')}</h2>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              {numbers.map(([n, label]) => (
                <div key={n} className="bg-white/10 py-3">
                  <dt className="text-xs text-white/85">{label}</dt>
                  <dd>
                    <a href={`tel:${n}`} className="font-display text-3xl hover:underline">{n}</a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="bg-white border border-site-line p-6">
            <h2 className="flex items-center gap-2 font-display text-xl text-site-ink pb-3 border-b border-site-line">
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('platform.importantInfo', { defaultValue: 'Important Information' })}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              {[
                t('platform.safetyTip1', { number: EMERGENCY_NUMBERS.police }),
                t('platform.safetyTip2', { defaultValue: 'This form notifies local police dispatch automatically' }),
                t('platform.safetyTip3', { defaultValue: 'Your GPS location is shared with responders' }),
                t('platform.callVsForm', { defaultValue: 'For immediate danger, always call directly. Use this form for non-critical reports.' }),
              ].map((tip) => (
                <li key={tip} className="flex gap-3">
                  <span className="mt-2.5 h-px w-3 shrink-0 bg-site-red" aria-hidden="true" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </SiteLayout>
  );
};

export default EmergencyPage;
