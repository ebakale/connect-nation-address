// Staff accounts: who may give which role, which roles need an area, and the
// reads and writes behind the Accounts page. The database and the
// admin-user-operations function enforce the same limits.
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { EMERGENCY_STAFF_ROLE_KEYS, EMERGENCY_STAFF_ROLES, shownRole, storedRole } from './emergencyServices';
import { CITIES_BY_REGION, REGIONS, canonicalCity, canonicalRegion, placeKey } from './places';

export interface Scope { id: string; scope_type: string; scope_value: string }
export interface HeldRole { id: string; role: string; scopes: Scope[] }
export interface Account { userId: string; name: string; email: string; phone: string; organization: string | null; since?: string; roles: HeldRole[] }

/** The roles as people know them, by the area of work they belong to */
export const ROLE_AREAS = {
  registry: ['field_agent', 'verifier', 'registrar', 'ndaa_admin'],
  emergency: EMERGENCY_STAFF_ROLE_KEYS,
  postal: ['postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor'],
  administration: ['admin'],
} as const satisfies Record<string, readonly string[]>;
export type RoleAreaKey = keyof typeof ROLE_AREAS;
export type RoleChoices = Partial<Record<RoleAreaKey, readonly string[]>>;

/** Roles without any page or work of their own: nobody gets them any more */
export const RETIRED_ROLES: readonly string[] = ['partner', 'auditor', 'data_steward', 'support', 'moderator', 'property_claimant'];
/** What everyone with an account has; not shown as a role */
const EVERYONE: readonly string[] = ['citizen', 'user'];

export const areaOfRole = (role: string) =>
  (Object.keys(ROLE_AREAS) as RoleAreaKey[]).find((a) => (ROLE_AREAS[a] as readonly string[]).includes(role));

/** What a role's area can be; roles left out work without one */
type AreaChoice = 'regionOrTown' | 'countryOrTown' | 'town';
const AREA_CHOICE: Record<string, AreaChoice> = {
  field_agent: 'regionOrTown', verifier: 'regionOrTown', registrar: 'regionOrTown',
  police_supervisor: 'countryOrTown', police_dispatcher: 'town',
  postal_dispatcher: 'town', postal_supervisor: 'town',
};
export const areaChoice = (role: string): AreaChoice | undefined => AREA_CHOICE[storedRole(role).role];

export interface Area { scope_type: 'city' | 'region' | 'national'; scope_value: string }
export const WHOLE_COUNTRY: Area = { scope_type: 'national', scope_value: 'GQ' };

/** The areas a role can be given, region by region */
export const areasFor = (role: string) => {
  const kind = areaChoice(role);
  return {
    country: kind === 'countryOrTown',
    regions: REGIONS.map((region) => ({ region, whole: kind === 'regionOrTown', towns: CITIES_BY_REGION[region] as readonly string[] })),
  };
};

/** The area a written place name means for a role, or null if the role cannot have it */
export const areaFromText = (role: string, text: string, wholeCountry: string): Area | null => {
  const kind = areaChoice(role);
  if (kind === 'countryOrTown' && placeKey(text) === placeKey(wholeCountry)) return WHOLE_COUNTRY;
  const town = canonicalCity(text);
  if (town) return { scope_type: 'city', scope_value: town };
  const region = kind === 'regionOrTown' ? canonicalRegion(text) : null;
  return region ? { scope_type: 'region', scope_value: region } : null;
};

/** One role of each kind per person: a firefighter cannot also be a police officer */
export const holdsKind = (roles: readonly HeldRole[], role: string) =>
  roles.some((r) => storedRole(r.role).role === storedRole(role).role);

/** The roles the signed-in person gives out, and whether they look after every account */
export const useRoleChoices = (): { choices: RoleChoices; everyAccount: boolean; allowed: boolean } => {
  const { nationalSupervisorOf, isCentreManager, hasNDAAAccess, hasSystemAdminAccess } = useUserRole();
  if (hasSystemAdminAccess) return { choices: ROLE_AREAS, everyAccount: true, allowed: true };
  // Each area's lead gives that area's roles: the registry administrator, each
  // service's country-wide supervisor, and the centre manager (dispatchers)
  const choices: RoleChoices = {};
  if (hasNDAAAccess) choices.registry = ROLE_AREAS.registry;
  if (nationalSupervisorOf || isCentreManager) {
    choices.emergency = EMERGENCY_STAFF_ROLE_KEYS.filter((key) => key === 'police_dispatcher'
      ? isCentreManager || nationalSupervisorOf === 'police'
      : EMERGENCY_STAFF_ROLES[key].service === nationalSupervisorOf);
  }
  return { choices, everyAccount: false, allowed: Object.keys(choices).length > 0 };
};

