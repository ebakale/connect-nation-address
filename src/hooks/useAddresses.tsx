import { useState, useEffect, useCallback } from 'react';
import i18n from '@/i18n/config';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useUserRole } from './useUserRole';
import { useToast } from '@/hooks/use-toast';

export interface Address {
  id: string;
  uac: string;
  country: string;
  region: string;
  city: string;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building?: string | null;
  latitude: number;
  longitude: number;
  address_type: string;
  description?: string | null;
  verified: boolean;
  public: boolean;
  flagged?: boolean;
  flag_reason?: string | null;
  photo_url?: string | null;
  created_at: string;
  updated_at: string;
  created_by_authority?: string | null;
  authority_type?: string | null;
  creation_source?: string | null;
}

export interface CreateAddressData {
  country: string;
  region: string;
  city: string;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building?: string;
  latitude: number;
  longitude: number;
  address_type: string;
  description?: string;
  public?: boolean;
  photo?: File;
}

export const useAddresses = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { hasAdminAccess, hasVerifierAccess } = useUserRole();
  const { toast } = useToast();

  const fetchAddresses = async () => {
    console.log('fetchAddresses called - hasVerifierAccess:', hasVerifierAccess, 'hasAdminAccess:', hasAdminAccess);
    if (!hasVerifierAccess && !hasAdminAccess) {
      console.log('No access permissions, returning early');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('addresses')
        .select('id, uac, country, region, city, street, neighbourhood, landmark, building, latitude, longitude, address_type, description, verified, public, flagged, flag_reason, photo_url, created_at, updated_at, created_by_authority, authority_type, creation_source')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAddresses(data as Address[] || []);
    } catch (error) {
      console.error('Error fetching addresses:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.addressesLoadFailed'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createAddress = async (addressData: CreateAddressData): Promise<boolean> => {
    if (!hasVerifierAccess && !hasAdminAccess) {
      toast({
        title: i18n.t('common:notices.noAccessTitle'),
        description: i18n.t('common:notices.noCreatePermission'),
        variant: 'destructive',
      });
      return false;
    }

    try {
      // For NAR addresses, they are created through the approval process
      // This is for direct creation by registrars
      const { error } = await supabase.functions.invoke('request_nar_address_creation', {
        body: addressData
      });

      if (error) throw error;

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.addressRequestSent'),
      });

      await fetchAddresses();
      return true;
    } catch (error) {
      console.error('Error creating address:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.addressCreateFailed'),
        variant: 'destructive',
      });
      return false;
    }
  };

  const searchAddresses = useCallback(async (query: string) => {
    try {
      const { data, error } = await supabase
        .rpc('search_addresses_safely', { search_query: query });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error searching addresses:', error);
      return [];
    }
  }, []);

  const updateAddressStatus = async (addressId: string, updates: { verified?: boolean; public?: boolean }) => {
    if (!hasVerifierAccess) {
      toast({
        title: i18n.t('common:notices.noAccessTitle'),
        description: i18n.t('common:notices.noUpdatePermission'),
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('addresses')
        .update(updates)
        .eq('id', addressId);

      if (error) throw error;

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.addressSaved'),
      });

      await fetchAddresses();
    } catch (error) {
      console.error('Error updating address:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.addressSaveFailed'),
        variant: 'destructive',
      });
    }
  };

  const deleteAddress = async (addressId: string) => {
    if (!hasVerifierAccess) {
      toast({
        title: i18n.t('common:notices.noAccessTitle'),
        description: i18n.t('common:notices.noDeletePermission'),
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('addresses')
        .delete()
        .eq('id', addressId);

      if (error) throw error;

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.addressDeleted'),
      });

      await fetchAddresses();
    } catch (error) {
      console.error('Error deleting address:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.addressDeleteFailed'),
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    if (user && (hasVerifierAccess || hasAdminAccess)) {
      fetchAddresses();
    }
  }, [user, hasVerifierAccess, hasAdminAccess]);

  return {
    addresses,
    loading,
    createAddress,
    searchAddresses,
    updateAddressStatus,
    deleteAddress,
    fetchAddresses
  };
};