import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Crown, Users, MapPin, Radio, Clock, 
  AlertTriangle, CheckCircle, MessageSquare,
  Shield, Navigation
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { toast } from '@/hooks/use-toast';
import { UnitStatusManager } from './UnitStatusManager';
import { UnitMemberManager } from './UnitMemberManager';
import { SendUnitMessageDialog } from './SendUnitMessageDialog';
import { RequestBackupDialog } from './RequestBackupDialog';
import { UnitSteps } from './UnitSteps';
import IncidentDetailDialog from './IncidentDetailDialog';
import { DetailPanel } from '@/components/staff/DetailPanel';
import type { EmergencyIncident } from './incident-detail-dialog/types';

interface UnitInfo {
  id: string;
  unit_code: string;
  unit_name: string;
  unit_type: string;
  status: string;
  location_latitude?: number;
  location_longitude?: number;
  current_location?: string;
  radio_frequency?: string;
  vehicle_id?: string;
  emergency_unit_members: Array<{
    id: string;
    officer_id: string;
    role: string;
    is_lead: boolean;
    profiles: {
      full_name: string;
      email: string;
      phone?: string;
    };
  }>;
}

type ActiveIncident = Omit<EmergencyIncident, 'reporter_contact_info'>;

interface UnitLeadDashboardProps {
  userUnit: UnitInfo;
  onRefresh?: () => void;
}

