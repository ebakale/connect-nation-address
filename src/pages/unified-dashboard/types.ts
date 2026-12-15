// Types and constants.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import type { AddressParts } from '@/lib/addressPlace';


export interface SearchResult {
  uac: string;
  readable: string;
  /** The address's parts, so the map viewer need not guess them from the text */
  parts?: AddressParts;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: string;
  verified: boolean;
}

export interface DashboardStats {
  totalUsers: number;
  activeRoles: number;
  pendingApprovals: number;
  totalAddresses: number;
  verifiedAddresses: number;
  publicAddresses: number;
}

export interface PendingRequest {
  id: string;
  created_at: string;
  country: string;
  region: string;
  city: string;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building?: string | null;
  justification: string;
  status: string;
  profiles: {
    full_name: string;
    email: string;
  };
}
