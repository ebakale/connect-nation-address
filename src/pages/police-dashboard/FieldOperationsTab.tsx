// The page of the crews: officers, firefighters and paramedics, and unit leads.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { TabsContent } from '@/components/ui/tabs';
import { OfficerAlertButton } from '@/components/OfficerAlertButton';
import { UnitPage } from '@/components/unit/UnitPage';

export const FieldOperationsTab = () => (
  <TabsContent value="field" className="space-y-4">
    {/* Always in sight, whatever the officer has open */}
    <OfficerAlertButton />
    <UnitPage />
  </TabsContent>
);
