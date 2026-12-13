import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { AlertTriangle, MapPin, MessageSquare, Settings } from 'lucide-react';
import { UniversalLocationPicker } from './UniversalLocationPicker';
import { findNearestUAC } from './unit-field-dashboard/utils';
import { UnitFieldDashboardProps } from './unit-field-dashboard/types';
import { useUnitFieldDashboard } from './unit-field-dashboard/useUnitFieldDashboard';
import { UnitInfoHeader } from './unit-field-dashboard/UnitInfoHeader';
import { SystemStatusBar } from './unit-field-dashboard/SystemStatusBar';
import { IncidentsTab } from './unit-field-dashboard/IncidentsTab';
import { MapTab } from './unit-field-dashboard/MapTab';
import { OperationsTab } from './unit-field-dashboard/OperationsTab';
import { CommunicationsTab } from './unit-field-dashboard/CommunicationsTab';
import { FieldActionDialog } from './unit-field-dashboard/FieldActionDialog';
import { EvidenceFilesCard } from './unit-field-dashboard/EvidenceFilesCard';
import { IncidentHistoryCard } from './unit-field-dashboard/IncidentHistoryCard';
import { IncidentDetailsDialog } from './unit-field-dashboard/IncidentDetailsDialog';

// Field dashboard for police unit members. State and actions live in useUnitFieldDashboard; each tab and dialog is its own file in ./unit-field-dashboard.
export const UnitFieldDashboard: React.FC<UnitFieldDashboardProps> = (props) => {
  const field = useUnitFieldDashboard(props);
  const {
    setCurrentUAC,
    setShowLocationPicker,
    setUnitInfo,
    showLocationPicker,
    t,
    toast,
    unitInfo,
  } = field;

  if (!unitInfo) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-2xl font-bold mb-4">{t('fieldDashboard.noUnitAssignment')}</h2>
            <p className="text-muted-foreground">
              {t('fieldDashboard.noUnitAssignmentDescription')}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Unit Info Header */}
      <UnitInfoHeader field={field} />

      {/* System Status Bar */}
      <SystemStatusBar field={field} />

      {/* Main Content Tabs */}
      <Tabs defaultValue="incidents" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-1">
            <TabsTrigger value="incidents" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              {t('fieldDashboard.activeIncidents')}
            </TabsTrigger>
            <TabsTrigger value="map" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {t('navigation.map')}
            </TabsTrigger>
            <TabsTrigger value="operations" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              {t('fieldDashboard.fieldOperationsControl')}
            </TabsTrigger>
            <TabsTrigger value="communication" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              {t('fieldDashboard.unitCommunications')}
            </TabsTrigger>
          </TabsList>

        {/* Active Incidents Tab */}
        <IncidentsTab field={field} />

        {/* Map Tab */}
        <MapTab field={field} />

        {/* Field Operations Tab */}
        <OperationsTab field={field} />

        {/* Communications Tab */}
        <CommunicationsTab field={field} />
      </Tabs>

      {/* Dialog Components */}
      <UniversalLocationPicker
        open={showLocationPicker}
        onOpenChange={setShowLocationPicker}
        initialCenter={unitInfo?.location_latitude && unitInfo?.location_longitude ? [unitInfo.location_latitude, unitInfo.location_longitude] : undefined}
        onConfirm={async (lat, lng) => {
          if (!unitInfo) return;
          const desc = `Manual: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          const { error } = await supabase
            .from('emergency_units')
            .update({
              current_location: desc,
              location_latitude: lat,
              location_longitude: lng,
              location_updated_at: new Date().toISOString(),
            })
            .eq('id', unitInfo.id);
          if (error) {
            toast({ title: t('fieldDashboard.errorTitle'), description: t('fieldDashboard.failedToSaveManualLocation'), variant: 'destructive' });
            return;
          }
          setUnitInfo(prev => prev ? { ...prev, current_location: desc, location_latitude: lat, location_longitude: lng } : prev);
          // Try to find and set the nearest UAC for display
          const nearest = await findNearestUAC(lat, lng);
          setCurrentUAC(nearest || '');
          toast({ title: t('fieldDashboard.locationUpdated'), description: t('fieldDashboard.manualLocationSet') });
        }}
      />


      <FieldActionDialog field={field} />

      {/* Evidence Files */}
      <EvidenceFilesCard field={field} />

      {/* Incident History */}
      <IncidentHistoryCard field={field} />

      {/* Incident Detail Dialog */}
      <IncidentDetailsDialog field={field} />
    </div>
  );
};
