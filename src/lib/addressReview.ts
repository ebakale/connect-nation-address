// What a reviewer works with: the address requests of their area.
import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';
import type { DuplicateAnalysis } from '@/components/DuplicateAddressDialog';

export type AddressRequestRow = Database['public']['Tables']['address_requests']['Row'];

/** What an organisation said about itself when it registered */
export interface OrganizationDetails {
  organization_name?: string;
  business_category?: string;
  business_registration_number?: string;
  tax_identification_number?: string;
  primary_contact_phone?: string;
  primary_contact_email?: string;
  employee_count?: number;
  customer_capacity?: number;
  is_public_service?: boolean;
  services_offered?: string[];
}

/** An organisation registering itself; a request for a building of shops is an address like any other */
export const isOrganization = (r: Pick<AddressRequestRow, 'address_type'>) => r.address_type === 'business';

export const organizationOf = (r: Pick<AddressRequestRow, 'verification_analysis'>): OrganizationDetails => {
  const analysis = r.verification_analysis as { organization?: OrganizationDetails } | null;
  return analysis?.organization ?? {};
};

export type ApprovalResult = { outcome: 'approved' } | { outcome: 'nearby'; analysis: DuplicateAnalysis };

/** Approves a request, or says which registered addresses are too close to be sure it is another place */
export const approveRequest = async (r: AddressRequestRow, ignoreNearby: boolean): Promise<ApprovalResult> => {
  const args = { p_request_id: r.id, p_ignore_duplicates: ignoreNearby };
  const { data, error } = isOrganization(r)
    ? await supabase.rpc('approve_organization_request', args)
    : await supabase.rpc('approve_address_request_with_duplicate_check', args);
  if (error) throw error;
  const result = data as { success?: boolean; requires_review?: boolean; duplicate_check?: Json; error?: string } | null;
  if (result?.success) return { outcome: 'approved' };
  if (result?.requires_review && result.duplicate_check) return { outcome: 'nearby', analysis: result.duplicate_check as unknown as DuplicateAnalysis };
  throw new Error(result?.error || 'Approval failed');
};
