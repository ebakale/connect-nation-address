// Police administration tab.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { TabsContent } from '@/components/ui/tabs';
import { PoliceAdminDashboard } from '@/components/PoliceAdminDashboard';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const AdminTab = ({ police }: { police: PoliceDashboardContext }) => {
  const { hasPoliceAdminAccess } = police;
  return (
    <>
      {hasPoliceAdminAccess && (
        <TabsContent value="admin" className="space-y-6">
          <PoliceAdminDashboard />
        </TabsContent>
      )}
    </>
  );
};
