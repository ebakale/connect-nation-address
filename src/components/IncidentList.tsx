import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect, useMemo } from "react";
import { 
  AlertTriangle} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import IncidentDetailDialog from "./IncidentDetailDialog";
import { DetailPanel } from "@/components/staff/DetailPanel";
import { useDetailParam } from "@/hooks/useDetailParam";
import { useSearchParams } from "react-router-dom";
import { statusToneClass } from '@/lib/statusTone';
import { possibleDuplicateIds } from '@/lib/incidentDuplicates';
import { formatUnit } from '@/lib/units';

interface EmergencyIncident {
  id: string;
  incident_number: string;
  emergency_type: string;
  priority_level: number;
  status: string;
  reported_at: string;
  dispatched_at?: string | null;
  responded_at?: string | null;
  resolved_at?: string | null;
  assigned_operator_id?: string | null;
  assigned_units?: string[] | null;
  dispatcher_notes?: string | null;
  services?: string[] | null;
  hazards?: string[] | null;
  is_officer_down?: boolean | null;
  language_code?: string | null;
  reporter_id?: string | null;
  /** Set when this report was merged into another incident */
  merged_into_id?: string | null;
  encrypted_message?: string;
  encrypted_address?: string;
  encrypted_latitude?: string;
  encrypted_longitude?: string;
  // Unencrypted fields for immediate police access
  incident_uac?: string;
  incident_unit?: string | null;
  location_address?: string;
  location_latitude?: number;
  location_longitude?: number;
  incident_message?: string;
  reporter_contact_info?: string;
  // Address fields from emergency processing
  street?: string;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  // Reporter profile information
  reporter_name?: string;
  reporter_email?: string;
}

interface IncidentListProps {
  incidents: EmergencyIncident[];
  onSelectIncident: (incident: EmergencyIncident | null) => void;
  selectedIncident: EmergencyIncident | null;
  onUpdate?: () => void;
  showStatusFilter?: boolean;
  showPriorityFilter?: boolean;
  isResolvedIncidents?: boolean;
}