/** A role's name and area in the reader's language */
export const useRoleText = () => {
  const { t } = useTranslation(['system', 'emergency', 'registry']);
  const roleName = (role: string) => {
    const area = areaOfRole(role);
    if (area === 'emergency') return t(`emergency:responseServices.roles.${role}`);
    if (area === 'registry') return t(`registry:team.roles.${role}`);
    return t(`system:accounts.roles.${role}`);
  };
  const areaName = (a: { scope_type: string; scope_value: string }) =>
    a.scope_type === 'national' ? t('system:accounts.wholeCountry') : a.scope_value;
  /** Where the role works, and which part of the work when it is only one */
  const scopeText = (role: HeldRole) => role.scopes
    .filter((s) => s.scope_type !== 'verification_domain' || s.scope_value !== 'both')
    .map((s) => (s.scope_type === 'verification_domain' ? t(`system:accounts.domain.${s.scope_value}`) : areaName(s))).join(', ');
  return { roleName, areaName, scopeText };
};

const ROLE_COLUMNS = 'id, user_id, role, service, user_role_metadata!fk_user_role_metadata_user_role(id, scope_type, scope_value)' as const;
interface RoleRow { id: string; user_id: string; role: string; service: string | null; user_role_metadata: Scope[] | null }

const withProfiles = async (rows: RoleRow[], ids: string[]): Promise<Account[]> => {
  const people = new Map<string, Account>();
  // In parts: the ids travel in the address
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('profiles').select('user_id, full_name, email, phone, organization').in('user_id', ids.slice(i, i + 100));
    if (error) throw error;
    for (const p of data ?? []) {
      people.set(p.user_id, { userId: p.user_id, name: p.full_name || p.email || '—', email: p.email ?? '', phone: p.phone ?? '', organization: p.organization, roles: [] });
    }
  }
  for (const r of rows) {
    if (!EVERYONE.includes(r.role)) people.get(r.user_id)?.roles.push({ id: r.id, role: shownRole(r.role, r.service), scopes: r.user_role_metadata ?? [] });
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
};

/** Everyone holding a staff role the reader looks after */
export const loadStaff = async (choices: RoleChoices, everyAccount: boolean): Promise<Account[]> => {
  const { data, error } = await supabase.from('user_roles').select(ROLE_COLUMNS).not('role', 'in', `(${EVERYONE.join(',')})`).limit(5000);
  if (error) throw error;
  const mine = Object.values(choices).flat() as string[];
  const rows = (data as unknown as RoleRow[]).filter((r) => everyAccount || mine.includes(shownRole(r.role, r.service)));
  return withProfiles(rows, [...new Set(rows.map((r) => r.user_id))]);
};

/** Any account by name, email or phone, staff or not (system administrator) */
export const findAccounts = async (words: string): Promise<Account[]> => {
  // These characters mean something else in the filter
  const like = `%${words.replace(/[,()%*\\"]/g, ' ').trim()}%`;
  const { data, error } = await supabase.from('profiles').select('user_id')
    .or(['full_name', 'email', 'phone'].map((c) => `${c}.ilike."${like}"`).join(',')).limit(20);
  if (error) throw error;
  const ids = (data ?? []).map((p) => p.user_id);
  if (ids.length === 0) return [];
  const { data: roles, error: rolesError } = await supabase.from('user_roles').select(ROLE_COLUMNS).in('user_id', ids);
  if (rolesError) throw rolesError;
  return withProfiles(roles as unknown as RoleRow[], ids);
};

/** Which accounts: everyone, those without a staff role, all staff, or some roles (as stored) */
export type AccountList = { show: 'everyone' | 'citizens' | 'staff' } | { show: 'roles'; roles: string[] };
/** The stored roles behind the ones people know: a firefighter is stored as an officer of a service */
export const storedRoles = (roles: readonly string[]) => [...new Set(roles.map((r) => storedRole(r).role))];

