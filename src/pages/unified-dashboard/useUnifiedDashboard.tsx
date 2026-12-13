// State, data loading and actions for UnifiedDashboard.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePickupRequests } from '@/hooks/usePickupRequests';
import { useCitizenAddresses } from '@/hooks/useCAR';
import { DashboardStats, PendingRequest, SearchResult } from './types';

export const useUnifiedDashboard = () => {
  const { 
    role, 
    roleMetadata,
    loading, 
    isAdmin, 
    isCitizen, 
    isFieldAgent, 
    isVerifier, 
    isRegistrar,
    isCarAdmin,
    isResidencyVerifier,
    getGeographicScope,
    hasAdminAccess,
    canCreateDraftAddress,
    canVerifyAddresses,
    canPublishAddresses,
    hasPoliceAccess,
    isPoliceRole,
    isPostalRole,
    hasNDAAAccess,
    hasSystemAdminAccess,
    isNARAuthority
  } = useUserRole();
  const { user, signOut } = useAuth();
  const { t } = useTranslation(['dashboard', 'common']);
  
  const navigate = useNavigate();

  // Get geographical scope from role metadata
  const geographicScope = roleMetadata.find(m => 
    m.scope_type === 'region' || m.scope_type === 'province' || m.scope_type === 'city'
  );

  // Route users to the appropriate dashboard based on their primary role.
  // Pure citizens (no admin/operational roles) go to the citizen portal.
  const isPureCitizen = isCitizen && !hasAdminAccess && !isVerifier && !isFieldAgent && !isRegistrar && !isCarAdmin && !isResidencyVerifier && !isNARAuthority;

  useEffect(() => {
    if (!loading) {
      if (isPoliceRole) {
        navigate('/police', { replace: true });
      } else if (isPostalRole) {
        navigate('/postal', { replace: true });
      } else if (isPureCitizen) {
        navigate('/citizen', { replace: true });
      }
    }
  }, [loading, isPoliceRole, isPostalRole, isPureCitizen, navigate]);

  // Stats state
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeRoles: 0,
    pendingApprovals: 0,
    totalAddresses: 0,
    verifiedAddresses: 0,
    publicAddresses: 0
  });

  // Unified stats for NAR/CAR integration
  const [unifiedStats, setUnifiedStats] = useState({
    totalNARAddresses: 0,
    totalCARAddresses: 0,
    pendingCARVerifications: 0,
    pendingResidencyVerifications: 0,
    publishedAddresses: 0,
    activeUsers: 0
  });

  // Pending requests state
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [showPendingRequests, setShowPendingRequests] = useState(false);
  const [userProfile, setUserProfile] = useState<{full_name: string | null; email: string | null} | null>(null);

  // Active view state
  const [activeView, setActiveView] = useState('overview');
  const [selectedAddress, setSelectedAddress] = useState<SearchResult | null>(null);
  const [showMapView, setShowMapView] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Keyboard shortcuts
  useKeyboardShortcuts([
    { key: 'k', ctrl: true, handler: () => setActiveView('address-search'), description: 'Open search', category: 'Navigation' },
    { key: 'n', ctrl: true, handler: () => setActiveView('unified-address-request'), description: 'New request', category: 'Navigation' },
    { key: '/', ctrl: true, handler: () => setShortcutsOpen(true), description: 'Show shortcuts', category: 'General' },
  ]);

  // Postal/Pickup state
  const [pickupRequestOpen, setPickupRequestOpen] = useState(false);
  const [deliveryPreferencesOpen, setDeliveryPreferencesOpen] = useState(false);
  const [selectedAddressForPrefs, setSelectedAddressForPrefs] = useState<string>('');
  const [citizenAddressDetails, setCitizenAddressDetails] = useState<Array<{uac: string; street: string; city: string}>>([]);
  const { requests: pickupRequests, fetchRequests: fetchPickupRequests, updateRequest, cancelRequest } = usePickupRequests();
  
  // Use the proper hook that handles auth_user_id -> person_id lookup correctly
  const { currentAddresses, loading: addressesLoading } = useCitizenAddresses();

  // Fetch address details (street, city) for citizen addresses from the hook
  useEffect(() => {
    const fetchAddressDetails = async () => {
      if (!currentAddresses || currentAddresses.length === 0) {
        setCitizenAddressDetails([]);
        return;
      }
      
      try {
        const uacs = currentAddresses.map(a => a.uac);
        const { data, error } = await supabase
          .from('addresses')
          .select('uac, street, city')
          .in('uac', uacs);
        
        if (!error && data) {
          setCitizenAddressDetails(data as Array<{ uac: string; street: string; city: string }>);
        }
      } catch (error) {
        console.error('Error fetching address details:', error);
      }
    };
    
    fetchAddressDetails();
  }, [currentAddresses]);

  // Read section from navigation state (e.g. coming from police dashboard sidebar)
  const location = useLocation();
  useEffect(() => {
    const section = (location.state as any)?.section;
    if (section) {
      setActiveView(section);
      // Clear the state so it doesn't persist on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Auto-open specific dashboards for different roles
  useEffect(() => {
    if (!loading && !(location.state as any)?.section) {
      if (isNARAuthority) {
        setActiveView('nar-authority-dashboard');
      } else if (isRegistrar && !hasAdminAccess) {
        setActiveView('registrar-dashboard');
      } else if (isResidencyVerifier) {
        setActiveView('residency-verification');
      }
    }
  }, [loading, isNARAuthority, isRegistrar, hasAdminAccess, isResidencyVerifier]);

  // Fetch dashboard statistics
  useEffect(() => {
    const fetchStats = async () => {
      if (!hasAdminAccess && !isVerifier && !isFieldAgent) return;
      
      try {
        // Build base queries with geographical scope filter for verifiers and field agents
        const buildQuery = (baseQuery: any) => {
          // Only apply geographical filtering for non-admins
          if (hasAdminAccess || !geographicScope) return baseQuery;
          
          if (geographicScope.scope_type === 'city') {
            return baseQuery.ilike('city', geographicScope.scope_value);
          } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
            return baseQuery.ilike('region', geographicScope.scope_value);
          }
          return baseQuery;
        };

        // Fetch all stats in parallel
        const [
          profilesResult,
          rolesResult,
          requestsResult,
          addressesResult,
          verifiedResult,
          publicResult
        ] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('user_roles').select('role', { count: 'exact', head: true }),
          buildQuery(supabase.from('address_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')),
          buildQuery(supabase.from('addresses').select('id', { count: 'exact', head: true }).eq('verified', true)),
          buildQuery(supabase.from('addresses').select('id', { count: 'exact', head: true }).eq('verified', true)),
          buildQuery(supabase.from('addresses').select('id', { count: 'exact', head: true }).eq('public', true).eq('verified', true))
        ]);

        setStats({
          totalUsers: profilesResult.count || 0,
          activeRoles: rolesResult.count || 0, 
          pendingApprovals: requestsResult.count || 0,
          totalAddresses: addressesResult.count || 0,
          verifiedAddresses: verifiedResult.count || 0,
          publicAddresses: publicResult.count || 0
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      }
    };

    const fetchUnifiedStats = async () => {
      try {
        // Build request body with geographic scope if user has restricted access
        const requestBody = (!hasAdminAccess && geographicScope) ? {
          scope_type: geographicScope.scope_type,
          scope_value: geographicScope.scope_value
        } : {};

        const { data, error } = await supabase.functions.invoke('unified-address-statistics', {
          body: requestBody
        })
        
        if (error) {
          console.error('Error fetching statistics:', error)
          return
        }
        
        setUnifiedStats({
          totalNARAddresses: data.totalNARAddresses || 0,
          totalCARAddresses: data.totalCARAddresses || 0,
          pendingCARVerifications: data.pendingCARVerifications || 0,
          pendingResidencyVerifications: data.pendingResidencyVerifications || 0,
          publishedAddresses: data.publishedAddresses || 0,
          activeUsers: data.activeUsers || 0
        })
      } catch (error) {
        console.error('Failed to fetch unified statistics:', error)
      }
    };

    const fetchPendingRequests = async () => {
      try {
        // Build query with geographical scope filter
        let query = supabase
          .from('address_requests')
          .select('*')
          .eq('status', 'pending');

        // Apply geographical scope filter for verifiers and field agents
        if (!hasAdminAccess && geographicScope) {
          if (geographicScope.scope_type === 'city') {
            query = query.ilike('city', geographicScope.scope_value);
          } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
            query = query.ilike('region', geographicScope.scope_value);
          }
        }

        const { data: requests, error: requestsError } = await query
          .order('created_at', { ascending: false })
          .limit(10);

        if (requestsError) throw requestsError;

        if (!requests || requests.length === 0) {
          setPendingRequests([]);
          return;
        }

        // Get user IDs from requests
        const userIds = requests.map(r => (r as any).user_id).filter(Boolean);

        // Get profiles for these users
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, full_name, email')
          .in('user_id', userIds);

        if (profilesError) throw profilesError;

        // Combine the data
        const combinedData = requests.map(request => {
          const profile = profiles?.find(p => p.user_id === (request as any).user_id);
          return {
            ...request,
            profiles: {
              full_name: profile?.full_name || t('dashboard:unknownUser'),
              email: profile?.email || t('dashboard:unknownEmail')
            }
          };
        });

        setPendingRequests(combinedData);
      } catch (error) {
        console.error('Error fetching pending requests:', error);
      }
    };

    const fetchUserProfile = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          throw error;
        }

        setUserProfile(data || { full_name: t('dashboard:user'), email: user.email || '' });
      } catch (error) {
        console.error('Error fetching user profile:', error);
        setUserProfile({ full_name: t('dashboard:user'), email: user.email || '' });
      }
    };

    fetchStats();
    fetchUnifiedStats();
    fetchPendingRequests();
    fetchUserProfile();
  }, [hasAdminAccess, isVerifier, isFieldAgent, user, geographicScope]);

  const scopeFromMetadata = getGeographicScope();
  const userRoles: string[] = [];
  if (isAdmin) userRoles.push(t('dashboard:admin'));
  if (isVerifier) userRoles.push(t('dashboard:verifier'));
  if (isRegistrar) userRoles.push(t('dashboard:registrar'));
  if (isFieldAgent) userRoles.push(t('dashboard:fieldAgentRole'));
  if (isCarAdmin) userRoles.push(t('dashboard:carAdmin'));
  if (isResidencyVerifier) userRoles.push(t('dashboard:residencyVerifier'));
  if (isCitizen) userRoles.push(t('dashboard:citizen'));

  // Debug logging for registrar users
  console.log('Debug - User roles:', { isRegistrar, hasAdminAccess, activeView });

  const handleSidebarNavigation = (viewId: string) => {
    console.log('Debug - Navigating to view:', viewId);
    setActiveView(viewId);
  };

  const getViewTitle = () => {
    switch (activeView) {
      case 'address-data': return t('dashboard:addressData');
      case 'address-search': return t('dashboard:addressSearch');
      case 'submit-request': return t('dashboard:submitRequest');
      case 'request-status': return t('dashboard:requestStatus');
      case 'capture-address': return t('dashboard:captureAddress');
      case 'field-drafts': return t('dashboard:myDrafts');
      case 'field-map': return t('dashboard:fieldMapNav');
      case 'verification-queue': return t('dashboard:verificationQueue');
      case 'analytics': return t('dashboard:analytics');
      case 'province-management': return t('dashboard:provinceManagement');
      case 'verification-tools': return t('dashboard:verificationTools');
      case 'residency-verification': return t('dashboard:residencyVerification');
      case 'residency-verification-dashboard': return t('dashboard:myVerificationRequests');
      case 'my-address-requests': return t('dashboard:myAddressRequests');
      case 'citizen-address-portal': return t('dashboard:myAddressesCar');
      case 'my-deliveries': return t('dashboard:myDeliveries');
      case 'recent-searches': return t('dashboard:recentSearches');
      case 'saved-locations': return t('dashboard:savedLocations');
      case 'saved-addresses': return t('dashboard:savedAddresses');
      case 'profile': return t('dashboard:title');
      case 'emergency-contacts': return t('dashboard:emergencyContacts');
      case 'registrar-dashboard': return t('dashboard:registrarDashboard');
      case 'nar-authority-dashboard': return t('dashboard:narAuthorityDashboard');
      default: return t('dashboard:title');
    }
  };

  const getViewDescription = () => {
    switch (activeView) {
      case 'address-data': return t('dashboard:addressDataDescription');
      case 'address-search': return t('dashboard:searchDescription');
      case 'submit-request': return t('dashboard:submitRequestDescription');
      case 'request-status': return t('dashboard:requestStatusDescription');
      case 'capture-address': return t('dashboard:captureAddressDescription');
      case 'field-drafts': return t('dashboard:reviewPendingDrafts');
      case 'field-map': return t('dashboard:viewAssignedAreas');
      case 'verification-queue': return t('dashboard:verificationQueueDescription');
      case 'analytics': return t('dashboard:analyticsDescription');
      case 'province-management': return t('dashboard:provinceManagementDescription');
      case 'verification-tools': return t('dashboard:verificationToolsDescription');
      case 'residency-verification': return t('dashboard:manageResidencyVerifications');
      case 'residency-verification-dashboard': return t('dashboard:myVerificationRequestsDesc');
      case 'my-address-requests': return t('dashboard:myAddressRequestsDesc');
      case 'citizen-address-portal': return t('dashboard:myAddressesCarDesc');
      case 'recent-searches': return t('dashboard:recentSearchesDesc');
      case 'saved-locations': return t('dashboard:savedLocationsDesc');
      case 'profile': return t('dashboard:welcomeMessage');
      case 'emergency-contacts': return t('dashboard:welcomeMessage');
      case 'nar-authority-dashboard': return t('dashboard:narAuthorityDashboardDesc');
      default: return t('dashboard:welcomeMessage');
    }
  };

  return {
    role,
    roleMetadata,
    loading,
    isAdmin,
    isCitizen,
    isFieldAgent,
    isVerifier,
    isRegistrar,
    isCarAdmin,
    isResidencyVerifier,
    getGeographicScope,
    hasAdminAccess,
    canCreateDraftAddress,
    canVerifyAddresses,
    canPublishAddresses,
    hasPoliceAccess,
    isPoliceRole,
    isPostalRole,
    hasNDAAAccess,
    hasSystemAdminAccess,
    isNARAuthority,
    user,
    signOut,
    t,
    navigate,
    geographicScope,
    isPureCitizen,
    stats,
    setStats,
    unifiedStats,
    setUnifiedStats,
    pendingRequests,
    setPendingRequests,
    showPendingRequests,
    setShowPendingRequests,
    userProfile,
    setUserProfile,
    activeView,
    setActiveView,
    selectedAddress,
    setSelectedAddress,
    showMapView,
    setShowMapView,
    shortcutsOpen,
    setShortcutsOpen,
    pickupRequestOpen,
    setPickupRequestOpen,
    deliveryPreferencesOpen,
    setDeliveryPreferencesOpen,
    selectedAddressForPrefs,
    setSelectedAddressForPrefs,
    citizenAddressDetails,
    setCitizenAddressDetails,
    pickupRequests,
    fetchPickupRequests,
    updateRequest,
    cancelRequest,
    currentAddresses,
    addressesLoading,
    location,
    scopeFromMetadata,
    userRoles,
    handleSidebarNavigation,
    getViewTitle,
    getViewDescription,
  };
};

export type UnifiedDashboardContext = ReturnType<typeof useUnifiedDashboard>;
