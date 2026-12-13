// Overview page: greeting and role-specific quick actions.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { UserGreeting } from './UserGreeting';
import { OperationalOverview } from './OperationalOverview';
import { AdminQuickAccess } from './AdminQuickAccess';
import { CitizenQuickActions } from './CitizenQuickActions';
import { CarAdminQuickAccess } from './CarAdminQuickAccess';
import { OverviewSearchSection } from './OverviewSearchSection';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const OverviewView = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  return (
    <div className="space-y-6">
      {/* User greeting */}
      <UserGreeting dashboard={dashboard} />

      {/* System Overview - Only for Operational Roles (not pure admin) */}
      <OperationalOverview dashboard={dashboard} />

      {/* Admin Quick Access - Pure Admin Functions Only */}
      <AdminQuickAccess dashboard={dashboard} />

      {/* Citizen Quick Actions */}
      <CitizenQuickActions dashboard={dashboard} />

      <CarAdminQuickAccess dashboard={dashboard} />

      {/* Address Search Section - Only for operational roles, not pure admin */}
      <OverviewSearchSection dashboard={dashboard} />

    </div>
  );
};
