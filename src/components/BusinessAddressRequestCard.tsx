import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, MapPin, Building2, Phone, Mail, Users, Clock, Accessibility, Eye, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { readAddressCheck } from '@/lib/addressCheck';
import { AddressCheckResult } from '@/components/AddressCheckResult';
import { DuplicateAddressDialog } from "./DuplicateAddressDialog";
import { AddressMapDialog } from "./AddressMapDialog";
import { formatPlace } from '@/lib/addressPlace';
import { formatUnit } from '@/lib/units';
import { isInstitution } from '@/lib/organizations';
import { RequestDocument } from './RequestDocument';

interface BusinessAddressRequest {
  id: string;
  requester_id?: string;
  latitude: number | null;
  longitude: number | null;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  country: string;
  building?: string;
  address_type: string;
  description?: string;
  photo_url?: string;
  proof_path?: string | null;
  proof_of_ownership_url?: string | null;
  /** The registered building it says it is in, and its floor and door */
  requested_building_uac?: string | null;
  requested_unit?: string | null;
  justification: string;
  created_at: string;
  verification_analysis?: any;
  auto_verification_analysis?: unknown;
}

interface BusinessAddressRequestCardProps {
  request: BusinessAddressRequest;
  onUpdate: () => void;
}

export function BusinessAddressRequestCard({ request, onUpdate }: BusinessAddressRequestCardProps) {
  const { t } = useTranslation(['address', 'business']);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [duplicateAnalysis, setDuplicateAnalysis] = useState<any>(null);
  const [showMapDialog, setShowMapDialog] = useState(false);
  const [isAutoVerifying, setIsAutoVerifying] = useState(false);

  const orgData = request.verification_analysis?.organization || {};
  
  // Check if business metadata is complete
  const hasCompleteMetadata = 
    orgData && 
    orgData.organization_name && 
    orgData.organization_name.trim() !== '' &&
    orgData.business_category &&
    orgData.business_category.trim() !== '';

  const handleApprove = async (ignoreDuplicates = false) => {
    // Validate metadata before attempting approval
    if (!hasCompleteMetadata) {
      toast.error(t('business:approval.incompleteBusinessMetadata'));
      return;
    }
    
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.rpc('approve_organization_request', {
        p_request_id: request.id,
        p_ignore_duplicates: ignoreDuplicates
      });

      if (error) throw error;

      const result = data as { 
        success: boolean; 
        error?: string; 
        address_id?: string;
        requires_review?: boolean;
        duplicate_check?: any;
      };
      
      if (result?.requires_review && result?.duplicate_check) {
        setDuplicateAnalysis(result.duplicate_check);
        setShowDuplicateDialog(true);
        setIsProcessing(false);
        return;
      }

      if (result?.success) {
        toast.success(t('business:approval.approvalSuccess'));
        onUpdate();
      } else {
        toast.error(result?.error || t('address:approvalFailed'));
      }
    } catch (error) {
      console.error('Error approving business address:', error);
      toast.error(t('address:approvalError'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProceedWithDuplicates = () => {
    setShowDuplicateDialog(false);
    handleApprove(true);
  };

  // The shop or office is inside a building that already has its code
  const handleApproveAsUnit = async (uac: string, unit: string | null) => {
    setShowDuplicateDialog(false);
    setIsProcessing(true);
    const { error } = await supabase.rpc('approve_request_as_unit', { p_request_id: request.id, p_uac: uac, p_unit: unit });
    setIsProcessing(false);
    if (error) {
      console.error('Business not approved as a unit:', error);
      toast.error(t('address:approvalError'));
      return;
    }
    toast.success(t('address:units.approvedAsUnit'));
    onUpdate();
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error(t('pleaseProvideReason'));
      return;
    }

    setIsProcessing(true);
    try {
      const { error } = await supabase.rpc('reject_address_request_with_feedback', {
        p_request_id: request.id,
        p_rejection_reason: rejectionReason
      });

      if (error) throw error;

      toast.success(t('requestRejected'));
      setShowRejectDialog(false);
      onUpdate();
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error(t('rejectionError'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAutoVerify = async () => {
    setIsAutoVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('auto-verify-address', {
        body: { requestId: request.id, mode: 'single' }
      });

      if (error) throw error;

      toast.success(t('address:addressCheck.done', { level: readAddressCheck(data?.check) ? t(`address:addressCheck.levels.${readAddressCheck(data?.check)!.level}`) : '' }));
      onUpdate(); // Refresh to show updated analysis
    } catch (error) {
      console.error('Error auto-verifying:', error);
      toast.error(t('address:addressCheck.failed'));
    } finally {
      setIsAutoVerifying(false);
    }
  };

  return (
    <>
      <Card className="border-l-4 border-l-gold">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="h-5 w-5 text-gold" />
                <CardTitle className="text-lg break-words">
                  {orgData.organization_name || t('business:approval.unknownBusiness')}
                </CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="bg-gold/10 text-gold">
                  {t('business:approval.business')}
                </Badge>
                {orgData.business_category && (
                  <Badge variant="outline">{t(`business:categories.${String(orgData.business_category).toUpperCase()}`, { defaultValue: orgData.business_category })}</Badge>
                )}
                {orgData.is_public_service && (
                  <Badge variant="default">{t('business:approval.publicService')}</Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Location */}
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-1 flex-shrink-0 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="text-sm break-words">
                  {formatPlace(request)}, {request.city}, {request.region}
                </p>
                {request.requested_unit && <p className="text-sm font-medium">{formatUnit(request.requested_unit, t)}</p>}
                {request.requested_building_uac && (
                  <p className="text-xs text-muted-foreground">
                    {t('business:form.inBuilding')} <span className="break-all font-mono">{request.requested_building_uac}</span>
                    {!request.requested_unit && ` · ${t('address:entireBuilding')}`}
                  </p>
                )}
                {request.latitude !== null && request.longitude !== null && (
                  <p className="text-xs text-muted-foreground">
                    {request.latitude.toFixed(6)}, {request.longitude.toFixed(6)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Business Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {orgData.primary_contact_phone && (
              <div className="flex items-center gap-2 min-w-0">
                <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="break-all">{orgData.primary_contact_phone}</span>
              </div>
            )}
            {orgData.primary_contact_email && (
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="break-all">{orgData.primary_contact_email}</span>
              </div>
            )}
            {orgData.employee_count && (
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{orgData.employee_count} {t('business:approval.employees')}</span>
              </div>
            )}
            {orgData.customer_capacity && (
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{t('business:approval.capacity')}: {orgData.customer_capacity}</span>
              </div>
            )}
          </div>

          {/* Features */}
          <div className="flex flex-wrap gap-2">
            {orgData.parking_available && (
              <Badge variant="outline" className="text-xs">
                🅿️ {t('business:approval.parking')} {orgData.parking_capacity && `(${orgData.parking_capacity})`}
              </Badge>
            )}
            {orgData.wheelchair_accessible && (
              <Badge variant="outline" className="text-xs">
                <Accessibility className="h-3 w-3 mr-1" />
                {t('business:approval.accessible')}
              </Badge>
            )}
            {orgData.appointment_required && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                {t('business:approval.appointmentRequired')}
              </Badge>
            )}
          </div>

          {/* Services */}
          {orgData.services_offered && orgData.services_offered.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm font-medium">{t('business:approval.servicesOffered')}:</p>
              <div className="flex flex-wrap gap-1">
                {orgData.services_offered.map((service: string, idx: number) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {service}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Justification */}
          {request.justification && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium mb-1">{t('justification')}:</p>
              <p className="text-sm text-muted-foreground break-words">{request.justification}</p>
            </div>
          )}

          {request.photo_url?.startsWith('https://') && (
            <a href={request.photo_url} target="_blank" rel="noopener noreferrer">
              <img src={request.photo_url} alt={t('business:form.photo')} className="max-h-48 rounded-md object-cover" />
            </a>
          )}

          <RequestDocument request={request}
            check={t(isInstitution(orgData.business_category) ? 'address:proof.checkInstitution' : 'address:proof.checkBusiness')} />

          {/* Rule check (verification_analysis holds the organisation details, not a check) */}
          {readAddressCheck(request.auto_verification_analysis) && (
            <AddressCheckResult check={readAddressCheck(request.auto_verification_analysis)!} />
          )}

          {/* Actions */}
          {/* Warning if metadata is incomplete */}
          {!hasCompleteMetadata && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950 rounded-md border border-amber-200 dark:border-amber-800">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-1">
                ⚠️ {t('business:approval.incompleteMetadataWarning')}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {t('business:approval.incompleteMetadataMessage')}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                onClick={() => (request.requested_building_uac
                  ? handleApproveAsUnit(request.requested_building_uac, request.requested_unit ?? null)
                  : handleApprove(false))}
                disabled={isProcessing || !hasCompleteMetadata}
                className="flex-1 bg-gold hover:bg-gold/90"
                title={!hasCompleteMetadata ? t('business:approval.cannotApproveIncomplete') : ''}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {t('business:approval.approveBusiness')}
              </Button>
              <Button
                onClick={() => setShowRejectDialog(true)}
                disabled={isProcessing}
                variant="destructive"
                className="flex-1"
              >
                <XCircle className="h-4 w-4 mr-2" />
                {t('address:reject')}
              </Button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                onClick={handleAutoVerify}
                disabled={isProcessing || isAutoVerifying}
                variant="outline"
                className="flex-1"
              >
                <Zap className="h-4 w-4 mr-2" />
                {isAutoVerifying ? t('address:addressCheck.running') : t('address:addressCheck.run')}
              </Button>
              <Button
                onClick={() => setShowMapDialog(true)}
                disabled={request.latitude === null}
                variant="outline"
                className="flex-1"
              >
                <MapPin className="h-4 w-4 mr-2" />
                {t('address:viewOnMap')}
              </Button>
              <Button
                onClick={() => setShowDetails(true)}
                variant="outline"
                className="flex-1"
              >
                <Eye className="h-4 w-4 mr-2" />
                {t('business:approval.viewDetails')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Duplicate Dialog */}
      {duplicateAnalysis && (
        <DuplicateAddressDialog
          isOpen={showDuplicateDialog}
          onClose={() => setShowDuplicateDialog(false)}
          duplicateAnalysis={duplicateAnalysis}
          onProceedAnyway={handleProceedWithDuplicates}
          onApproveAsUnit={handleApproveAsUnit}
          requestedUnit={request.requested_unit}
          requestCoordinates={request.latitude !== null && request.longitude !== null ? { lat: request.latitude, lng: request.longitude } : undefined}
          actionLabel={t('address:duplicates.proceedAnyway')}
        />
      )}

      {/* Map Dialog */}
      {request.latitude !== null && request.longitude !== null && <AddressMapDialog
        isOpen={showMapDialog}
        onClose={() => setShowMapDialog(false)}
        address={{
          id: request.id,
          latitude: request.latitude,
          longitude: request.longitude,
          street: request.street,
          neighbourhood: request.neighbourhood,
          landmark: request.landmark,
          city: request.city,
          region: request.region,
          country: request.country,
          building: request.building
        }}
      />}

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('business:approval.rejectBusinessRequest')}</DialogTitle>
            <DialogDescription>{t('address:provideReasonForRejection')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={t('address:enterRejectionReason')}
              rows={4}
            />
            <div className="flex gap-2 justify-end">
              <Button onClick={() => setShowRejectDialog(false)} variant="outline">
                {t('address:cancel')}
              </Button>
              <Button onClick={handleReject} disabled={isProcessing} variant="destructive">
                {t('address:confirmReject')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('business:approval.businessDetails')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">{t('business:approval.organizationInfo')}</h4>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-muted-foreground">{t('business:approval.name')}:</dt>
                <dd>{orgData.organization_name}</dd>
                <dt className="text-muted-foreground">{t('business:approval.category')}:</dt>
                <dd>{orgData.business_category}</dd>
                {orgData.business_registration_number && (
                  <>
                    <dt className="text-muted-foreground">{t('business:approval.registrationNumber')}:</dt>
                    <dd>{orgData.business_registration_number}</dd>
                  </>
                )}
                {orgData.tax_identification_number && (
                  <>
                    <dt className="text-muted-foreground">{t('business:approval.taxId')}:</dt>
                    <dd>{orgData.tax_identification_number}</dd>
                  </>
                )}
              </dl>
            </div>
            
            {request.photo_url && (
              <div>
                <h4 className="font-semibold mb-2">{t('address:photo')}</h4>
                <img src={request.photo_url} alt="Business" className="w-full rounded-md" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
