import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Menu, Phone, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isCitizenApp, isStaffApp, startPath } from '@/lib/appTarget';
import { cn } from '@/lib/utils';
import { SUPPORT_EMAIL } from '@/lib/contact';
import { EMERGENCY_NUMBERS, EMERGENCY_SERVICES } from '@/lib/emergencyNumbers';
import { SITE_NAV } from './nav';

/**
 * The public website's frame, modelled on rcsgue.org: a thin top bar with the
 * languages, the masthead, a menu bar that stays at the top, an announcement
 * band and a footer of link columns. Colours and the serif are `site-*` and
 * `font-display` in tailwind.config.ts.
 */

const LANGUAGES = [
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'en', name: 'English' },
] as const;

const useLanguage = () => {
  const { i18n } = useTranslation();
  const current = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);
  const change = (code: string) => {
    void i18n.changeLanguage(code);
    try {
      localStorage.setItem('i18nextLng', code);
    } catch {
      // Private browsing: the choice lasts for this visit only
    }
  };
  return { current, change };
};

const TopBar = () => {
  const { t } = useTranslation('common');
  const { current, change } = useLanguage();
  return (
    <div className="bg-site-ink text-white/85 text-[11px] sm:text-xs tracking-[0.12em] uppercase">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
        <span className="truncate">{t('site.tagline')}</span>
        <ul className="flex items-center shrink-0" aria-label={t('site.languages')}>
          {LANGUAGES.map((l, i) => (
            <li key={l.code} className="flex items-center">
              {i > 0 && <span className="mx-2 text-white/30" aria-hidden="true">|</span>}
              <button
                type="button"
                lang={l.code}
                onClick={() => change(l.code)}
                aria-current={current === l.code ? 'true' : undefined}
                className={cn(
                  'normal-case tracking-normal py-2 hover:text-white',
                  current === l.code ? 'text-white underline underline-offset-4' : 'text-site-gold',
                )}
              >
                {l.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

const Masthead = () => {
  const { t } = useTranslation('common');
  return (
    <div className="bg-site-ivory border-b border-site-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-7 flex items-center justify-between gap-6">
        <Link to="/" className="group min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase text-site-gold-dark">
            {t('site.mastEyebrow')}
          </p>
          <p className="font-display text-4xl sm:text-5xl text-site-ink leading-none mt-1.5">
            ConEG
          </p>
          <p className="font-display italic text-base sm:text-lg text-site-navy mt-1 truncate">
            {t('site.mastSubtitle')}
          </p>
        </Link>
        <div className="hidden md:flex flex-col items-end gap-2 text-right">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-site-gold-dark">
            {t('site.inAnEmergency')}
          </p>
          <a href={`tel:${EMERGENCY_NUMBERS.police}`} className="flex items-center gap-2 text-site-red font-semibold text-lg hover:underline">
            <Phone className="h-4 w-4" aria-hidden="true" />
            {t('site.callPolice', { number: EMERGENCY_NUMBERS.police })}
          </a>
          <p className="text-xs text-slate-600">
            {t('site.otherNumbers', { fire: EMERGENCY_NUMBERS.fire, medical: EMERGENCY_NUMBERS.medical })}
          </p>
        </div>
      </div>
    </div>
  );
};

const NavBar = () => {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  // Signed in: the website's dashboard, or the phone app's own start page
  const signIn = user
    ? { to: isCitizenApp || isStaffApp ? startPath() : '/dashboard', label: t('site.nav.myAccount') }
    : { to: '/auth', label: t('site.nav.signIn') };

  return (
    <nav className="sticky top-0 z-40 bg-site-navy text-white shadow-md" aria-label={t('site.mainMenu')}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between">
        <ul className="hidden xl:flex items-stretch">
          {SITE_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={'end' in item}
                className={({ isActive }) => cn(
                  'block whitespace-nowrap px-3.5 py-4 text-xs font-semibold tracking-[0.12em] uppercase border-b-2 transition-colors',
                  isActive ? 'border-site-gold text-white' : 'border-transparent text-white/80 hover:text-white',
                )}
              >
                {t(item.key)}
              </NavLink>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="xl:hidden flex items-center gap-2 py-3 text-xs font-semibold tracking-[0.12em] uppercase"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="site-menu"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          {t('site.menu')}
        </button>
        <div className="flex items-center gap-1 sm:gap-3">
          <Link to={signIn.to} className="hidden sm:block whitespace-nowrap px-2 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-white/80 hover:text-white">
            {signIn.label}
          </Link>
          <Link
            to="/emergency"
            className="my-2 whitespace-nowrap px-3 sm:px-4 py-2 bg-site-red text-white text-xs font-semibold tracking-[0.1em] uppercase hover:bg-[#981B12] transition-colors"
          >
            {t('site.nav.report')}
          </Link>
        </div>
      </div>
      {open && (
        <ul id="site-menu" className="xl:hidden border-t border-white/10 bg-site-navy pb-2">
          {SITE_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={'end' in item}
                className={({ isActive }) => cn(
                  'block px-6 py-3 text-sm font-medium border-l-4',
                  isActive ? 'border-site-gold bg-white/5 text-white' : 'border-transparent text-white/85 hover:bg-white/5',
                )}
              >
                {t(item.key)}
              </NavLink>
            </li>
          ))}
          {/* On phones the sign-in link lives here, to leave room for the emergency button */}
          <li className="sm:hidden border-t border-white/10 mt-2 pt-2">
            <Link to={signIn.to} className="block px-6 py-3 text-sm font-semibold border-l-4 border-transparent text-white hover:bg-white/5">
              {signIn.label}
            </Link>
          </li>
        </ul>
      )}
    </nav>
  );
};

const Announcement = () => {
  const { t } = useTranslation('common');
  return (
    <div className="bg-site-ink text-white/90 text-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span>{t('site.announce')}</span>
        <Link to="/auth" className="inline-flex items-center gap-1 text-site-gold underline underline-offset-4 hover:text-white">
          {t('site.announceLink')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};

const FooterColumn = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h2 className="text-xs font-semibold tracking-[0.18em] uppercase text-site-gold mb-4">{title}</h2>
    <ul className="space-y-2.5 text-sm text-white/80">{children}</ul>
  </div>
);

const FooterLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <li>
    <Link to={to} className="hover:text-white hover:underline underline-offset-4">{children}</Link>
  </li>
);

const SiteFooter = () => {
  const { t } = useTranslation('common');
  return (
    <footer className="bg-site-ink text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="font-display text-3xl">ConEG</p>
          <p className="text-sm text-white/75 max-w-sm leading-relaxed">{t('site.footer.about')}</p>
        </div>
        <FooterColumn title={t('site.footer.services')}>
          <FooterLink to="/search">{t('site.nav.search')}</FooterLink>
          <FooterLink to="/emergency">{t('site.nav.report')}</FooterLink>
          <FooterLink to="/track">{t('site.nav.track')}</FooterLink>
          <FooterLink to="/auth">{t('site.footer.register')}</FooterLink>
        </FooterColumn>
        <FooterColumn title={t('site.footer.information')}>
          <FooterLink to="/about">{t('site.nav.about')}</FooterLink>
          <FooterLink to="/help">{t('site.nav.help')}</FooterLink>
          <FooterLink to="/documentation">{t('site.nav.documentation')}</FooterLink>
          <FooterLink to="/auth">{t('site.footer.staff')}</FooterLink>
        </FooterColumn>
        <FooterColumn title={t('site.footer.contact')}>
          <li><a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-white hover:underline underline-offset-4">{SUPPORT_EMAIL}</a></li>
          <li>{t('site.footer.city')}</li>
          <li className="pt-2 text-white">
            <span className="text-site-gold">{t('site.footer.emergencies')}</span> {EMERGENCY_SERVICES.map((s) => EMERGENCY_NUMBERS[s]).join(' · ')}
          </li>
        </FooterColumn>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
          <p>© {new Date().getFullYear()} BIAKAM · {t('site.footer.rights')}</p>
          <p>{t('site.footer.languagesNote')}</p>
        </div>
      </div>
    </footer>
  );
};

/** The page frame. `announce` shows the band under the menu (the home page). */
export const SiteLayout = ({ children, announce = false }: { children: ReactNode; announce?: boolean }) => {
  const { t, i18n } = useTranslation('common');
  const location = useLocation();
  // A new page starts at the top. The app scrolls inside #root (index.css).
  useEffect(() => {
    document.getElementById('root')?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div className="min-h-screen flex flex-col bg-site-ivory text-slate-800" key={i18n.resolvedLanguage}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:p-3 focus:bg-white focus:text-site-ink">
        {t('site.skip')}
      </a>
      <TopBar />
      <Masthead />
      <NavBar />
      {announce && <Announcement />}
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
};

/** A small uppercase label over a heading. */
export const Eyebrow = ({ children, onDark = false, className }: { children: ReactNode; onDark?: boolean; className?: string }) => (
  <p className={cn(
    'flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase',
    onDark ? 'text-site-gold' : 'text-site-gold-dark',
    className,
  )}>
    <span className={cn('h-px w-8', onDark ? 'bg-site-gold' : 'bg-site-gold-dark')} aria-hidden="true" />
    {children}
  </p>
);

/** The heading band at the top of an inner page. */
export const PageHeader = ({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead?: string; children?: ReactNode }) => (
  <header className="relative overflow-hidden bg-site-ink text-white">
    <div
      className="absolute inset-0 opacity-[0.07]"
      style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
      aria-hidden="true"
    />
    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
      <Eyebrow onDark>{eyebrow}</Eyebrow>
      <h1 className="font-display text-4xl sm:text-5xl leading-tight mt-4 max-w-3xl">{title}</h1>
      {lead && <p className="mt-4 text-base sm:text-lg text-white/80 max-w-2xl leading-relaxed">{lead}</p>}
      {children}
    </div>
  </header>
);

/** A section heading: label, serif title and an optional lead. */
export const SectionHeading = ({ eyebrow, title, lead, className }: { eyebrow: string; title: string; lead?: string; className?: string }) => (
  <div className={cn('max-w-3xl', className)}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="font-display text-3xl sm:text-4xl text-site-ink leading-tight mt-3">{title}</h2>
    {lead && <p className="mt-3 text-slate-600 leading-relaxed">{lead}</p>}
  </div>
);
