import { useState, useEffect } from 'react';
import i18n from '@/i18n/config';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { FilterTabs, FilterList, FilterTrigger, FilterContent } from '@/components/ui/filter-tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertTriangle, Edit, Merge, Trash2, FileText,
  Clock, Check, X, RefreshCw
} from 'lucide-react';
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { useToast } from "@/hooks/use-toast";
import { formatPlace } from '@/lib/addressPlace';
import { AddressPlaceFields } from "@/components/AddressPlaceFields";
import { hasStreetOrLandmark, placeForSaving } from "@/lib/addressPlace";

import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { useTranslation } from 'react-i18next';
import { REGISTRY_ROLES, areaOfRoles } from '@/lib/roleArea';
interface QualityIssue {
  id: string;
  type: 'low_quality' | 'duplicate' | 'pending_verification';
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  data: any;
  selected?: boolean;
}

interface QualityIssuesFixerProps {
  onClose: () => void;
  onIssuesFixed: () => void;
}

export function QualityIssuesFixer({ onClose, onIssuesFixed }: QualityIssuesFixerProps) {
  const [issues, setIssues] = useState<QualityIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [fixingIssues, setFixingIssues] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingIssue, setEditingIssue] = useState<QualityIssue | null>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [editTriedToSave, setEditTriedToSave] = useState(false);
  const { loading: roleLoading, scopesByRole } = useUserRole();
  const { toast } = useToast();
  const { t } = useTranslation('common');

  // Get geographical scope from role metadata
  const geographicScope = (areaOfRoles(scopesByRole, REGISTRY_ROLES, ['region', 'province', 'city', 'geographic']) ?? undefined);

  useEffect(() => {
    if (!roleLoading) {
      fetchQualityIssues();
    }
  }, [roleLoading, geographicScope?.scope_type, geographicScope?.scope_value]);

  const fetchQualityIssues = async () => {
    try {
      setLoading(true);
      
      // Build base query with geographical scope filter
      const buildQuery = (baseQuery: any) => {
        if (!geographicScope) return baseQuery;
        
        if (geographicScope.scope_type === 'city') {
          return baseQuery.ilike('city', geographicScope.scope_value);
        } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
          return baseQuery.ilike('region', geographicScope.scope_value);
        } else if (geographicScope.scope_type === 'geographic') {
          return baseQuery.or(`city.ilike.${geographicScope.scope_value},region.ilike.${geographicScope.scope_value}`);
        }
        return baseQuery;
      };
      
      // Fetch low quality addresses with scope filter
      let lowQualityQuery = supabase
        .from('addresses')
        .select('*')
        .lt('completeness_score', 85);
      lowQualityQuery = buildQuery(lowQualityQuery);
      
      const { data: lowQualityAddresses, error: lowQualityError } = await lowQualityQuery
        .order('completeness_score', { ascending: true });

      if (lowQualityError) throw lowQualityError;

      // Fetch pending verification requests with scope filter
      let pendingQuery = supabase
        .from('address_requests')
        .select('*')
        .eq('status', 'pending');
      pendingQuery = buildQuery(pendingQuery);
      
      const { data: pendingRequests, error: pendingError } = await pendingQuery
        .order('created_at', { ascending: true });

      if (pendingError) throw pendingError;

      // Fetch all addresses for duplicate detection with scope filter
      let allAddressesQuery = supabase
        .from('addresses')
        .select('*');
      allAddressesQuery = buildQuery(allAddressesQuery);
      
      const { data: allAddresses, error: allAddressesError } = await allAddressesQuery
        .order('created_at', { ascending: true });

      if (allAddressesError) throw allAddressesError;

      // Process and format issues
      const allIssues: QualityIssue[] = [];

      // Low quality addresses
      lowQualityAddresses?.forEach(address => {
        allIssues.push({
          id: `low_quality_${address.id}`,
          type: 'low_quality',
          title: i18n.t('common:notices.lowQualityIssue', { score: address.completeness_score }),
          description: `${formatPlace(address)}, ${address.city}, ${address.region}`,
          severity: (address.completeness_score ?? 0) < 50 ? 'high' : (address.completeness_score ?? 0) < 70 ? 'medium' : 'low',
          data: address
        });
      });

      // Pending verification requests
      pendingRequests?.forEach(request => {
        const daysPending = Math.floor((new Date().getTime() - new Date(request.created_at).getTime()) / (1000 * 60 * 60 * 24));
        allIssues.push({
          id: `pending_${request.id}`,
          type: 'pending_verification',
          title: i18n.t('common:notices.pendingIssue', { count: daysPending }),
          description: `${formatPlace(request)}, ${request.city}, ${request.region}`,
          severity: daysPending > 7 ? 'high' : daysPending > 3 ? 'medium' : 'low',
          data: request
        });
      });

      // Detect duplicate addresses using improved logic:
      // 1. Very close coordinates (~50m) = likely same physical location regardless of address text
      // 2. OR same address components + close coordinates (~100m)
      const processed = new Set();
      const duplicateGroups: any[] = [];

      allAddresses?.forEach((address, index) => {
        if (processed.has(address.id)) return;

        const duplicates: (typeof address & { matchReason: string; distance: number })[] = [];
        
        // Check against remaining addresses
        for (let i = index + 1; i < allAddresses.length; i++) {
          const compareAddress = allAddresses[i];
          if (processed.has(compareAddress.id)) continue;

          // Calculate coordinate distance
          const latDiff = Math.abs(address.latitude - compareAddress.latitude);
          const lngDiff = Math.abs(address.longitude - compareAddress.longitude);
          
          // Very close coordinates (~50 meters) - high confidence duplicate regardless of address text
          // This catches addresses at same location with different street names (data entry variations)
          const veryCloseCoordinates = latDiff < 0.00045 && lngDiff < 0.00045;
          
          // Address components match (handle NULL building values)
          const regionMatch = address.region?.toLowerCase() === compareAddress.region?.toLowerCase();
          const cityMatch = address.city?.toLowerCase() === compareAddress.city?.toLowerCase();
          const streetMatch = address.street?.toLowerCase() === compareAddress.street?.toLowerCase();
          const buildingMatch = (address.building ?? '') === (compareAddress.building ?? '');
          const addressMatch = regionMatch && cityMatch && streetMatch && buildingMatch;
          
          // Looser coordinate match for addresses with same text (~100 meters)
          const closeCoordinates = latDiff < 0.0009 && lngDiff < 0.0009;

          // Detect as duplicate if EITHER:
          // 1. Very close coordinates (regardless of address text) - likely same physical location
          // 2. Same address components AND reasonably close coordinates
          const isDuplicate = veryCloseCoordinates || (addressMatch && closeCoordinates);

          if (isDuplicate) {
            duplicates.push({
              ...compareAddress,
              matchReason: veryCloseCoordinates ? 'coordinate_match' : 'address_match',
              distance: Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111000 // approx meters
            });
            processed.add(compareAddress.id);
          }
        }

        if (duplicates.length > 0) {
          duplicateGroups.push({
            primary: address,
            duplicates: duplicates
          });
          processed.add(address.id);

          // Add duplicate issue for each group
          allIssues.push({
            id: `duplicate_${address.id}`,
            type: 'duplicate',
            title: i18n.t('common:notices.duplicateIssue', { count: duplicates.length + 1 }),
            description: `${formatPlace(address)}, ${address.city}, ${address.region}`,
            severity: duplicates.length > 2 ? 'high' : 'medium',
            data: {
              primary: address,
              duplicates: duplicates,
              count: duplicates.length + 1
            }
          });
        }
      });

      setIssues(allIssues);
    } catch (error) {
      console.error('Error fetching quality issues:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.qualityLoadFailed'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIssue = (issueId: string, checked: boolean) => {
    if (checked) {
      setSelectedIssues([...selectedIssues, issueId]);
    } else {
      setSelectedIssues(selectedIssues.filter(id => id !== issueId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIssues(issues.map(issue => issue.id));
    } else {
      setSelectedIssues([]);
    }
  };

  const handleEditIssue = (issue: QualityIssue) => {
    setEditingIssue(issue);
    setEditFormData(issue.data);
    setEditTriedToSave(false);
    setShowEditDialog(true);
  };

  const handleSaveEdit = async () => {
    if (!editingIssue) return;
    // A street, or a landmark when the street has no name
    if (!hasStreetOrLandmark(editFormData)) {
      setEditTriedToSave(true);
      return;
    }

    try {
      setFixingIssues(true);

      if (editingIssue.type === 'low_quality') {
        // Update address
        const { error } = await supabase
          .from('addresses')
          .update({
            ...placeForSaving(editFormData),
            city: editFormData.city,
            region: editFormData.region,
            building: editFormData.building,
            description: editFormData.description,
            address_type: editFormData.address_type
          })
          .eq('id', editingIssue.data.id);

        if (error) throw error;
      }

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.issueFixed'),
      });

      setShowEditDialog(false);
      setEditingIssue(null);
      await fetchQualityIssues();
      onIssuesFixed();
    } catch (error) {
      console.error('Error fixing issue:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.issueFixFailed'),
        variant: "destructive",
      });
    } finally {
      setFixingIssues(false);
    }
  };

  const handleSingleAction = async (issue: QualityIssue, action: 'approve' | 'reject' | 'delete') => {
    try {
      setFixingIssues(true);
      
      if (issue.type === 'pending_verification') {
        if (action === 'approve') {
          const { error } = await supabase.rpc('approve_address_request', {
            p_request_id: issue.data.id
          });
          if (error) throw error;
        } else if (action === 'reject') {
          const { error } = await supabase.rpc('reject_address_request_with_feedback', {
            p_request_id: issue.data.id,
            p_rejection_reason: 'Manual rejection - quality review'
          });
          if (error) throw error;
        }
      } else if (issue.type === 'low_quality') {
        if (action === 'reject') {
          const { error } = await supabase
            .from('addresses')
            .update({ flagged: true, flag_reason: 'Quality issues flagged for review' })
            .eq('id', issue.data.id);
          if (error) throw error;
        } else if (action === 'delete') {
          const { error } = await supabase
            .from('addresses')
            .delete()
            .eq('id', issue.data.id);
          if (error) throw error;
        }
      }

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.issueActionDone'),
      });

      await fetchQualityIssues();
      onIssuesFixed();
    } catch (error) {
      console.error('Error in single action:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.actionFailed'),
        variant: "destructive",
      });
    } finally {
      setFixingIssues(false);
    }
  };

  const handleBulkAction = async (action: 'approve' | 'reject' | 'delete' | 'merge') => {
    try {
      setFixingIssues(true);
      
      const selectedIssueObjects = issues.filter(issue => selectedIssues.includes(issue.id));
      
      for (const issue of selectedIssueObjects) {
        if (issue.type === 'pending_verification') {
          if (action === 'approve') {
            const { error } = await supabase.rpc('approve_address_request', {
              p_request_id: issue.data.id
            });
            if (error) throw error;
          } else if (action === 'reject') {
            const { error } = await supabase.rpc('reject_address_request_with_feedback', {
              p_request_id: issue.data.id,
              p_rejection_reason: 'Bulk rejection - quality review'
            });
            if (error) throw error;
          }
        } else if (issue.type === 'low_quality' && action === 'delete') {
          const { error } = await supabase
            .from('addresses')
            .delete()
            .eq('id', issue.data.id);
          if (error) throw error;
        } else if (issue.type === 'duplicate' && action === 'merge') {
          // Merge duplicates: redirect references, then delete
          const primaryId = issue.data.primary.id;
          console.log('Bulk merging duplicates for issue:', issue.id);
          let deletedCount = 0;
          for (const duplicate of issue.data.duplicates) {
            // Redirect references to primary address
            await supabase.from('address_requests').update({ approved_address_id: primaryId }).eq('approved_address_id', duplicate.id);
            await supabase.from('address_audit_log').update({ address_id: primaryId }).eq('address_id', duplicate.id);
            
            console.log('Bulk deleting duplicate:', duplicate.id);
            const { error } = await supabase
              .from('addresses')
              .delete()
              .eq('id', duplicate.id);
            if (error) {
              console.error('Bulk delete error:', duplicate.id, error);
              throw error;
            }
            deletedCount++;
          }
          console.log(`Bulk deleted ${deletedCount} duplicates for issue ${issue.id}`);
        }
      }

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.bulkActionDone', { count: selectedIssues.length }),
      });

      setSelectedIssues([]);
      await fetchQualityIssues();
      onIssuesFixed();
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.bulkActionFailed'),
        variant: "destructive",
      });
    } finally {
      setFixingIssues(false);
    }
  };

  const handleMergeDuplicates = async (issue: QualityIssue) => {
    try {
      setFixingIssues(true);
      
      const primaryId = issue.data.primary.id;
      console.log('Merging duplicates for issue:', issue);
      console.log('Primary address:', primaryId);
      console.log('Duplicates to delete:', issue.data.duplicates);
      
      let deletedCount = 0;
      for (const duplicate of issue.data.duplicates) {
        console.log('Processing duplicate:', duplicate.id);
        
        // Step 1: Redirect address_requests references to primary address
        const { error: requestsError } = await supabase
          .from('address_requests')
          .update({ approved_address_id: primaryId })
          .eq('approved_address_id', duplicate.id);
        
        if (requestsError) {
          console.warn('Warning updating address_requests:', requestsError);
          // Continue anyway - the SET NULL constraint will handle this
        }
        
        // Step 2: Redirect address_audit_log references to primary address
        const { error: auditError } = await supabase
          .from('address_audit_log')
          .update({ address_id: primaryId })
          .eq('address_id', duplicate.id);
        
        if (auditError) {
          console.warn('Warning updating address_audit_log:', auditError);
          // Continue anyway - the SET NULL constraint will handle this
        }
        
        // Step 3: Now delete the duplicate address
        console.log('Attempting to delete duplicate:', duplicate.id);
        const { error, data } = await supabase
          .from('addresses')
          .delete()
          .eq('id', duplicate.id)
          .select();
        
        if (error) {
          console.error('Error deleting duplicate:', duplicate.id, error);
          throw error;
        }
        
        console.log('Successfully deleted:', data);
        deletedCount++;
      }

      console.log(`Successfully deleted ${deletedCount} duplicate addresses`);

      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.merged', { count: deletedCount }),
      });

      await fetchQualityIssues();
      onIssuesFixed();
    } catch (error) {
      console.error('Error merging duplicates:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.mergeFailed'),
        variant: "destructive",
      });
    } finally {
      setFixingIssues(false);
    }
  };



  const filterIssuesByType = (type: string) => {
    return issues.filter(issue => issue.type === type);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Loading quality issues...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with bulk actions */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Quality Issues Fixer</h2>
          <p className="text-muted-foreground">Fix quality issues individually or in bulk</p>
        </div>
        <div className="flex gap-2">
          {selectedIssues.length > 0 && (
            <>
              {/* Show relevant bulk actions based on selected issue types */}
              {selectedIssues.some(id => issues.find(i => i.id === id)?.type === 'pending_verification') && (
                <>
                  <Button
                    onClick={() => handleBulkAction('approve')}
                    disabled={fixingIssues}
                    size="sm"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Approve ({selectedIssues.filter(id => issues.find(i => i.id === id)?.type === 'pending_verification').length})
                  </Button>
                  <Button
                    onClick={() => handleBulkAction('reject')}
                    disabled={fixingIssues}
                    variant="outline"
                    size="sm"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Reject ({selectedIssues.filter(id => issues.find(i => i.id === id)?.type === 'pending_verification').length})
                  </Button>
                </>
              )}
              {selectedIssues.some(id => issues.find(i => i.id === id)?.type === 'duplicate') && (
                <Button
                  onClick={() => handleBulkAction('merge')}
                  disabled={fixingIssues}
                  variant="secondary"
                  size="sm"
                >
                  <Merge className="h-4 w-4 mr-2" />
                  Merge ({selectedIssues.filter(id => issues.find(i => i.id === id)?.type === 'duplicate').length})
                </Button>
              )}
              {selectedIssues.some(id => issues.find(i => i.id === id)?.type === 'low_quality') && (
                <Button
                  onClick={() => handleBulkAction('delete')}
                  disabled={fixingIssues}
                  variant="destructive"
                  size="sm"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete ({selectedIssues.filter(id => issues.find(i => i.id === id)?.type === 'low_quality').length})
                </Button>
              )}
            </>
          )}
          <Button onClick={onClose} variant="outline" size="sm">
            Close
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <div>
                <p className="text-sm font-medium">Low Quality</p>
                <p className="text-2xl font-bold">{filterIssuesByType('low_quality').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Pending Verification</p>
                <p className="text-2xl font-bold">{filterIssuesByType('pending_verification').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Merge className="h-5 w-5 text-gold" />
              <div>
                <p className="text-sm font-medium">Duplicates</p>
                <p className="text-2xl font-bold">{filterIssuesByType('duplicate').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
      <FilterTabs defaultValue="all" className="space-y-4">
        <FilterList>
          <FilterTrigger value="all">All Issues ({issues.length})</FilterTrigger>
          <FilterTrigger value="low_quality">Low Quality ({filterIssuesByType('low_quality').length})</FilterTrigger>
          <FilterTrigger value="pending_verification">Pending ({filterIssuesByType('pending_verification').length})</FilterTrigger>
          <FilterTrigger value="duplicate">Duplicates ({filterIssuesByType('duplicate').length})</FilterTrigger>
        </FilterList>

        <FilterContent value="all" className="space-y-4">
          <div className="flex items-center gap-2 p-4 border rounded-lg bg-muted/50">
            <Checkbox
              checked={selectedIssues.length === issues.length && issues.length > 0}
              onCheckedChange={handleSelectAll}
            />
            <Label>Select All Issues</Label>
          </div>
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              selected={selectedIssues.includes(issue.id)}
              onSelect={handleSelectIssue}
              onEdit={handleEditIssue}
              onSingleAction={handleSingleAction}
              fixing={fixingIssues}
            />
          ))}
        </FilterContent>

        <FilterContent value="low_quality" className="space-y-4">
          {filterIssuesByType('low_quality').map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              selected={selectedIssues.includes(issue.id)}
              onSelect={handleSelectIssue}
              onEdit={handleEditIssue}
              onSingleAction={handleSingleAction}
              fixing={fixingIssues}
            />
          ))}
        </FilterContent>

        <FilterContent value="pending_verification" className="space-y-4">
          {filterIssuesByType('pending_verification').map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              selected={selectedIssues.includes(issue.id)}
              onSelect={handleSelectIssue}
              onEdit={handleEditIssue}
              onSingleAction={handleSingleAction}
              fixing={fixingIssues}
            />
          ))}
        </FilterContent>

        <FilterContent value="duplicate" className="space-y-4">
          {filterIssuesByType('duplicate').map((issue) => (
            <DuplicateIssueCard
              key={issue.id}
              issue={issue}
              selected={selectedIssues.includes(issue.id)}
              onSelect={handleSelectIssue}
              onMerge={handleMergeDuplicates}
              fixing={fixingIssues}
            />
          ))}
        </FilterContent>
      </FilterTabs>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Fix Quality Issue</DialogTitle>
            <DialogDescription>
              Update the information to improve the quality score
            </DialogDescription>
          </DialogHeader>
          
          {editingIssue && (
            <div className="space-y-4">
              <AddressPlaceFields
                idPrefix="quality-"
                value={{ street: editFormData.street ?? '', neighbourhood: editFormData.neighbourhood ?? '', landmark: editFormData.landmark ?? '' }}
                onChange={(field, value) => setEditFormData({ ...editFormData, [field]: value })}
                showMissing={editTriedToSave}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="building">Building/Unit</Label>
                  <Input
                    id="building"
                    value={editFormData.building || ''}
                    onChange={(e) => setEditFormData({...editFormData, building: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">{t('common:region')}</Label>
                  <RegionSelect id="region" value={editFormData.region}
                    onChange={(region) => setEditFormData((prev) => ({ ...prev, region }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">{t('common:city')}</Label>
                  <CitySelect id="city" region={editFormData.region} value={editFormData.city}
                    onChange={(city, region) => setEditFormData((prev) => ({ ...prev, city, region: region ?? prev.region }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address_type">Address Type</Label>
                  <Select 
                    value={editFormData.address_type || 'residential'} 
                    onValueChange={(value) => setEditFormData({...editFormData, address_type: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="residential">Residential</SelectItem>
                      <SelectItem value="commercial">Commercial</SelectItem>
                      <SelectItem value="industrial">Industrial</SelectItem>
                      <SelectItem value="government">Government</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={editFormData.description || ''}
                  onChange={(e) => setEditFormData({...editFormData, description: e.target.value})}
                  placeholder="Add additional details about this address..."
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowEditDialog(false)} variant="outline">
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={fixingIssues}>
              {fixingIssues && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface IssueCardProps {
  issue: QualityIssue;
  selected: boolean;
  onSelect: (id: string, checked: boolean) => void;
  onEdit: (issue: QualityIssue) => void;
  onSingleAction: (issue: QualityIssue, action: 'approve' | 'reject' | 'delete') => void;
  fixing: boolean;
}

function IssueCard({ issue, selected, onSelect, onEdit, onSingleAction, fixing }: IssueCardProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'low_quality': return <AlertTriangle className="h-4 w-4" />;
      case 'pending_verification': return <Clock className="h-4 w-4" />;
      case 'duplicate': return <Merge className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <Card className={`transition-colors ${selected ? 'ring-2 ring-primary' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={selected}
              onCheckedChange={(checked) => onSelect(issue.id, !!checked)}
              disabled={fixing}
            />
            <div className="flex items-center gap-2">
              {getTypeIcon(issue.type)}
              <div>
                <h4 className="font-medium">{issue.title}</h4>
                <p className="text-sm text-muted-foreground">{issue.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant={getSeverityColor(issue.severity)}>{issue.severity}</Badge>
                  {issue.data.completeness_score && (
                    <Badge variant="outline">{issue.data.completeness_score}% complete</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {/* Contextual action buttons based on issue type */}
            {issue.type === 'pending_verification' && (
              <>
                <Button
                  onClick={() => onSingleAction(issue, 'approve')}
                  size="sm"
                  variant="default"
                  disabled={fixing}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Approve
                </Button>
                <Button
                  onClick={() => onSingleAction(issue, 'reject')}
                  size="sm"
                  variant="outline"
                  disabled={fixing}
                >
                  <X className="h-4 w-4 mr-1" />
                  Reject
                </Button>
              </>
            )}
            {issue.type === 'low_quality' && (
              <>
                <Button
                  onClick={() => onSingleAction(issue, 'reject')}
                  size="sm"
                  variant="outline"
                  disabled={fixing}
                >
                  <X className="h-4 w-4 mr-1" />
                  Flag
                </Button>
                <Button
                  onClick={() => onSingleAction(issue, 'delete')}
                  size="sm"
                  variant="destructive"
                  disabled={fixing}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </>
            )}
            <Button
              onClick={() => onEdit(issue)}
              size="sm"
              variant="ghost"
              disabled={fixing}
            >
              <Edit className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface DuplicateIssueCardProps {
  issue: QualityIssue;
  selected: boolean;
  onSelect: (id: string, checked: boolean) => void;
  onMerge: (issue: QualityIssue) => void;
  fixing: boolean;
}

function DuplicateIssueCard({ issue, selected, onSelect, onMerge, fixing }: DuplicateIssueCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <Card className={`transition-colors ${selected ? 'ring-2 ring-primary' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={selected}
              onCheckedChange={(checked) => onSelect(issue.id, !!checked)}
              disabled={fixing}
            />
            <div className="flex items-center gap-2">
              <Merge className="h-4 w-4 text-gold" />
              <div>
                <h4 className="font-medium">{issue.title}</h4>
                <p className="text-sm text-muted-foreground">{issue.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="secondary">{issue.severity}</Badge>
                  <Badge variant="outline">{issue.data.count} addresses</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowDetails(!showDetails)}
                  >
                    {showDetails ? 'Hide' : 'Show'} Details
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onMerge(issue)}
              size="sm"
              variant="outline"
              disabled={fixing}
            >
              <Merge className="h-4 w-4 mr-2" />
              Merge
            </Button>
          </div>
        </div>
        
        {showDetails && (
          <div className="mt-4 p-3 border rounded-lg bg-muted/50">
            <h5 className="font-medium text-sm mb-2">Primary Address (will be kept):</h5>
            <div className="text-sm text-muted-foreground mb-3">
              <p>📍 {formatPlace(issue.data.primary)}, {issue.data.primary.city}</p>
              <p>🆔 UAC: {issue.data.primary.uac}</p>
              <p>✅ Verified: {issue.data.primary.verified ? 'Yes' : 'No'}</p>
            </div>
            
            <h5 className="font-medium text-sm mb-2">Duplicates (will be removed):</h5>
            <div className="space-y-2">
              {issue.data.duplicates.map((duplicate: any, index: number) => (
                <div key={duplicate.id} className="text-sm text-muted-foreground pl-4 border-l-2 border-red-200">
                  <p>📍 {formatPlace(duplicate)}, {duplicate.city}</p>
                  <p>🆔 UAC: {duplicate.uac}</p>
                  <p>✅ Verified: {duplicate.verified ? 'Yes' : 'No'}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}