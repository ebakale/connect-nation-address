// State, data loading and actions for PoliceDashboard.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { toast } from 'sonner';
import { EmergencyIncident, DashboardStats } from './types';

import { heartbeat } from '@/lib/duty';
import { POLICE_ROLES, areaOfRoles, citiesInArea, cityOfRoles, scopesFromRows, type RoleScope } from '@/lib/roleArea';
// Tabs that were merged into the Supervision tab
const LEGACY_SUPERVISOR_TABS = ['coordination', 'leadership', 'management', 'admin'];

export const usePoliceDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { role, roles, loading, hasPoliceAccess, isUnitLead, unitLeadReady, isNationalPoliceSupervisor, isNationalSupervisor, isServiceSupervisor, isCentreManager } = useUserRole();
  // Every role counts, so a user with several (e.g. admin + police_supervisor)
  // gets the views of each; the checks below already let the broadest role win.
  const isAdmin = roles.includes('admin');
  const isPoliceSupervisor = roles.includes('police_supervisor');
  const isPoliceDispatcher = roles.includes('police_dispatcher');
  const isPoliceOperator = roles.includes('police_operator');
  const { t } = useTranslation('emergency');
  
  // Dashboard state
  // The open tab is in the page address (?tab=...), so the staff menu can link to it.
  // Without one, each role starts where it works most.
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultTab =
    isPoliceOperator && !isPoliceSupervisor ? 'field'
    : isCentreManager ? 'centre'
    : isPoliceDispatcher ? 'dispatch'
    : isPoliceSupervisor ? 'supervision'
    : isAdmin ? 'dispatch'
    : '';
  // The four supervisor pages became one; old links still land on it
  const requestedTab = searchParams.get('tab');
  const activeTab = (requestedTab && LEGACY_SUPERVISOR_TABS.includes(requestedTab) ? 'supervision' : requestedTab) || defaultTab;
  const setActiveTab = useCallback((tab: string) => setSearchParams({ tab }), [setSearchParams]);
  const [showMap, setShowMap] = useState(false);
  const [showUnitsOverview, setShowUnitsOverview] = useState(false);
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [resolvedIncidents, setResolvedIncidents] = useState<EmergencyIncident[]>([]);
  const [areaIncidents, setAreaIncidents] = useState<EmergencyIncident[]>([]);
  const [unitIncidents, setUnitIncidents] = useState<EmergencyIncident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    activeIncidents: 0,
    availableUnits: null,
    avgResponseTime: null,
    operatorsOnline: null,
    totalIncidents: 0,
    resolvedIncidents: 0
  });
  const [operatorSession, setOperatorSession] = useState<any>(null);
  const [userUnit, setUserUnit] = useState<any>(null);
  const [userUnits, setUserUnits] = useState<any[]>([]);
  const [userCity, setUserCity] = useState<string | null>(null);
  // A supervisor's own city or region; undefined until it has loaded, null without one
  const [supervisedArea, setSupervisedArea] = useState<RoleScope | null | undefined>(undefined);
  // The same for a dispatcher, who may cover a region or the whole country instead of a city
  const [dispatchArea, setDispatchArea] = useState<RoleScope | null | undefined>(undefined);
  const dispatchCities = isPoliceDispatcher && !isAdmin ? citiesInArea(dispatchArea) : null;
  // The towns a supervisor answers for; null: no limit, or not a supervisor
  const supervisedCities = isPoliceSupervisor && !isAdmin && !isNationalSupervisor ? citiesInArea(supervisedArea) : null;
  // A centre manager without an area leads the whole centre, as the database has it (manages_centre_place)
  const seesWholeCountry = isNationalSupervisor || (isCentreManager && supervisedArea === null);
  const [isDispatchSupervisor, setIsDispatchSupervisor] = useState<boolean>(false);
  // A unit's lead starts on their own page
  const [showUnitLeadDashboard, setShowUnitLeadDashboard] = useState(true);
  const [userProfile, setUserProfile] = useState<{ full_name: string | null } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Keyboard shortcuts
  useKeyboardShortcuts([
    { key: '/', ctrl: true, handler: () => setShortcutsOpen(true), description: 'Show shortcuts', category: 'General' },
  ]);

  // Fetch user profile for full name
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id) return;
      
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (data) {
        setUserProfile(data);
      }
    };
    
    fetchProfile();
  }, [user?.id]);

  // Initialize operator session
  useEffect(() => {
    const initializeSession = async () => {
      if (!user || !hasPoliceAccess) return;

      try {
        // The open shift, or a new one; the staff layout keeps it alive (src/lib/duty.ts)
        setOperatorSession(await heartbeat());
      } catch (error) {
        console.error('Error initializing operator session:', error);
        toast.error(t('failedToInitializeOperatorSession'));
      }
    };

    initializeSession();
  }, [user, hasPoliceAccess]);

  // Fetch user's unit and city assignment
  const fetchUserUnit = async () => {
    if (!user || !hasPoliceAccess) return;

    try {
      // Get unit memberships for this user (may belong to multiple units)
      const { data: unitMemberships, error } = await supabase
        .from('emergency_unit_members')
        .select(`
          unit_id,
          is_lead,
          role,
          emergency_units (
            id,
            unit_name,
            unit_code,
            unit_type,
            coverage_region,
            coverage_city,
            current_location,
            status,
            service,
            radio_frequency
          )
        `)
        .eq('officer_id', user.id);

      if (error) throw error;

      const units = (unitMemberships || [])
        .map((m: any) => m.emergency_units)
        .filter(Boolean);

      const leadMembership = (unitMemberships || []).find((m: any) => m?.is_lead) ?? (unitMemberships || []).find((m: any) => m?.role === 'sergeant');
      const primaryUnit = leadMembership?.emergency_units || units[0] || null;

      // If we have a primary unit, fetch its members
      if (primaryUnit) {
        const { data: unitMembers, error: membersError } = await supabase
          .from('emergency_unit_members')
          .select(`
            id,
            officer_id,
            role,
            is_lead,
            profiles!emergency_unit_members_officer_id_fkey(full_name, email, phone)
          `)
          .eq('unit_id', primaryUnit.id);

        if (!membersError && unitMembers) {
          primaryUnit.emergency_unit_members = unitMembers;
        } else {
          console.error('Error fetching unit members:', membersError);
          primaryUnit.emergency_unit_members = [];
        }
      }

      setUserUnits(units);
      setUserUnit(primaryUnit);

      // Determine if user is a supervisor of a Dispatch unit
      const dispatchSupervisor = (unitMemberships || []).some((m: any) =>
        (m?.is_lead || m?.role === 'sergeant') && m?.emergency_units?.unit_type === 'dispatch'
      );
      setIsDispatchSupervisor(dispatchSupervisor);
      // Get user's city assignment from role metadata
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select(`
          role,
          user_role_metadata!fk_user_role_metadata_user_role(scope_type, scope_value)
        `)
        .eq('user_id', user.id);

      if (roleError) throw roleError;

      // The city of the person's police roles, not of their other roles (src/lib/roleArea.ts)
      const scopes = scopesFromRows(roleData);
      setUserCity(cityOfRoles(scopes, POLICE_ROLES));
      setSupervisedArea(areaOfRoles(scopes, ['police_supervisor']));
      setDispatchArea(areaOfRoles(scopes, ['police_dispatcher']));
    } catch (error) {
      console.error('Error fetching user unit and city:', error);
    }
  };

  // Fetch unit-specific incidents (for "My Unit" tab)
  const fetchUnitIncidents = async () => {
    if (!hasPoliceAccess || !userUnits.length) return;

    try {
      const userUnitCodes = userUnits.map(u => u.unit_code);
      
      let query = supabase
        .from('emergency_incidents')
        .select('*');

      // Supervisors see all incidents assigned to their units regardless of status
      if (!isPoliceSupervisor) {
        query = query.in('status', ['reported', 'dispatched', 'responding', 'on_scene']);
      }

      query = query.order('priority_level', { ascending: false })
        .order('reported_at', { ascending: false });

      const { data: incidentsData, error } = await query;
      if (error) throw error;

      const enrichedIncidents = incidentsData?.map(incident => ({
        ...incident,
        reporter_name: t('unknown'),
        reporter_email: ''
      })) || [];

      // Filter for incidents assigned to user's units
      const unitSpecificIncidents = enrichedIncidents.filter(incident => {
        if (!incident.assigned_units || incident.assigned_units.length === 0) {
          return false; // Unit tab only shows assigned incidents
        }
        
        return incident.assigned_units.some((unit: string) => userUnitCodes.includes(unit));
      });

      setUnitIncidents(unitSpecificIncidents);
    } catch (error) {
      console.error('Error fetching unit incidents:', error);
    }
  };

  // Fetch active incidents - filtered by user's city
  const fetchIncidents = async () => {
    if (!hasPoliceAccess) return;

    try {
      let query = supabase
        .from('emergency_incidents')
        .select('*');

      // Active incidents only
      query = query.in('status', ['reported', 'dispatched', 'responding', 'on_scene'])
        .order('priority_level', { ascending: false })
        .order('reported_at', { ascending: false });

      // Filter by user's assigned city, keeping incidents assigned to them
      // (a phone call they took may be in another town or have none)
      if (userCity) {
        console.log('🏙️ Dispatcher assigned city:', userCity);
        query = user?.id
          ? query.or(`city.eq."${userCity.replace(/"/g, '')}",assigned_operator_id.eq.${user.id}`)
          : query.eq('city', userCity);
      } else if (dispatchCities && user?.id) {
        // A dispatcher of a region: its towns, reports without a town, and their own cases
        query = query.or(`city.in.(${dispatchCities.map((c) => `"${c}"`).join(',')}),city.is.null,assigned_operator_id.eq.${user.id}`);
      } else if (supervisedCities && !isPoliceDispatcher) {
        // A supervisor of a region
        query = query.in('city', supervisedCities);
      }

      const { data: incidentsData, error } = await query;

      if (error) throw error;

      const enrichedIncidents = incidentsData?.map(incident => ({
        ...incident,
        reporter_name: t('unknown'),
        reporter_email: ''
      })) || [];

      // Filter incidents for UI panels
      const validIncidents = enrichedIncidents.filter(incident => {
        // Supervisors/Admin: see all active incidents in their city
        if (isPoliceSupervisor || isAdmin) {
          return true;
        }
        
        // Dispatchers: incidents assigned to them, any unassigned, and colleagues in danger
        if (isPoliceDispatcher) {
          return incident.is_officer_down || incident.assigned_operator_id === user?.id || !incident.assigned_operator_id;
        }
        
        // Operators: only incidents assigned to their units
        if (isPoliceOperator) {
          const userUnitCodes = userUnits.map(u => u.unit_code);
          return (incident.assigned_units || []).some((unit: string) => userUnitCodes.includes(unit));
        }
        
        return false;
      });

      setIncidents(validIncidents);
      console.log('📊 Active incidents loaded:', {
        total: enrichedIncidents.length,
        afterFiltering: validIncidents.length,
        userCity,
        userRole: { isPoliceDispatcher, isPoliceSupervisor, isPoliceOperator, isAdmin }
      });
    } catch (error) {
      console.error('Error fetching active incidents:', error);
    }
  };

  // Fetch resolved incidents - filtered by user's city
  const fetchResolvedIncidents = async () => {
    if (!hasPoliceAccess) return;

    try {
      let query = supabase
        .from('emergency_incidents')
        .select('*');

      // Resolved/closed incidents only
      query = query.in('status', ['resolved', 'closed'])
        .order('resolved_at', { ascending: false })
        .limit(50); // Limit to last 50 resolved incidents

      // Filter by user's assigned city
      if (userCity) {
        query = query.eq('city', userCity);
      } else if (supervisedCities && !isPoliceDispatcher) {
        query = query.in('city', supervisedCities);
      }

      const { data: incidentsData, error } = await query;

      if (error) throw error;

      const enrichedIncidents = incidentsData?.map(incident => ({
        ...incident,
        reporter_name: t('unknown'),
        reporter_email: ''
      })) || [];

      // Filter incidents for UI panels
      const validResolvedIncidents = enrichedIncidents.filter(incident => {
        // Supervisors/Admin: see all resolved incidents in their city
        if (isPoliceSupervisor || isAdmin) {
          return true;
        }
        
        // Dispatchers: only see incidents assigned to them
        if (isPoliceDispatcher) {
          return incident.assigned_operator_id === user?.id;
        }
        
        // Operators: only incidents assigned to their units
        if (isPoliceOperator) {
          const userUnitCodes = userUnits.map(u => u.unit_code);
          return (incident.assigned_units || []).some((unit: string) => userUnitCodes.includes(unit));
        }
        
        return false;
      });

      setResolvedIncidents(validResolvedIncidents);
      console.log('📊 Resolved incidents loaded:', {
        total: enrichedIncidents.length,
        afterFiltering: validResolvedIncidents.length,
        userCity,
        userRole: { isPoliceDispatcher, isPoliceSupervisor, isPoliceOperator, isAdmin }
      });

      // Calculate stats using both active and resolved incidents
      const allIncidents = [...incidents, ...validResolvedIncidents];
      const stats = calculateDashboardStats(allIncidents);
      // Unit and operator counts come from fetchLiveCounts
      setDashboardStats((prev) => ({ ...stats, availableUnits: prev.availableUnits, operatorsOnline: prev.operatorsOnline }));
    } catch (error) {
      console.error('Error fetching resolved incidents:', error);
    }
  };

  // Fetch area-specific incidents based on supervisor's role city assignment (priority) or unit coverage
  const fetchAreaIncidents = async () => {
    if (!hasPoliceAccess) return;

    // Supervisors: the towns of their city or region first; others: their unit's
    const ownCities = [isPoliceSupervisor ? userCity || userUnit?.coverage_city : userUnit?.coverage_city || userCity].filter(Boolean) as string[];
    const cities = supervisedCities ?? ownCities;
    // Country-wide supervisors see the whole country
    const nationwide = seesWholeCountry;
    
    if (!cities.length && !nationwide) return;

    try {
      let query = supabase
        .from('emergency_incidents')
        .select('*');

      // Area incidents always show only active incidents for all roles
      query = query.in('status', ['reported', 'dispatched', 'responding', 'on_scene'])
        .order('priority_level', { ascending: false })
        .order('reported_at', { ascending: false });
      if (!nationwide) {
        // A call without a town is the centre manager's concern wherever they are
        query = isCentreManager
          ? query.or(`city.in.(${cities.map((c) => `"${c.replace(/"/g, '')}"`).join(',')}),city.is.null`)
          : query.in('city', cities);
      }

      const { data: incidentsData, error } = await query;
      if (error) throw error;

      const enrichedIncidents = incidentsData?.map(incident => ({
        ...incident,
        reporter_name: t('unknown'),
        reporter_email: ''
      })) || [];

      // Filter area incidents - only assigned incidents for dispatchers
      const validAreaIncidents = enrichedIncidents.filter(incident => {
        if (isPoliceSupervisor || isAdmin) {
          return true;
        }
        
        // Dispatchers: see incidents assigned to them or any unassigned incidents
        if (isPoliceDispatcher) {
          return incident.assigned_operator_id === user?.id || !incident.assigned_operator_id;
        }
        
        // Operators: only incidents assigned to their units
        if (isPoliceOperator) {
          const userUnitCodes = userUnits.map(u => u.unit_code);
          return (incident.assigned_units || []).some((unit: string) => userUnitCodes.includes(unit));
        }
        
        return false;
      });

      setAreaIncidents(validAreaIncidents);
    } catch (error) {
      console.error('Error fetching area incidents:', error);
    }
  };
  const calculateDashboardStats = (incidents: EmergencyIncident[]): DashboardStats => {
    // Apply role-specific filtering for stats calculation
    let relevantIncidents = incidents;
    
    // Dispatchers: only count incidents assigned to them
    if (isPoliceDispatcher && !isPoliceSupervisor) {
      relevantIncidents = incidents.filter(incident => {
        return incident.assigned_operator_id === user?.id;
      });
    }
    
    // Field operators: only count incidents assigned to their units
    if (isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher) {
      const userUnitCodes = userUnits.map(u => u.unit_code);
      relevantIncidents = incidents.filter(incident => {
        return (incident.assigned_units || []).some((unit: string) => userUnitCodes.includes(unit));
      });
    }
    
    const activeIncidents = relevantIncidents.filter(i => !['resolved', 'closed'].includes(i.status)).length;
    const totalIncidents = relevantIncidents.length;
    const resolvedIncidents = relevantIncidents.filter(i => ['resolved', 'closed'].includes(i.status)).length;
    
    console.log('📈 Dashboard stats calculation:', {
      totalRetrieved: incidents.length,
      afterRoleFiltering: relevantIncidents.length,
      activeCount: activeIncidents,
      role: { isPoliceDispatcher, isPoliceSupervisor, isPoliceOperator }
    });
    
    // Minutes from the report to the first response, for incidents that have both
    const responseMinutes = relevantIncidents
      .filter((i) => i.reported_at && i.responded_at)
      .map((i) => (new Date(i.responded_at as string).getTime() - new Date(i.reported_at).getTime()) / 60000)
      .filter((m) => Number.isFinite(m) && m >= 0);
    const avgResponseTime = responseMinutes.length
      ? Math.round(responseMinutes.reduce((sum, m) => sum + m, 0) / responseMinutes.length)
      : null;

    return {
      activeIncidents,
      availableUnits: null,
      avgResponseTime,
      operatorsOnline: null,
      totalIncidents,
      resolvedIncidents
    };
  };

  // Units free to send (in the person's city, or the whole country for country-wide
  // staff and admins) and operators with an open session
  const fetchLiveCounts = useCallback(async () => {
    // Wait for the roles, so the first count already has the right area
    if (loading || !hasPoliceAccess) return;
    const nationwide = seesWholeCountry || isAdmin;
    let units = supabase.from('emergency_units').select('id', { count: 'exact', head: true }).eq('status', 'available');
    if (!nationwide && supervisedCities) units = units.in('coverage_city', supervisedCities);
    else if (!nationwide && userCity) units = units.ilike('coverage_city', userCity);
    const sessions = supabase.from('emergency_operator_sessions').select('id', { count: 'exact', head: true })
      // Without a sign of life for 5 minutes, nobody is there
      .eq('status', 'active').is('session_end', null).gte('updated_at', new Date(Date.now() - 5 * 60_000).toISOString());
    const [u, o] = await Promise.all([units, sessions]);
    setDashboardStats((prev) => ({
      ...prev,
      availableUnits: u.error ? null : u.count ?? 0,
      operatorsOnline: o.error ? null : o.count ?? 0,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- supervisedCities follows supervisedArea
  }, [loading, hasPoliceAccess, seesWholeCountry, isAdmin, userCity, supervisedArea]);

  useEffect(() => {
    fetchLiveCounts();
    const timer = setInterval(fetchLiveCounts, 60_000);
    return () => clearInterval(timer);
  }, [fetchLiveCounts]);

  useEffect(() => {
    fetchUserUnit();
  }, [hasPoliceAccess]);

  // Fetch incidents when user city or unit coverage changes
  useEffect(() => {
    if (userCity || userUnit?.coverage_city || (userUnits && userUnits.length > 0) || supervisedArea || seesWholeCountry || (isPoliceDispatcher && dispatchArea !== undefined)) {
      fetchIncidents();
      fetchResolvedIncidents();
      fetchAreaIncidents();
      fetchUnitIncidents();
    }
  }, [userCity, userUnit?.coverage_city, userUnits.length, hasPoliceAccess, isPoliceSupervisor, supervisedArea, seesWholeCountry, isPoliceDispatcher, dispatchArea]);

  // The subscription below lives as long as the page: it must call the current
  // functions, not those of the first render, which did not know the area yet
  const refresh = useRef(() => {});
  refresh.current = () => {
    fetchIncidents();
    fetchResolvedIncidents();
    fetchAreaIncidents();
  };

  // Real-time subscription
  useEffect(() => {
    if (!hasPoliceAccess) return;

    const channel = supabase
      .channel('incidents-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emergency_incidents'
        },
        () => refresh.current()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [hasPoliceAccess]);

  const createPoliceUsers = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('seed-police-users');
      
      if (error) throw error;
      
      if (data?.success) {
        toast.success(t('successfullyCreatedPoliceUsers', { count: data.users?.length || 0 }));
      } else {
        throw new Error(data?.error || 'Failed to create users');
      }
    } catch (error) {
      console.error('Error creating police users:', error);
      toast.error(t('failedToCreatePoliceUsers'));
    }
  };

  return {
    navigate,
    user,
    signOut,
    role,
    isPoliceOperator,
    isPoliceDispatcher,
    isPoliceSupervisor,
    isNationalPoliceSupervisor,
    isNationalSupervisor,
    isServiceSupervisor,
    isCentreManager,
    isAdmin,
    loading,
    hasPoliceAccess,
    isUnitLead,
    unitLeadReady,
    t,
    activeTab,
    setActiveTab,
    showMap,
    setShowMap,
    showUnitsOverview,
    setShowUnitsOverview,
    incidents,
    setIncidents,
    resolvedIncidents,
    setResolvedIncidents,
    areaIncidents,
    setAreaIncidents,
    unitIncidents,
    setUnitIncidents,
    selectedIncident,
    setSelectedIncident,
    dashboardStats,
    setDashboardStats,
    operatorSession,
    setOperatorSession,
    userUnit,
    setUserUnit,
    userUnits,
    setUserUnits,
    userCity,
    setUserCity,
    supervisedArea,
    seesWholeCountry,
    isDispatchSupervisor,
    setIsDispatchSupervisor,
    showUnitLeadDashboard: showUnitLeadDashboard && isUnitLead,
    setShowUnitLeadDashboard,
    userProfile,
    setUserProfile,
    shortcutsOpen,
    setShortcutsOpen,
    fetchUserUnit,
    fetchUnitIncidents,
    fetchIncidents,
    fetchResolvedIncidents,
    fetchAreaIncidents,
    calculateDashboardStats,
    createPoliceUsers,
  };
};

export type PoliceDashboardContext = ReturnType<typeof usePoliceDashboard>;
