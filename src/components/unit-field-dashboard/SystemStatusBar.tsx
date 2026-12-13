// GPS, battery, signal and duty status.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardContent } from '@/components/ui/card';
import { Radio, Battery, Wifi, Locate } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const SystemStatusBar = ({ field }: { field: UnitFieldDashboardContext }) => {
  const {
    batteryLevel,
    gpsEnabled,
    signalStrength,
    t,
    unitInfo,
  } = field;
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Battery className="h-4 w-4" />
            <span>{t('fieldDashboard.battery')}: {batteryLevel}%</span>
          </div>
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4" />
            <span>{t('fieldDashboard.signal')}: {signalStrength}/4</span>
          </div>
          <div className="flex items-center gap-2">
            <Locate className="h-4 w-4" />
            <span className={gpsEnabled ? 'text-green-600' : 'text-red-600'}>
              {t('fieldDashboard.gps')}: {gpsEnabled ? t('fieldDashboard.on') : t('fieldDashboard.off')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4" />
            <span>{t('fieldDashboard.radio')}: {unitInfo?.radio_frequency || t('fieldDashboard.na')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
