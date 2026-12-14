import { Children, isValidElement, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { SiteLayout, PageHeader } from '@/components/site/SiteLayout';
import NotFound from '@/pages/NotFound';

// The technical documents published on the public site. Each one is a file in
// the repository's docs/ folder, bundled as text and downloaded only when
// its page is opened. Other files in docs/ are internal and stay unpublished.
const DOCUMENTS: Record<string, { titleKey: string; load: () => Promise<{ default: string }> }> = {
  'system-manual': { titleKey: 'page.systemManual', load: () => import('../../docs/system-manual.md?raw') },
  'portal-comparison': {
    titleKey: 'page.portalFunctionalitiesComparison',
    load: () => import('../../docs/portal-functionalities-comparison.md?raw'),
  },
  'business-address-guide': { titleKey: 'page.businessAddressGuide', load: () => import('../../docs/business-address-guide.md?raw') },
  'retention-policy': { titleKey: 'page.dataRetentionPolicy', load: () => import('../../docs/retention-policy.md?raw') },
};

// Heading ids in the same form GitHub uses, so the documents' own
// "[Core Workflows](#core-workflows)" table-of-contents links work.
function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : isValidElement(child) ? textOf(child.props.children) : ''))
    .join('');
}
const slug = (children: ReactNode) =>
  textOf(children)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');

const components: Components = {
  h1: ({ children }) => <h2 id={slug(children)} className="mt-12 mb-4 font-serif text-3xl text-site-navy">{children}</h2>,
  h2: ({ children }) => <h2 id={slug(children)} className="mt-12 mb-4 border-b border-slate-200 pb-2 font-serif text-2xl text-site-navy">{children}</h2>,
  h3: ({ children }) => <h3 id={slug(children)} className="mt-8 mb-3 text-lg font-semibold text-slate-900">{children}</h3>,
  h4: ({ children }) => <h4 id={slug(children)} className="mt-6 mb-2 font-semibold text-slate-900">{children}</h4>,
  p: ({ children }) => <p className="my-3 leading-7 text-slate-700">{children}</p>,
  a: ({ href, children }) => (
    <a href={href} className="text-site-navy underline underline-offset-2 hover:text-site-navy/80" {...(href?.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-3 ml-6 list-disc space-y-1 text-slate-700">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 ml-6 list-decimal space-y-1 text-slate-700">{children}</ol>,
  li: ({ children }) => <li className="leading-7">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
  blockquote: ({ children }) => <blockquote className="my-4 border-l-4 border-site-gold pl-4 text-slate-600">{children}</blockquote>,
  hr: () => <hr className="my-10 border-slate-200" />,
  table: ({ children }) => (
    <div className="my-5 overflow-x-auto rounded border border-slate-200">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-slate-50 text-left">{children}</thead>,
  th: ({ children }) => <th className="border-b border-slate-200 px-3 py-2 font-semibold text-slate-900">{children}</th>,
  td: ({ children }) => <td className="border-b border-slate-100 px-3 py-2 align-top text-slate-700">{children}</td>,
  // Code blocks reset the inline-code style below (a block without a
  // language has no class to tell it apart from inline code)
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded bg-slate-900 p-4 text-[13px] leading-6 text-slate-100 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
      {children}
    </pre>
  ),
  code: ({ children }) => <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] text-slate-800">{children}</code>,
};

const TechnicalDocument = () => {
  const { name = '' } = useParams();
  const { t, i18n } = useTranslation(['docs', 'common']);
  const doc = DOCUMENTS[name];
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!doc) return;
    let current = true;
    setText(null);
    setFailed(false);
    doc
      .load()
      .then((m) => {
        // The page header already shows the title, so drop the document's own.
        if (current) setText(m.default.replace(/^#\s+.*\n/, ''));
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [doc]);

  if (!doc) return <NotFound />;

  return (
    <SiteLayout>
      <PageHeader eyebrow={t('common:site.docs.eyebrow')} title={t(doc.titleKey)} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14">
        <Link to="/documentation?tab=technical" className="inline-flex items-center gap-2 text-sm font-semibold text-site-navy hover:underline">
          <ArrowLeft className="h-4 w-4" />
          {t('page.backToDocumentation')}
        </Link>
        {i18n.resolvedLanguage !== 'en' && (
          <p className="mt-6 rounded border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600" lang={i18n.resolvedLanguage}>
            {t('page.documentInEnglishOnly')}
          </p>
        )}
        <article lang="en" className="mt-4">
          {failed ? (
            <p className="mt-8 text-slate-700">{t('page.documentLoadFailed')}</p>
          ) : text === null ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-site-navy" />
            </div>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
              {text}
            </ReactMarkdown>
          )}
        </article>
      </div>
    </SiteLayout>
  );
};

export default TechnicalDocument;
