import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Flame, Globe, HeartPulse, Mail, MapPin, Shield } from 'lucide-react';
import { SiteLayout, PageHeader, SectionHeading } from '@/components/site/SiteLayout';

/** /about: what ConEG is, how it works and who is behind it. */
const AboutPage = () => {
  const { t } = useTranslation('common');

  const stats = [
    ['8', t('site.about.provinces')],
    ['50,000+', t('site.about.addresses')],
    ['<3 min', t('site.about.responseTime')],
    ['10,000+', t('site.about.users')],
  ];
  const steps = [
    [t('site.about.registerAddress'), t('site.about.registerAddressDesc')],
    [t('site.about.receiveUAC'), t('site.about.receiveUACDesc')],
    [t('site.about.accessServices'), t('site.about.accessServicesDesc')],
  ];
  const partners = [
    // The supervising ministry comes first, then the ministry behind each emergency service
    { icon: Mail, title: t('platform.ministryOfPostalServices'), desc: t('platform.ministryOfPostalServicesDesc') },
    { icon: HeartPulse, title: t('platform.ministryOfHealth'), desc: t('platform.ministryOfHealthDesc') },
    { icon: Shield, title: t('platform.ministryOfNationalSecurity'), desc: t('platform.ministryOfNationalSecurityDesc') },
    { icon: Flame, title: t('platform.ministryOfInterior'), desc: t('platform.ministryOfInteriorDesc') },
    { icon: MapPin, title: t('platform.localGovernments'), desc: t('platform.provincialImplementation') },
    { icon: Globe, title: t('platform.technologyPartners'), desc: t('platform.platformDevelopmentMaintenance') },
  ];
  const reasons = [
    [t('site.about.digitalIdentity'), t('site.about.digitalIdentityDesc')],
    [t('site.about.fasterEmergency'), t('site.about.fasterEmergencyDesc')],
    [t('site.about.reliableDelivery'), t('site.about.reliableDeliveryDesc')],
    [t('site.about.planning'), t('site.about.planningDesc')],
  ];

  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.about.eyebrow')} title={t('site.about.title')} lead={t('platform.aboutConnectEG')} />

      {/* Figures */}
      <section className="bg-white border-b border-site-line" aria-label={t('site.about.glance')}>
        <dl className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="py-8 px-5 odd:pl-0 lg:odd:pl-5 lg:first:pl-0 border-site-line odd:border-r lg:border-r lg:last:border-r-0">
              <dd className="font-display text-4xl text-site-navy">{value}</dd>
              <dt className="mt-1 text-sm text-slate-600">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-20 space-y-20">
        {/* Mission and vision */}
        <section className="grid gap-6 md:grid-cols-2">
          {[
            [t('platform.ourMission'), t('platform.missionDescription')],
            [t('platform.ourVision'), t('platform.visionDescription')],
          ].map(([title, text]) => (
            <div key={title} className="bg-white border border-site-line border-t-4 border-t-site-gold-dark p-8">
              <h2 className="font-display text-3xl text-site-ink">{title}</h2>
              <p className="mt-3 text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </section>

        {/* How it works */}
        <section>
          <SectionHeading eyebrow={t('site.home.stepsEyebrow')} title={t('site.about.howItWorks')} />
          <ol className="mt-8 grid border-l border-t border-site-line md:grid-cols-3">
            {steps.map(([title, desc], i) => (
              <li key={title} className="bg-white border-r border-b border-site-line p-7">
                <span className="font-display text-5xl text-site-gold-dark">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold text-site-ink">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Why ConEG and partners */}
        <section className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <SectionHeading eyebrow={t('site.home.modulesEyebrow')} title={t('site.about.why')} />
            <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {reasons.map(([title, desc]) => (
                <div key={title} className="border-l-[3px] border-site-gold-dark pl-5">
                  <dt className="font-display text-xl text-site-ink">{title}</dt>
                  <dd className="mt-1.5 text-sm text-slate-600 leading-relaxed">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
          <aside className="bg-white border border-site-line p-7 self-start">
            <h2 className="font-display text-2xl text-site-ink pb-3 border-b border-site-line">{t('platform.keyPartners')}</h2>
            <ul className="mt-5 space-y-5">
              {partners.map((p) => (
                <li key={p.title} className="flex gap-4">
                  <span className="h-10 w-10 shrink-0 grid place-items-center bg-site-ivory text-site-navy">
                    <p.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-site-ink">{p.title}</h3>
                    <p className="text-sm text-slate-600">{p.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        {/* Call to action */}
        <section className="bg-site-navy text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl">{t('site.about.ready')}</h2>
            <p className="mt-2 text-white/80 max-w-xl">{t('site.about.readyDesc')}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/auth" className="inline-flex items-center gap-2 bg-site-gold text-site-ink px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase hover:bg-[#E2BC66]">
              {t('platform.accessPlatform')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/search" className="inline-flex items-center px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase border border-white/40 hover:bg-white/10">
              {t('site.nav.search')}
            </Link>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
};

export default AboutPage;
