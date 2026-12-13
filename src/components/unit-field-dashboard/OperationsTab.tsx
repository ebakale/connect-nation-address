// Field operations: location, status, radio codes, emergency.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Users, Car, AlertCircle, History, Settings, LogIn, LogOut, Navigation2, Camera } from 'lucide-react';
import { RequestBackupDialog } from '../RequestBackupDialog';
import { RequestResourcesDialog } from '../RequestResourcesDialog';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const OperationsTab = ({ field }: { field: UnitFieldDashboardContext }) => {
  const {
    currentLocation,
    currentUAC,
    emergencyMode,
    handleEvidenceUpload,
    isUpdatingLocation,
    setCurrentLocation,
    setShowHistory,
    setShowLocationPicker,
    shiftStatus,
    showHistory,
    t,
    toggleShift,
    triggerEmergency,
    unitInfo,
    unitStatus,
    updateLocationWithGPS,
    updateUnitLocation,
    updateUnitStatus,
  } = field;
  return (
    <TabsContent value="operations" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            {t('fieldDashboard.fieldOperationsControl')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Shift and Emergency Controls */}
          <div className="grid grid-cols-2 gap-3">
            <Button 
              variant={shiftStatus === 'on_duty' ? 'destructive' : 'default'}
              onClick={toggleShift}
              className="flex items-center gap-2"
            >
              {shiftStatus === 'on_duty' ? (
                <>
                  <LogOut className="h-4 w-4" />
                  {t('fieldDashboard.endShift')}
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  {t('fieldDashboard.startShift')}
                </>
              )}
            </Button>

            <Button 
              variant="destructive"
              onClick={triggerEmergency}
              disabled={emergencyMode}
              className="flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4" />
              {t('fieldDashboard.emergencyButton')}
            </Button>
          </div>

          {/* Unit Status */}
          <div className="space-y-3">
            <h4 className="font-medium">{t('fieldDashboard.unitStatus.label')}</h4>
            <Select value={unitStatus} onValueChange={updateUnitStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">{t('fieldDashboard.unitStatus.available')}</SelectItem>
                <SelectItem value="busy">{t('fieldDashboard.unitStatus.busy')}</SelectItem>
                <SelectItem value="en_route">{t('fieldDashboard.unitStatus.en_route')}</SelectItem>
                <SelectItem value="on_scene">{t('fieldDashboard.unitStatus.on_scene')}</SelectItem>
                <SelectItem value="out_of_service">{t('fieldDashboard.unitStatus.out_of_service')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Location Management */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {t('fieldDashboard.locationManagement')}
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <Button 
                onClick={updateLocationWithGPS}
                disabled={isUpdatingLocation}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Navigation2 className="h-4 w-4" />
                {isUpdatingLocation ? t('fieldDashboard.gettingGPS') : t('fieldDashboard.updateGPS')}
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowLocationPicker(true)}
                className="flex items-center gap-2"
              >
                <MapPin className="h-4 w-4" />
                {t('fieldDashboard.pickOnMap')}
              </Button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder={t('fieldDashboard.enterUacOrLocation')}
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-md text-sm"
              />
              <Button 
                onClick={updateUnitLocation}
                disabled={!currentLocation.trim() || isUpdatingLocation}
                size="sm"
              >
                {t('fieldDashboard.update')}
              </Button>
            </div>

            {(unitInfo?.current_location || currentUAC) && (
              <p className="text-sm text-muted-foreground">
                {t('fieldDashboard.currentLabel')} <span className="font-mono">{currentUAC || unitInfo?.current_location}</span>
              </p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="space-y-3">
            <h4 className="font-medium">{t('quickActions')}</h4>
            <div className="grid grid-cols-2 gap-2">
              <RequestBackupDialog unitId={unitInfo?.id} unitCode={unitInfo?.unit_code}>
                <Button variant="outline" className="text-xs">
                  <Users className="h-4 w-4 mr-2" />
                  {t('emergency:requestBackup')}
                </Button>
              </RequestBackupDialog>

              <RequestResourcesDialog unitId={unitInfo?.id} unitCode={unitInfo?.unit_code}>
                <Button variant="outline" className="text-xs">
                  <Car className="h-4 w-4 mr-2" />
                  {t('fieldDashboard.requestResources')}
                </Button>
              </RequestResourcesDialog>

              <Button variant="outline" className="text-xs" onClick={() => setShowHistory(!showHistory)}>
                <History className="h-4 w-4 mr-2" />
                {t('fieldDashboard.viewHistory')}
              </Button>

              <label className="cursor-pointer">
                <Button variant="outline" asChild className="w-full text-xs">
                  <span>
                    <Camera className="h-4 w-4 mr-2" />
                    {t('fieldDashboard.evidence')}
                  </span>
                </Button>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={handleEvidenceUpload}
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
};
