import React, { useState } from 'react';
import i18n from '@/i18n/config';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Flag, MapPin, AlertCircle } from 'lucide-react';
import { statusToneClass } from '@/lib/statusTone';

interface IncidentStatusUpdateDialogProps {
  incident: {
    id: string;
    incident_number: string;
    emergency_type: string;
    priority_level: number;
    status: string;
    location_address?: string | null;
    incident_message?: string | null;
  };
  onUpdate?: () => void;
  children: React.ReactNode;
  hideResolvedOption?: boolean;
}

// Labels and descriptions come from emergency:statusDialog.status.<value> / .help.<value>
const STATUS_VALUES = ['reported', 'dispatched', 'en_route', 'on_scene', 'investigating', 'resolved', 'closed'] as const;
const statusLabel = (value: string) => i18n.t(`emergency:statusDialog.status.${value}`, value.replace('_', ' '));

export const IncidentStatusUpdateDialog: React.FC<IncidentStatusUpdateDialogProps> = ({
  incident,
  onUpdate,
  children,
  hideResolvedOption = false,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>(incident.status);
  const [message, setMessage] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation(['emergency', 'common']);
  const statusOptions = STATUS_VALUES.map((value) => ({ value, label: statusLabel(value), description: t(`emergency:statusDialog.help.${value}`) }));
  const { user } = useAuth();

  const handleStatusUpdate = async () => {
    // Prevent status changes on resolved incidents
    if (incident.status === 'resolved' || incident.status === 'closed') {
      toast({
        title: i18n.t('common:notices.statusLockedTitle'),
        description: i18n.t('common:notices.statusLocked'),
        variant: 'destructive'
      });
      return;
    }

    if (!selectedStatus || selectedStatus === incident.status) {
      toast({
        title: i18n.t('common:notices.noChangeTitle'),
        description: i18n.t('common:notices.noChange'),
        variant: 'destructive'
      });
      return;
    }

    if (!message.trim()) {
      toast({
        title: i18n.t('common:notices.noteNeededTitle'),
        description: i18n.t('common:notices.noteNeeded'),
        variant: 'destructive'
      });
      return;
    }

    setIsUpdating(true);

    try {
      // Use the police-incident-actions edge function for consistent status updates
      const { error } = await supabase.functions.invoke('police-incident-actions', {
        body: {
          action: 'updateStatus',
          incidentId: incident.id,
          data: {
            newStatus: selectedStatus,
            message: message.trim(),
            updatedBy: user?.email || 'field_operator'
          }
        }
      });

      if (error) throw error;

      // Log the status change with accompanying message
      if (user) await supabase
        .from('emergency_incident_logs')
        .insert({
          incident_id: incident.id,
          user_id: user.id,
          action: 'status_updated_field',
          details: {
            old_status: incident.status,
            new_status: selectedStatus,
            message: message.trim(),
            updated_by: user?.email || 'field_operator',
            timestamp: new Date().toISOString()
          }
        });

      toast({
        title: i18n.t('common:notices.incidentStatusSavedTitle'),
        description: i18n.t('common:notices.incidentStatusSaved', { status: statusLabel(selectedStatus) }),
      });

      setOpen(false);
      setMessage('');
      setSelectedStatus(incident.status);
      
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error('Error updating incident status:', error);
      toast({
        title: i18n.t('common:notices.updateFailedTitle'),
        description: i18n.t('common:notices.incidentStatusFailed'),
        variant: 'destructive'
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1: return 'bg-red-500';
      case 2: return 'bg-orange-500';
      case 3: return 'bg-yellow-500';
      case 4: return 'bg-primary';
      case 5: return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => statusToneClass(status);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" aria-describedby="incident-status-desc">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5" />
            {incident.status === 'resolved' || incident.status === 'closed' ? t('emergency:statusDialog.titleDone') : t('emergency:statusDialog.title')}
          </DialogTitle>
          <DialogDescription id="incident-status-desc">
            {t('emergency:statusDialog.intro')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Incident Info */}
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">#{incident.incident_number}</span>
              <div className="flex items-center gap-2">
                <Badge 
                  className={`${getPriorityColor(incident.priority_level)} text-white text-xs`}
                >
                  P{incident.priority_level}
                </Badge>
                <Badge variant="outline" className={getStatusColor(incident.status)}>
                  {statusLabel(incident.status)}
                </Badge>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <AlertCircle className="h-4 w-4" />
              <span className="capitalize">{t(`emergency:emergencyTypeLabels.${incident.emergency_type}`, incident.emergency_type.replace('_', ' '))}</span>
            </div>
            
            {incident.location_address && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span className="truncate">{incident.location_address}</span>
              </div>
            )}
          </div>

          {/* Status Selection */}
          {!(incident.status === 'resolved' || incident.status === 'closed') ? (
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('emergency:statusDialog.newStatus')}</label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder={t('emergency:statusDialog.pickStatus')} />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  {(hideResolvedOption ? statusOptions.filter((s) => s.value !== 'resolved') : statusOptions).map((status) => (
                    <SelectItem 
                      key={status.value} 
                      value={status.value}
                      disabled={status.value === incident.status}
                    >
                      <div className="flex flex-col items-start">
                        <span className="font-medium">{status.label}</span>
                        <span className="text-xs text-muted-foreground">{status.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <p className="text-sm text-muted-foreground mb-2">{t('emergency:statusDialog.lockedLine')}</p>
              <p className="text-xs text-muted-foreground">{t('emergency:statusDialog.lockedHelp')}</p>
            </div>
          )}

          {/* Message - Only show for non-resolved incidents */}
          {!(incident.status === 'resolved' || incident.status === 'closed') && (
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('emergency:statusDialog.note')}</label>
              <Textarea
                placeholder={t('emergency:statusDialog.notePlaceholder')}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                This message will be logged and visible to dispatch and supervisors.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1">
              {incident.status === 'resolved' || incident.status === 'closed' ? t('common:buttons.close') : t('common:buttons.cancel')}
            </Button>
            {!(incident.status === 'resolved' || incident.status === 'closed') && (
              <Button 
                onClick={handleStatusUpdate} 
                disabled={isUpdating || selectedStatus === incident.status}
                className="flex-1"
              >
                {isUpdating ? t('emergency:statusDialog.saving') : t('emergency:statusDialog.save')}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};