// Staff are residents too: their own addresses, deliveries and emergency help
// live in the citizen app (/citizen), not in the staff dashboard.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Link } from 'react-router-dom';
import { ChevronRight, Smartphone } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const CitizenQuickActions = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { t } = dashboard;

  return (
    <Link
      to="/citizen"
      className="col-span-full flex min-h-[64px] items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-muted/40"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Smartphone className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t('common:citizenApp.openApp')}</span>
        <span className="block text-sm text-muted-foreground">{t('common:citizenApp.openAppHint')}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
};
