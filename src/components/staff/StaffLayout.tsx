// ConEG Work: the one layout every staff page shares. A menu on the left, grouped
// by area (src/lib/staffMenu.ts), and a top bar with the page title and the
// person's tools. On phones the menu opens from the button at the top left.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { OnboardingWalkthrough } from '@/components/OnboardingWalkthrough';
import { useTranslation } from 'react-i18next';
import { LogOut } from 'lucide-react';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { NotificationCenter } from '@/components/NotificationCenter';
import { OfflineSyncQueue } from '@/components/OfflineSyncQueue';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useAuth } from '@/hooks/useAuth';
import { DetailPanelDockProvider } from '@/components/staff/DetailPanel';
import { StaffSearch } from '@/components/staff/StaffSearch';
import { useStaffMenu } from '@/hooks/useStaffMenu';
import { useUserRole } from '@/hooks/useUserRole';
import { useDutyHeartbeat } from '@/lib/duty';

interface StaffLayoutProps {
  /** Shown in the top bar */
  title: string;
  /** The menu item for the page being shown, e.g. "postal:pickups" */
  activeItemId?: string;
  /** Counts shown next to menu items, by item id */
  badges?: Record<string, number>;
  children: ReactNode;
}

export const StaffLayout = ({ title, activeItemId, badges, children }: StaffLayoutProps) => {
  // Emergency staff are on duty while a staff page is open
  useDutyHeartbeat(useUserRole().isPoliceRole);
  return (
  <SidebarProvider defaultOpen>
    <div className="flex min-h-screen w-full overflow-x-hidden bg-background">
      <StaffSidebar activeItemId={activeItemId} badges={badges} />
      <div className="flex min-w-0 flex-1 flex-col">
        <StaffTopBar title={title} />
        <main data-staff-main className="flex-1 overflow-x-hidden p-4 animate-fade-in transition-[margin] sm:p-6">
          <DetailPanelDockProvider>{children}</DetailPanelDockProvider>
        </main>
        {/* First-time tour, from this person's menu */}
        <OnboardingWalkthrough />
      </div>
    </div>
  </SidebarProvider>
  );
};

const StaffSidebar = ({ activeItemId, badges }: Pick<StaffLayoutProps, 'activeItemId' | 'badges'>) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isMobile, setOpenMobile } = useSidebar();
  const areas = useStaffMenu();
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0];

  return (
    // Navy like the public website's menu bar, with a gold mark on the current page
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-sm bg-white p-1.5">
            <img src="/lovable-uploads/ff1703fb-c7ab-498c-8bb5-931d66522fba.png" alt="" className="h-5 w-auto" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight">{t('staffMenu.appName')}</p>
            {name && <p className="truncate text-xs text-sidebar-foreground/70">{name}</p>}
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="py-2">
        {areas.map((area) => (
          <SidebarGroup key={area.key} className="py-1">
            {/* "My work" stands alone at the top and needs no heading */}
            {area.key !== 'work' && (
              <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sidebar-primary">
                {t(area.label)}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {area.items.map((menuItem) => {
                  const Icon = menuItem.icon;
                  const count = badges?.[menuItem.id];
                  return (
                    <SidebarMenuItem key={menuItem.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={menuItem.id === activeItemId}
                        className="rounded-sm text-sidebar-foreground/85 data-[active=true]:shadow-[inset_3px_0_0_hsl(var(--sidebar-primary))]"
                      >
                        <Link
                          to={menuItem.to}
                          aria-current={menuItem.id === activeItemId ? 'page' : undefined}
                          onClick={() => isMobile && setOpenMobile(false)}
                        >
                          <Icon aria-hidden="true" />
                          <span>{t(menuItem.label)}</span>
                        </Link>
                      </SidebarMenuButton>
                      {count ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {/* On phones the top bar has no room for these */}
      <SidebarFooter className="border-t border-sidebar-border md:hidden">
        <div className="flex items-center justify-between gap-2 px-2">
          <LanguageSwitcher />
          <div className="flex items-center gap-1">
            <OfflineSyncQueue />
            <OfflineIndicator />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};

const StaffTopBar = ({ title }: { title: string }) => {
  const { t } = useTranslation();
  const { signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger className="-ml-1 shrink-0" aria-label={t('navigation.menu')} />
          <h1 className="truncate font-display text-lg text-foreground sm:text-xl">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StaffSearch />
          <NotificationCenter />
          <ThemeToggle />
          <div className="hidden items-center gap-1 md:flex">
            <OfflineSyncQueue />
            <OfflineIndicator />
            <LanguageSwitcher />
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="h-8 w-8"
            aria-label={t('navigation.logout')}
            title={t('navigation.logout')}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
