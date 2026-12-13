// Header: title, role badges and account actions.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, LogOut } from 'lucide-react';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { NotificationCenter } from '@/components/NotificationCenter';
import { OfflineSyncQueue } from '@/components/OfflineSyncQueue';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const PoliceHeader = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    handleSignOut,
    isPoliceDispatcher,
    isPoliceOperator,
    isPoliceSupervisor,
    isUnitLead,
    t,
    user,
    userProfile,
  } = police;
  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-md shadow-sm transition-all duration-300">
      <div className="flex items-center justify-between px-3 sm:px-4 lg:px-6 py-2.5 gap-2">
        {/* Left: Title + Badges */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="p-1.5 bg-primary/10 rounded-lg shrink-0">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-foreground truncate leading-tight">
              {t('policeCommandCenter')}
            </h1>
            <p className="text-[11px] text-muted-foreground hidden sm:block leading-tight">
              {t('emergencyResponse')}
            </p>
          </div>
          <div className="hidden lg:flex gap-1 shrink-0">
            {isPoliceSupervisor && (
              <Badge variant="secondary" className="text-[10px] font-medium">
                {t('supervisor')}
              </Badge>
            )}
            {isPoliceDispatcher && (
              <Badge variant="info" className="text-[10px] font-medium">
                {t('dispatch')}
              </Badge>
            )}
            {isPoliceOperator && (
              <Badge variant="success" className="text-[10px] font-medium">
                {t('field')}
              </Badge>
            )}
            {isUnitLead && (
              <Badge variant="warning" className="text-[10px] font-medium">
                {t('unitLead')}
              </Badge>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <NotificationCenter />
          <OfflineSyncQueue />
          <ThemeToggle />
          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>
          <OfflineIndicator />
          {user && (
            <p className="text-xs font-medium whitespace-nowrap truncate max-w-[120px] hidden lg:block ml-1">
              {userProfile?.full_name || user?.email?.split('@')[0] || 'User'}
            </p>
          )}
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleSignOut} 
            className="h-8 w-8 shrink-0"
            aria-label={t('common:logout')}
            title={t('common:logout')}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