export const UnitLeadDashboard: React.FC<UnitLeadDashboardProps> = ({ userUnit, onRefresh }) => {
  const { user } = useAuth();
  const { t } = useTranslation('emergency');
  const [activeIncidents, setActiveIncidents] = useState<ActiveIncident[]>([]);
  const [openIncident, setOpenIncident] = useState<string | null>(null);
  const opened = activeIncidents.find((i) => i.id === openIncident) ?? null;
  const [unitStats, setUnitStats] = useState({
    totalMembers: 0,
    activeIncidents: 0,
    /** Minutes from dispatch to response; null when no incident has both */
    responseTime: null as number | null
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('incidents');
  const [recentMessages, setRecentMessages] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnitData();
    fetchRecentMessages();
  }, [userUnit?.id]);

  const fetchUnitData = async () => {
    if (!userUnit?.id) return;
    
    try {
      
      // Fetch active incidents assigned to this unit (by unit code)
      const { data: incidents, error: incidentsError } = await supabase
        .from('emergency_incidents')
        .select('*')
        .contains('assigned_units', [userUnit.unit_code])
        .in('status', ['reported', 'dispatched', 'responding', 'on_scene'])
        .order('priority_level', { ascending: true });

      if (incidentsError) throw incidentsError;
      setActiveIncidents(incidents || []);

      // Calculate unit stats
      const totalMembers = userUnit.emergency_unit_members?.length || 0;
      
      // Calculate average response time from recent incidents
      const respondedIncidents = incidents?.filter(i => i.responded_at && i.dispatched_at) || [];
      const avgResponseTime = respondedIncidents.length > 0 
        ? respondedIncidents.reduce((acc, incident) => {
            // both present: filtered above
            const dispatchTime = new Date(incident.dispatched_at!).getTime();
            const responseTime = new Date(incident.responded_at!).getTime();
            return acc + ((responseTime - dispatchTime) / (1000 * 60)); // minutes
          }, 0) / respondedIncidents.length
        : null;

      setUnitStats({
        totalMembers,
        activeIncidents: incidents?.length || 0,
        responseTime: avgResponseTime === null ? null : Math.round(avgResponseTime)
      });

    } catch (error) {
      console.error('Error fetching unit data:', error);
      toast({
        title: t('common:messages.loadingError'),
        description: t('unitLeadDashboard.failedToFetchUnitData'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentMessages = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('unit-communications', {
        body: {
          action: 'get_messages'
        }
      });

      if (error) throw error;

      setRecentMessages(data.messages || []);
      
      // Count unread messages (not acknowledged)
      const unread = (data.messages || []).filter((msg: any) => !msg.acknowledged && msg.type === 'incoming').length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const acknowledgeMessage = async (messageId: string) => {
    try {
      const { error } = await supabase.functions.invoke('unit-communications', {
        body: { 
          action: 'acknowledge_message',
          message_id: messageId
        }
      });

      if (error) throw error;

      // Update local state
      setRecentMessages(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, acknowledged: true, acknowledged_at: new Date().toISOString() }
            : msg
        )
      );

      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));

      toast({
        title: t('communications.messageAcknowledged'),
        description: t('unitLeadDashboard.messageMarkedAsAcknowledged')
      });
    } catch (error) {
      console.error('Error acknowledging message:', error);
      toast({
        title: t('common:messages.loadingError'),
        description: t('unitLeadDashboard.failedToAcknowledgeMessage'),
        variant: "destructive"
      });
    }
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1: return 'bg-red-500';
      case 2: return 'bg-orange-500';
      case 3: return 'bg-yellow-500';
      default: return 'bg-primary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'dispatched':
      case 'en_route': return 'bg-orange-500';
      case 'on_scene':
      case 'busy': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const sanitizeAddressDisplay = (input?: string) => {
    if (!input) return '';
    return input.replace(/^\s*(Emergency Location|Dirección)\s*:\s*/i, '').trim();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Unit Lead Header */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-xl">{t('unitLeadDashboard.title')}</CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  {userUnit.unit_code} - {userUnit.unit_name}
                </CardDescription>
              </div>
            </div>
            <div className={`w-4 h-4 rounded-full ${getStatusColor(userUnit.status)}`} />
          </div>
        </CardHeader>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">{t('unitLeadDashboard.teamMembers')}</p>
                <p className="text-2xl font-bold">{unitStats.totalMembers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('activeIncidents')}</p>
                <p className="text-2xl font-bold">{unitStats.activeIncidents}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-gold" />
              <div>
                <p className="text-sm text-muted-foreground">{t('unitLeadDashboard.avgResponse')}</p>
                <p className="text-2xl font-bold">{unitStats.responseTime === null ? '—' : `${unitStats.responseTime}m`}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-1">
          <TabsTrigger value="incidents">{t('activeIncidents')}</TabsTrigger>
          <TabsTrigger value="team">{t('teamManagement')}</TabsTrigger>
          <TabsTrigger value="status">{t('unitStatus')}</TabsTrigger>
          <TabsTrigger value="communications">{t('communications.unitCommunications')}</TabsTrigger>
        </TabsList>

        {/* Active Incidents Tab */}
        <TabsContent value="incidents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5" />
                {t('unitLeadDashboard.activeIncidentsAssigned')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeIncidents.length > 0 ? (
                <div className="space-y-3">
                  {activeIncidents.map((incident) => (
                    <div key={incident.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${getPriorityColor(incident.priority_level)}`} />
                          <div>
                            <p className="font-medium">{incident.incident_number}</p>
                            <p className="text-sm text-muted-foreground">{t(`emergencyTypeLabels.${incident.emergency_type}`)}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline">{t(`statusLabels.${incident.status}`)}</Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(incident.reported_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      {incident.location_address && (
                        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>{t('common:address')}: {sanitizeAddressDisplay(incident.location_address)}</span>
                        </div>
                      )}
                      <div className="mt-3 space-y-2">
                        <UnitSteps
                          incident={incident}
                          canMove={(code) => code === userUnit.unit_code}
                          unitNames={{ [userUnit.unit_code]: userUnit.unit_name }}
                          onChanged={() => { void fetchUnitData(); onRefresh?.(); }}
                        />
                        <Button variant="outline" className="w-full" onClick={() => setOpenIncident(incident.id)}>
                          {t('unitSteps.details')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">{t('unitLeadDashboard.noActiveIncidents')}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team Management Tab */}
        <TabsContent value="team">
          <UnitMemberManager
            unit={userUnit}
            onMessage={() => setTab('communications')}
          />
        </TabsContent>

        {/* Unit Status Tab */}
        <TabsContent value="status">
          <UnitStatusManager 
            unit={userUnit} 
            onUpdate={() => {
              fetchUnitData();
              onRefresh?.();
            }} 
          />
        </TabsContent>

        {/* Communications Tab */}
        <TabsContent value="communications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="h-5 w-5" />
                {t('unitLeadDashboard.leadershipCommunications')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Command Actions */}
              <div className="grid grid-cols-2 gap-3">
                <SendUnitMessageDialog unitId={userUnit.id} unitCode={userUnit.unit_code}>
                  <Button className="w-full text-xs" variant="outline">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    {t('unitLeadDashboard.sendUnitMessage')}
                  </Button>
                </SendUnitMessageDialog>
                
                <RequestBackupDialog unitId={userUnit.id} unitCode={userUnit.unit_code}>
                  <Button className="w-full text-xs" variant="outline">
                    <Navigation className="h-4 w-4 mr-2" />
                    {t('requestBackupDialog.requestBackup')}
                  </Button>
                </RequestBackupDialog>
              </div>

              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded">
                <Radio className="h-4 w-4" />
                <span className="text-sm">{t('unitLeadDashboard.radio')}: {userUnit.radio_frequency || t('unitLeadDashboard.notAssigned')}</span>
              </div>

              {/* Recent Messages with Acknowledgment */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{t('unitLeadDashboard.recentCommunications')}</h4>
                  {unreadCount > 0 && (
                    <Badge variant="destructive">
                      {unreadCount} {t('communications.unread')}
                    </Badge>
                  )}
                </div>
                
                {recentMessages.length > 0 ? (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {recentMessages.map((comm) => (
                      <div key={comm.id} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${
                              comm.type === 'incoming' ? 'bg-primary' : 'bg-green-500'
                            }`} />
                            <span className="font-medium text-sm">
                              {comm.type === 'incoming' ? t('unitLeadDashboard.dispatch') : t('unitLeadDashboard.unit')}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(comm.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          {comm.acknowledged && (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </div>
                        <div className="mt-2">
                          {comm.is_radio_code && (
                            <div className="flex items-center gap-2 mb-1">
                              <Radio className="h-3 w-3" />
                              <span className="text-xs font-mono bg-muted px-1 rounded">
                                {comm.radio_code}
                              </span>
                            </div>
                          )}
                          <p className="text-sm">{comm.message_content}</p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-1">
                              {comm.priority_level <= 2 && (
                                <AlertTriangle className="h-3 w-3 text-red-500" />
                              )}
                            </div>
                            {comm.type === 'incoming' && !comm.acknowledged && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs"
                                onClick={() => acknowledgeMessage(comm.id)}
                              >
                                {t('common:buttons.confirm')}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">{t('unitLeadDashboard.noCommunications')}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {opened && (
        <DetailPanel open onOpenChange={(open) => { if (!open) setOpenIncident(null); }} title={t('incidentDetailsTitle')}>
          <IncidentDetailDialog incident={opened} onUpdate={() => { void fetchUnitData(); onRefresh?.(); }} stacked />
        </DetailPanel>
      )}
    </div>
  );
};