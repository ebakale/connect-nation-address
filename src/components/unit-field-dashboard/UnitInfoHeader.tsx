// Unit name, status and shift controls.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const UnitInfoHeader = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { shiftStatus, t, unitInfo, unitStatus } = field;
  return (
    <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {t('fieldDashboard.title')}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {unitInfo ? `${unitInfo.unit_code} - ${unitInfo.unit_name}` : t('fieldDashboard.loadingUnitInfo')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={shiftStatus === 'on_duty' ? 'default' : 'secondary'} className="whitespace-nowrap">
              {shiftStatus === 'on_duty' ? t('fieldDashboard.onDuty') : 
               shiftStatus === 'off_duty' ? t('fieldDashboard.offDuty') : 
               t('fieldDashboard.onBreak')}
            </Badge>
            <div className={`w-3 h-3 rounded-full ${
              unitStatus === 'available' ? 'bg-green-500' :
              unitStatus === 'busy' ? 'bg-red-500' :
              unitStatus === 'en_route' ? 'bg-blue-500' :
              unitStatus === 'on_scene' ? 'bg-orange-500' : 'bg-gray-500'
            }`} />
          </div>
        </div>
      </CardHeader>
    </Card>
  );
};
