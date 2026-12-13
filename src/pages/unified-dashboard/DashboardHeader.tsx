// Top bar: title, search, language, notifications and user menu.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { LogOut, MoreHorizontal } from 'lucide-react';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { DashboardBreadcrumb } from '@/components/DashboardBreadcrumb';
import { NotificationCenter } from '@/components/NotificationCenter';
import { OfflineSyncQueue } from '@/components/OfflineSyncQueue';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const DashboardHeader = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const {
    activeView,
    getViewTitle,
    setActiveView,
    signOut,
    t,
    userProfile,
    userRoles,
  } = dashboard;
  return (
    <header className="bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30 border-b border-border/50">
      <div className="flex items-center justify-between px-3 sm:px-4 lg:px-6 py-2.5 gap-2">
        {/* Left: Trigger + Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <SidebarTrigger className="-ml-1 shrink-0" />
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-sm sm:text-base font-bold leading-tight whitespace-nowrap truncate">{getViewTitle()}</h1>
            {activeView !== 'overview' && (
              <DashboardBreadcrumb 
                items={[
                  { label: t('dashboard:title'), onClick: () => setActiveView('overview') },
                  { label: getViewTitle() }
                ]}
              />
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Always visible: notifications + theme */}
          <NotificationCenter />
          <ThemeToggle />

          {/* Visible on md+: language switcher + offline sync */}
          <div className="hidden md:flex items-center gap-1">
            <OfflineSyncQueue />
            <OfflineIndicator />
            <LanguageSwitcher />
          </div>

          {/* User name — visible on lg+ */}
          {userProfile && (
            <div className="text-right hidden lg:block ml-1">
              <p className="text-xs font-medium whitespace-nowrap truncate max-w-[120px]">{userProfile.full_name}</p>
              <div className="flex gap-0.5 justify-end">
                {userRoles.slice(0, 2).map((roleLabel, index) => (
                  <Badge key={`${roleLabel}-${index}`} variant="secondary" className="text-[10px] px-1 py-0">
                    {String(roleLabel)}
                  </Badge>
                ))}
                {userRoles.length > 2 && <Badge variant="secondary" className="text-[10px] px-1 py-0">+{userRoles.length - 2}</Badge>}
              </div>
            </div>
          )}

          {/* Overflow menu — visible on < md */}
          <div className="md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {userProfile && (
                  <>
                    <DropdownMenuLabel className="font-normal">
                      <p className="text-sm font-medium truncate">{userProfile.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{userProfile.email}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem asChild>
                  <div className="flex items-center gap-2 cursor-pointer">
                    <OfflineSyncQueue />
                    <span className="text-sm">Sync Queue</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <div className="flex items-center gap-2 cursor-pointer">
                    <OfflineIndicator />
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <div className="cursor-pointer">
                    <LanguageSwitcher />
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  {t('navigation.logout', { ns: 'common' })}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Logout — always visible on md+ */}
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="hidden md:flex h-8 w-8 shrink-0"
            aria-label={t('navigation.logout', { ns: 'common' })}
            title={t('navigation.logout', { ns: 'common' })}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
