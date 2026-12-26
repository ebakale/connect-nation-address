// State, data loading and actions for UnitFieldDashboard.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import i18n from '@/i18n/config';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Geolocation } from '@capacitor/geolocation';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { formatLocation, calculateDistance } from './utils';
import { UnitInfo, IncidentAssignment, FieldAction } from './types';
import { formatPlace } from '@/lib/addressPlace';

export const useUnitFieldDashboard = ({ 
  unitIncidents, 
  isFieldOperatorMode = false 
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [unitInfo, setUnitInfo] = useState<UnitInfo | null>(null);
  const [assignments, setAssignments] = useState<IncidentAssignment[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<IncidentAssignment | null>(null);
  const { t } = useTranslation(['common', 'emergency']);
  const [actionDialog, setActionDialog] = useState<{ action: FieldAction; incident: IncidentAssignment } | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentUAC, setCurrentUAC] = useState<string>('');
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [unitMembers, setUnitMembers] = useState<any[]>([]);
  const [unitStatus, setUnitStatus] = useState<string>('available');
  const [shiftStatus, setShiftStatus] = useState<'on_duty' | 'off_duty' | 'break'>('off_duty');
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [incidentHistory, setIncidentHistory] = useState<IncidentAssignment[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [signalStrength, setSignalStrength] = useState(4);
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [communicationLog, setCommunicationLog] = useState<any[]>([]);
  const [recentMessages, setRecentMessages] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickMessage, setQuickMessage] = useState('');
  const [autoGPSAttempted, setAutoGPSAttempted] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  // ?incident=<id> (from My work): open that incident once it is in the unit's list
  const [searchParams] = useSearchParams();
  const linkedIncident = searchParams.get('incident');
  const openedLink = useRef<string | null>(null);
  useEffect(() => {
    if (!linkedIncident || openedLink.current === linkedIncident) return;
    const match = assignments.find((a) => a.id === linkedIncident);
    if (match) {
      openedLink.current = linkedIncident;
      setSelectedIncident(match);
    }
  }, [linkedIncident, assignments]);

  // Use the incidents passed from parent component
  useEffect(() => {
    setAssignments(unitIncidents);
    // Also filter for incident history (resolved/closed incidents)
    const historyIncidents = unitIncidents.filter(incident => 
      ['resolved', 'closed'].includes(incident.status)
    );
    setIncidentHistory(historyIncidents);
  }, [unitIncidents]);

  useEffect(() => {
    fetchUnitInfo();
    fetchRecentMessages();
    initializeGPS();
    checkBatteryStatus();
    setupRealtimeSubscription();
  }, [user]);

  useEffect(() => {
    if (unitInfo) {
      fetchAssignments();
    }
  }, [unitInfo]);

  // Auto-update location on page load (browser tab only)
  useEffect(() => {
    if (autoGPSAttempted) return;
    const isInIframe = window !== window.top;
    if (isInIframe) return;
    if (unitInfo) {
      setAutoGPSAttempted(true);
      updateLocationWithGPS();
    }
  }, [unitInfo, autoGPSAttempted]);

  useEffect(() => {
    // Set up real-time subscription for new assignments
    const channel = supabase
      .channel('unit-assignments')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emergency_incidents'
        },
        () => {
          if (unitInfo) {
            fetchAssignments();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [unitInfo]);

  const fetchUnitInfo = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('emergency_unit_members')
        .select(`
          unit_id,
          role,
          is_lead,
          emergency_units(
            id,
            unit_code,
            unit_name,
            unit_type,
            status,
            current_location,
            location_latitude,
            location_longitude,
            radio_frequency,
            vehicle_id
          )
        `)
        .eq('officer_id', user.id)
        .single();

      if (error) throw error;
      if (data?.emergency_units) {
        const unit = data.emergency_units as UnitInfo;
        setUnitInfo(unit);
        setUnitStatus(unit.status);
      }
    } catch (error) {
      console.error('Error fetching unit info:', error);
    }
  };

  const fetchUnitMembers = async () => {
    if (!user) return;

    try {
      const { data: unitMembership } = await supabase
        .from('emergency_unit_members')
        .select('unit_id')
        .eq('officer_id', user.id)
        .single();

      if (unitMembership) {
        const { data: members, error } = await supabase
          .from('emergency_unit_members')
          .select(`
            officer_id,
            role,
            is_lead,
            profiles!emergency_unit_members_officer_id_fkey(full_name, email)
          `)
          .eq('unit_id', unitMembership.unit_id);

        if (error) throw error;
        setUnitMembers(members || []);
      }
    } catch (error) {
      console.error('Error fetching unit members:', error);
    }
  };

  const initializeGPS = () => {
    if ('geolocation' in navigator) {
      setGpsEnabled(true);
      // Auto-update location every 5 minutes when on duty
      if (shiftStatus === 'on_duty') {
        const interval = setInterval(() => {
          navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            // Auto-update unit location
            updateUnitLocationCoordinates(latitude, longitude);
          });
        }, 300000); // 5 minutes

        return () => clearInterval(interval);
      }
    }
  };

  const checkBatteryStatus = () => {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setBatteryLevel(Math.round(battery.level * 100));
        
        battery.addEventListener('levelchange', () => {
          setBatteryLevel(Math.round(battery.level * 100));
        });
      });
    }
  };

  const updateUnitStatus = async (newStatus: string) => {
    if (!unitInfo) return;

    try {
      const { error } = await supabase
        .from('emergency_units')
        .update({ status: newStatus })
        .eq('id', unitInfo.id);

      if (error) throw error;
      setUnitStatus(newStatus);
      toast({ title: t('unitStatusUpdated'), description: `${t('status')} changed to ${newStatus}` });
    } catch (error) {
      console.error('Error updating unit status:', error);
      toast({ title: i18n.t('common:notices.errorTitle'), description: i18n.t('common:notices.unitStatusFailed'), variant: 'destructive' });
    }
  };

  const toggleShift = async () => {
    const newStatus = shiftStatus === 'off_duty' ? 'on_duty' : 'off_duty';
    
    try {
      // Log shift change
      if (user) await supabase
        .from('emergency_incident_logs')
        .insert({
          incident_id: '00000000-0000-0000-0000-000000000000', // System log
          user_id: user.id,
          action: newStatus === 'on_duty' ? 'shift_start' : 'shift_end',
          details: { 
            unit_code: unitInfo?.unit_code,
            timestamp: new Date().toISOString()
          }
        });

      setShiftStatus(newStatus);
      
      if (newStatus === 'on_duty') {
        await updateUnitStatus('available');
        initializeGPS();
      } else {
        await updateUnitStatus('off_duty');
      }

      toast({ 
        title: i18n.t('common:notices.shiftSavedTitle'), 
        description: newStatus === 'on_duty' ? i18n.t('common:notices.shiftOn') : i18n.t('common:notices.shiftOff') 
      });
    } catch (error) {
      console.error('Error updating shift:', error);
      toast({ title: i18n.t('common:notices.errorTitle'), description: i18n.t('common:notices.shiftFailed'), variant: 'destructive' });
    }
  };

  const triggerEmergency = async () => {
    setEmergencyMode(true);
    
    try {
      // Send emergency alert
      await supabase.functions.invoke('notify-emergency-operators', {
        body: {
          type: 'officer_emergency',
          unit_code: unitInfo?.unit_code,
          officer_id: user?.id,
          location: unitInfo?.current_location,
          coordinates: {
            latitude: unitInfo?.location_latitude,
            longitude: unitInfo?.location_longitude
          }
        }
      });

      toast({ 
        title: i18n.t('common:notices.alertSentTitle'), 
        description: i18n.t('common:notices.alertSent'), 
        variant: 'destructive' 
      });
    } catch (error) {
      console.error('Error sending emergency alert:', error);
      toast({ title: i18n.t('common:notices.errorTitle'), description: i18n.t('common:notices.alertFailed'), variant: 'destructive' });
    }

    // Auto-disable after 30 seconds unless manually disabled
    setTimeout(() => {
      if (emergencyMode) setEmergencyMode(false);
    }, 30000);
  };

  const updateUnitLocationCoordinates = async (latitude: number, longitude: number) => {
    if (!unitInfo) return;

    try {
      const { error } = await supabase
        .from('emergency_units')
        .update({ 
          location_latitude: latitude,
          location_longitude: longitude,
          location_updated_at: new Date().toISOString()
        })
        .eq('id', unitInfo.id);

      if (error) throw error;
      
      setUnitInfo(prev => prev ? {
        ...prev,
        location_latitude: latitude,
        location_longitude: longitude
      } : null);
    } catch (error) {
      console.error('Error updating coordinates:', error);
    }
  };

  const sendQuickMessage = async () => {
    if (!quickMessage.trim() || !unitInfo) return;

    try {
      const { data, error } = await supabase.functions.invoke('unit-communications', {
        body: {
          action: 'send_message',
          message_content: quickMessage,
          message_type: 'text',
          is_radio_code: false,
          priority_level: 3,
          unit_id: unitInfo.id
        }
      });

      if (error) throw error;

      // Add to local communication log for immediate feedback
      const newMessage = {
        id: data.communication?.id || Date.now().toString(),
        timestamp: new Date().toISOString(),
        from_unit_id: unitInfo.id,
        from_user_id: user?.id,
        message_content: quickMessage,
        message_type: 'text',
        is_radio_code: false,
        acknowledged: false,
        type: 'outgoing'
      };

      setCommunicationLog(prev => [newMessage, ...prev]);
      setQuickMessage('');

      toast({ title: i18n.t('common:notices.messageSentTitle'), description: i18n.t('common:notices.messageSent') });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({ title: i18n.t('common:notices.errorTitle'), description: i18n.t('common:notices.messageFailed'), variant: 'destructive' });
    }
  };

  const sendRadioCode = async (code: string, message: string) => {
    if (!unitInfo) return;

    try {
      const { data, error } = await supabase.functions.invoke('unit-communications', {
        body: {
          action: 'send_message',
          message_content: message,
          message_type: 'radio_code',
          is_radio_code: true,
          radio_code: code,
          priority_level: 2,
          unit_id: unitInfo.id
        }
      });

      if (error) throw error;

      // Add to local communication log
      const newMessage = {
        id: data.communication?.id || Date.now().toString(),
        timestamp: new Date().toISOString(),
        from_unit_id: unitInfo.id,
        from_user_id: user?.id,
        message_content: message,
        radio_code: code,
        message_type: 'radio_code',
        is_radio_code: true,
        acknowledged: false,
        type: 'outgoing'
      };

      setCommunicationLog(prev => [newMessage, ...prev]);
      toast({ title: `${code} sent`, description: message });
    } catch (error) {
      console.error('Error sending radio code:', error);
      toast({ title: i18n.t('common:notices.errorTitle'), description: i18n.t('common:notices.radioCodeFailed'), variant: 'destructive' });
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
      setCommunicationLog(data.messages || []);
      
      // Count unread messages (not acknowledged)
      const unread = (data.messages || []).filter((msg: any) => !msg.acknowledged).length;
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
      setCommunicationLog(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, acknowledged: true, acknowledged_at: new Date().toISOString() }
            : msg
        )
      );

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
        title: t('messageAcknowledged'),
        description: t('messageMarkedAsAcknowledged')
      });
    } catch (error) {
      console.error('Error acknowledging message:', error);
      toast({
        title: t('common:error'),
        description: t('failedToAcknowledgeMessage'),
        variant: "destructive"
      });
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user?.id) return;

    const channel = supabase
      .channel('unit-communications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'unit_communications'
        },
        (payload) => {
          const newMessage = {
            ...payload.new,
            type: payload.new.from_user_id === user.id ? 'outgoing' : 'incoming'
          };
          
          setCommunicationLog(prev => [newMessage, ...prev]);
          setRecentMessages(prev => [newMessage, ...prev]);
          
          // Increment unread count for incoming messages
          if (payload.new.from_user_id !== user.id) {
            setUnreadCount(prev => prev + 1);
            toast({ 
              title: i18n.t('common:notices.newMessageTitle'), 
              description: i18n.t('common:notices.messageFrom', { unit: payload.new.emergency_units?.unit_code || i18n.t('common:notices.dispatchName'), text: payload.new.message_content.substring(0, 50) }),
              duration: 5000
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'unit_communications'
        },
        (payload) => {
          // Update local messages when acknowledgment status changes
          setCommunicationLog(prev => 
            prev.map(msg => 
              msg.id === payload.new.id 
                ? { ...msg, acknowledged: payload.new.acknowledged, acknowledged_at: payload.new.acknowledged_at }
                : msg
            )
          );
          
          if (payload.new.acknowledged && payload.new.from_user_id === user.id) {
            toast({ 
              title: t('fieldDashboard.messageAcknowledged'), 
              description: t('fieldDashboard.messageReceivedByDispatch') 
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };


  const handleEvidenceUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setEvidenceFiles(prev => [...prev, ...files]);
    toast({ title: i18n.t('common:notices.evidenceAddedTitle'), description: i18n.t('common:notices.evidenceAdded', { count: files.length }) });
  };

  const getCurrentLocation = () => {
    if (!gpsEnabled || !('geolocation' in navigator)) {
      toast({ title: i18n.t('common:notices.gpsUnavailableTitle'), description: i18n.t('common:notices.gpsUnavailable'), variant: 'destructive' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await updateUnitLocationCoordinates(latitude, longitude);
        toast({ title: i18n.t('common:notices.locationSavedTitle'), description: i18n.t('common:notices.gpsSaved') });
      },
      (error) => {
        console.error('GPS error:', error);
        toast({ title: i18n.t('common:notices.gpsErrorTitle'), description: i18n.t('common:notices.gpsFailed'), variant: 'destructive' });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const fetchAssignments = async () => {
    if (!unitInfo) {
      return;
    }

    try {
      const { data, error } = await supabase
        .from('emergency_incidents')
        .select(`
          id,
          incident_number,
          emergency_type,
          priority_level,
          status,
          reported_at,
          location_address,
          location_latitude,
          location_longitude,
          incident_message,
          dispatched_at,
          responded_at,
          resolved_at,
          assigned_operator_id,
          assigned_units,
          dispatcher_notes,
          language_code,
          street,
          city,
          region,
          country,
          incident_uac,
          incident_unit
        `)
        .contains('assigned_units', [unitInfo.unit_code])
        .order('priority_level', { ascending: false })
        .order('dispatched_at', { ascending: true });

      if (error) throw error;
      
      // Assigned incidents already filtered by this unit's code; no additional hardcoded filtering
      const validAssignments = (data || []);
      console.log('UnitFieldDashboard: Found assignments for unit', unitInfo.unit_code, validAssignments);
      setAssignments(validAssignments);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    }
  };

  const executeFieldAction = async () => {
    if (!actionDialog || !user || !unitInfo) return;

    const { action, incident } = actionDialog;

    try {
      const actionData: any = {
        user_id: user.id,
        unit_code: unitInfo.unit_code,
        unit_name: unitInfo.unit_name,
        notes: actionNotes.trim() || null,
        timestamp: new Date().toISOString()
      };

      // Update incident status if applicable
      if (action.newStatus) {
        const updateData: any = {
          status: action.newStatus,
          updated_at: new Date().toISOString()
        };

        if (action.newStatus === 'responding' && !incident.responded_at) {
          updateData.responded_at = new Date().toISOString();
        }
        if (action.newStatus === 'resolved') {
          updateData.resolved_at = new Date().toISOString();
        }

        const { error: updateError } = await supabase
          .from('emergency_incidents')
          .update(updateData)
          .eq('id', incident.id);

        if (updateError) throw updateError;
      }

      // Update unit status if needed
      if (action.newStatus && ['responding', 'on_scene'].includes(action.newStatus)) {
        await supabase
          .from('emergency_units')
          .update({ 
            status: action.newStatus === 'responding' ? 'dispatched' : 'busy',
            updated_at: new Date().toISOString()
          })
          .eq('id', unitInfo.id);
      }

      // Log the action
      await supabase
        .from('emergency_incident_logs')
        .insert({
          incident_id: incident.id,
          user_id: user.id,
          action: action.action,
          details: actionData
        });

      // Handle special actions
      if (action.action === 'request_backup') {
        // Process backup request through edge function
        const { data: backupResult, error: backupError } = await supabase.functions.invoke('process-backup-request', {
          body: {
            incident_id: incident.id,
            requesting_unit_code: unitInfo.unit_code,
            requesting_unit_name: unitInfo.unit_name,
            reason: actionNotes || 'No reason provided',
            priority_level: incident.priority_level,
            location: formatLocation(incident),
            incident_number: incident.incident_number
          }
        });

        if (backupError) {
          console.error('Backup request failed:', backupError);
          throw new Error('Failed to send backup request');
        }

        toast({
          title: t('backupRequestedSuccessfully'),
          description: `${t('backupRequestSentToSupervisors')} ${backupResult?.notifications_sent || 0} ${t('notificationsSent')}`
        });
        
        // Skip the general success toast for backup requests since we show specific message above
        setActionDialog(null);
        setActionNotes('');
        return;
      }

      await fetchAssignments();
      await fetchUnitInfo();
      
      setActionDialog(null);
      setActionNotes('');

      toast({
        title: t('actionCompleted'),
        description: `${action.label} ${t('executedSuccessfullyFor')} ${incident.incident_number}`
      });
    } catch (error) {
      console.error('Error executing field action:', error);
      toast({
        title: t('common:error'),
        description: t('failedToExecuteAction'),
        variant: "destructive"
      });
    }
  };;

  const updateUnitLocation = async () => {
    if (!unitInfo || !currentLocation.trim()) return;

    setIsUpdatingLocation(true);
    try {
      // Get GPS coordinates if available
      let coordinates: { lat: number; lng: number } | null = null;
      if ('geolocation' in navigator) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 10000
            });
          });
          coordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
        } catch (gpsError) {
          // GPS not available, using manual location only
        }
      }

      const updateData: any = {
        current_location: currentLocation.trim(),
        updated_at: new Date().toISOString()
      };

      if (coordinates) {
        updateData.location_latitude = coordinates.lat;
        updateData.location_longitude = coordinates.lng;
      }

      const { error } = await supabase
        .from('emergency_units')
        .update(updateData)
        .eq('id', unitInfo.id);

      if (error) throw error;

      await fetchUnitInfo();
      setCurrentLocation('');

      toast({
        title: i18n.t('common:notices.locationSavedTitle'),
        description: i18n.t('common:notices.unitLocationSaved')
      });
    } catch (error) {
      console.error('Error updating location:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.locationFailed'),
        variant: "destructive"
      });
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  const updateLocationWithGPS = async () => {
    if (!unitInfo) return;

    setIsUpdatingLocation(true);
    try {
      const isInIframe = window !== window.top;
      if (isInIframe) {
        throw new Error('GPS location is not available in the editor preview. Please open the app in a new browser tab to use GPS functionality.');
      }

      // Require HTTPS for browser geolocation (except localhost)
      if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
        throw new Error('Location only works over HTTPS. Please open the secure (https) version of this site.');
      }

      // Browser permission pre-check (for clearer messaging)
      if ('permissions' in navigator && typeof (navigator as any).permissions.query === 'function') {
        try {
          const perm = await (navigator as any).permissions.query({ name: 'geolocation' as PermissionName });
          if (perm.state === 'denied') {
            throw new Error('Browser location permission denied. Click the lock icon in the address bar and allow Location, then try again.');
          }
        } catch {}
      }

      // Helper to get position via browser with robust fallbacks
      const browserGetPosition = async (): Promise<GeolocationPosition> => {
        if (!('geolocation' in navigator)) throw new Error('Geolocation API not available in this browser.');

        // First attempt: getCurrentPosition (fast path)
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 20000,
              maximumAge: 0,
            });
          });
          return pos;
        } catch (err: any) {
          // Second attempt: watchPosition to wait for first fix (better on cold start)
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            const timer = setTimeout(() => {
              try { navigator.geolocation.clearWatch(watchId); } catch {}
              reject(new Error('Timed out waiting for GPS fix. Move to open sky and try again.'));
            }, 25000);
            const watchId = navigator.geolocation.watchPosition(
              (p) => {
                clearTimeout(timer);
                try { navigator.geolocation.clearWatch(watchId); } catch {}
                resolve(p);
              },
              (watchErr) => {
                clearTimeout(timer);
                try { navigator.geolocation.clearWatch(watchId); } catch {}
                reject(watchErr);
              },
              { enableHighAccuracy: true, maximumAge: 0 }
            );
          });
          return pos;
        }
      };

      let latitude: number | null = null;
      let longitude: number | null = null;

      // Try Capacitor first (mobile/web plugin), then browser
      try {
        const perm = await Geolocation.requestPermissions();
        if ((perm as any)?.location === 'granted') {
          const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000 });
          latitude = pos.coords.latitude;
          longitude = pos.coords.longitude;
        }
      } catch {}

      if (latitude === null || longitude === null) {
        const position = await browserGetPosition();
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      }

      // Check for nearby UACs within 20 meters using a small bounding box then precise distance filter
      const deltaLat = 20 / 111320; // ~degrees for 20m latitude
      const deltaLon = 20 / (111320 * Math.cos(latitude * Math.PI / 180) || 1);

      const { data: nearbyAddresses } = await supabase
        .from('addresses')
        .select('uac, latitude, longitude, street, neighbourhood, landmark, building')
        .gte('latitude', latitude - deltaLat)
        .lte('latitude', latitude + deltaLat)
        .gte('longitude', longitude - deltaLon)
        .lte('longitude', longitude + deltaLon);

      let nearestUAC: any = null;
      let minDistance = Infinity;

      if (nearbyAddresses && Array.isArray(nearbyAddresses)) {
        for (const address of nearbyAddresses) {
          const aLat = Number(address.latitude);
          const aLon = Number(address.longitude);
          if (!isNaN(aLat) && !isNaN(aLon)) {
            const distance = calculateDistance(latitude, longitude, aLat, aLon);
            if (distance <= 20 && distance < minDistance) {
              minDistance = distance;
              nearestUAC = address;
            }
          }
        }
      }

      let locationDescription = `GPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      if (nearestUAC) {
        locationDescription = `${formatPlace(nearestUAC) || 'Near'} ${nearestUAC.building || ''} (${nearestUAC.uac})`.trim();
      }


      // Set current UAC state for display
      setCurrentUAC(nearestUAC?.uac ?? '');

      const { error } = await supabase
        .from('emergency_units')
        .update({
          current_location: locationDescription,
          location_latitude: latitude,
          location_longitude: longitude,
          location_updated_at: new Date().toISOString(),
        })
        .eq('id', unitInfo.id);

      if (error) throw error;

      await fetchUnitInfo();

      toast({
        title: i18n.t('common:notices.locationSavedTitle'),
        description: nearestUAC
          ? `Located near ${nearestUAC.uac} (${minDistance.toFixed(0)}m away)`
          : 'GPS coordinates updated successfully'
      });

    } catch (error: any) {
      console.error('GPS error:', error);
      let msg = 'Failed to get current location.';
      if (error?.code === 1 || /denied/i.test(error?.message || '')) {
        msg = 'Location permission denied. Click the lock icon and allow Location, then retry.';
      } else if (error?.code === 2) {
        msg = 'Position unavailable. Move to an open area or check if location services are on.';
        setShowLocationPicker(true);
      } else if (error?.code === 3 || /Timed out/i.test(error?.message || '')) {
        msg = 'Location timed out. Move to open sky and try again.';
        setShowLocationPicker(true);
      } else if (typeof error?.message === 'string') {
        msg = error.message;
      }
      toast({ title: i18n.t('common:notices.gpsErrorTitle'), description: msg, variant: 'destructive' });
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  return {
    user,
    toast,
    unitInfo,
    setUnitInfo,
    assignments,
    setAssignments,
    selectedIncident,
    setSelectedIncident,
    t,
    actionDialog,
    setActionDialog,
    actionNotes,
    setActionNotes,
    currentLocation,
    setCurrentLocation,
    currentUAC,
    setCurrentUAC,
    isUpdatingLocation,
    setIsUpdatingLocation,
    unitMembers,
    setUnitMembers,
    unitStatus,
    setUnitStatus,
    shiftStatus,
    setShiftStatus,
    emergencyMode,
    setEmergencyMode,
    incidentHistory,
    setIncidentHistory,
    showHistory,
    setShowHistory,
    gpsEnabled,
    setGpsEnabled,
    batteryLevel,
    setBatteryLevel,
    signalStrength,
    setSignalStrength,
    evidenceFiles,
    setEvidenceFiles,
    communicationLog,
    setCommunicationLog,
    recentMessages,
    setRecentMessages,
    unreadCount,
    setUnreadCount,
    quickMessage,
    setQuickMessage,
    autoGPSAttempted,
    setAutoGPSAttempted,
    showLocationPicker,
    setShowLocationPicker,
    fetchUnitInfo,
    fetchUnitMembers,
    initializeGPS,
    checkBatteryStatus,
    updateUnitStatus,
    toggleShift,
    triggerEmergency,
    updateUnitLocationCoordinates,
    sendQuickMessage,
    sendRadioCode,
    fetchRecentMessages,
    acknowledgeMessage,
    setupRealtimeSubscription,
    handleEvidenceUpload,
    getCurrentLocation,
    fetchAssignments,
    executeFieldAction,
    updateUnitLocation,
    updateLocationWithGPS,
    unitIncidents,
    isFieldOperatorMode,
  };
};

export type UnitFieldDashboardContext = ReturnType<typeof useUnitFieldDashboard>;