interface ListedAccount { user_id: string; full_name: string | null; email: string | null; phone: string | null; organization: string | null; created_at: string; roles: RoleRow[] }
const listed = (p: ListedAccount): Account => ({
  userId: p.user_id, name: p.full_name?.trim() || p.email || '—', email: p.email ?? '', phone: p.phone ?? '', organization: p.organization, since: p.created_at,
  roles: p.roles.map((r) => ({ id: r.id, role: shownRole(r.role, r.service), scopes: r.user_role_metadata ?? [] })),
});

/** Every account or every citizen, by name, with how many there are (system administrator) */
export const listAccounts = async (show: 'everyone' | 'citizens', search: string, limit: number) => {
  const { data, error } = await supabase.rpc('list_accounts', { p_show: show, p_search: search, p_limit: limit });
  if (error) throw error;
  const found = data as unknown as { total: number; everyone: number; citizens: number; accounts: ListedAccount[] };
  return { ...found, accounts: found.accounts.map(listed) };
};

/** The whole list for a file. The database records who asked for it and why */
export const downloadAccounts = async (list: AccountList, name: string, reason: string): Promise<Account[]> => {
  const { data, error } = await supabase.rpc('download_accounts', { p_show: list.show, p_roles: list.show === 'roles' ? list.roles : [], p_list: name, p_reason: reason });
  if (error) throw error;
  return (data as unknown as ListedAccount[]).map(listed);
};

/** People already registered with this name, accents and capitals aside */
export const accountsWithName = async (name: string) => {
  const { data, error } = await supabase.rpc('accounts_with_name', { p_name: name });
  if (error) throw error;
  return data ?? [];
};

/** Calls the account function; its own explanation comes as the error */
const operate = async (body: Record<string, unknown>) => {
  const { error } = await supabase.functions.invoke('admin-user-operations', { body });
  if (!error) return;
  let message = error.message;
  try { message = (await (error as { context?: Response }).context?.json())?.error ?? message; } catch { /* no explanation given */ }
  throw new Error(message);
};

export interface NewAccount { name: string; email: string; phone: string; password: string; role: string; area: Area | null }
export const createAccount = (a: NewAccount) => operate({
  operation: 'createUser',
  userData: { full_name: a.name.trim(), email: a.email.trim(), phone: a.phone.trim() || null, password: a.password, ...storedRole(a.role), ...(a.area ?? {}) },
});
export const updateAccount = (a: Account, data: { name: string; email: string; phone: string; password?: string }) => operate({
  operation: 'updateUser', userId: a.userId,
  data: { full_name: data.name.trim(), email: data.email.trim(), phone: data.phone.trim() || null, organization: a.organization, password: data.password },
});
export const deleteAccount = (userId: string) => operate({ operation: 'deleteUser', userId });

export const giveRole = async (userId: string, role: string, area: Area | null) => {
  const { role: stored, service } = storedRole(role);
  const { data, error } = await supabase.from('user_roles')
    .insert({ user_id: userId, role: stored as 'admin', ...(service ? { service } : {}) }).select('id').single();
  if (error) throw error;
  if (!area) return;
  const { error: failed } = await supabase.from('user_role_metadata').insert({ user_role_id: data.id, ...area });
  if (failed) {
    // A role without its area would cover the whole country
    await supabase.from('user_roles').delete().eq('id', data.id);
    throw failed;
  }
};

/** The new area first: in between, a role without one would cover the whole country */
export const changeArea = async (held: HeldRole, area: Area) => {
  const { error } = await supabase.from('user_role_metadata').insert({ user_role_id: held.id, ...area });
  if (error) throw error;
  const old = held.scopes.filter((s) => s.scope_type !== 'verification_domain').map((s) => s.id);
  if (old.length === 0) return;
  const { error: failed } = await supabase.from('user_role_metadata').delete().in('id', old);
  if (failed) throw failed;
};

export const removeRole = async (id: string) => {
  const { error } = await supabase.from('user_roles').delete().eq('id', id);
  if (error) throw error;
};

/** A password easy to dictate: no letters or digits that look alike */
export const newPassword = () => {
  const signs = 'abcdefghjkmnpqrstuvwxyz23456789';
  const picked = [...crypto.getRandomValues(new Uint32Array(12))].map((n) => signs[n % signs.length]).join('');
  return `${picked.slice(0, 4)}-${picked.slice(4, 8)}-${picked.slice(8)}`;
};
