// The ConEG Work menu: one menu for all staff, grouped by area. Which areas and
// items a person sees depends on every role they hold, not only the highest one.
// The staff layout (src/components/staff/StaffLayout.tsx) draws it.
//
// This only decides what the menu shows. Pages still check access themselves
// (see ROUTE_ROLES), and row-level security decides what data each role can read.
import {
  Activity, Award, BarChart3, Building2, Camera, CheckCircle, Clock, Crown, FileCheck, Home, Inbox,
  Map as MapIcon, MapPin, Navigation, Package, Radio, Search, Settings, Shield, ShieldCheck, Smartphone, Star, Truck,
  Undo2, User, Users, Wallet, type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/hooks/useUserRole';
import { ROUTE_ROLES } from './routeAccess';

type Role = NonNullable<UserRole>;

export type StaffAreaKey = 'work' | 'registry' | 'administration' | 'emergency' | 'postal' | 'yours';

export interface StaffMenuItem {
  /** Unique across the menu: "<area>:<section>" */
  id: string;
  /** Translation key, with its namespace */
  label: string;
  icon: LucideIcon;
  to: string;
}

export interface StaffMenuArea {
  key: StaffAreaKey;
  label: string;
  items: StaffMenuItem[];
}

export interface StaffMenuInput {
  roles: readonly Role[];
  /** From the NAR authority table, not from a role */
  isNARAuthority?: boolean;
  narAuthorityCanVerify?: boolean;
  /** Verifiers' domains; a verifier with none set may verify both */
  verifierDomains?: { nar: boolean; car: boolean };
}

/**
 * Registry roles: anyone holding one may open /dashboard for registry work.
 * The registry area of the role groups (./roleGroups.ts) plus admin, minus
 * car_verifier and residency_verifier, which have no registry screens yet.
 */
export const REGISTRY_ROLES = ['admin', 'ndaa_admin', 'registrar', 'verifier', 'field_agent', 'car_admin'] as const satisfies readonly Role[];

/**
 * Registry dashboard views every staff member may open: their own settings, and
 * the public address search, where the staff search box opens addresses.
 */
export const SHARED_DASHBOARD_VIEWS = ['profile', 'saved-addresses', 'address-search'] as const;

const item = (id: string, label: string, icon: LucideIcon, to: string): StaffMenuItem => ({ id, label, icon, to });

export function buildStaffMenu({
  roles,
  isNARAuthority = false,
  narAuthorityCanVerify = false,
  verifierDomains = { nar: true, car: true },
}: StaffMenuInput): StaffMenuArea[] {
  const has = (r: Role) => roles.includes(r);
  const hasAny = (list: readonly Role[]) => list.some(has);

  const admin = has('admin');
  const adminAccess = admin || has('ndaa_admin');
  const registrar = has('registrar');
  const verifier = has('verifier');
  const fieldAgent = has('field_agent');
  const carAdmin = has('car_admin');
  const canVerifyNAR = verifier && verifierDomains.nar;
  const canVerifyCAR = verifier && verifierDomains.car;

  const policeOperator = has('police_operator');
  const policeDispatcher = has('police_dispatcher');
  const policeSupervisor = has('police_supervisor');
  const policeAdmin = has('police_admin');

  const postalClerk = has('postal_clerk');
  const postalAgent = has('postal_agent');
  const postalDispatcher = has('postal_dispatcher');
  const postalSupervisor = has('postal_supervisor');

  const view = (id: string) => `/dashboard?view=${id}`;
  const areas: StaffMenuArea[] = [];

  // Registry: address work in the national and citizen registries
  if (hasAny(REGISTRY_ROLES) || isNARAuthority) {
    const narVerifier = isNARAuthority && narAuthorityCanVerify;
    areas.push({
      key: 'registry',
      label: 'common:staffMenu.registry',
      items: [
        item('registry:overview', 'common:staffMenu.overview', Home, view('overview')),
        isNARAuthority && item('registry:nar-authority-dashboard', 'dashboard:narAuthorityDashboard', Shield, view('nar-authority-dashboard')),
        registrar && item('registry:registrar-dashboard', 'dashboard:registrarDashboard', Crown, view('registrar-dashboard')),
        (narVerifier || (canVerifyNAR && !registrar && !adminAccess)) &&
          item('registry:verification-queue', 'dashboard:verificationQueue', CheckCircle, view('verification-queue')),
        (narVerifier || (canVerifyNAR && !adminAccess)) &&
          item('registry:verification-tools', 'dashboard:verificationTools', FileCheck, view('verification-tools')),
        (carAdmin || canVerifyCAR || registrar) &&
          item('registry:residency-verification', 'dashboard:residencyVerification', ShieldCheck, view('residency-verification')),
        carAdmin && item('registry:car-admin', 'dashboard:carAdministration', Settings, view('car-admin')),
        fieldAgent && item('registry:capture-address', 'dashboard:captureAddress', Camera, view('capture-address')),
        fieldAgent && item('registry:field-drafts', 'dashboard:myDrafts', Clock, view('field-drafts')),
        fieldAgent && item('registry:field-map', 'dashboard:fieldMap.fieldMap', MapPin, view('field-map')),
        isNARAuthority && item('registry:unified-address-request', 'dashboard:registerAddress', Home, view('unified-address-request')),
        isNARAuthority && item('registry:address-search', 'dashboard:addressSearch', Search, view('address-search')),
      ].filter(Boolean) as StaffMenuItem[],
    });
  }

  // Administration: users, settings and figures for the whole system
  if (adminAccess) {
    areas.push({
      key: 'administration',
      label: 'common:staffMenu.administration',
      items: [
        item('registry:admin-panel', 'dashboard:admin', Settings, view('admin-panel')),
        item('registry:analytics', 'dashboard:analytics', BarChart3, view('analytics')),
      ],
    });
  }

  // Emergency: the police module
  const canManageUnits = hasAny(ROUTE_ROLES.unitsProfiles);
  if (hasAny(ROUTE_ROLES.police) || canManageUnits) {
    const tab = (id: string) => `/police?tab=${id}`;
    const inPolice = hasAny(ROUTE_ROLES.police);
    areas.push({
      key: 'emergency',
      label: 'common:staffMenu.emergency',
      items: [
        inPolice && policeOperator && !policeAdmin && !policeSupervisor && item('emergency:field', 'emergency:myUnit', Radio, tab('field')),
        inPolice && (policeDispatcher || admin) && item('emergency:dispatch', 'emergency:dispatchCenter', Activity, tab('dispatch')),
        inPolice && policeSupervisor && item('emergency:coordination', 'emergency:coordinationCenter', Users, tab('coordination')),
        inPolice && (policeSupervisor || admin) && item('emergency:leadership', 'emergency:leadership', Award, tab('leadership')),
        inPolice && (policeSupervisor || admin) && item('emergency:management', 'emergency:management', Users, tab('management')),
        inPolice && policeAdmin && item('emergency:admin', 'common:staffMenu.policeAdmin', Settings, tab('admin')),
        canManageUnits && item('emergency:units', 'dashboard:unitsProfiles.unitManagement', Shield, '/units-profiles?tab=units'),
        canManageUnits && item('emergency:officers', 'dashboard:unitsProfiles.officerProfilesPerformance', User, '/units-profiles?tab=officers'),
      ].filter(Boolean) as StaffMenuItem[],
    });
  }

  // Postal: parcels, pickups and returns
  if (hasAny(ROUTE_ROLES.postal)) {
    const tab = (id: string) => `/postal?tab=${id}`;
    const postalManager = postalDispatcher || postalSupervisor || admin;
    areas.push({
      key: 'postal',
      label: 'common:staffMenu.postal',
      items: [
        (postalClerk || postalManager) && item('postal:overview', 'postal:navigation.orders', Package, tab('overview')),
        postalAgent && item('postal:my-deliveries', 'postal:navigation.myDeliveries', Truck, tab('my-deliveries')),
        postalManager && item('postal:assignments', 'postal:navigation.assignments', Users, tab('assignments')),
        postalManager && item('postal:pickups', 'postal:pickup.title', Building2, tab('pickups')),
        postalManager && item('postal:returns', 'postal:returns.title', Undo2, tab('returns')),
        (postalSupervisor || admin) && item('postal:cod', 'postal:cod.title', Wallet, tab('cod')),
        postalManager && item('postal:reports', 'postal:navigation.reports', BarChart3, tab('reports')),
        (postalSupervisor || admin) && item('postal:admin', 'common:staffMenu.postalAdmin', Settings, tab('admin')),
      ].filter(Boolean) as StaffMenuItem[],
    });
  }

  // My work: what is waiting for the person, for anyone with work in an area
  if (areas.some((a) => a.items.length > 0)) {
    areas.unshift({
      key: 'work',
      label: 'common:staffMenu.myWork',
      items: [
        item('work:home', 'common:staffMenu.myWork', Inbox, '/work'),
        // One map for every area, with a layer per kind of thing (src/lib/mapLayers.ts)
        item('work:map', 'common:staffMenu.map', MapIcon, '/map'),
        // The phone layout for agents and officers out on the street, working offline
        ...(postalAgent || policeOperator ? [item('work:field', 'common:staffMenu.fieldMode', Navigation, '/field')] : []),
      ],
    });
  }

  // Yours: the person's own things, for every staff member
  areas.push({
    key: 'yours',
    label: 'common:staffMenu.yours',
    items: [
      item('yours:citizen-app', 'common:citizenApp.openApp', Smartphone, '/citizen'),
      item('registry:saved-addresses', 'dashboard:savedAddresses', Star, view('saved-addresses')),
      item('registry:profile', 'dashboard:profileSettings', User, view('profile')),
    ],
  });

  return areas.filter((area) => area.items.length > 0);
}

/** Whether the person has registry work, so /dashboard is a place for them. */
export const hasRegistryWork = (areas: StaffMenuArea[]) =>
  areas.some((a) => a.key === 'registry' || a.key === 'administration');

/** Where to send someone with no registry work: the first item of their first area. */
export const firstWorkPlace = (areas: StaffMenuArea[]) =>
  areas.find((a) => a.key !== 'work' && a.key !== 'yours')?.items[0]?.to;

/** Whether the person works in any area (pure citizens do not) */
export const hasStaffWork = (areas: StaffMenuArea[]) => areas.some((a) => a.key === 'work');
