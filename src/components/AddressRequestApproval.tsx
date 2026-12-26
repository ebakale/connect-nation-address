import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { FieldVisitPanel } from "@/components/FieldVisitPanel";
import type { FieldVisitFields } from "@/lib/fieldVisit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, User, Building, Calendar, CheckCircle, Zap, Eye, Edit, AlertTriangle, Info, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AddressRejectionDialog } from "./AddressRejectionDialog";
import { AddressMapDialog } from "./AddressMapDialog";
import { DuplicateAddressDialog } from "./DuplicateAddressDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTranslation } from 'react-i18next';
import { formatPlace } from '@/lib/addressPlace';
import { AddressPlaceFields } from "@/components/AddressPlaceFields";
import { hasStreetOrLandmark, placeForSaving } from "@/lib/addressPlace";
import { isOldAutoCheck, readAddressCheck } from "@/lib/addressCheck";
import { AddressCheckResult } from "@/components/AddressCheckResult";

import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
interface AddressRequest extends FieldVisitFields {
  id: string;
  requester_id?: string;
  latitude: number;
  longitude: number;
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
  justification: string;
  created_at: string;
  flagged?: boolean;
  flag_reason?: string;
  flagged_by?: string;
  flagged_at?: string;
  requires_manual_review?: boolean;
  verification_analysis?: any;
  verification_recommendations?: string[];
  auto_verification_analysis?: unknown;
}

// The analysis to show: not one written by the old automatic AI check
const analysisOf = (r: AddressRequest) => (isOldAutoCheck(r.verification_analysis) ? null : r.verification_analysis);

type EditableRequest = AddressRequest;

interface AddressRequestApprovalProps {
  requests: AddressRequest[];
  onUpdate: () => void;
}

// Helper function to translate recommendations
const translateRecommendation = (recommendation: string, t: any): string => {
  // Define mapping patterns for common recommendations
  const patterns = [
    { 
      pattern: /Invalid coordinate format/i, 
      key: 'recommendations.invalidCoordinateFormat' 
    },
    { 
      pattern: /Coordinates appear to be in water/i, 
      key: 'recommendations.coordinatesInWater' 
    },
    { 
      pattern: /Location may not be accessible/i, 
      key: 'recommendations.locationNotAccessible' 
    },
    { 
      pattern: /Low coordinate precision/i, 
      key: 'recommendations.lowCoordinatePrecision' 
    },
    { 
      pattern: /Address information doesn't match coordinate location/i, 
      key: 'recommendations.addressCoordinateMismatch' 
    },
    { 
      pattern: /Low confidence in reverse geocoding/i, 
      key: 'recommendations.lowReverseGeocodingConfidence' 
    },
    { 
      pattern: /Coordinates don't match the specified country/i, 
      key: 'recommendations.coordinatesCountryMismatch' 
    },
    { 
      pattern: /Coordinates appear accurate and consistent/i, 
      key: 'recommendations.coordinatesAccurate' 
    },
    { 
      pattern: /Consider taking a higher resolution photo/i, 
      key: 'recommendations.takeHigherResolution' 
    },
    { 
      pattern: /Image appears too dark/i, 
      key: 'recommendations.imageTooTooDark' 
    },
    { 
      pattern: /Image appears blurry/i, 
      key: 'recommendations.imageBlurry' 
    },
    { 
      pattern: /Include identifiable features/i, 
      key: 'recommendations.includeIdentifiableFeatures' 
    },
    { 
      pattern: /Enable location services/i, 
      key: 'recommendations.enableLocationServices' 
    },
    { 
      pattern: /Photo quality is excellent/i, 
      key: 'recommendations.photoQualityExcellent' 
    },
    { 
      pattern: /Invalid coordinate range detected/i, 
      key: 'recommendations.invalidCoordinateRange' 
    },
    { 
      pattern: /Incomplete address information/i, 
      key: 'recommendations.incompleteAddressInfo' 
    },
    { 
      pattern: /Missing description or justification/i, 
      key: 'recommendations.missingDescriptionJustification' 
    },
    { 
      pattern: /Found (\d+) addresses with similar coordinates/i, 
      key: 'recommendations.similarCoordinatesFound',
      extractData: (match: RegExpMatchArray) => ({ count: match[1] })
    },
    { 
      pattern: /Found (\d+) addresses with identical street address/i, 
      key: 'recommendations.identicalAddressFound',
      extractData: (match: RegExpMatchArray) => ({ count: match[1] })
    },
    { 
      pattern: /Photo location is (\d+)m from expected address location/i, 
      key: 'recommendations.photoLocationDistance',
      extractData: (match: RegExpMatchArray) => ({ distance: match[1] })
    }
  ];

  // Try to match and translate known patterns
  for (const { pattern, key, extractData } of patterns) {
    const match = recommendation.match(pattern);
    if (match) {
      if (extractData) {
        const data = extractData(match);
        return t(key, data);
      }
      return t(key);
    }
  }

  // Return original recommendation if no pattern matches
  return recommendation;
};

