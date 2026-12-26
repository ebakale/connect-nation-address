import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { reviewScopeFilter, useReviewScope } from "@/lib/reviewScope";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AddressRequestApproval } from "./AddressRequestApproval";
import { AutoVerificationTools } from "./AutoVerificationTools";
import { RejectedAddressesPanel } from "./RejectedAddressesPanel";
import { PendingUnits, usePendingUnits, useWaitingHomes } from "./AddressUnits";
import { BusinessAddressRequestCard } from "./BusinessAddressRequestCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckSquare, Zap, XCircle, AlertTriangle, Building2, DoorOpen } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';

interface AddressRequest {
  id: string;
  requester_id?: string;
  latitude: number;
  longitude: number;
  street: string;
  city: string;
  region: string;
  country: string;
  building?: string;
  address_type: string;
  description?: string;
  photo_url?: string;
  justification: string;
  created_at: string;
  flagged?: boolean;
  flag_reason?: string;
  flagged_by?: string;
  flagged_at?: string;
  requires_manual_review?: boolean;
  verification_analysis?: any;
  verification_recommendations?: string[];
}

export function AddressRequestApprovalPanel() {
  const { t } = useTranslation('address');
  const { loading: roleLoading } = useUserRole();
  const [addressRequests, setAddressRequests] = useState<AddressRequest[]>([]);
  const [manualReviewRequests, setManualReviewRequests] = useState<AddressRequest[]>([]);
  const [businessRequests, setBusinessRequests] = useState<AddressRequest[]>([]);
  const [loading, setLoading] = useState(true);
  // ?request=<id> (from My work): open the tab that holds that request
  const [params] = useSearchParams();
  const linkedRequest = params.get('request');
  // ?units=1 (also from My work): the homes in buildings waiting to be checked
  const [tab, setTab] = useState(params.has('units') ? 'units' : 'requests');
  const pendingUnits = (usePendingUnits().data?.length ?? 0) + (useWaitingHomes().data?.length ?? 0);
  useEffect(() => {
    if (!linkedRequest) return;
    if (manualReviewRequests.some((r) => r.id === linkedRequest)) setTab('manual-review');
    else if (businessRequests.some((r) => r.id === linkedRequest)) setTab('business');
    else if (addressRequests.some((r) => r.id === linkedRequest)) setTab('requests');
  }, [linkedRequest, addressRequests, manualReviewRequests, businessRequests]);

  // The reviewer's own area, from their verifier or registrar role (src/lib/reviewScope.ts)
  const { scope, ready: scopeReady } = useReviewScope();
  const scopeFilter = reviewScopeFilter(scope);

  const fetchAddressRequests = async () => {
    try {
      let query = supabase
        .from('address_requests')
        .select('*')
        .eq('status', 'pending');
      if (scopeFilter) query = query.or(scopeFilter);

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      
      // Filter requests for different tabs
      const allRequests = (data || []) as AddressRequest[];
      
      
      // Separate business requests (including commercial and institutional)
      const businessData = allRequests.filter((request) => 
        request.address_type === 'business' || 
        request.address_type === 'commercial' || 
        request.address_type === 'institutional'
      );
      
      // Regular address requests (non-business, not flagged)
      const filteredRequests = allRequests.filter((request) => 
        request.address_type !== 'business' &&
        request.address_type !== 'commercial' &&
        request.address_type !== 'institutional' &&
        !request.flagged
      );
      
      // Manual review requests (non-business, flagged only)
      const manualReviewData = allRequests.filter((request) => 
        request.address_type !== 'business' &&
        request.address_type !== 'commercial' &&
        request.address_type !== 'institutional' &&
        request.flagged
      );
      
      console.log(`Categorized: ${filteredRequests.length} regular, ${manualReviewData.length} manual review, ${businessData.length} business`);
      
      setAddressRequests(filteredRequests);
      setManualReviewRequests(manualReviewData);
      setBusinessRequests(businessData);
    } catch (error) {
      console.error('Error fetching address requests:', error);
      toast.error(t('failedToLoadRequests'));
    }
  };

  const fetchData = async () => {
    setLoading(true);
    await fetchAddressRequests();
    setLoading(false);
  };

  useEffect(() => {
    if (!roleLoading && scopeReady) {
      fetchData();
    }
  }, [roleLoading, scopeReady, scopeFilter]);

  if (loading) {
    return <div>{t('loadingAddressRequests')}</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('addressRequestApprovalPanel')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-6 gap-1">
              <TabsTrigger value="requests" className="relative flex-col sm:flex-row text-xs sm:text-sm">
                <CheckSquare className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('pendingRequests')}</span>
                <span className="sm:hidden">{t('pendingShort')}</span>
                {addressRequests.length > 0 && (
                  <Badge 
                    variant="secondary" 
                    className="ml-0 sm:ml-2 mt-1 sm:mt-0 h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs"
                  >
                    {addressRequests.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="manual-review" className="relative flex-col sm:flex-row text-xs sm:text-sm">
                <AlertTriangle className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('manualReview')}</span>
                <span className="sm:hidden">{t('reviewShort')}</span>
                {manualReviewRequests.length > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="ml-0 sm:ml-2 mt-1 sm:mt-0 h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs"
                  >
                    {manualReviewRequests.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="auto-verify" className="flex-col sm:flex-row text-xs sm:text-sm">
                <Zap className="h-4 w-4 sm:mr-2" />
                <span>{t('addressCheck.title')}</span>
              </TabsTrigger>
              <TabsTrigger value="business" className="relative flex-col sm:flex-row text-xs sm:text-sm">
                <Building2 className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('businessRequests')}</span>
                <span className="sm:hidden">{t('business')}</span>
                {businessRequests.length > 0 && (
                  <Badge 
                    variant="secondary" 
                    className="ml-0 sm:ml-2 mt-1 sm:mt-0 h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs bg-gold/10 text-gold"
                  >
                    {businessRequests.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="units" className="relative flex-col sm:flex-row text-xs sm:text-sm">
                <DoorOpen className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('units.tab')}</span>
                <span className="sm:hidden">{t('units.tabShort')}</span>
                {pendingUnits > 0 && (
                  <Badge variant="secondary" className="ml-0 sm:ml-2 mt-1 sm:mt-0 h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs">{pendingUnits}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex-col sm:flex-row text-xs sm:text-sm">
                <XCircle className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t('rejected')}</span>
                <span className="sm:hidden">{t('rejectedShort')}</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="requests" className="mt-6">
              <AddressRequestApproval 
                requests={addressRequests} 
                onUpdate={fetchAddressRequests} 
              />
            </TabsContent>
            
            <TabsContent value="manual-review" className="mt-6">
              <AddressRequestApproval 
                requests={manualReviewRequests} 
                onUpdate={fetchAddressRequests} 
              />
            </TabsContent>
            
            <TabsContent value="auto-verify" className="mt-6">
              <AutoVerificationTools onUpdate={fetchAddressRequests} />
            </TabsContent>
            
            <TabsContent value="business" className="mt-6">
              {businessRequests.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('noBusinessRequests')}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {businessRequests.map((request) => (
                    <BusinessAddressRequestCard
                      key={request.id}
                      request={request}
                      onUpdate={fetchAddressRequests}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="units" className="mt-6">
              <PendingUnits />
            </TabsContent>

            <TabsContent value="rejected" className="mt-6">
              <RejectedAddressesPanel onUpdate={fetchData} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}