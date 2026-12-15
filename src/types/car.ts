// Basic types for Citizen Address Repository (CAR) module

export type AddressKind = 'PRIMARY' | 'SECONDARY' | 'OTHER';
export type AddressScope = 'BUILDING' | 'UNIT';
export type OccupantType = 'OWNER' | 'TENANT' | 'FAMILY' | 'OTHER';
export type AddressStatus = 'SELF_DECLARED' | 'CONFIRMED' | 'REJECTED';

// New household and dependent system types
export type DependentType = 'MINOR' | 'ADULT_STUDENT' | 'ADULT_DISABLED' | 'ELDERLY_PARENT' | 'OTHER_ADULT';

export interface Person {
  id: string;
  auth_user_id: string | null;
  national_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface HouseholdDependent {
  id: string;
  guardian_person_id: string;
  guardian_user_id: string;
  full_name: string;
  date_of_birth: string;
  relationship_to_guardian: string;
  gender?: string | null;
  dependent_type: DependentType;
  dependency_reason?: string | null;
  expected_dependency_end_date?: string | null;
  is_active: boolean;
  reached_majority_age: boolean;
  notified_at_18?: string | null;
  claimed_own_account: boolean;
  claimed_account_user_id?: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  notes?: string | null;
}

export interface CitizenAddress {
  id: string;
  person_id?: string | null;
  dependent_id?: string | null;
  declared_by_guardian?: boolean;
  guardian_person_id?: string | null;
  household_group_id?: string | null;
  address_kind: AddressKind;
  scope: AddressScope;
  uac: string;
  unit_uac: string | null;
  occupant: OccupantType | null;
  status: AddressStatus | null;
  effective_from: string;
  effective_to: string | null;
  source: string | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
  created_by: string | null;
  // Additional fields for admin review
  flagged?: boolean;
  flag_reason?: string | null;
  flagged_at?: string | null;
  flagged_by?: string | null;
  // NAR integration fields (from citizen_address_with_details view)
  street?: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city?: string;
  region?: string;
  country?: string;
  building?: string;
  address_type?: string;
  address_description?: string;
  latitude?: number;
  longitude?: number;
  nar_verified?: boolean;
  nar_public?: boolean;
  // Manual review queue fields
  verification_status?: 'UAC_NOT_FOUND' | 'UAC_UNVERIFIED' | 'UAC_VERIFIED';
}

export interface AddressInput {
  scope: AddressScope;
  uac: string;
  unit_uac?: string;
  effective_from?: string;
}
