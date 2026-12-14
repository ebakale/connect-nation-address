import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock, Mail, Phone } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { SiteLayout, PageHeader, SectionHeading } from '@/components/site/SiteLayout';
import { SUPPORT_EMAIL } from '@/lib/contact';

type Entry = [title: string, text: string];

/** /help: questions, the user guide and how to reach support. */
const HelpPage = () => {
  const { t } = useTranslation('common');

  const faq: Entry[] = [
    [t('help.verificationTimeQuestion'), t('help.verificationTimeAnswer')],
    [t('help.trackSubmissionQuestion'), t('help.trackSubmissionAnswer')],
    [t('help.rejectedAddressQuestion'), t('help.rejectedAddressAnswer')],
  ];

  const manual: { title: string; entries: Entry[] }[] = [
    { title: t('help.gettingStarted'), entries: [
      [t('help.accountRegistration'), t('help.accountRegistrationDescription')],
      [t('help.profileSetup'), t('help.profileSetupDescription')],
    ] },
    { title: t('help.addressRegistrationProcess'), entries: [
      [t('help.step1LocationInfo'), t('help.step1Description')],
      [t('help.step2Coordinates'), t('help.step2Description')],
      [t('help.step3Documentation'), t('help.step3Description')],
      [t('help.step4Verification'), t('help.step4Description')],
    ] },
    { title: t('help.addressRegistryUserRoles'), entries: [
      [t('help.citizens'), t('help.citizensDescription')],
      [t('help.fieldAgents'), t('help.fieldAgentsDescription')],
      [t('help.verifiers'), t('help.verifiersDescription')],
      [t('help.registrars'), t('help.registrarsDescription')],
    ] },
    { title: t('platform.emergencyManagementSystem'), entries: [
      [t('platform.emergencyAlertSystem'), t('platform.emergencyAlertDescription')],
      [t('platform.incidentManagement'), t('platform.incidentManagementDescription')],
      [t('platform.unitCoordination'), t('platform.unitCoordinationDescription')],
    ] },
    { title: t('platform.emergencySystemUserRoles'), entries: [
      [t('platform.emergencyOperators'), t('platform.emergencyOperatorsDescription')],
      [t('platform.dispatchers'), t('platform.dispatchersDescription')],
      [t('platform.supervisors'), t('platform.supervisorsDescription')],
      [t('platform.fieldUnits'), t('platform.fieldUnitsDescription')],
    ] },
  ];

  return (
    <SiteLayout>
      <PageHeader eyebrow={t('site.help.eyebrow')} title={t('site.help.title')} lead={t('platform.findAnswersQuestions')} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 grid gap-10 lg:grid-cols-[1fr_340px] items-start">
        <div className="space-y-14 min-w-0">
          <section>
            <SectionHeading eyebrow={t('site.help.eyebrow')} title={t('site.help.faq')} />
            <Accordion type="multiple" className="mt-6 bg-white border border-site-line px-6">
              {faq.map(([q, a]) => (
                <AccordionItem key={q} value={q} className="border-site-line last:border-b-0">
                  <AccordionTrigger className="text-left font-display text-lg text-site-ink hover:no-underline">{q}</AccordionTrigger>
                  <AccordionContent className="text-slate-600 leading-relaxed">{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <section>
            <SectionHeading eyebrow={t('platform.platformUserManual')} title={t('site.help.manual')} lead={t('help.userManualDescription')} />
            <Accordion type="multiple" className="mt-6 bg-white border border-site-line px-6">
              {manual.map((part, i) => (
                <AccordionItem key={part.title} value={part.title} className="border-site-line last:border-b-0">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="flex items-baseline gap-4">
                      <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-site-gold-dark">{String(i + 1).padStart(2, '0')}</span>
                      <span className="font-display text-lg text-site-ink">{part.title}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <dl className="grid gap-5 sm:grid-cols-2 pb-2">
                      {part.entries.map(([title, text]) => (
                        <div key={title}>
                          <dt className="font-semibold text-site-ink">{title}</dt>
                          <dd className="mt-1 text-slate-600 leading-relaxed">{text}</dd>
                        </div>
                      ))}
                    </dl>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20">
          <div className="bg-white border border-site-line p-6">
            <h2 className="font-display text-xl text-site-ink pb-3 border-b border-site-line">{t('site.help.contact')}</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex gap-3">
                <Mail className="h-4 w-4 mt-0.5 text-site-gold-dark shrink-0" aria-hidden="true" />
                <div>
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-site-navy hover:underline">{SUPPORT_EMAIL}</a>
                  <p className="text-slate-600">{t('help.responseTime')}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <Phone className="h-4 w-4 mt-0.5 text-site-gold-dark shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-site-ink">{t('help.phoneSupport')}</p>
                  <p className="text-slate-600">{t('help.weekdayHours')}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <Clock className="h-4 w-4 mt-0.5 text-site-gold-dark shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-site-ink">{t('site.help.hours')}</p>
                  <p className="text-slate-600">{t('help.officeSchedule')}</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="bg-site-navy text-white p-6">
            <h2 className="font-display text-xl">{t('site.help.moreDocs')}</h2>
            <p className="mt-2 text-sm text-white/80">{t('site.help.moreDocsDesc')}</p>
            <Link to="/documentation" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-site-gold hover:text-white">
              {t('site.help.openDocs')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </SiteLayout>
  );
};

export default HelpPage;
