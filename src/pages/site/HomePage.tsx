import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check } from 'lucide-react';
import { SiteLayout, Eyebrow, SectionHeading } from '@/components/site/SiteLayout';
import featureSearch from '@/assets/feature-address-search.jpg';
import featureEmergency from '@/assets/feature-emergency-management.jpg';
import featureRegistration from '@/assets/feature-address-registration.jpg';

/** The public website's home page ("/" in the web build). */
const HomePage = () => {
  const { t } = useTranslation(['common', 'address', 'emergency']);

  const services = [
    { to: '/search', title: t('common:site.nav.search'), desc: t('common:site.home.searchDesc') },
    { to: '/emergency', title: t('common:site.nav.report'), desc: t('common:site.home.emergencyDesc'), urgent: true },
    { to: '/track', title: t('common:site.nav.track'), desc: t('common:site.home.trackDesc') },
  ];

  const modules = [
    {
      image: featureSearch,
      label: t('address:digitalAddressingInfrastructure'),
      title: t('address:addressRegistrySystem'),
      desc: t('address:comprehensiveDigitalAddressing'),
      points: [t('address:gpsBasedRegistrationPrecise'), t('address:multiLevelVerificationNAR'), t('address:uniqueUACCodesQR')],
      to: '/search',
    },
    {
      image: featureEmergency,
      label: t('common:platform.emergencyManagementSystem'),
      title: t('emergency:policeEmergencyServices'),
      desc: t('emergency:integratedEmergencyResponse'),
      points: [t('emergency:realtimeEmergencyAlerts'), t('emergency:automatedPoliceDispatch'), t('emergency:responseTimeTracking')],
      to: '/emergency',
    },
    {
      image: featureRegistration,
      label: t('common:platform.governmentPostalServices'),
      title: t('common:platform.postalDeliverySystem'),
      desc: t('common:platform.postalDeliveryDescription'),
      points: [t('common:platform.uacAddressIntegration'), t('common:platform.realTimeTracking'), t('common:platform.proofOfDelivery')],
      to: '/track',
    },
  ];

  const steps = [
    { title: t('common:site.about.registerAddress'), desc: t('common:site.about.registerAddressDesc') },
    { title: t('common:site.about.receiveUAC'), desc: t('common:site.about.receiveUACDesc') },
    { title: t('common:site.about.accessServices'), desc: t('common:site.about.accessServicesDesc') },
  ];

  const capabilities = [
    t('common:platform.multiLevelRoleSystem'),
    t('common:platform.advancedDigitalDocumentation'),
    t('common:platform.analyticsAndDashboards'),
    t('common:platform.multiLanguagePlatform'),
    t('common:platform.emergencyIntegration'),
    t('common:platform.offlineCapabilities'),
  ];

  const objectives = [
    { title: t('common:platform.digitalInfrastructure'), desc: t('common:platform.establishComprehensiveAddressing') },
    { title: t('common:platform.publicSafetyEnhancement'), desc: t('common:platform.modernizeEmergencyResponse') },
    { title: t('common:platform.citizenEmpowerment'), desc: t('common:platform.provideDirectAccessExpanded') },
    { title: t('common:platform.serviceIntegration'), desc: t('common:platform.serviceIntegrationDesc') },
    { title: t('common:platform.smartUrbanPlanning'), desc: t('common:platform.smartUrbanPlanningDesc') },
    { title: t('common:platform.dataExcellenceQuality'), desc: t('common:platform.ensureDataIntegrityAccuracySystemReliability') },
    { title: t('common:platform.territorialCoverage'), desc: t('common:platform.achieveComprehensiveNationalCoverageRemoteAreas') },
  ];

  return (
    <SiteLayout announce>
      {/* Hero: statement on the left, the public services on the right */}
      <section className="grid lg:grid-cols-[1.15fr_1fr]">
        <div className="relative overflow-hidden bg-site-ink text-white">
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
            aria-hidden="true"
          />
          <div className="relative px-4 sm:px-10 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-14 py-14 sm:py-20">
            <Eyebrow onDark>{t('common:site.home.eyebrow')}</Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl leading-[1.08] mt-6">
              <span className="sr-only">ConEG · </span>
              {t('common:site.home.title')}{' '}
              <em className="text-site-gold">{t('common:site.home.titleAccent')}</em>
            </h1>
            <p className="mt-6 text-white/80 leading-relaxed max-w-xl">{t('common:platform.conEGDescription')}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 bg-site-gold text-site-ink px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase hover:bg-[#E2BC66] transition-colors"
              >
                {t('common:platform.accessPlatform')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase border border-white/40 hover:bg-white/10 transition-colors"
              >
                {t('common:site.home.learnMore')}
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[#EFEBE0] px-4 sm:px-10 lg:pr-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pl-12 py-12 sm:py-16 flex flex-col justify-center">
          <Eyebrow>{t('common:site.home.servicesEyebrow')}</Eyebrow>
          <ul className="mt-6 space-y-6">
            {services.map((s) => (
              <li key={s.to}>
                <Link
                  to={s.to}
                  className={`group block border-l-[3px] pl-5 py-1 ${s.urgent ? 'border-site-red' : 'border-site-gold-dark'}`}
                >
                  <span className="font-display text-2xl text-site-ink group-hover:underline underline-offset-4 decoration-1">
                    {s.title}
                  </span>
                  <span className="block text-sm text-slate-600 mt-1 leading-relaxed">{s.desc}</span>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase bg-white/70 text-slate-700 px-2 py-1">
                    {t('common:site.home.noAccount')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The three systems */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24">
        <SectionHeading
          eyebrow={t('common:site.home.modulesEyebrow')}
          title={t('common:site.home.modulesTitle')}
          lead={t('common:platform.threeIntegratedSystems')}
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {modules.map((m, i) => (
            <article key={m.title} className="flex flex-col bg-white border border-site-line shadow-sm hover:shadow-lg transition-shadow">
              <div className="relative">
                <img src={m.image} alt="" loading="lazy" className="h-48 w-full object-cover" />
                <span className="absolute left-0 top-0 bg-site-navy px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-site-gold">
                  {t('common:site.home.module')} 0{i + 1}
                </span>
              </div>
              <div className="flex-1 p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-site-gold-dark">{m.label}</p>
                <h3 className="mt-2 font-display text-2xl text-site-ink leading-snug">{m.title}</h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{m.desc}</p>
                <ul className="mt-5 space-y-2.5">
                  {m.points.map((p) => (
                    <li key={p} className="flex gap-2.5 text-sm text-slate-700">
                      <Check className="h-4 w-4 mt-0.5 shrink-0 text-site-gold-dark" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={m.to}
                className="flex items-center justify-between border-t border-site-line px-6 py-4 text-xs font-semibold tracking-[0.12em] uppercase text-site-navy hover:bg-site-ivory"
              >
                {t('common:site.home.learnMore')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Register your address, with the sidebar boxes */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16 sm:pb-24 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="relative overflow-hidden bg-site-navy text-white p-8 sm:p-12">
          <span className="pointer-events-none absolute -right-6 -bottom-10 font-display text-[9rem] leading-none text-white/[0.05] select-none" aria-hidden="true">
            UAC
          </span>
          <Eyebrow onDark>{t('common:site.home.stepsEyebrow')}</Eyebrow>
          <h2 className="font-display text-3xl sm:text-4xl leading-tight mt-4 max-w-xl">{t('common:site.home.stepsTitle')}</h2>
          <p className="mt-4 text-white/80 max-w-xl leading-relaxed">{t('common:site.home.stepsLead')}</p>
          <ol className="relative mt-8 grid gap-px bg-white/15 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="bg-site-navy py-5 sm:px-5 sm:first:pl-0">
                <span className="font-display text-4xl text-site-gold">{i + 1}</span>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-white/75 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
          <Link
            to="/auth"
            className="relative mt-8 inline-flex items-center gap-2 bg-site-gold text-site-ink px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase hover:bg-[#E2BC66] transition-colors"
          >
            {t('common:site.home.start')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="space-y-6">
          <aside className="bg-white border border-site-line p-6">
            <h2 className="font-display text-xl text-site-ink pb-3 border-b border-site-line">{t('common:site.home.capabilities')}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {capabilities.map((c) => (
                <li key={c} className="flex gap-3">
                  <span className="mt-2.5 h-px w-3 shrink-0 bg-site-gold-dark" aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </aside>
          <aside className="bg-white border border-site-line p-6">
            <h2 className="font-display text-xl text-site-ink pb-3 border-b border-site-line">{t('common:site.home.numbers')}</h2>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ['114', t('common:platform.police', { defaultValue: 'Police' })],
                ['115', t('common:platform.fire', { defaultValue: 'Fire' })],
                ['116', t('common:platform.medical', { defaultValue: 'Medical' })],
              ].map(([n, label]) => (
                <div key={n} className="bg-site-ivory py-3">
                  <dt className="text-xs text-slate-600">{label}</dt>
                  <dd><a href={`tel:${n}`} className="font-display text-2xl text-site-red hover:underline">{n}</a></dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>

      {/* Objectives */}
      <section className="bg-white border-y border-site-line">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24">
          <SectionHeading
            eyebrow={t('common:site.home.objectivesEyebrow')}
            title={t('common:site.home.objectivesTitle')}
            lead={t('common:platform.transformingEquatorialGuineaExpanded')}
          />
          <ol className="mt-10 grid border-l border-t border-site-line sm:grid-cols-2 lg:grid-cols-4">
            {objectives.map((o, i) => (
              <li key={o.title} className="border-r border-b border-site-line p-6">
                <span className="text-xs font-semibold tracking-[0.18em] text-site-gold-dark">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-display text-xl text-site-ink mt-2 leading-snug">{o.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{o.desc}</p>
              </li>
            ))}
            <li className="border-r border-b border-site-line p-6 bg-site-ivory flex flex-col justify-between gap-4">
              <p className="font-display text-xl text-site-ink leading-snug">{t('common:site.about.ready')}</p>
              <Link to="/auth" className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-site-navy hover:underline">
                {t('common:platform.accessPlatform')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          </ol>
        </div>
      </section>
    </SiteLayout>
  );
};

export default HomePage;
