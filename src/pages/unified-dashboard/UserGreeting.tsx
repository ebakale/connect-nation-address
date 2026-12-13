// Welcome banner with the user's roles.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const UserGreeting = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { scopeFromMetadata, t, userProfile, userRoles } = dashboard;
  return (
    <>
      {userProfile && (
        <div className="bg-gradient-to-r from-primary/5 via-background to-secondary/5 rounded-lg p-4 md:p-6 border border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-lg md:text-xl font-bold text-foreground">
                {t('dashboard:welcomeBack', { name: userProfile.full_name })}
              </h2>
              <p className="text-sm text-muted-foreground">{t('dashboard:welcomeMessage')}</p>

              {/* User roles display */}
              <div className="flex flex-wrap gap-2">
                {userRoles.map((roleLabel) => (
                  <Badge key={roleLabel} variant="default" className="text-xs">
                    {roleLabel}
                  </Badge>
                ))}
              </div>

              {/* Geographic scope */}
              {scopeFromMetadata.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {scopeFromMetadata.map((scope) => (
                    <Badge key={scope} variant="secondary" className="text-xs">
                      {scope}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
