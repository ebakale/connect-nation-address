// State, data loading and actions for IncidentDetailDialog.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { useState, useEffect } from 'react';
import i18n from '@/i18n/config';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useMapWindow } from '@/hooks/useMapWindow';
import { isUUID } from './utils';
import { useIncidentSensitiveData } from '@/hooks/useIncidentSensitiveData';
import { IncidentDetailDialogProps } from './types';

import { functionErrorMessage } from '@/lib/functionError';
export const useIncidentDetailDialog = ({ incident, onUpdate, isResolvedView = false, hideResolvedOption = false }: IncidentDetailDialogProps) => {
  const { user } = useAuth();
  const { isAdmin, isPoliceSupervisor, isServiceSupervisor, isPoliceDispatcher, isPoliceOperator, emergencyServices } = useUserRole();
  const { t } = useTranslation('emergency');
  
  const [logs, setLogs] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    status: '',
    priority_level: 1,
    dispatcher_notes: '',
    assigned_units: [] as string[],
    assigned_operator_id: ''
  });
  const [newUnit, setNewUnit] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 5;
  const [availableUnits, setAvailableUnits] = useState<{ unit_code: string; unit_name: string; status: string; coverage_city?: string; service?: string | null }[]>([]);
  const [unitNames, setUnitNames] = useState<Record<string, string>>({});
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  // What the caller said, their contact and position, read through decrypt-incident-data
  const sensitive = useIncidentSensitiveData([incident])[incident.id];
  const [userUnits, setUserUnits] = useState<string[]>([]);
  const [availableOperators, setAvailableOperators] = useState<{id: string, name: string, role: string}[]>([]);
  // Who called, as far as this person may know: dispatchers always, the services
  // attending while the incident is open (decrypt-incident-data decides)
  const reporterInfo = {
    name: sensitive?.reporter_name ?? undefined,
    email: sensitive?.reporter_email ?? undefined,
    contact: sensitive?.contact_info ?? undefined,
  };
  const [newNote, setNewNote] = useState('');
  const [shareNote, setShareNote] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [showEvidenceCapture, setShowEvidenceCapture] = useState(false);
  const [evidenceRefresh, setEvidenceRefresh] = useState(0);

  const { showRoute } = useMapWindow();
  const handleNavigate = () => {
    if (incident.location_latitude && incident.location_longitude) {
      showRoute({ lat: Number(incident.location_latitude), lng: Number(incident.location_longitude), title: incident.incident_number });
    }
  };

  // Fetch available operators via edge function (scope-aware)
  const fetchAvailableOperators = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('police-operator-management', {
        body: { action: 'getDispatchersInScope' }
      });
      if (error) throw error;
      const ops = (data?.data || []).map((op: any) => ({
        id: op.id,
        name: op.name,
        role: 'police_dispatcher'
      }));
      setAvailableOperators(ops);
    } catch (error) {
      console.error('Error fetching operators:', error);
      // Still show the reassignment UI even if loading operators failed
      setAvailableOperators([]);
    }
  };

  // Reassign dispatcher to another dispatcher in the same city
  const reassignDispatcher = async (newOperatorId: string) => {
    try {
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: { action: 'assignOperator', incidentId: incident.id, data: { operatorId: newOperatorId } }
      });
      if (error) throw error;
      toast.success(t('incidentDetails.dispatcherReassignedSuccessfully'));
      onUpdate?.();
      loadIncidentLogs();
    } catch (error) {
      console.error('Error reassigning dispatcher:', error);
      toast.error(t('incidentDetails.failedToReassignDispatcher'));
    }
  };

  const loadUserUnits = async () => {
    if (!user?.id || !isPoliceOperator) return;
    
    try {
      const { data: unitMemberships, error } = await supabase
        .from('emergency_unit_members')
        .select(`
          unit_id,
          is_lead,
          role,
          emergency_units(unit_code, unit_name)
        `)
        .eq('officer_id', user.id);

      if (error) throw error;

      const userUnitCodes = unitMemberships?.map(m => m.emergency_units?.unit_code).filter(Boolean) || [];
      setUserUnits(userUnitCodes);
    } catch (error) {
      console.error('Error loading user units:', error);
    }
  };

  // Load unit names for display
  const loadUnitNames = async () => {
    try {
      const { data: units, error } = await supabase
        .from('emergency_units')
        .select('id, unit_code, unit_name, status, coverage_city, service');
      
      if (error) throw error;
      
      const unitNameMap: Record<string, string> = {};
      let unitsData: { unit_code: string; unit_name: string; status: string; coverage_city?: string; service?: string | null }[] = [];
      
      units?.forEach((unit: any) => {
        // Map both unit_code and ID to unit_name for compatibility
        unitNameMap[unit.unit_code] = unit.unit_name;
        unitNameMap[unit.id] = unit.unit_name;
        unitsData.push({
          unit_code: unit.unit_code,
          unit_name: unit.unit_name,
          status: unit.status,
          coverage_city: unit.coverage_city || undefined,
          service: unit.service,
        });
      });

      // Filter by incident city if available
      if (incident.city) {
        unitsData = unitsData.filter(u => u.coverage_city === incident.city);
      }

      // Filter available units based on user role and permissions
      // Supervisors and dispatchers can assign to any unit (no filtering needed)
      // Only operators are restricted to their assigned units for updates, but not for viewing
      if (isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher) {
        // Regular operators can only see their assigned units for certain operations
        unitsData = unitsData.filter(unit => userUnits.includes(unit.unit_code));
      }
      
      setUnitNames(unitNameMap);
      setAvailableUnits(unitsData);
    } catch (error) {
      console.error('Error loading unit names:', error);
    }
  };

  const loadUserNamesFromLogs = async (logsData: any[]) => {
    try {
      const ids = new Set<string>();
      logsData?.forEach((log) => {
        if (log.user_id && typeof log.user_id === 'string' && isUUID(log.user_id)) ids.add(log.user_id);
        const ab = log.details?.assigned_by;
        const ub = log.details?.updated_by;
        if (ab && typeof ab === 'string' && isUUID(ab)) ids.add(ab);
        if (ub && typeof ub === 'string' && isUUID(ub)) ids.add(ub);
      });
      // Also include the reporter id so we can resolve the creator's name
      if (incident.reporter_id && typeof incident.reporter_id === 'string' && isUUID(incident.reporter_id)) {
        ids.add(incident.reporter_id);
      }
      if (ids.size === 0) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', Array.from(ids));
      if (error) throw error;
      const map: Record<string, string> = {};
      data?.forEach((p) => {
        map[p.user_id] = p.full_name || p.email || p.user_id;
      });
      setUserNames(map);
    } catch (err) {
      console.error('Error loading user names from logs:', err);
    }
  };

  const getActorDisplay = (log: any) => {
    const ZERO_UUID = '00000000-0000-0000-0000-000000000000';
    const reporterDisplay =
      reporterInfo.name || reporterInfo.email || reporterInfo.contact;

    // Prefer reporter identity for creation events
    if (log?.action === 'incident_created') {
      if (reporterDisplay) return reporterDisplay;
      if (typeof log.user_id === 'string' && userNames[log.user_id]) return userNames[log.user_id];
      if (typeof log.user_id === 'string' && isUUID(log.user_id)) return `User ${log.user_id.slice(0,8)}`;
      return 'Reporter';
    }

    // If logs used a system/zero UUID, fall back to reporter info when available
    if (typeof log?.user_id === 'string' && log.user_id === ZERO_UUID) {
      if (reporterDisplay) return reporterDisplay;
      return 'Reporter';
    }

    const actor = log?.details?.updated_by || log?.details?.assigned_by || log?.user_id || 'System';
    if (typeof actor === 'string' && userNames[actor]) return userNames[actor];
    if (typeof actor === 'string' && actor.includes('@')) return actor;
    if (typeof actor === 'string' && isUUID(actor)) return `User ${actor.slice(0,8)}`;
    return actor || 'System';
  };

  const loadIncidentLogs = async () => {
    try {
      const { data: logsData, error } = await supabase
        .from('emergency_incident_logs')
        .select('*')
        .eq('incident_id', incident.id)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      await loadUserNamesFromLogs(logsData || []);
      setLogs(logsData || []);
    } catch (error) {
      console.error('Error loading incident logs:', error);
    }
  };

  useEffect(() => {
    loadIncidentLogs();
    fetchAvailableOperators();
  }, [incident.id, user?.id]);

  // The person's role may load after the incident opens
  useEffect(() => {
    void loadUserUnits();
  }, [user?.id, isPoliceOperator]);

  useEffect(() => {
    if (incident.assigned_operator_id) {
      loadUserNamesFromLogs([...logs, { user_id: incident.assigned_operator_id }]);
    }
  }, [logs, incident.assigned_operator_id]);

  useEffect(() => {
    if (userUnits.length > 0 || isPoliceDispatcher || isPoliceSupervisor) {
      loadUnitNames();
    }
  }, [userUnits, isPoliceSupervisor, isPoliceDispatcher]);

  const handleEdit = () => {
    setEditData({
      status: incident.status,
      priority_level: incident.priority_level,
      dispatcher_notes: incident.dispatcher_notes || '',
      assigned_units: incident.assigned_units || [],
      assigned_operator_id: incident.assigned_operator_id || ''
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      if (isResolved) {
        toast.error(t('incidentDetails.resolvedIncidentsCannotBeModified'));
        setIsEditing(false);
        return;
      }
      const save = async (action: string, data: object) => {
        const { error } = await supabase.functions.invoke('police-incident-actions', { body: { action, incidentId: incident.id, data } });
        if (error) throw error;
      };
      // Update status if changed
      if (editData.status !== incident.status) {
        await save('updateStatus', { status: editData.status, oldStatus: incident.status });
      }

      // Update priority if changed
      if (editData.priority_level !== incident.priority_level) {
        await save('updatePriority', { priority: editData.priority_level, oldPriority: incident.priority_level });
      }

      // Update notes if changed
      if (editData.dispatcher_notes !== (incident.dispatcher_notes || '')) {
        await save('addNote', { notes: editData.dispatcher_notes });
      }

      // Update operator assignment if changed
      if (editData.assigned_operator_id !== (incident.assigned_operator_id || '')) {
        await save('assignOperator', { operatorId: editData.assigned_operator_id || null });
      }

      // Update units if changed
      if (JSON.stringify(editData.assigned_units) !== JSON.stringify(incident.assigned_units || [])) {
        await save('assignUnits', { units: editData.assigned_units });
      }

      toast.success(t('incidentDetails.incidentUpdatedSuccessfully'));
      setIsEditing(false);
      onUpdate?.();
      loadIncidentLogs();
    } catch (error) {
      console.error('Error updating incident:', error);
      const reason = await functionErrorMessage(error);
      toast.error(t('incidentDetails.failedToUpdateIncident'), reason ? { description: reason } : undefined);
    }
  };

  const addUnit = () => {
    if (newUnit.trim() && !editData.assigned_units.includes(newUnit.trim())) {
      setEditData({
        ...editData,
        assigned_units: [...editData.assigned_units, newUnit.trim()]
      });
      setNewUnit('');
    }
  };

  const removeUnit = (unit: string) => {
    setEditData({
      ...editData,
      assigned_units: editData.assigned_units.filter(u => u !== unit)
    });
  };

  // Permission checks - restrict modifications for resolved incidents
  const isResolved = incident.status === 'resolved' || incident.status === 'closed';
  // Working the incident is for dispatchers and officers; supervisors oversee it
  // (notes, reopening) and reassign units from My work (src/lib/workRoles.ts)
  const canEdit = isPoliceDispatcher && !isResolved;
  const canAssignUnits = isPoliceDispatcher && !isResolved; // Only dispatchers can assign/reassign units to active incidents
  const canAddNotes = isServiceSupervisor || isPoliceDispatcher || isPoliceOperator; // Notes allowed on all incidents
  const canRequestBackup = isPoliceOperator && !isResolved;
  // Crews move their unit step by step (UnitSteps); the status by hand is for dispatchers
  const canUpdateStatus = isPoliceDispatcher && !isResolved;
  const canReopenIncident = isServiceSupervisor && isResolved; // Only a service's supervisors reopen, not the centre manager
  // Evidence stays with the service that gathered it: neither dispatchers nor the centre manager see it
  const canSeeEvidence = isAdmin || emergencyServices.length > 0;
  const canMarkHazards = canAddNotes && !isResolved;

  // Reopen incident function (supervisor only)
  const handleReopenIncident = async () => {
    try {
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: {
          action: 'updateStatus',
          incidentId: incident.id,
          data: {
            status: 'reported',
            newStatus: 'reported',
            message: 'Incident reopened by supervisor for further investigation',
            updatedBy: user?.email || 'supervisor'
          }
        }
      });
      if (error) throw error;

      toast.success(t('incidentDetails.incidentReopenedSuccessfully'));
      onUpdate?.();
    } catch (error) {
      console.error('Error reopening incident:', error);
      toast.error(t('incidentDetails.failedToReopenIncident'));
    }
  };

  // Dangers to the crews: everyone attending sees them at once
  // Kept here so the incident stays open while marking several
  const [hazards, setHazards] = useState<string[]>(incident.hazards ?? []);
  const savedHazards = (incident.hazards ?? []).join(',');
  useEffect(() => setHazards(savedHazards ? savedHazards.split(',') : []), [incident.id, savedHazards]);
  const [savingHazard, setSavingHazard] = useState(false);
  const toggleHazard = async (hazard: string) => {
    const next = hazards.includes(hazard) ? hazards.filter((h) => h !== hazard) : [...hazards, hazard];
    setSavingHazard(true);
    try {
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: {
          action: 'updateHazards',
          incidentId: incident.id,
          data: { hazards: next }
        }
      });
      if (error) throw error;
      setHazards(next);
    } catch (error) {
      console.error('Error updating hazards:', error);
      const reason = await functionErrorMessage(error);
      toast.error(t('responseServices.hazardFailed'), reason ? { description: reason } : undefined);
    } finally {
      setSavingHazard(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast.error(t('incidentDetails.pleaseEnterNote'));
      return;
    }

    setAddingNote(true);
    try {
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: {
          action: 'addNote',
          incidentId: incident.id,
          data: {
            notes: newNote.trim(),
            shared: shareNote
          }
        }
      });
      if (error) throw error;

      toast.success(t('incidentDetails.noteAddedSuccessfully'));
      setNewNote('');
      setShareNote(false);
      onUpdate?.();
      loadIncidentLogs();
    } catch (error) {
      console.error('Error adding note:', error);
      toast.error(t('incidentDetails.failedToAddNote'));
    } finally {
      setAddingNote(false);
    }
  };

  return {
    user,
    isAdmin,
    isPoliceSupervisor,
    isPoliceDispatcher,
    isPoliceOperator,
    t,
    logs,
    setLogs,
    isEditing,
    setIsEditing,
    editData,
    setEditData,
    newUnit,
    setNewUnit,
    currentPage,
    setCurrentPage,
    logsPerPage,
    availableUnits,
    setAvailableUnits,
    unitNames,
    setUnitNames,
    userNames,
    setUserNames,
    reporterInfo,
    sensitive,
    userUnits,
    setUserUnits,
    availableOperators,
    setAvailableOperators,
    newNote,
    setNewNote,
    shareNote,
    setShareNote,
    addingNote,
    setAddingNote,
    showEvidenceCapture,
    setShowEvidenceCapture,
    evidenceRefresh,
    setEvidenceRefresh,
    handleNavigate,
    fetchAvailableOperators,
    reassignDispatcher,
    loadUserUnits,
    loadUnitNames,
    loadUserNamesFromLogs,
    getActorDisplay,
    loadIncidentLogs,
    handleEdit,
    handleSave,
    addUnit,
    removeUnit,
    isResolved,
    canEdit,
    canAssignUnits,
    canAddNotes,
    canRequestBackup,
    canUpdateStatus,
    canReopenIncident,
    canSeeEvidence,
    canMarkHazards,
    hazards,
    toggleHazard,
    savingHazard,
    handleReopenIncident,
    handleAddNote,
    incident,
    onUpdate,
    isResolvedView,
    hideResolvedOption,
  };
};

export type IncidentDetailDialogContext = ReturnType<typeof useIncidentDetailDialog>;
