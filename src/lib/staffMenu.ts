// The ConEG Work menu: one menu for all staff, grouped by area. Which areas and
// items a person sees depends on every role they hold, not only the highest one.
// The staff layout (src/components/staff/StaffLayout.tsx) draws it.
//
// This only decides what the menu shows. Pages still check access themselves
// (see ROUTE_ROLES), and row-level security decides what data each role can read.
import {
  Activity, BarChart3, Banknote, Building2, Globe, Headset, Camera, CheckCircle, Clock, Crown, Home, Inbox, Landmark,
  Map as MapIcon, MapPin, MapPinned, Navigation, Package, Radio, Search, Settings, Shield, ShieldCheck, Smartphone, Star, Truck,
  Undo2, User, UserCog, Users, Wallet, Wrench, type LucideIcon,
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
  /** Verifiers' domains; a verifier with none set may verify both */
  verifierDomains?: { nar: boolean; car: boolean };
  /** Manages the dispatch centre: their own page instead of a service's supervision */
  centreManager?: boolean;
}

/**
 * Registry roles: anyone holding one may open /dashboard for registry work.
 * The registry area of the role groups (./roleGroups.ts) plus admin.
 */
export const REGISTRY_ROLES = ['admin', 'ndaa_admin', 'registrar', 'verifier', 'field_agent'] as const satisfies readonly Role[];

/**
 * Registry dashboard views every staff member may open: their own settings, and
 * the public address search, where the staff search box opens addresses.
 */
export const SHARED_DASHBOARD_VIEWS = ['profile', 'saved-addresses', 'address-search'] as const;

const item = (id: string, label: string, icon: LucideIcon, to: string): StaffMenuItem => ({ id, label, icon, to });

export function buildStaffMenu({
  roles,
  verifierDomains = { nar: true, car: true },
  centreManager = false,
}: StaffMenuInput): StaffMenuArea[] {
  const has = (r: Role) => roles.includes(r);
  const hasAny = (list: readonly Role[]) => list.some(has);

  const admin = has('admin');
  const adminAccess = admin || has('ndaa_admin');
  const registrar = has('registrar');
  const verifier = has('verifier');
  const fieldAgent = has('field_agent');
  // Registry admins run the citizen registry too (car_admin was merged into ndaa_admin)
  const carAdmin = has('ndaa_admin');
  const canVerifyNAR = verifier && verifierDomains.nar;
  const canVerifyCAR = verifier && verifierDomains.car;

  const policeOperator = has('police_operator');
  const policeDispatcher = has('police_dispatcher');
  const policeSupervisor = has('police_supervisor');

  const postalClerk = has('postal_clerk');
  const postalAgent = has('postal_agent');
  const postalDispatcher = has('postal_dispatcher');
  const postalSupervisor = has('postal_supervisor');

  const view = (id: string) => `/dashboard?view=${id}`;
  const areas: StaffMenuArea[] = [];

  // Registry: address work in the national and citizen registries
  if (hasAny(REGISTRY_ROLES)) {
    areas.push({
      key: 'registry',
      label: 'common:staffMenu.registry',
      items: [
        // In the order of the work: decide what waits, then look after what is registered
        (canVerifyNAR || registrar) && item('registry:verification-queue', 'registry:menu.requests', CheckCircle, view('verification-queue')),
        (carAdmin || canVerifyCAR || registrar) &&
          item('registry:residency-verification', 'registry:menu.residency', ShieldCheck, view('residency-verification')),
        registrar && item('registry:address-corrections', 'registry:menu.corrections', Wrench, view('address-corrections')),
        registrar && item('registry:address-publishing', 'registry:menu.publishing', Globe, view('address-publishing')),
        fieldAgent && item('registry:field-visits', 'registry:round.title', MapPinned, view('field-visits')),
        (fieldAgent || registrar) && item('registry:capture-address', 'registry:round.newAddress', Camera, view('capture-address')),
        fieldAgent && item('registry:field-map', 'dashboard:fieldMap.fieldMap', MapPin, view('field-map')),
        carAdmin && item('registry:car-admin', 'dashboard:carAdministration', Users, view('car-admin')),
        // Everyone with address work can look an address up (this used to sit on the Overview page)
        item('registry:address-search', 'dashboard:addressSearch', Search, view('address-search')),
      ].filter(Boolean) as StaffMenuItem[],
    });
  }

  // Administration: accounts, whether the system works, and the registry team
  if (adminAccess) {
    areas.push({
      key: 'administration',
      label: 'common:staffMenu.administration',
      items: [
        // The registry administrator finds the accounts of their staff in the team page
        admin && item('registry:accounts', 'system:menu.accounts', UserCog, view('accounts')),
        admin && item('registry:system-status', 'system:menu.status', Activity, view('system-status')),
        item('registry:registry-team', 'registry:menu.team', Users, view('registry-team')),
      ].filter(Boolean) as StaffMenuItem[],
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
        inPolice && policeOperator && !policeSupervisor && item('emergency:field', 'emergency:myUnit', Radio, tab('field')),
        inPolice && (policeDispatcher || admin) && item('emergency:dispatch', 'emergency:dispatchCenter', Activity, tab('dispatch')),
        inPolice && centreManager && item('emergency:centre', 'emergency:centre.title', Headset, tab('centre')),
        inPolice && ((policeSupervisor && !centreManager) || admin) && item('emergency:supervision', 'emergency:supervision', Users, tab('supervision')),
        // Units, the person's team, officers and police accounts, in one place
        canManageUnits && item('emergency:units-staff', 'dashboard:unitsProfiles.title', Shield, '/units-profiles?tab=units'),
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
        (postalClerk || postalManager) && item('postal:po-boxes', 'postal:poBox.title', Inbox, tab('po-boxes')),
        (postalClerk || postalManager) && item('postal:offices', 'postal:offices.title', Landmark, tab('offices')),
        (postalClerk || postalManager) && item('postal:payments', 'postal:payments.title', Banknote, tab('payments')),
        (postalClerk || postalManager) && item('postal:international', 'postal:international.title', Globe, tab('international')),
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
