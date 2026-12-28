// Status, priority and unit assignment (view and edit).
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit, Save, X, Users } from 'lucide-react';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';
import { serviceOf, servicesFor, sortUnitsFor } from '@/lib/emergencyServices';

// Notes of one's own service, and those shared with everyone attending
const FIELD_NOTES = ['field_note_added', 'shared_note_added'];

/** What the crews wrote */
export const FieldNotes = ({ view }: { view: IncidentDetailDialogContext }) => {
  const { logs, t, userNames } = view;
  return (
    <div>
      <label className="text-sm font-medium text-muted-foreground">{t('incidentDetails.fieldNotes')}</label>
      <div className="mt-1 space-y-2 max-h-48 overflow-y-auto">
        {logs.filter(log => FIELD_NOTES.includes(log.action)).length > 0 ? (
          logs
            .filter(log => FIELD_NOTES.includes(log.action))
            .map((log, index) => (
              <div key={log.id || index} className="p-3 bg-primary/5 border border-primary/20 rounded">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-xs text-primary font-medium">
                    {userNames[log.user_id] || t('incidentDetails.unknownOfficer')}
                    {' · '}{t(log.action === 'shared_note_added' ? 'responseServices.sharedNote' : 'responseServices.privateNote')}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-gray-800">
                  {log.details?.notes || log.details?.message || t('incidentDetails.noNoteContent')}
                </p>
              </div>
            ))
        ) : (
          <p className="mt-1 p-3 bg-muted rounded text-sm text-muted-foreground">
            {t('incidentDetails.noFieldNotesAvailable')}
          </p>
        )}
      </div>
    </div>
  );
};

export const AssignmentCard = ({ view, fieldNotes = true }: { view: IncidentDetailDialogContext; fieldNotes?: boolean }) => {
  const {
    addUnit,
    availableOperators,
    availableUnits,
    canAssignUnits,
    canEdit,
    editData,
    handleEdit,
    handleSave,
    incident,
    isEditing,
    isPoliceDispatcher,
    newUnit,
    reassignDispatcher,
    removeUnit,
    setEditData,
    setIsEditing,
    setNewUnit,
    t,
    unitNames,
  } = view;
  // Fire units for fires, ambulances for medical calls: the services this emergency calls for come first
  const suggested = servicesFor(incident.emergency_type);
  const unitChoices = sortUnitsFor(availableUnits.filter((unit) => !editData.assigned_units.includes(unit.unit_code)), incident.emergency_type);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          {t('incidentDetails.assignmentAndNotes')}
          <div className="flex gap-2">
            {!isEditing && canEdit && (
              <Button onClick={handleEdit} size="sm" variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                {t('incidentDetails.edit')}
              </Button>
            )}
            {isEditing && (
              <>
                <Button onClick={handleSave} size="sm">
                  <Save className="h-4 w-4 mr-2" />
                  {t('save')}
                </Button>
                <Button onClick={() => setIsEditing(false)} size="sm" variant="outline">
                  <X className="h-4 w-4 mr-2" />
                  {t('cancel')}
                </Button>
              </>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* Dispatcher Reassignment - Only for dispatchers */}
        {isPoliceDispatcher && (
          <div>
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              {t('incidentDetails.reassignDispatcher')}
            </label>
            <div className="mt-2 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <Select 
                  value="" 
                  onValueChange={(operatorId) => {
                    if (operatorId && operatorId !== incident.assigned_operator_id) {
                      reassignDispatcher(operatorId);
                    }
                  }}
                >
                  <SelectTrigger className="flex-1 bg-background border border-input min-w-0">
                    <SelectValue placeholder={t('incidentDetails.selectDispatcherToReassign')} />
                  </SelectTrigger>
                  <SelectContent className="bg-background border border-input z-50">
                    {availableOperators.length === 0 ? (
                      <SelectItem value="no-operators" disabled>
                        {t('incidentDetails.noOtherOperatorsOnline')}
                      </SelectItem>
                    ) : (
                      availableOperators
                        .filter(op => op.id !== incident.assigned_operator_id)
                        .map((operator) => (
                          <SelectItem key={operator.id} value={operator.id}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{operator.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {operator.role.replace('police_', '')}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                {t('incidentDetails.reassignDispatcherHelp')}
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Users className="h-4 w-4" />
            {t('incidentDetails.dispatchedUnits')}
          </label>
           {isEditing && canAssignUnits ? (
             <div className="mt-2 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={newUnit} onValueChange={setNewUnit}>
                    <SelectTrigger className="flex-1 bg-background border border-input min-w-0">
                      <SelectValue placeholder={t('incidentDetails.selectUnitToAssign')} />
                    </SelectTrigger>
                     <SelectContent className="bg-background border border-input z-50">
                       {unitChoices
                         .map((unit) => (
                           <SelectItem key={unit.unit_code} value={unit.unit_code}>
                             <div className="flex items-center gap-2">
                               <Badge variant={suggested.includes(serviceOf(unit)) ? 'default' : 'outline'} className="text-xs">
                                 {t(`responseServices.short.${serviceOf(unit)}`)}
                               </Badge>
                               <span className="font-medium">{unit.unit_code}</span>
                               <span className="text-muted-foreground">- {unit.unit_name}</span>
                               <Badge variant={unit.status === 'available' ? 'default' : 'secondary'} className="text-xs">
                                 {unit.status}
                               </Badge>
                             </div>
                           </SelectItem>
                         ))}
                     </SelectContent>
                  </Select>
                  <Button onClick={addUnit} size="sm" disabled={!newUnit} className="whitespace-nowrap w-full sm:w-auto">{t('add')}</Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('responseServices.suggested', { services: suggested.map((s) => t(`responseServices.names.${s}`)).join(', ') })}
                </p>
               <div className="flex flex-wrap gap-2">
                 {editData.assigned_units.map((unit, index) => (
                   <Badge key={index} variant="outline" className="cursor-pointer"
                          onClick={() => removeUnit(unit)}>
                     {unitNames[unit] || unit} ×
                   </Badge>
                 ))}
               </div>
             </div>
            ) : isEditing && !canAssignUnits ? (
              <div className="mt-1 p-3 bg-yellow-50 border border-yellow-200 rounded">
                 <p className="text-sm text-yellow-800">
                   {t('incidentDetails.onlyDispatchersCanAssign')}
                 </p>
              </div>
          ) : (
            <div className="mt-1 flex flex-wrap gap-2">
              {(incident.assigned_units?.length ? incident.assigned_units : []).map((unit, index) => (
                <Badge key={index} variant="secondary">
                  {unitNames[unit] || unit}
                </Badge>
              ))}
               {(!incident.assigned_units || incident.assigned_units.length === 0) && (
                 <span className="text-muted-foreground">{t('incidentDetails.noUnitsDispatched')}</span>
               )}
            </div>
          )}
        </div>

        <div>
          <label className="text-sm font-medium text-muted-foreground">{t('incidentDetails.dispatcherNotes')}</label>
          {isEditing ? (
            <Textarea
              className="mt-1"
              value={editData.dispatcher_notes}
              onChange={(e) => setEditData({...editData, dispatcher_notes: e.target.value})}
              placeholder={t('incidentDetails.addNotesPlaceholder')}
              rows={4}
            />
          ) : (
            <p className="mt-1 p-3 bg-muted rounded">
              {incident.dispatcher_notes || t('incidentDetails.noNotesAvailable')}
            </p>
          )}
        </div>

        {fieldNotes && <FieldNotes view={view} />}
      </CardContent>
    </Card>
  );
};
