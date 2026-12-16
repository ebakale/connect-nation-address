// The public documentation: how ConEG works module by module, and the manuals
// for citizens and for staff. Each one opens as a page and downloads as a PDF.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BookOpen, Download, Users, Workflow } from 'lucide-react';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import { DOCUMENTS } from '@/lib/publicDocuments';

const ICONS: Record<string, typeof BookOpen> = {
  'como-funciona': Workflow,
  'manual-ciudadanos': BookOpen,
  'manual-personal': Users,
};

const Documentation: React.FC = () => {
  const { t, i18n } = useTranslation(['docs', 'common']);
  return (
    <SiteLayout>
      <PageHeader eyebrow={t('common:site.docs.eyebrow')} title={t('common:site.docs.title')} lead={t('common:site.docs.lead')} />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <img src="/docs/coneg-biakam.png" alt={t('site.logos')} className="h-12 w-auto sm:h-14" />
        {i18n.resolvedLanguage !== 'es' && (
          <p className="rounded border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">{t('site.spanishOnly')}</p>
        )}
        <div className="grid gap-6 md:grid-cols-3">
          {Object.entries(DOCUMENTS).map(([name, doc]) => {
            const Icon = ICONS[name] ?? BookOpen;
            return (
              <article key={name} className="flex flex-col border border-site-line bg-white p-6" data-testid={`doc-${name}`}>
                <Icon className="h-6 w-6 text-site-gold-dark" aria-hidden="true" />
                <h2 className="mt-4 font-display text-2xl text-site-ink" lang={doc.lang}>{t(doc.titleKey)}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{t(doc.summaryKey)}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to={`/documentation/${name}`} className="inline-flex items-center rounded bg-site-navy px-4 py-2 text-sm font-semibold text-white hover:bg-site-navy/90">
                    {t('site.read')}
                  </Link>
                  <a href={doc.pdf} download className="inline-flex items-center gap-2 rounded border border-site-line px-4 py-2 text-sm font-semibold text-site-navy hover:bg-slate-50">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    PDF
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </SiteLayout>
  );
};

export default Documentation;
