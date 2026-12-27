import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { ROUTE_ROLES } from '@/lib/routeAccess';
import { EMERGENCY_SERVICES, type EmergencyService } from '@/lib/emergencyServices';

export type UserRole = 
  | 'admin' | 'moderator' | 'user' 
  | 'citizen' | 'property_claimant' | 'field_agent' 
  | 'verifier' | 'registrar' | 'ndaa_admin' 
  | 'partner' | 'auditor' | 'data_steward' | 'support'
  // Retired: merged into verifier (domain 'car') and ndaa_admin; no one can hold them
  | 'car_verifier' | 'residency_verifier' | 'car_admin'
  | 'police_operator' | 'police_supervisor' | 'police_dispatcher'
  // Retired: merged into police_supervisor with a national scope; no one can hold it
  | 'police_admin'
  | 'postal_clerk' | 'postal_agent' | 'postal_dispatcher' | 'postal_supervisor'
  | null;

export interface RoleMetadata {
  scope_type: 'geographic' | 'organization' | 'partner_type' | 'city' | 'region' | 'province' | 'national' | 'verification_domain';
  scope_value: string;
}

export interface UserRoleWithMetadata {
  role: UserRole;
  metadata: RoleMetadata[];
}

export const useUserRole = () => {
  const [role, setRole] = useState<UserRole>(null);
  const [roleMetadata, setRoleMetadata] = useState<RoleMetadata[]>([]);
  // The scopes of each role on its own: a verifier's area is not a police officer's city
  const [scopesByRole, setScopesByRole] = useState<Partial<Record<NonNullable<UserRole>, RoleMetadata[]>>>({});
  const [loading, setLoading] = useState(true);
  const [isUnitLead, setIsUnitLead] = useState(false);
  // Whom that answer is about: until then nobody knows whether they lead a unit
  const [unitLeadKnownFor, setUnitLeadKnownFor] = useState<string | null>(null);
  // The services the person works for as responder or supervisor (user_roles.service);
  // 'centre' is the manager of the dispatch centre
  const [emergencyRoles, setEmergencyRoles] = useState<{ supervisor: boolean; service: string; national: boolean }[]>([]);
  // Every role the user holds. `role` above is only the highest-priority one.
  const [roles, setRoles] = useState<NonNullable<UserRole>[]>([]);
  // Whose roles are loaded: lets callers tell "no roles" from "not loaded yet"
  const [rolesLoadedFor, setRolesLoadedFor] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchUserRole = async () => {
      if (!user?.id) {
        // Only reset role if we don't have one cached
        if (!role) {
          setRole('citizen');
          setRoleMetadata([]);
        }
        setRoles([]);
        setScopesByRole({});
        setEmergencyRoles([]);
        setRolesLoadedFor(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Fetch user roles and metadata (user can have multiple roles)
        const scopes = 'user_role_metadata!fk_user_role_metadata_user_role(scope_type, scope_value)' as const;
        const withService = await supabase.from('user_roles').select(`role, service, ${scopes}`).eq('user_id', user.id);
        // 42703: a database where the service column does not exist yet. Without
        // this, nobody could work until migration 20270108120000 is run.
        const { data: roleData, error: roleError } = withService.error?.code === '42703'
          ? await supabase.from('user_roles').select(`role, ${scopes}`).eq('user_id', user.id)
              .then(({ data, error }) => ({ data: data?.map((r) => ({ ...r, service: null as string | null })) ?? null, error }))
          : withService;

        if (roleError) {
          console.error('Error fetching user role:', roleError);
          // Don't reset role if we already have one cached
          if (!role) {
            setRole('citizen');
            setRoleMetadata([]);
          }
          return;
        }

        console.log('Raw roleData from database:', roleData);
        
        // Only update if we actually got data back
        if (roleData && roleData.length > 0) {
          // Get the highest priority role (admin > ndaa_admin > registrar > etc.)
          const roles = roleData.map(r => r.role);
          const priorityOrder: NonNullable<UserRole>[] = [
            'admin', 'ndaa_admin',
            'police_supervisor', 'police_dispatcher', 'police_operator',
            'postal_supervisor', 'postal_dispatcher', 'postal_clerk', 'postal_agent',
            'registrar', 'verifier',
            'field_agent', 'property_claimant',
            'citizen', 'partner', 'auditor', 'data_steward', 'support', 'moderator', 'user'
          ];
          const highestRole = priorityOrder.find(role => roles.includes(role)) || 'citizen';
          
          console.log('User roles found:', roles);
          console.log('Highest priority role selected:', highestRole);
          
          setRole(highestRole as UserRole);
          setRoles(roles as NonNullable<UserRole>[]);
          
          // Collect all metadata from all roles
          const allMetadata = roleData.flatMap(r => r.user_role_metadata || []);
          setRoleMetadata(allMetadata as RoleMetadata[]);
          const byRole: Partial<Record<NonNullable<UserRole>, RoleMetadata[]>> = {};
          for (const r of roleData) {
            const key = r.role as NonNullable<UserRole>;
            byRole[key] = [...(byRole[key] ?? []), ...((r.user_role_metadata || []) as RoleMetadata[])];
          }
          setScopesByRole(byRole);
          setEmergencyRoles(roleData
            .filter(r => r.role === 'police_supervisor' || r.role === 'police_operator')
            .map(r => ({
              supervisor: r.role === 'police_supervisor',
              service: r.service ?? 'police',
              national: (r.user_role_metadata || []).some(m => m.scope_type === 'national'),
            })));
        } else {
          console.log('No roleData found, setting to citizen');
          // Always set to citizen if we don't get role data back
          setRole('citizen');
          setRoles([]);
          setRoleMetadata([]);
          setScopesByRole({});
          setEmergencyRoles([]);
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        // Don't reset role if we already have one cached
        if (!role) {
          setRole('citizen');
          setRoleMetadata([]);
        }
      } finally {
        setRolesLoadedFor(user.id);
        setLoading(false);
      }
    };

    fetchUserRole();
  }, [user?.id]);

  // True once `roles` describes the current user: fetched for this user (even if
  // the fetch failed), or known to be empty because nobody is signed in online
  const rolesReady = !loading && (!user?.id || rolesLoadedFor === user.id);
  const hasAnyRole = (allowed: readonly NonNullable<UserRole>[]) => roles.some((r) => allowed.includes(r));

  // Whether the user holds a role, whatever their highest one. Offline only the
  // cached highest role may be known, so that counts too.
  const holds = (r: NonNullable<UserRole>) => roles.includes(r) || role === r;

  // Role hierarchy checks
  const isAdmin = role === 'admin';
  const isModerator = role === 'moderator';
  const isNDAAAdmin = role === 'ndaa_admin';
  const isRegistrar = holds('registrar');
  const isVerifier = holds('verifier');
  const isFieldAgent = holds('field_agent');
  const isPropertyClaimant = role === 'property_claimant';
  const isCitizen = role === 'citizen';
  const isPartner = role === 'partner';
  const isAuditor = role === 'auditor';
  const isDataSteward = role === 'data_steward';
  const isSupport = role === 'support';
  const isUser = role === 'user';
  
  // Verification domain checks (for unified verifier role)
  const getVerificationDomains = () => {
    return roleMetadata
      .filter(m => m.scope_type === 'verification_domain')
      .map(m => m.scope_value);
  };
  
  const verificationDomains = getVerificationDomains();
  // Default verifiers to both NAR and CAR when no explicit verification_domain is set
  const canVerifyNAR = isVerifier && 
    (verificationDomains.includes('nar') || verificationDomains.includes('both') || verificationDomains.length === 0);
  const canVerifyCAR = isVerifier && 
    (verificationDomains.includes('car') || verificationDomains.includes('both') || verificationDomains.length === 0);
  
  // Backwards compatibility - isResidencyVerifier now checks verification domain
  const isResidencyVerifier = canVerifyCAR;
  
  // Police role checks
  const isPoliceOperator = holds('police_operator');
  const isPoliceSupervisor = holds('police_supervisor');
  const isPoliceDispatcher = holds('police_dispatcher');
  const isPoliceRole = isPoliceOperator || isPoliceSupervisor || isPoliceDispatcher;
  // Dispatch centre: its manager oversees the three services but works for none
  const isCentreManager = emergencyRoles.some((r) => r.service === 'centre');
  /** Supervises one service (police, fire brigade or ambulances), not the centre */
  const isServiceSupervisor = isPoliceSupervisor && !isCentreManager;
  const emergencyServices = EMERGENCY_SERVICES.filter((s) => emergencyRoles.some((r) => r.service === s));
  /** The service whose country-wide supervisor the person is: gives its staff their roles */
  const nationalSupervisorOf = (emergencyRoles.find((r) => r.supervisor && r.national && r.service !== 'centre')?.service ?? null) as EmergencyService | null;
  // Police only: formerly police_admin, who also looks after the police settings
  const isNationalPoliceSupervisor = nationalSupervisorOf === 'police';
  /** Oversees the whole country: a service's country-wide supervisor or the centre manager */
  const isNationalSupervisor = emergencyRoles.some((r) => r.supervisor && r.national);
  
  // Postal role checks
  const isPostalClerk = holds('postal_clerk');
  const isPostalAgent = holds('postal_agent');
  const isPostalDispatcher = holds('postal_dispatcher');
  const isPostalSupervisor = holds('postal_supervisor');
  const isPostalRole = isPostalClerk || isPostalAgent || isPostalDispatcher || isPostalSupervisor;

  // Access level checks - clearly differentiated
  const hasNDAAAccess = holds('ndaa_admin'); // Registry admin - National Digital Address Authority
  // Registry admins also run the citizen registry (car_admin was merged into ndaa_admin)
  const isCARAdmin = hasNDAAAccess;
  const hasSystemAdminAccess = holds('admin'); // System administration
  const hasAdminAccess = hasNDAAAccess || hasSystemAdminAccess; // General admin access (backwards compatibility)
  const hasRegistrarAccess = hasAdminAccess || role === 'registrar';
  const hasVerifierAccess = hasRegistrarAccess || role === 'verifier';
  const hasFieldAccess = hasVerifierAccess || role === 'field_agent';
  
  // Support and moderation access levels
  const hasSupportAccess = hasAdminAccess || role === 'support';
  const hasModerationAccess = hasAdminAccess || role === 'moderator';
  const hasBasicUserAccess = role === 'user' || role === 'citizen' || hasFieldAccess;
  
  // Police access checks - separated from general admin
  // Any police role, not just the highest-priority one (see ROUTE_ROLES)
  const hasPoliceAccess = hasAnyRole(ROUTE_ROLES.police);
  const hasPoliceManagementAccess = isPoliceSupervisor;
  
  // CAR access checks  
  const hasCARAccess = isCARAdmin || canVerifyCAR || isAdmin || hasSystemAdminAccess || hasRegistrarAccess;
  const hasCARManagementAccess = isCARAdmin || hasSystemAdminAccess || hasRegistrarAccess;
  const hasCARVerificationAccess = hasCARAccess || hasVerifierAccess;
  
  useEffect(() => {
    const checkUnitLeadStatus = async () => {
      if (!user?.id || !isPoliceOperator) {
        setIsUnitLead(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('emergency_unit_members')
          .select('is_lead')
          .eq('officer_id', user.id)
          .eq('is_lead', true)
          .limit(1)
          .maybeSingle();
          
        if (error) {
          console.error('Error checking unit lead status:', error);
          setIsUnitLead(false);
          return;
        }
        
        setIsUnitLead(data?.is_lead === true);
      } catch (error) {
        console.error('Error checking unit lead status:', error);
        setIsUnitLead(false);
      } finally {
        setUnitLeadKnownFor(user.id);
      }
    };
    
    checkUnitLeadStatus();
  }, [user?.id, isPoliceOperator]);
  
  // Operational Permissions based on the permission map
  const canSearchVerifiedAddresses = true; // All roles can search verified addresses
  
  const canCreateDraftAddress = 
    role === 'field_agent' || 
    role === 'data_steward' || // Data stewards can create test sandboxes
    role === 'support'; // Support can create for troubleshooting
  
  const canUploadEvidence = 
    role === 'property_claimant' || 
    role === 'field_agent' || 
    hasVerifierAccess ||
    role === 'support'; // Support can upload for assistance
  
  // Evidence viewing permissions
  const getEvidenceViewLevel = () => {
    if (hasRegistrarAccess) return 'full'; // Full access
    if (role === 'verifier') return 'full';
    if (role === 'support') return 'full'; // Support needs full access for troubleshooting
    if (role === 'moderator') return 'redacted'; // Moderators get redacted view
    if (role === 'field_agent') return 'own'; // Own submissions only
    if (role === 'property_claimant') return 'own'; // Own only
    if (role === 'auditor') return 'redacted'; // Redacted view
    if (role === 'data_steward') return 'redacted'; // Redacted QA view
    if (role === 'citizen') return 'redacted'; // View redacted
    if (role === 'user') return 'redacted'; // Basic user gets redacted view
    if (role === 'partner') return 'none'; // No evidence access
    return 'none';
  };
  
  // Verification and publishing permissions
  const canVerifyAddresses = role === 'verifier' || hasRegistrarAccess || hasCARVerificationAccess;
  const canPublishAddresses = hasRegistrarAccess;
  const canRetireAddresses = hasRegistrarAccess;
  const canOverrideDecisions = hasNDAAAccess; // Only NDAA can override decisions
  
  // Record management permissions
  const canMergeRecords = role === 'verifier' || hasRegistrarAccess;
  const canSplitRecords = role === 'verifier' || hasRegistrarAccess;
  
  // Hierarchy and boundary management
  const canEditHierarchy = () => {
    if (hasNDAAAccess) return 'national'; // NDAA has national scope
    if (hasSystemAdminAccess) return 'regional'; // System admin has regional scope
    if (role === 'registrar') return 'province';
    if (role === 'verifier') return 'district';
    if (role === 'data_steward') return 'suggest'; // Can only suggest changes
    return 'none';
  };
  
  // API and webhook management
  const canManageAPIKeys = hasNDAAAccess; // Only NDAA can manage API keys
  const canManageWebhooks = hasAdminAccess; // Both admin types can manage webhooks
  const canRequestAPIAccess = role === 'partner';
  
  // Audit log access levels
  const getAuditLogAccess = () => {
    if (hasNDAAAccess) return 'nation'; // NDAA has national audit access
    if (hasSystemAdminAccess) return 'system'; // System admin has system-wide access
    if (role === 'registrar') return 'province';
    if (role === 'verifier') return 'district';
    if (role === 'support') return 'read_only'; // Support can read logs for troubleshooting
    if (role === 'moderator') return 'read_only'; // Moderators can read for content issues
    if (role === 'auditor') return 'read_only';
    if (role === 'data_steward') return 'qa_only';
    if (role === 'partner') return 'delivery_logs';
    if (role === 'field_agent' || role === 'property_claimant') return 'own';
    if (role === 'citizen' || role === 'user') return 'status_only';
    return 'none';
  };

  // Get geographic scope
  const getGeographicScope = () => {
    return roleMetadata
      .filter(m => m.scope_type === 'geographic' || m.scope_type === 'city' || m.scope_type === 'region' || m.scope_type === 'province')
      .map(m => m.scope_value);
  };

  // Get organization scope
  const getOrganizationScope = () => {
    return roleMetadata
      .filter(m => m.scope_type === 'organization')
      .map(m => m.scope_value);
  };

  // Check if user has specific scope
  const hasScope = (scopeType: string, scopeValue: string) => {
    return roleMetadata.some(m => 
      m.scope_type === scopeType && m.scope_value === scopeValue
    );
  };

  // ABAC (Attribute-Based Access Control) for geographic scoping
  const canAccessLocation = (locationDistrict?: string, locationProvince?: string) => {
    const geographicScopes = getGeographicScope();
    
    if (role === 'ndaa_admin') return true; // National access
    if (role === 'registrar') {
      // Province level access
      return !locationProvince || geographicScopes.includes(locationProvince);
    }
    if (role === 'verifier') {
      // District level access
      return !locationDistrict || geographicScopes.includes(locationDistrict);
    }
    
    return true; // Other roles have general access
  };

  // Workflow helper functions
  const getWorkflowStage = () => {
    if (role === 'citizen') return 'submit_request';
    if (role === 'field_agent') return 'capture_draft';
    if (role === 'verifier') return 'verify';
    if (role === 'registrar') return 'publish';
    return 'view_only';
  };

  return {
    role,
    roles,
    rolesReady,
    hasAnyRole,
    roleMetadata,
    scopesByRole,
    loading,
    // Role checks
    isAdmin,
    isModerator,
    isNDAAAdmin,
    isRegistrar,
    isVerifier,
    isFieldAgent,
    isPropertyClaimant,
    isCitizen,
    isPartner,
    isAuditor,
    isDataSteward,
    isSupport,
    isUser,
    // CAR role checks
    isCARAdmin,
    isCarAdmin: isCARAdmin, // Alias for compatibility
    isResidencyVerifier, // Now derived from verification_domain scope
    canVerifyNAR,
    canVerifyCAR,
    hasCARAccess,
    hasCarAccess: hasCARAccess, // Alias for compatibility
    // Police role checks
    isPoliceOperator,
    isPoliceSupervisor,
    isPoliceDispatcher,
    isNationalPoliceSupervisor,
    isNationalSupervisor,
    nationalSupervisorOf,
    isServiceSupervisor,
    isCentreManager,
    emergencyServices,
    isPoliceRole,
    // Postal role checks
    isPostalClerk,
    isPostalAgent,
    isPostalDispatcher,
    isPostalSupervisor,
    isPostalRole,
    // Access checks
    hasAdminAccess,
    hasNDAAAccess,
    hasSystemAdminAccess,
    hasRegistrarAccess,
    hasVerifierAccess,
    hasFieldAccess,
    // New access levels
    hasSupportAccess,
    hasModerationAccess,
    hasBasicUserAccess,
    // Police access checks
    hasPoliceAccess,
    hasPoliceManagementAccess,
    // CAR access checks
    hasCARManagementAccess,
    hasCARVerificationAccess,
    isUnitLead,
    unitLeadReady: !!user?.id && unitLeadKnownFor === user.id,
    // Operational permissions
    canSearchVerifiedAddresses,
    canCreateDraftAddress,
    canUploadEvidence,
    getEvidenceViewLevel,
    canVerifyAddresses,
    canPublishAddresses,
    canRetireAddresses,
    canOverrideDecisions,
    canMergeRecords,
    canSplitRecords,
    canEditHierarchy,
    canManageAPIKeys,
    canManageWebhooks,
    canRequestAPIAccess,
    getAuditLogAccess,
    // ABAC and workflow
    canAccessLocation,
    getWorkflowStage,
    // Scope functions
    getGeographicScope,
    getOrganizationScope,
    hasScope,

    // Intent-based capabilities — prefer these over raw role checks in UI components.
    // "What can I do?" rather than "What role am I?"
    capabilities: {
      // Address registry
      manageAddresses:        hasAdminAccess || isVerifier || isRegistrar,
      captureAddresses:       isFieldAgent || hasAdminAccess,
      verifyAddresses:        canVerifyNAR || canVerifyAddresses,
      publishAddresses:       canPublishAddresses,
      searchAddresses:        canSearchVerifiedAddresses,

      // Citizen address repository
      manageCitizenAddresses: isCARAdmin || isRegistrar || isResidencyVerifier || hasAdminAccess,
      verifyResidency:        isResidencyVerifier || isCARAdmin || isRegistrar,
      viewHousehold:          isCitizen || isResidencyVerifier || isCARAdmin,

      // Postal
      dispatchDeliveries:     isPostalDispatcher || isPostalSupervisor,
      manageDeliveries:       isPostalClerk || isPostalAgent || isPostalDispatcher || isPostalSupervisor,
      trackDeliveries:        isCitizen || isPostalRole,

      // Emergency / Police
      viewIncidents:          isPoliceRole || hasAdminAccess,
      dispatchUnits:          isPoliceDispatcher || isServiceSupervisor,
      manageUnits:            isServiceSupervisor,

      // System
      manageUsers:            isAdmin || hasNDAAAccess,
      viewAnalytics:          hasAdminAccess,
      manageSystem:           isAdmin || hasNDAAAccess || hasSystemAdminAccess,
    }
  };
};