export function AddressRequestApproval({ requests, onUpdate }: AddressRequestApprovalProps) {
  const { t } = useTranslation('address');
  const [processing, setProcessing] = useState<string | null>(null);
  const [autoVerifying, setAutoVerifying] = useState<string | null>(null);
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<AddressRequest | null>(null);
  const [mapDialogOpen, setMapDialogOpen] = useState(false);
  const [selectedMapAddress, setSelectedMapAddress] = useState<AddressRequest | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<EditableRequest | null>(null);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [duplicateAnalysis, setDuplicateAnalysis] = useState<any>(null);
  const [pendingApproval, setPendingApproval] = useState<{requestId: string, updatedData?: Partial<AddressRequest>} | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const requestsPerPage = 5;
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  // ?request=<id> (from My work): turn to that request's page, open it and bring it into view
  const linkedRequest = useSearchParams()[0].get('request');
  const openedLink = useRef<string | null>(null);
  useEffect(() => {
    if (!linkedRequest || openedLink.current === linkedRequest) return;
    const index = requests.findIndex((r) => r.id === linkedRequest);
    if (index < 0) return;
    openedLink.current = linkedRequest;
    setCurrentPage(Math.floor(index / requestsPerPage) + 1);
    setExpandedCards((prev) => new Set(prev).add(linkedRequest));
    requestAnimationFrame(() => document.getElementById(`request-${linkedRequest}`)?.scrollIntoView({ block: 'center' }));
  }, [linkedRequest, requests]);

  // Calculate pagination
  const totalPages = Math.ceil(requests.length / requestsPerPage);
  const startIndex = (currentPage - 1) * requestsPerPage;
  const paginatedRequests = requests.slice(startIndex, startIndex + requestsPerPage);

  const handleApprove = async (requestId: string, updatedData?: Partial<AddressRequest>, ignoreDuplicates = false) => {
    setProcessing(requestId);
    try {
      // If there are updates, apply them first
      if (updatedData) {
        const { error: updateError } = await supabase
          .from('address_requests')
          .update({
            ...placeForSaving(updatedData),
            city: updatedData.city,
            region: updatedData.region,
            country: updatedData.country,
            building: updatedData.building,
            address_type: updatedData.address_type,
            description: updatedData.description,
            latitude: updatedData.latitude,
            longitude: updatedData.longitude,
          })
          .eq('id', requestId);

        if (updateError) throw updateError;
      }

      const { data, error } = await supabase.rpc('approve_address_request_with_duplicate_check', {
        p_request_id: requestId,
        p_ignore_duplicates: ignoreDuplicates
      });

      if (error) throw error;

      const result = data as any;
      if (result?.success) {
        toast.success(t('approvedSuccessfully'));
        onUpdate();
      } else if (result?.requires_review) {
        // Show duplicate analysis dialog
        setDuplicateAnalysis(result.duplicate_check);
        setPendingApproval({ requestId, updatedData });
        setDuplicateDialogOpen(true);
      } else {
        throw new Error(result?.error || 'Approval failed');
      }
    } catch (error) {
      console.error('Error approving request:', error);
      toast.error(t('failedToApprove'));
    } finally {
      setProcessing(null);
    }
  };

  const handleProceedWithDuplicates = async () => {
    if (!pendingApproval) return;
    
    setDuplicateDialogOpen(false);
    setDuplicateAnalysis(null);
    
    // Retry with ignore duplicates flag
    await handleApprove(pendingApproval.requestId, pendingApproval.updatedData, true);
    setPendingApproval(null);
  };

  // The request is a home inside a building that already has its code
  const handleApproveAsUnit = async (uac: string, unit: string) => {
    if (!pendingApproval) return;
    const { requestId } = pendingApproval;
    setDuplicateDialogOpen(false);
    setProcessing(requestId);
    const { error } = await supabase.rpc('approve_request_as_unit', { p_request_id: requestId, p_uac: uac, p_unit: unit });
    setProcessing(null);
    if (error) {
      console.error('Request not approved as a unit:', error);
      toast.error(t('failedToApprove'));
      return;
    }
    toast.success(t('units.approvedAsUnit'));
    setDuplicateAnalysis(null);
    setPendingApproval(null);
    onUpdate();
  };

  const handleCancelDuplicateApproval = () => {
    setDuplicateDialogOpen(false);
    setDuplicateAnalysis(null);
    setPendingApproval(null);
  };

  // The request the duplicate dialog is about
  const duplicateRequest = requests.find((r) => r.id === pendingApproval?.requestId);

  const handleViewOnMap = (request: AddressRequest) => {
    setSelectedMapAddress(request);
    setMapDialogOpen(true);
  };

  const handleEdit = (request: AddressRequest) => {
    setEditingRequest({ ...request });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = (updatedRequest: EditableRequest) => {
    setEditDialogOpen(false);
    // Approve with the updated data
    handleApprove(updatedRequest.id, updatedRequest);
  };

  const handleReject = (request: AddressRequest) => {
    setSelectedRequestId(request.id);
    setSelectedRequest(request);
    setRejectionDialogOpen(true);
  };

  const handleRejectWithFeedback = async (reason: string, notes?: string) => {
    if (!selectedRequestId) return;

    try {
      const { error } = await supabase.rpc('reject_address_request_with_feedback', {
        p_request_id: selectedRequestId,
        p_rejection_reason: reason,
        p_rejection_notes: notes
      });

      if (error) throw error;

      toast.success(t('rejectedWithFeedback'));
      onUpdate();
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error(t('failedToReject'));
    } finally {
      setRejectionDialogOpen(false);
      setSelectedRequestId(null);
    }
  };

  const handleAutoVerify = async (requestId: string) => {
    setAutoVerifying(requestId);
    try {
      const { data, error } = await supabase.functions.invoke('auto-verify-address', {
        body: { requestId, mode: 'single' }
      });

      if (error) throw error;

      const level = readAddressCheck(data?.check)?.level;
      toast.success(t('addressCheck.done', { level: level ? t(`addressCheck.levels.${level}`) : '' }));
      onUpdate();
    } catch (error) {
      console.error('Auto-verification failed:', error);
      toast.error(t('addressCheck.failed'));
    } finally {
      setAutoVerifying(null);
    }
  };

  const toggleCardExpansion = (requestId: string) => {
    setExpandedCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(requestId)) {
        newSet.delete(requestId);
      } else {
        newSet.add(requestId);
      }
      return newSet;
    });
  };

  if (requests.length === 0) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t('noPendingRequests')}</h3>
        <p className="text-muted-foreground">{t('allRequestsProcessed')}</p>
      </div>
    );
  }

  return (
    <>
      {/* Results count and pagination info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
        <span>
          {t('showingResults', { start: startIndex + 1, end: Math.min(startIndex + requestsPerPage, requests.length), total: requests.length })}
        </span>
        {totalPages > 1 && (
          <span>
            {t('pageInfo', { current: currentPage, total: totalPages })}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {paginatedRequests.map((request) => {
          const isExpanded = expandedCards.has(request.id);
          return (
            <Card key={request.id} id={`request-${request.id}`} className={cn("border-l-4 border-l-yellow-500 transition-all duration-200 hover:shadow-md", linkedRequest === request.id && "ring-2 ring-primary")}>
              <CardHeader 
                className="cursor-pointer transition-colors duration-200 hover:bg-muted/50"
                onClick={() => toggleCardExpansion(request.id)}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-sm whitespace-nowrap">{t('addressRequest')}</CardTitle>
                      <div className="transition-transform duration-200">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-700 text-xs w-fit">
                    {t('pendingApproval')}
                  </Badge>
                </div>
                
                {/* Compact view when collapsed */}
                {!isExpanded && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3 w-3" />
                      <span>
                        {request.building && `${request.building}, `}
                        {formatPlace(request)}, {request.city}
                      </span>
                    </div>
                  </div>
                )}
              </CardHeader>
            {isExpanded && (
              <CardContent className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{t('location')}</span>
                  </div>
                  <p className="text-sm pl-6">
                    {request.building && `${request.building}, `}
                    {formatPlace(request)}, {request.city}, {request.region}, {request.country}
                  </p>
                  <p className="text-xs text-muted-foreground pl-6">
                    {request.latitude}, {request.longitude}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{t('typeLabel')}</span>
                  </div>
                   <p className="text-sm ml-6 capitalize whitespace-nowrap">{(() => {
                     const v = request.address_type as string | undefined;
                     const hasBraces = v ? v.includes('{{') || v.includes('}}') : false;
                     const cleaned = v ? v.replace(/[{}]/g, '').trim() : '';
                     const safe = !v || hasBraces || cleaned.toLowerCase() === 'type' || cleaned === '' ? t('addressTypes.unknown') : cleaned;
                     return safe;
                   })()}</p>
                </div>
              </div>

              {request.description && (
                <div className="space-y-2">
                  <span className="text-sm font-medium">{t('description')}</span>
                  <p className="text-sm text-muted-foreground">{request.description}</p>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-sm font-medium">{t('justification')}</span>
                <p className="text-sm text-muted-foreground">{request.justification}</p>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>{t('submittedOn', { date: new Date(request.created_at).toLocaleDateString() })}</span>
                <User className="h-3 w-3 ml-4" />
                <span>{t('userId', { id: request.requester_id ? request.requester_id.slice(0, 8) : 'N/A' })}</span>
              </div>

              {request.photo_url && (
                <div className="space-y-2">
                  <span className="text-sm font-medium">{t('photo')}</span>
                  <img 
                    src={request.photo_url} 
                    alt={t('addressVerificationPhoto')}
                    className="w-full h-48 object-cover rounded-lg border"
                  />
                </div>
              )}

              {/* Verification Analysis Section */}
              {(request.flagged || request.requires_manual_review || analysisOf(request) || readAddressCheck(request.auto_verification_analysis)) && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">
                      {t('analysisResults')}
                    </span>
                  </div>
                  {readAddressCheck(request.auto_verification_analysis) ? (
                    <AddressCheckResult check={readAddressCheck(request.auto_verification_analysis)!} />
                  ) : (
                    <div className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-600 border-2 border-gray-300 whitespace-nowrap w-fit">
                      {t('pendingAnalysis')}
                    </div>
                  )}
                  
                  {/* Show basic status information when detailed analysis isn't available */}
                  {!analysisOf(request) && (
                    <div className="space-y-2">
                      {request.flagged && (
                        <div className="text-sm text-yellow-700">
                          <span className="font-medium">{t('manualFlagReason')}:</span> {request.flag_reason || t('noSpecificReason')}
                        </div>
                      )}
                      {request.requires_manual_review && (
                        <div className="text-sm text-yellow-700">
                          <span className="font-medium">{t('status')}:</span> {t('requiresManualReview')}
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Show detailed analysis when available */}
                  {analysisOf(request) && (
                    <div className="space-y-3">

                      {/* Duplicate Analysis */}
                      {analysisOf(request).duplicateCheck && (
                        <div className="bg-orange-50 border border-orange-200 p-3 rounded">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <Info className="h-4 w-4 text-orange-600" />
                              <span className="text-sm font-medium text-orange-800">{t('duplicateCheckResults')}</span>
                            </div>
                            {analysisOf(request).duplicateCheck?.has_duplicates && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDuplicateAnalysis(analysisOf(request).duplicateCheck);
                                  setSelectedRequest(request);
                                  setDuplicateDialogOpen(true);
                                }}
                                className="text-xs flex items-center gap-1 text-orange-700 border-orange-300 hover:bg-orange-100"
                              >
                                <Eye className="h-3 w-3" />
                                {t('viewSimilarAddresses')}
                              </Button>
                            )}
                          </div>
                          
                          {analysisOf(request).duplicateCheck?.has_duplicates ? (
                            <div className="space-y-2">
                              <p className="text-xs text-orange-700 font-medium">{t('potentialDuplicatesDetected')}</p>
                              {analysisOf(request).duplicateCheck?.coordinate_duplicates?.count > 0 && (
                                <div className="text-xs text-orange-600">
                                  • {analysisOf(request).duplicateCheck.coordinate_duplicates.count} {t('addressesFoundWithinRadius')}
                                </div>
                              )}
                              {analysisOf(request).duplicateCheck?.address_duplicates?.count > 0 && (
                                <div className="text-xs text-orange-600">
                                  • {analysisOf(request).duplicateCheck.address_duplicates.count} {t('exactAddressMatches')}
                                </div>
                              )}
                              <p className="text-xs text-orange-600 italic mt-1">
                                {t('reviewRequiredForDuplicate')}
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-green-600">✓ {t('noDuplicatesFound')}</p>
                          )}
                        </div>
                      )}

                      {/* Quality Metrics */}
                      {analysisOf(request).qualityMetrics && (
                        <div className="bg-gray-50 border border-gray-200 p-3 rounded">
                          <span className="text-sm font-medium text-gray-800 block mb-2">{t('qualityAssessment')}</span>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {Object.entries(analysisOf(request).qualityMetrics).map(([key, value]) => {
                              const score = typeof value === 'number' ? value : 0;
                              const percentage = (score * 100).toFixed(1);
                              const isLow = score < 0.6;
                              
                              return (
                                <div key={key} className="flex justify-between items-center">
                                  <span className="text-gray-600 capitalize">
                                    {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                                  </span>
                                  <span className={`font-medium ${isLow ? 'text-red-600' : score < 0.8 ? 'text-yellow-600' : 'text-green-600'}`}>
                                    {typeof value === 'number' ? percentage + '%' : String(value)}
                                    {isLow && ' ⚠️'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Recommended Actions */}
                      {(analysisOf(request).recommendations || request.verification_recommendations) && (
                        <div className="bg-primary/5 border border-primary/20 p-3 rounded text-xs">
                          <h4 className="font-medium text-primary mb-2">{t('recommendedActions')}</h4>
                          <ul className="text-primary space-y-1">
                            {(analysisOf(request).recommendations || request.verification_recommendations || []).map((rec, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-primary">•</span>
                                <span>{translateRecommendation(rec, t)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    </div>
                  )}

                  {/* Flag Reason (if manually flagged) */}
                  {request.flag_reason && (
                    <div className="bg-yellow-100 border border-yellow-300 p-3 rounded">
                      <span className="text-sm font-medium text-yellow-800 block mb-1">{t('manualFlagReason')}</span>
                      <p className="text-xs text-yellow-700">{request.flag_reason}</p>
                    </div>
                  )}


                </div>
              )}

              {/* Asking a field agent to check the place, and what they found */}
              <div className="pt-4">
                <FieldVisitPanel request={request} onChanged={onUpdate} />
              </div>

              <div className="flex flex-wrap gap-2 pt-4 text-xs">
                <Button
                  onClick={() => handleApprove(request.id)}
                  disabled={processing === request.id || autoVerifying === request.id}
                  className="flex items-center justify-center w-full text-xs whitespace-nowrap min-w-fit"
                >
                  {processing === request.id ? t('approving') : t('approve')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleEdit(request)}
                  disabled={processing === request.id || autoVerifying === request.id}
                  className="flex items-center justify-center gap-1 w-full text-xs whitespace-nowrap min-w-fit"
                >
                  <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline text-xs">{t('editAndApprove')}</span>
                  <span className="sm:hidden text-xs">{t('edit')}</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleReject(request)}
                  disabled={processing === request.id || autoVerifying === request.id}
                  className="flex items-center justify-center w-full text-xs whitespace-nowrap min-w-fit"
                >
                  {t('reject')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleViewOnMap(request)}
                  className="flex items-center justify-center gap-1 w-full text-xs whitespace-nowrap min-w-fit"
                >
                  <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline text-xs">{t('viewOnMap')}</span>
                  <span className="sm:hidden text-xs">{t('map')}</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleAutoVerify(request.id)}
                  disabled={processing === request.id || autoVerifying === request.id}
                  className="flex items-center justify-center gap-1 w-full text-xs whitespace-nowrap min-w-fit"
                >
                  {autoVerifying === request.id ? (
                    <>
                      <Zap className="h-3 w-3 sm:h-4 sm:w-4 animate-pulse" />
                      <span className="text-xs">{t('addressCheck.running')}</span>
                    </>
                   ) : (
                     <>
                       <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
                       <span className="text-xs whitespace-nowrap">{t('addressCheck.run')}</span>
                     </>
                   )}
                </Button>
              </div>
              </CardContent>
            )}
          </Card>
          );
        })}
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            {t('previous')}
          </Button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(page)}
                className="min-w-[36px]"
              >
                {page}
              </Button>
            ))}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            {t('next')}
          </Button>
        </div>
      )}

      <AddressRejectionDialog
        isOpen={rejectionDialogOpen}
        onClose={() => setRejectionDialogOpen(false)}
        onReject={handleRejectWithFeedback}
        itemType="request"
        item={selectedRequest}
      />

      {selectedMapAddress && (
        <AddressMapDialog
          isOpen={mapDialogOpen}
          onClose={() => setMapDialogOpen(false)}
          address={selectedMapAddress}
        />
      )}

      {editingRequest && (
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('editAddressRequest')}</DialogTitle>
            </DialogHeader>
            <EditRequestForm
              request={editingRequest}
              onSave={handleSaveEdit}
              onCancel={() => setEditDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {duplicateAnalysis && (
        <DuplicateAddressDialog
          isOpen={duplicateDialogOpen}
          onClose={handleCancelDuplicateApproval}
          duplicateAnalysis={duplicateAnalysis}
          onProceedAnyway={handleProceedWithDuplicates}
          onApproveAsUnit={handleApproveAsUnit}
          onRejectAsDuplicate={() => {
            setDuplicateDialogOpen(false);
            if (duplicateRequest) {
              handleReject(duplicateRequest);
            }
          }}
          actionLabel={t('duplicates.proceedAnyway')}
          requestCoordinates={duplicateRequest ? { lat: duplicateRequest.latitude, lng: duplicateRequest.longitude } : undefined}
        />
      )}
    </>
  );
}

interface EditRequestFormProps {
  request: EditableRequest;
  onSave: (request: EditableRequest) => void;
  onCancel: () => void;
}

function EditRequestForm({ request, onSave, onCancel }: EditRequestFormProps) {
  const { t } = useTranslation('address');
  const [formData, setFormData] = useState<EditableRequest>(request);
  const [triedToSave, setTriedToSave] = useState(false);

  const handleSave = () => {
    setTriedToSave(true);
    // A street, or a landmark when the street has no name
    if (!hasStreetOrLandmark(formData)) return;
    onSave(formData);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="country">{t('country')}</Label>
          <Input
            id="country"
            value={formData.country}
            onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="region">{t('region')}</Label>
          <RegionSelect id="region" value={formData.region}
            onChange={(region) => setFormData(prev => ({ ...prev, region }))} />
        </div>
        <div>
          <Label htmlFor="city">{t('city')}</Label>
          <CitySelect id="city" region={formData.region} value={formData.city}
            onChange={(city, region) => setFormData(prev => ({ ...prev, city, region: region ?? prev.region }))} />
        </div>
        <div>
          <Label htmlFor="building">{t('buildingHouseNumber')}</Label>
          <Input
            id="building"
            value={formData.building || ''}
            onChange={(e) => setFormData(prev => ({ ...prev, building: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="address_type">{t('common:addressType')}</Label>
          <Select value={formData.address_type} onValueChange={(value) => setFormData(prev => ({ ...prev, address_type: value }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="residential">{t('residential')}</SelectItem>
              <SelectItem value="commercial">{t('commercial')}</SelectItem>
              <SelectItem value="government">{t('government')}</SelectItem>
              <SelectItem value="landmark">{t('landmark')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="latitude">{t('latitude')}</Label>
          <Input
            id="latitude"
            type="number"
            step="any"
            value={formData.latitude}
            onChange={(e) => setFormData(prev => ({ ...prev, latitude: parseFloat(e.target.value) || 0 }))}
          />
        </div>
        <div>
          <Label htmlFor="longitude">{t('longitude')}</Label>
          <Input
            id="longitude"
            type="number"
            step="any"
            value={formData.longitude}
            onChange={(e) => setFormData(prev => ({ ...prev, longitude: parseFloat(e.target.value) || 0 }))}
          />
        </div>
      </div>
      <AddressPlaceFields
        idPrefix="edit-"
        value={{ street: formData.street ?? '', neighbourhood: formData.neighbourhood ?? '', landmark: formData.landmark ?? '' }}
        onChange={(field, value) => setFormData(prev => ({ ...prev, [field]: value }))}
        showMissing={triedToSave}
      />
      <div>
        <Label htmlFor="description">{t('description')}</Label>
        <Textarea
          id="description"
          value={formData.description || ''}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
        />
      </div>
      <div className="flex gap-2 pt-4">
        <Button onClick={handleSave} className="flex-1">
          {t('saveAndApprove')}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </div>
  );
}