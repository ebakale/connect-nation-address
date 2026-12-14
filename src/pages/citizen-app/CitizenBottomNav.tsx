// The citizen app's four tabs. Each tab has its own address, so the back button
// and shared links work.
import { Link, useLocation } from 'react-router-dom';
import { Home, MapPin, Package, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/citizen', icon: Home, key: 'home' },
  { to: '/citizen/addresses', icon: MapPin, key: 'addresses' },
  { to: '/citizen/deliveries', icon: Package, key: 'deliveries' },
  { to: '/citizen/account', icon: User, key: 'account' },
] as const;

export const CitizenBottomNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <nav
      aria-label={t('navigation.menu')}
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
        {TABS.map(({ to, icon: Icon, key }) => {
          const active = to === '/citizen' ? pathname === '/citizen' || pathname === '/citizen/' : pathname.startsWith(to);
          return (
            <Link
              key={key}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[44px] flex-col items-center justify-center gap-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                // A gold line above the current tab, as under the website's current menu item
                active ? 'font-semibold text-primary shadow-[inset_0_2px_0_theme(colors.site.gold)]' : 'font-medium text-muted-foreground',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {t(`citizenApp.tabs.${key}`)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
