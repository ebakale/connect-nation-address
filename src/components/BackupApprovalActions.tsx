import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Shield, Clock, Truck, AlertTriangle, ArrowUpCircle, Siren } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useTranslation } from 'react-i18next';

// Who decides a backup request is set in the database (backup_options and the
// functions below, migration 20270108120000): a supervisor of the service that
// would send the unit; the centre manager once it was passed on or nobody
// answered in 5 minutes. Where lives are at risk a dispatcher sends it at once.
interface BackupOptions { service: string; status: string; can_decide: boolean; can_send_now: boolean }

interface BackupApprovalActionsProps {
  notificationId: string;
  incidentId: string;
  incidentNumber?: string;
  requestingUnit?: string;
  currentStatus?: string;
  priorityLevel: number;
  onStatusChange?: () => void;
}

export const BackupApprovalActions: React.FC<BackupApprovalActionsProps> = ({
  notificationId,
  incidentId,
  incidentNumber,
  requestingUnit,
  currentStatus = 'pending',
  priorityLevel,
  onStatusChange
}) => {
  const { user } = useAuth();
  const { isServiceSupervisor, isAdmin, isPoliceDispatcher } = useUserRole();
  const { t } = useTranslation('emergency');
  const [loading, setLoading] = useState(false);
  const [denyDialogOpen, setDenyDialogOpen] = useState(false);
  const [denyReason, setDenyReason] = useState('');
  const [modifyDialogOpen, setModifyDialogOpen] = useState(false);
  const [newPriority, setNewPriority] = useState(priorityLevel.toString());
  const [escalateDialogOpen, setEscalateDialogOpen] = useState(false);
  const [escalateNotes, setEscalateNotes] = useState('');

  const [options, setOptions] = useState<BackupOptions | null>(null);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [units, setUnits] = useState<{ unit_code: string; unit_name: string; status: string }[]>([]);
  const [unitToSend, setUnitToSend] = useState('');

  const loadOptions = useCallback(async () => {
    const { data, error } = await supabase.rpc('backup_options', { p_incident: incidentId });
    if (error) console.error('Error reading backup options:', error);
    setOptions(data?.[0] ?? null);
  }, [incidentId]);

  // Again every half minute: after 5 minutes without an answer the centre manager may decide
  useEffect(() => {
    void loadOptions();
    const timer = setInterval(loadOptions, 30_000);
    return () => clearInterval(timer);
  }, [loadOptions, currentStatus]);

  // The request itself says where it stands; the panel's status may be worked out from the units
  const status = options?.status ?? currentStatus;
  const service = options?.service ?? 'police';
  const serviceName = t(`responseServices.names.${service}`);
  const canApprove = options?.can_decide === true;
  const canSendNow = options?.can_send_now === true;
  const canAcknowledge = isServiceSupervisor || isAdmin || isPoliceDispatcher;
  const canEscalate = isPoliceDispatcher && !canApprove;

  const openSendDialog = async () => {
    setSendDialogOpen(true);
    const { data, error } = await supabase
      .from('emergency_units')
      .select('unit_code, unit_name, status')
      .eq('service', service)
      .order('unit_code');
    if (error) console.error('Error loading units:', error);
    // Free units first
    setUnits((data ?? []).sort((a, b) => Number(b.status === 'available') - Number(a.status === 'available')));
  };

  const handleSendNow = async () => {
    if (!unitToSend) return;
    setLoading(true);
    try {
      const { error } = await supabase.rpc('send_backup_now', {
        p_incident: incidentId,
        p_unit_code: unitToSend,
        p_title: t('backupApproval.reviewTitle'),
        p_message: t('backupApproval.reviewMessage', { unit: unitToSend }),
      });
      if (error) throw error;
      // Tell the crew, as when a dispatcher assigns a unit; the unit is already on the incident
      const { data: incident } = await supabase
        .from('emergency_incidents')
        .select('incident_number, emergency_type, priority_level, location_address, location_latitude, location_longitude')
        .eq('id', incidentId)
        .maybeSingle();
      const { error: notifyError } = await supabase.functions.invoke('notify-unit-assignment', {
        body: {
          incidentId,
          unitCode: unitToSend,
          unitName: units.find((u) => u.unit_code === unitToSend)?.unit_name,
          incidentNumber: incident?.incident_number,
          emergencyType: incident?.emergency_type,
          priority: incident?.priority_level,
          location: incident?.location_address || `${incident?.location_latitude}, ${incident?.location_longitude}`,
        },
      });
      if (notifyError) console.error('The unit was sent but could not be notified:', notifyError);
      toast.success(t('backupApproval.sentNow', { unit: unitToSend }));
      setSendDialogOpen(false);
      setUnitToSend('');
      onStatusChange?.();
    } catch (error) {
      console.error('Error sending backup:', error);
      toast.error(t('backupApproval.failedToSend'), { description: (error as { message?: string })?.message });
    } finally {
      setLoading(false);
      void loadOptions();
    }
  };

  const handleAcknowledge = async (type: 'receipt' | 'en_route' | 'on_scene') => {
    if (!user) return;
    setLoading(true);
    
    try {
      // Create acknowledgment record
      const { error: ackError } = await supabase
        .from('backup_acknowledgments')
        .insert({
          incident_id: incidentId,
          notification_id: notificationId,
          acknowledged_by: user.id,
          acknowledgment_type: type,
          metadata: {
            requesting_unit: requestingUnit,
            timestamp: new Date().toISOString()
          }
        });

      if (ackError) throw ackError;

      // Update incident status if acknowledging
      if (type === 'receipt') {
        await supabase
          .from('emergency_incidents')
          .update({ 
            backup_request_status: 'acknowledged',
            updated_at: new Date().toISOString()
          })
          .eq('id', incidentId);
      }

      // Log the action
      await supabase
        .from('emergency_incident_logs')
        .insert({
          incident_id: incidentId,
          user_id: user.id,
          action: `backup_${type}`,
          details: {
            notification_id: notificationId,
            requesting_unit: requestingUnit,
            timestamp: new Date().toISOString()
          }
        });

      toast.success(t('backupApproval.acknowledgmentSent', { type: t(`backupApproval.types.${type}`) }));
      onStatusChange?.();
    } catch (error) {
      console.error('Error acknowledging backup:', error);
      toast.error(t('backupApproval.failedToAcknowledge'));
    } finally {
      setLoading(false);
    }
  };

  const handleEscalate = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { error } = await supabase.rpc('escalate_backup', {
        p_incident: incidentId,
        p_notes: escalateNotes.trim() || undefined,
        p_title: t('backupApproval.escalatedTitle'),
        p_message: t('backupApproval.escalatedMessage', {
          incident: incidentNumber ?? '',
          notes: escalateNotes.trim() || t('backupApproval.noNotesProvided'),
        }),
      });
      if (error) throw error;

      toast.success(t('backupApproval.escalationSent'));
      setEscalateDialogOpen(false);
      setEscalateNotes('');
      onStatusChange?.();
    } catch (error) {
      console.error('Error escalating backup:', error);
      toast.error(t('backupApproval.failedToEscalate'));
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!user || !canApprove) return;
    setLoading(true);

    try {
      const { error } = await supabase.rpc('decide_backup', {
        p_incident: incidentId,
        p_approve: true,
        p_title: t('backupApproval.requestApproved'),
        p_message: t('backupApproval.backupApprovedMessage'),
      });
      if (error) throw error;

      toast.success(t('backupApproval.requestApprovedSuccess'));
      onStatusChange?.();
    } catch (error) {
      console.error('Error approving backup:', error);
      toast.error(t('backupApproval.failedToApprove'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeny = async () => {
    if (!user || !canApprove || !denyReason.trim()) {
      toast.error(t('backupApproval.provideReason'));
      return;
    }
    setLoading(true);

    try {
      const { error } = await supabase.rpc('decide_backup', {
        p_incident: incidentId,
        p_approve: false,
        p_reason: denyReason.trim(),
        p_title: t('backupApproval.requestDenied'),
        p_message: t('backupApproval.backupDeniedMessage', { reason: denyReason.trim() }),
      });
      if (error) throw error;

      toast.success(t('backupApproval.requestDeniedSuccess'));
      setDenyDialogOpen(false);
      setDenyReason('');
      onStatusChange?.();
    } catch (error) {
      console.error('Error denying backup:', error);
      toast.error(t('backupApproval.failedToDeny'));
    } finally {
      setLoading(false);
    }
  };

  const handleModifyPriority = async () => {
    if (!user || !canApprove) return;
    setLoading(true);

    try {
      const newPriorityNum = parseInt(newPriority);
      
      // Update incident priority
      const { error: updateError } = await supabase
        .from('emergency_incidents')
        .update({
          backup_urgency_level: newPriorityNum,
          priority_level: newPriorityNum,
          updated_at: new Date().toISOString()
        })
        .eq('id', incidentId);

      if (updateError) throw updateError;

      // Log the action
      await supabase
        .from('emergency_incident_logs')
        .insert({
          incident_id: incidentId,
          user_id: user.id,
          action: 'backup_priority_modified',
          details: {
            notification_id: notificationId,
            old_priority: priorityLevel,
            new_priority: newPriorityNum,
            timestamp: new Date().toISOString()
          }
        });

      toast.success(t('backupApproval.priorityModified'));
      setModifyDialogOpen(false);
      onStatusChange?.();
    } catch (error) {
      console.error('Error modifying priority:', error);
      toast.error(t('backupApproval.failedToModify'));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />{t('backupApproval.approved')}</Badge>;
      case 'denied':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />{t('backupApproval.denied')}</Badge>;
      case 'acknowledged':
        return <Badge className="bg-primary/10 text-primary"><Clock className="h-3 w-3 mr-1" />{t('backupApproval.acknowledged')}</Badge>;
      case 'escalated':
        return <Badge className="bg-amber-100 text-amber-800"><ArrowUpCircle className="h-3 w-3 mr-1" />{t('backupApproval.escalated')}</Badge>;
      case 'fulfilled':
        return <Badge className="bg-green-100 text-green-800"><Shield className="h-3 w-3 mr-1" />{t('backupApproval.fulfilled')}</Badge>;
      default:
        return <Badge variant="outline"><Clock className="h-3 w-3 mr-1" />{t('backupApproval.pending')}</Badge>;
    }
  };

  const isActionable = status === 'pending' || status === 'acknowledged' || status === 'escalated';

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">{t('backupApproval.status')}:</span>
        {getStatusBadge()}
      </div>

      {isActionable && options && (
        <p className="text-sm text-muted-foreground">
          {canApprove && !isServiceSupervisor && !isAdmin
            ? t('backupApproval.centreDecides', { service: serviceName })
            : t('backupApproval.decidedBy', { service: serviceName })}
        </p>
      )}

      {isActionable && (canAcknowledge || canApprove) && (
        <div className="space-y-3">
          {/* Lives at risk: the unit goes first, its service's supervisors review it afterwards */}
          {canSendNow && (
            <Button variant="destructive" size="sm" onClick={openSendDialog} disabled={loading}>
              <Siren className="h-4 w-4 mr-1" />
              {t('backupApproval.sendNow')}
            </Button>
          )}

          {/* Acknowledgment Actions - Available to Dispatchers and Supervisors */}
          {canAcknowledge && <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAcknowledge('receipt')}
              disabled={loading}
            >
              <Clock className="h-4 w-4 mr-1" />
              {t('backupApproval.acknowledgeReceipt')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAcknowledge('en_route')}
              disabled={loading}
            >
              <Truck className="h-4 w-4 mr-1" />
              {t('backupApproval.enRoute')}
            </Button>
          </div>}

          {/* Escalation Action - Dispatchers Only (when they can't approve) */}
          {canEscalate && status !== 'escalated' && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground mb-2">
                {t('backupApproval.dispatcherActionsOnly')}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEscalateDialogOpen(true)}
                disabled={loading}
              >
                <ArrowUpCircle className="h-4 w-4 mr-1" />
                {t('backupApproval.escalateToSupervisor')}
              </Button>
            </div>
          )}

          {/* Approval/Denial Actions - Supervisors and Admins Only */}
          {canApprove && (
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button
                variant="default"
                size="sm"
                onClick={handleApprove}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                {t('backupApproval.approve')}
              </Button>
              {/* The centre manager decides the request but does not change the incident */}
              {canAcknowledge && <Button
                variant="outline"
                size="sm"
                onClick={() => setModifyDialogOpen(true)}
                disabled={loading}
              >
                <AlertTriangle className="h-4 w-4 mr-1" />
                {t('backupApproval.modifyPriority')}
              </Button>}
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDenyDialogOpen(true)}
                disabled={loading}
              >
                <XCircle className="h-4 w-4 mr-1" />
                {t('backupApproval.deny')}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Send now Dialog */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('backupApproval.sendNow')}</DialogTitle>
            <DialogDescription>{t('backupApproval.sendNowDescription', { service: serviceName })}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="unit-to-send">{t('backupApproval.unitToSend')}</Label>
            <Select value={unitToSend} onValueChange={setUnitToSend}>
              <SelectTrigger id="unit-to-send"><SelectValue placeholder={t('backupApproval.chooseUnit')} /></SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.unit_code} value={u.unit_code}>{u.unit_code} - {u.unit_name} ({u.status})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSendDialogOpen(false)}>{t('cancel')}</Button>
            <Button variant="destructive" onClick={handleSendNow} disabled={loading || !unitToSend}>
              {t('backupApproval.sendUnit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Dialog */}
      <Dialog open={escalateDialogOpen} onOpenChange={setEscalateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('backupApproval.escalateTitle')}</DialogTitle>
            <DialogDescription>
              {t('backupApproval.escalateDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="escalate-notes">{t('backupApproval.escalateNotes')}</Label>
              <Textarea
                id="escalate-notes"
                value={escalateNotes}
                onChange={(e) => setEscalateNotes(e.target.value)}
                placeholder={t('backupApproval.escalateNotesPlaceholder')}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEscalateDialogOpen(false)}>
              {t('cancel')}
            </Button>
            <Button onClick={handleEscalate} disabled={loading}>
              <ArrowUpCircle className="h-4 w-4 mr-1" />
              {t('backupApproval.confirmEscalate')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deny Dialog */}
      <Dialog open={denyDialogOpen} onOpenChange={setDenyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('backupApproval.denyBackupRequest')}</DialogTitle>
            <DialogDescription>
              {t('backupApproval.denyDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="deny-reason">{t('backupApproval.reasonForDenial')}</Label>
              <Textarea
                id="deny-reason"
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                placeholder={t('backupApproval.denyReasonPlaceholder')}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDenyDialogOpen(false)}>
              {t('cancel')}
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeny}
              disabled={loading || !denyReason.trim()}
            >
              {t('backupApproval.confirmDeny')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modify Priority Dialog */}
      <Dialog open={modifyDialogOpen} onOpenChange={setModifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('backupApproval.modifyPriorityTitle')}</DialogTitle>
            <DialogDescription>
              {t('backupApproval.modifyPriorityDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-priority">{t('backupApproval.newPriority')}</Label>
              <Select value={newPriority} onValueChange={setNewPriority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">
                    <span className="text-red-600 font-bold">{t('backupApproval.priorities.emergency')}</span>
                  </SelectItem>
                  <SelectItem value="1">
                    <span className="text-red-500">{t('backupApproval.priorities.critical')}</span>
                  </SelectItem>
                  <SelectItem value="2">
                    <span className="text-orange-500">{t('backupApproval.priorities.high')}</span>
                  </SelectItem>
                  <SelectItem value="3">
                    <span className="text-yellow-600">{t('backupApproval.priorities.medium')}</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModifyDialogOpen(false)}>
              {t('cancel')}
            </Button>
            <Button onClick={handleModifyPriority} disabled={loading}>
              {t('backupApproval.updatePriority')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