const IncidentList = ({ incidents, onSelectIncident, selectedIncident, onUpdate, showStatusFilter = true, showPriorityFilter = true, isResolvedIncidents = false }: IncidentListProps) => {
  const { user } = useAuth();
  const { t } = useTranslation(['common', 'emergency']);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assignDialog, setAssignDialog] = useState<string | null>(null);
  const [dispatchingUnit, setDispatchingUnit] = useState('');
  const [availableOfficers, setAvailableOfficers] = useState<{id: string, label: string, coverage_city?: string}[]>([]);
  const [unitNames, setUnitNames] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  // The open incident lives in the page address (?incident=<id>)
  const detail = useDetailParam('incident');
  // ?do=dispatch (from My work): open the incident on its dispatch controls
  const [searchParams] = useSearchParams();
  const focusAction = searchParams.get('do') === 'dispatch' ? 'dispatch' as const : undefined;
  const openIncident = detail.id ? incidents.find((i) => i.id === detail.id) ?? null : null;
  // Open reports that may be the same emergency as another in the list
  const duplicateIds = useMemo(() => possibleDuplicateIds(incidents), [incidents]);
  
  // Pagination constants
  const incidentsPerPage = 5;

  // Fetch available emergency units for assignment
  const fetchAvailableOfficers = async () => {
    try {
      // Get emergency units (available ones)
      const { data: units, error: unitsError } = await supabase
        .from('emergency_units')
        .select(`
          id,
          unit_code,
          unit_name,
          unit_type,
          status,
          coverage_city,
          emergency_unit_members(officer_id)
        `)
        .eq('status', 'available');

      if (unitsError) throw unitsError;

      const unitOptions = (units || []).map((unit: any) => {
        const memberCount = unit.emergency_unit_members?.length || 0;
        return {
          id: unit.id,
          label: `${unit.unit_code} - ${unit.unit_name} (${String(unit.unit_type).toUpperCase()}) - ${memberCount} officers`,
          coverage_city: unit.coverage_city || undefined,
        };
      });

      setAvailableOfficers(unitOptions);
    } catch (error) {
      console.error('Error fetching units:', error);
    }
  };

  // Fetch unit names for display
  const fetchUnitNames = async () => {
    try {
      const { data: units, error } = await supabase
        .from('emergency_units')
        .select('unit_code, unit_name');

      if (error) throw error;

      const unitNameMap: Record<string, string> = {};
      units?.forEach(unit => {
        unitNameMap[unit.unit_code] = unit.unit_name;
      });
      
      setUnitNames(unitNameMap);
    } catch (error) {
      console.error('Error fetching unit names:', error);
    }
  };

  useEffect(() => {
    fetchAvailableOfficers();
    fetchUnitNames();
  }, [incidents]);

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1: return 'bg-red-100 text-red-800 border-red-200';
      case 2: return 'bg-orange-100 text-orange-800 border-orange-200';
      case 3: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 4: return 'bg-primary/10 text-primary border-primary/20';
      case 5: return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => statusToneClass(status);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'medical': return '🚑';
      case 'fire': return '🚒';
      case 'police': return '🚓';
      default: return '⚠️';
    }
  };


  const handleDispatchIncident = async (incidentId: string) => {
    if (!dispatchingUnit.trim()) {
      toast.error(t('emergency:pleaseSelectUnitToDispatch'));
      return;
    }

    try {
      // Get unit information
      const { data: unitData, error: unitError } = await supabase
        .from('emergency_units')
        .select('unit_code, unit_name')
        .eq('id', dispatchingUnit)
        .single();

      if (unitError) throw unitError;

      const incident = incidents.find(i => i.id === incidentId);
      if (incident?.status === 'resolved' || incident?.status === 'closed') {
        toast.error(t('emergency:cannotDispatchToResolvedIncident'));
        setAssignDialog(null);
        return;
      }
      const currentUnits = incident?.assigned_units || [];
      
      // Add the unit code to assigned units (avoid duplicates)
      const unitCode = unitData.unit_code;
      const newUnits = currentUnits.includes(unitCode) 
        ? currentUnits 
        : [...currentUnits, unitCode];

      // Use the police-incident-actions edge function for consistent logging
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: {
          action: 'assignUnits',
          incidentId: incidentId,
          data: {
            units: newUnits,
            unitName: unitData.unit_name,
            unitCode: unitCode
          }
        }
      });

      if (error) throw error;

      // Send notification to assigned unit
      await supabase.functions.invoke('notify-unit-assignment', {
        body: {
          incidentId: incidentId,
          unitCode: unitCode,
          unitName: unitData.unit_name,
          incidentNumber: incident?.incident_number,
          emergencyType: incident?.emergency_type,
          priority: incident?.priority_level,
          location: incident?.location_address || `${incident?.location_latitude}, ${incident?.location_longitude}`
        }
      });

      // Also update operator assignment and status if needed
      await supabase
        .from('emergency_incidents')
        .update({
          assigned_operator_id: user?.id,
          status: incident?.status === 'reported' ? 'dispatched' : incident?.status,
          dispatched_at: incident?.status === 'reported' ? new Date().toISOString() : incident?.dispatched_at
        })
        .eq('id', incidentId);

      toast.success(t('emergency:unitDispatchedToIncident', { unitName: unitData.unit_name, unitCode: unitCode }));
      setAssignDialog(null);
      setDispatchingUnit('');
      
      // Trigger refresh of incident data
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error('Error assigning incident:', error);
      toast.error(t('emergency:failedToAssignIncident'));
    }
  };

  const filteredIncidents = incidents.filter(incident => {
    if (statusFilter !== 'all' && incident.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && incident.priority_level.toString() !== priorityFilter) return false;
    return true;
  }).sort((a, b) => {
    // A colleague in danger comes before everything
    if (!!a.is_officer_down !== !!b.is_officer_down) return a.is_officer_down ? -1 : 1;
    // First, prioritize incidents with no units dispatched
    const aHasUnits = a.assigned_units && a.assigned_units.length > 0;
    const bHasUnits = b.assigned_units && b.assigned_units.length > 0;
    
    if (!aHasUnits && bHasUnits) return -1; // a comes first (no units)
    if (aHasUnits && !bHasUnits) return 1;  // b comes first (no units)
    
    // Then sort by reported date/time (most recent first)
    return new Date(b.reported_at).getTime() - new Date(a.reported_at).getTime();
  });

  // Reset pagination when incidents change
  useEffect(() => {
    setCurrentPage(1);
  }, [incidents, statusFilter, priorityFilter]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredIncidents.length / incidentsPerPage);
  const startIndex = (currentPage - 1) * incidentsPerPage;
  const paginatedIncidents = filteredIncidents.slice(startIndex, startIndex + incidentsPerPage);

  return (
    <div className="space-y-4">
      {/* Header with filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm sm:text-lg font-semibold">{t(isResolvedIncidents ? 'emergency:resolved' : 'emergency:activeIncidents')}</h3>
          <p className="text-xs text-muted-foreground">
            {t('emergency:incidentsShown', { shown: filteredIncidents.length, total: incidents.length })}
          </p>
        </div>
        
        {/* Unassigned Units Alert */}
        {(() => {
          // Closed incidents wait for nobody
          const unassignedIncidents = isResolvedIncidents ? [] : filteredIncidents.filter(i => !i.assigned_units || i.assigned_units.length === 0);
          
          if (unassignedIncidents.length > 0) {
            return (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span className="text-sm font-medium text-red-800">
                  {unassignedIncidents.length} {unassignedIncidents.length > 1 ? t('common:incidents') : t('emergency:incident')} {t('emergency:needUnitAssignment')}
                </span>
              </div>
            );
          }
        })()}
        
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {showStatusFilter && (
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder={t('emergency:status')} />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="all">{t('common:allStatus')}</SelectItem>
                <SelectItem value="reported">{t('emergency:reported')}</SelectItem>
                <SelectItem value="dispatched">{t('emergency:dispatched')}</SelectItem>
                <SelectItem value="responding">{t('emergency:responding')}</SelectItem>
                <SelectItem value="on_scene">{t('emergency:onScene')}</SelectItem>
              </SelectContent>
            </Select>
          )}

          {showPriorityFilter && (
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder={t('emergency:priority')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('common:allPriority')}</SelectItem>
                <SelectItem value="1">{t('common:critical')}</SelectItem>
                <SelectItem value="2">{t('common:high')}</SelectItem>
                <SelectItem value="3">{t('common:medium')}</SelectItem>
                <SelectItem value="4">{t('common:low')}</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Pagination info: only when there is something to page through */}
      {filteredIncidents.length > 0 && (
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {t('emergency:showingRange', { 
            start: startIndex + 1, 
            end: Math.min(startIndex + incidentsPerPage, filteredIncidents.length), 
            total: filteredIncidents.length 
          })}
        </span>
        <span>
          {t('emergency:pageOf', { current: currentPage, total: totalPages })}
        </span>
      </div>
      )}

      {/* Simplified incident list */}
      <div className="space-y-2">
        {paginatedIncidents.map((incident) => {
          const isUnassigned = !incident.assigned_operator_id;
          const isResolved = incident.status === 'resolved' || incident.status === 'closed';
          
          
          return (
            <div 
              key={incident.id}
              className={`border rounded-lg p-3 hover:bg-muted/50 cursor-pointer transition-colors ${
                (openIncident ?? selectedIncident)?.id === incident.id ? 'bg-primary/5 border-primary' : ''
              } ${
                isUnassigned && !isResolved ? 'border-l-4 border-l-red-500 bg-red-50/50' : ''
              } ${
                isResolved ? 'border-l-4 border-l-green-500 bg-green-50/50' : ''
              }`}
              onClick={() => {
                onSelectIncident(incident);
                detail.open(incident.id);
              }}
            >
            <div className="flex items-start justify-between gap-3">
              {/* Left side - Main info */}
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-lg">{getTypeIcon(incident.emergency_type)}</span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base truncate">
                    {incident.incident_number}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(incident.reported_at).toLocaleString()}
                  </div>
                  {/* Show location if available */}
                  {incident.incident_uac && (
                    <div className="text-xs text-primary font-mono truncate max-w-full">
                      📍 {incident.incident_uac}{incident.incident_unit && ` · ${formatUnit(incident.incident_unit, t)}`}
                    </div>
                  )}
                </div>
              </div>

              {/* Right side - Status and priority badges */}
              <div className="flex flex-col gap-1 flex-shrink-0">
                <Badge className={getPriorityColor(incident.priority_level)} variant="outline">
                  P{incident.priority_level}
                </Badge>
                <Badge className={getStatusColor(incident.status)} variant="outline">
                  {t(`emergency:statusLabels.${incident.status}`, { defaultValue: incident.status.replace(/_/g, ' ').toUpperCase() })}
                </Badge>
                {!isResolved && incident.is_officer_down && (
                  <Badge variant="destructive" className="whitespace-nowrap">{t('emergency:officerAlert.title')}</Badge>
                )}
                {!isResolved && (incident.hazards ?? []).map((h) => (
                  <Badge key={h} variant="destructive" className="whitespace-nowrap">{t(`emergency:responseServices.hazardNames.${h}`)}</Badge>
                ))}
                {duplicateIds.has(incident.id) && (
                  <Badge variant="warning" className="whitespace-nowrap">{t('emergency:merge.possibleDuplicate')}</Badge>
                )}
              </div>
            </div>

            {/* Bottom row - Unit assignment and action hint */}
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                {incident.merged_into_id ? (
                  <span className="font-medium">{t('emergency:merge.mergedBadge')}</span>
                ) : isResolved ? (
                  <span className="text-green-600 font-medium">
                    ✓ {t('emergency:incidentResolved')}
                  </span>
                ) : (
                  <span className={incident.assigned_units && incident.assigned_units.length > 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                    {incident.assigned_units && incident.assigned_units.length > 0 ? `✓ ${t('emergency:emergencyUnitAssigned')}` : `⚠ ${t('emergency:unitNotAssigned')}`}
                  </span>
                )}
              </div>
              <span className="text-xs text-primary">
                {isResolved ? `${t('emergency:viewDetails')} →` : `${t('emergency:clickForDetails')} →`}
              </span>
            </div>
            </div>
          );
        })}
        {paginatedIncidents.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>{t('emergency:noIncidentsMatch')}</p>
          </div>
        )}
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            {t('emergency:previous')}
          </Button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(page)}
                className="min-w-[36px]"
              >
                {page}
              </Button>
            ))}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            {t('emergency:next')}
          </Button>
        </div>
      )}

      {/* Assignment Dialog */}
      <Dialog open={!!assignDialog} onOpenChange={() => setAssignDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('emergency:incidentList.dispatchUnitToIncident')}</DialogTitle>
            <DialogDescription>
              {t('emergency:incidentList.selectAvailableUnitToDispatch')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={dispatchingUnit} onValueChange={setDispatchingUnit}>
              <SelectTrigger>
                <SelectValue placeholder={t('emergency:incidentList.selectAUnit')} />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                {availableOfficers
                  .filter((officer) => {
                    const inc = incidents.find((i) => i.id === assignDialog);
                    if (!inc || !inc.city) return true;
                    return officer.coverage_city === inc.city;
                  })
                  .map((officer) => (
                    <SelectItem key={officer.id} value={officer.id}>
                      {officer.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAssignDialog(null)}>
                {t('emergency:incidentList.cancel')}
              </Button>
              <Button 
                onClick={() => assignDialog && handleDispatchIncident(assignDialog)}
                disabled={!dispatchingUnit}
              >
                {t('emergency:incidentList.dispatchUnit')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* The open incident, beside the list */}
      {openIncident && (
        <DetailPanel
          open
          onOpenChange={(open) => { if (!open) detail.close(); }}
          title={t('emergency:incidentDetailsTitle')}
        >
          <IncidentDetailDialog
            incident={openIncident}
            onUpdate={() => {
              onUpdate?.();
              detail.close();
            }}
            isResolvedView={isResolvedIncidents}
            hideResolvedOption={!isResolvedIncidents}
            stacked
            focusAction={focusAction}
          />
        </DetailPanel>
      )}
    </div>
  );
};

export default IncidentList;