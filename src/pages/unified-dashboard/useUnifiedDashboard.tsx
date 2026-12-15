// State, data loading and actions for UnifiedDashboard.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { useState, useEffect, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { DashboardStats, SearchResult } from './types';
import { useStaffMenu } from '@/hooks/useStaffMenu';
import { SHARED_DASHBOARD_VIEWS, firstWorkPlace, hasRegistryWork } from '@/lib/staffMenu';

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
  } = useUserRole();
  const { user, signOut } = useAuth();
  const { t } = useTranslation(['dashboard', 'common']);
  
  const navigate = useNavigate();

  // Get geographical scope from role metadata
  const geographicScope = roleMetadata.find(m => 
    m.scope_type === 'region' || m.scope_type === 'province' || m.scope_type === 'city'
  );

  // Pure citizens (no admin/operational roles) go to the citizen app.
  const isPureCitizen = isCitizen && !hasAdminAccess && !isVerifier && !isFieldAgent && !isRegistrar && !isCarAdmin && !isResidencyVerifier;

  // The view is in the page address (?view=...), so the staff menu can link to it
  // and the back button works. Without one (or with the old Overview) the person's
  // home is My work, which lists what is waiting for them.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedView = searchParams.get('view');
  const goesHome = !requestedView || requestedView === 'overview';
  const activeView = goesHome ? 'home' : requestedView;
  const setActiveView = useCallback((view: string) => setSearchParams({ view }), [setSearchParams]);

  // Staff with no registry work (police or postal only) belong in their own area;
  // they may still open their profile and address book here.
  const staffAreas = useStaffMenu();
  useEffect(() => {
    if (loading) return;
    if (isPureCitizen) {
      navigate('/citizen', { replace: true });
      return;
    }
    if (goesHome) {
      navigate('/work', { replace: true });
      return;
    }
    const view = searchParams.get('view');
    const sharedView = !!view && (SHARED_DASHBOARD_VIEWS as readonly string[]).includes(view);
    const workPlace = firstWorkPlace(staffAreas);
    if (!hasRegistryWork(staffAreas) && !sharedView && workPlace) {
      navigate(workPlace, { replace: true });
    }
  }, [loading, isPureCitizen, staffAreas, searchParams, navigate, goesHome]);

  // Stats state
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeRoles: 0,
    pendingApprovals: 0,
    totalAddresses: 0,
    verifiedAddresses: 0,
    publicAddresses: 0
  });

  const [selectedAddress, setSelectedAddress] = useState<SearchResult | null>(null);
  const [showMapView, setShowMapView] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Keyboard shortcuts
  useKeyboardShortcuts([
    { key: 'n', ctrl: true, handler: () => setActiveView('unified-address-request'), description: 'New request', category: 'Navigation' },
    { key: '/', ctrl: true, handler: () => setShortcutsOpen(true), description: 'Show shortcuts', category: 'General' },
  ]);

  const location = useLocation();

  // Empty-state buttons inside shared components ask for a view by firing this event.
  useEffect(() => {
    const onNavigate = (event: Event) => {
      const view = (event as CustomEvent<string>).detail;
      if (typeof view === 'string') setActiveView(view);
    };
    window.addEventListener('navigate-dashboard', onNavigate);
    return () => window.removeEventListener('navigate-dashboard', onNavigate);
  }, [setActiveView]);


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

    fetchStats();
  }, [hasAdminAccess, isVerifier, isFieldAgent, user, geographicScope]);

  const scopeFromMetadata = getGeographicScope();
  const userRoles: string[] = [];
  if (isAdmin) userRoles.push(t('dashboard:admin'));
  if (isVerifier) userRoles.push(t('dashboard:verifier'));
  if (isRegistrar) userRoles.push(t('dashboard:registrar'));
  if (isFieldAgent) userRoles.push(t('dashboard:fieldAgentRole'));
  if (hasNDAAAccess) userRoles.push(t('admin:roleLabels.ndaa_admin'));
  if (isResidencyVerifier) userRoles.push(t('dashboard:residencyVerifier'));
  if (isCitizen) userRoles.push(t('dashboard:citizen'));

  // Leaving a form: back to wherever the person came from, or home when they arrived by link
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/work');
  };

  const handleSidebarNavigation = (viewId: string) => {
    setActiveView(viewId);
  };

  const menuLabel = staffAreas.flatMap((a) => a.items).find((i) => i.to === `/dashboard?view=${activeView}`)?.label;
  const getViewTitle = () => {
    if (menuLabel) return t(menuLabel);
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
      case 'recent-searches': return t('dashboard:recentSearches');
      case 'saved-locations': return t('dashboard:savedLocations');
      case 'saved-addresses': return t('dashboard:savedAddresses');
      case 'profile': return t('dashboard:title');
      case 'registrar-dashboard': return t('dashboard:registrarDashboard');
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
      case 'recent-searches': return t('dashboard:recentSearchesDesc');
      case 'saved-locations': return t('dashboard:savedLocationsDesc');
      case 'profile': return t('dashboard:welcomeMessage');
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
    user,
    signOut,
    t,
    navigate,
    geographicScope,
    isPureCitizen,
    stats,
    setStats,
    activeView,
    setActiveView,
    selectedAddress,
    setSelectedAddress,
    showMapView,
    setShowMapView,
    shortcutsOpen,
    setShortcutsOpen,
    location,
    scopeFromMetadata,
    userRoles,
    handleSidebarNavigation,
    goBack,
    getViewTitle,
    getViewDescription,
  };
};

export type UnifiedDashboardContext = ReturnType<typeof useUnifiedDashboard>;
