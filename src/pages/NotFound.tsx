import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { SiteLayout, Eyebrow } from '@/components/site/SiteLayout';
import { SITE_NAV } from '@/components/site/nav';

const NotFound = () => {
  const { t } = useTranslation('common');

  return (
    <SiteLayout>
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20 sm:py-28 grid gap-12 lg:grid-cols-[1.4fr_1fr] items-center">
        <div>
          <Eyebrow>{t('site.notFound.eyebrow')}</Eyebrow>
          <p className="font-display text-[7rem] sm:text-[9rem] leading-none text-site-navy mt-4" aria-hidden="true">404</p>
          <h1 className="font-display text-3xl sm:text-4xl text-site-ink mt-2">{t('site.notFound.title')}</h1>
          <p className="mt-3 text-slate-600">{t('site.notFound.lead')}</p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 bg-site-navy text-white px-6 py-3.5 text-sm font-semibold tracking-[0.08em] uppercase hover:bg-site-ink"
          >
            {t('site.notFound.home')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <nav className="bg-white border border-site-line p-6" aria-label={t('site.mainMenu')}>
          <ul className="divide-y divide-site-line">
            {SITE_NAV.slice(1).map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="flex items-center justify-between py-3 font-display text-lg text-site-ink hover:text-site-navy">
                  {t(item.key)}
                  <ArrowRight className="h-4 w-4 text-site-gold-dark" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>
    </SiteLayout>
  );
};

export default NotFound;
