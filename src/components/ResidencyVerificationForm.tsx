import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Shield, Upload, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useResidencyVerification } from '@/hooks/useResidencyVerification';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

interface ResidencyVerificationFormProps {
  citizenAddressId: string;
  editingVerification?: any; // Optional: for editing existing requests
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const ResidencyVerificationForm = ({ 
  citizenAddressId, 
  editingVerification, 
  onSuccess, 
  onCancel 
}: ResidencyVerificationFormProps) => {
  const { 
    createVerificationRequest, 
    recordPrivacyConsent, 
    legalFramework, 
    documentTypes, 
    getRequiredDocuments 
  } = useResidencyVerification();
  
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation('address');
  
  const [formData, setFormData] = useState({
    verificationType: editingVerification?.verification_type || 'residency',
    claimantRelationship: editingVerification?.claimant_relationship || 'tenant', 
    primaryDocumentType: editingVerification?.primary_document_type || 'utility_bill',
    additionalNotes: ''
  });
  const [consents, setConsents] = useState({
    dataProcessing: editingVerification ? true : false,
    dataRetention: editingVerification ? true : false,
    dataSharing: false,
    qualityAssurance: false
  });
  const [primaryDocument, setPrimaryDocument] = useState<File | null>(null);
  const [supportingDocuments, setSupportingDocuments] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const primaryFileRef = useRef<HTMLInputElement>(null);
  const supportingFileRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, type: 'primary' | 'supporting') => {
    const files = event.target.files;
    if (!files) return;

    const file = files[0];
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast({
        title: t('address:residencyForm.fileTooLargeTitle'),
        description: t('address:residencyForm.fileTooLarge'),
        variant: 'destructive'
      });
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: t('address:residencyForm.fileTypeTitle'),
        description: t('address:residencyForm.fileType'),
        variant: 'destructive'
      });
      return;
    }

    if (type === 'primary') {
      setPrimaryDocument(file);
    } else {
      setSupportingDocuments(prev => [...prev, file]);
    }
  };

  const uploadDocument = async (file: File, folder: string): Promise<string | null> => {
    if (!user) return null;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('residency-documents')
        .upload(fileName, file);

      if (error) throw error;

      // Return just the file path since bucket is private
      return fileName;
    } catch (error) {
      console.error('Error uploading document:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const requiredConsents = ['dataProcessing', 'dataRetention'];
    const allConsentsGiven = requiredConsents.every(consent => consents[consent as keyof typeof consents]);

    if (!allConsentsGiven) {
      toast({
        title: t('address:residencyForm.consentTitle'),
        description: t('address:residencyForm.consent'),
        variant: 'destructive'
      });
      return;
    }

    if (!primaryDocument && !editingVerification?.primary_document_url) {
      toast({
        title: t('address:residencyForm.documentTitle'),
        description: t('address:residencyForm.document'),
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    setUploading(true);

    let verificationId: string | undefined;
    try {
      let primaryDocumentUrl = editingVerification?.primary_document_url;
      
      // Upload primary document if a new one is provided
      if (primaryDocument) {
        console.log('Uploading new document for user:', user?.id);
        primaryDocumentUrl = await uploadDocument(primaryDocument, 'verification-documents');
        if (!primaryDocumentUrl) {
          throw new Error('Failed to upload primary document');
        }
        console.log('Document uploaded successfully:', primaryDocumentUrl);
      }

      if (editingVerification) {
        // Update existing verification request
        const updateData: any = {
          verification_type: formData.verificationType,
          claimant_relationship: formData.claimantRelationship,
          primary_document_type: formData.primaryDocumentType,
          status: 'pending', // Reset to pending when edited
          updated_at: new Date().toISOString()
        };

        // Only update document URL if a new document was uploaded
        if (primaryDocumentUrl) {
          updateData.primary_document_url = primaryDocumentUrl;
        }

        const { error } = await supabase
          .from('residency_ownership_verifications')
          .update(updateData)
          .eq('id', editingVerification.id);

        if (error) throw error;
        verificationId = editingVerification.id;
      } else {
        // Create verification request
        verificationId = await createVerificationRequest(
          citizenAddressId,
          formData.verificationType,
          formData.claimantRelationship,
          formData.primaryDocumentType,
          primaryDocumentUrl!
        );
      }

      // Record consents (only for new requests)
      if (!editingVerification && verificationId) {
        for (const [consentType, consentGiven] of Object.entries(consents)) {
          if (consentGiven) {
            await recordPrivacyConsent(
              verificationId,
              consentType,
              true,
              {
                timestamp: new Date().toISOString(),
                ipAddress: 'user_provided',
                userAgent: navigator.userAgent
              }
            );
          }
        }
      }

      toast({
        title: editingVerification ? t('address:residencyForm.updatedTitle') : t('address:residencyForm.sentTitle'),
        description: editingVerification ? t('address:residencyForm.updated') : t('address:residencyForm.sent'),
      });

      onSuccess?.();
    } catch (error: any) {
      console.error('Error submitting verification:', error);
      
      // A plain message for people; the details are in the console
      let errorMessage = editingVerification ? t('address:residencyForm.updateFailed') : t('address:residencyForm.sendFailed');
      if (error.message?.includes('storage')) errorMessage = t('address:residencyForm.uploadFailed');
      
      toast({
        title: t('common:notices.errorTitle'),
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const selectedDocumentType = documentTypes.find(doc => doc.value === formData.primaryDocumentType);

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          {editingVerification ? t('address:residencyForm.editTitle') : t('address:residencyForm.title')}
        </CardTitle>
        <CardDescription>
          {editingVerification ? t('address:residencyForm.editIntro') : t('address:residencyForm.intro')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Legal Framework Information */}
          {legalFramework && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <h3 className="font-medium text-primary mb-2">{t('address:residencyForm.legalTitle')}</h3>
              <p className="text-sm text-primary mb-2">
                {t('address:residencyForm.jurisdiction', { name: legalFramework.jurisdiction })}
              </p>
              <p className="text-sm text-primary">
                {t('address:residencyForm.retention', { days: legalFramework.data_retention_period })}
              </p>
            </div>
          )}

          {/* Verification Type */}
          <div className="space-y-2">
            <Label htmlFor="verificationType">{t('address:residencyForm.typeLabel')} *</Label>
            <Select 
              value={formData.verificationType} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, verificationType: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residency">{t('address:residencyForm.typeResidency')}</SelectItem>
                <SelectItem value="ownership">{t('address:residencyForm.typeOwnership')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Claimant Relationship */}
          <div className="space-y-2">
            <Label htmlFor="claimantRelationship">{t('address:residencyForm.relationLabel')} *</Label>
            <Select 
              value={formData.claimantRelationship} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, claimantRelationship: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="owner">{t('address:residencyForm.relation.owner')}</SelectItem>
                <SelectItem value="tenant">{t('address:residencyForm.relation.tenant')}</SelectItem>
                <SelectItem value="family_member">{t('address:residencyForm.relation.family_member')}</SelectItem>
                <SelectItem value="authorized_representative">{t('address:residencyForm.relation.authorized_representative')}</SelectItem>
                <SelectItem value="other">{t('address:residencyForm.relation.other')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Primary Document Type */}
          <div className="space-y-2">
            <Label htmlFor="primaryDocumentType">{t('address:residencyForm.docTypeLabel')} *</Label>
            <Select 
              value={formData.primaryDocumentType} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, primaryDocumentType: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {documentTypes.map((docType) => (
                  <SelectItem key={docType.value} value={docType.value}>
                    {docType.label} {docType.required && '*'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedDocumentType && (
              <p className="text-sm text-muted-foreground">
                {selectedDocumentType.description}
              </p>
            )}
          </div>

          {/* Required Documents */}
          <div className="space-y-2">
            <Label>{t('address:residencyForm.requiredLabel')}</Label>
            <div className="bg-gray-50 border rounded-lg p-4">
              <h4 className="font-medium mb-2">{t('address:residencyForm.requiredIntro')}</h4>
              <ul className="space-y-1">
                {getRequiredDocuments(formData.verificationType, formData.claimantRelationship).map((docType, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-orange-500" />
                    {documentTypes.find(d => d.value === docType)?.label || docType}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Separator />

          {/* Primary Document Upload */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="primaryDocument">{t('address:residencyForm.docTypeLabel')} *</Label>
              <p className="text-sm text-muted-foreground mb-2">
                {t('address:residencyForm.uploadHint', { document: selectedDocumentType?.label ?? '' })}
              </p>
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => primaryFileRef.current?.click()}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {t('address:residencyForm.chooseFile')}
                </Button>
                <input
                  ref={primaryFileRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => handleFileSelect(e, 'primary')}
                  className="hidden"
                />
                {primaryDocument && (
                  <span className="text-sm text-green-600">
                    ✓ {primaryDocument.name}
                  </span>
                )}
                {editingVerification?.primary_document_url && !primaryDocument && (
                  <span className="text-sm text-primary">
                    ✓ {t('address:residencyForm.alreadyUploaded')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Privacy Consents */}
          <div className="space-y-4">
            <Label>{t('address:residencyForm.consentsLabel')} *</Label>
            
            <div className="space-y-3">
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="dataProcessing"
                  checked={consents.dataProcessing}
                  onCheckedChange={(checked) => 
                    setConsents(prev => ({ ...prev, dataProcessing: !!checked }))
                  }
                />
                <Label htmlFor="dataProcessing" className="text-sm leading-5">
                  <span className="font-medium">{t('address:residencyForm.processingTitle')} *</span><br />
                  {t('address:residencyForm.processing')}
                </Label>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="dataRetention"
                  checked={consents.dataRetention}
                  onCheckedChange={(checked) => 
                    setConsents(prev => ({ ...prev, dataRetention: !!checked }))
                  }
                />
                <Label htmlFor="dataRetention" className="text-sm leading-5">
                  <span className="font-medium">{t('address:residencyForm.keepingTitle')} *</span><br />
                  {t('address:residencyForm.keeping', { days: legalFramework?.data_retention_period || 2555 })}
                </Label>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="dataSharing"
                  checked={consents.dataSharing}
                  onCheckedChange={(checked) => 
                    setConsents(prev => ({ ...prev, dataSharing: !!checked }))
                  }
                />
                <Label htmlFor="dataSharing" className="text-sm leading-5">
                  <span className="font-medium">{t('address:residencyForm.sharingTitle')}</span><br />
                  {t('address:residencyForm.sharing')}
                </Label>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="qualityAssurance"
                  checked={consents.qualityAssurance}
                  onCheckedChange={(checked) => 
                    setConsents(prev => ({ ...prev, qualityAssurance: !!checked }))
                  }
                />
                <Label htmlFor="qualityAssurance" className="text-sm leading-5">
                  <span className="font-medium">{t('address:residencyForm.qualityTitle')}</span><br />
                  {t('address:residencyForm.quality')}
                </Label>
              </div>
            </div>
          </div>

          {/* Additional Notes */}
          <div className="space-y-2">
            <Label htmlFor="additionalNotes">{t('address:residencyForm.notesLabel')}</Label>
            <Textarea
              id="additionalNotes"
              value={formData.additionalNotes}
              onChange={(e) => setFormData(prev => ({ ...prev, additionalNotes: e.target.value }))}
              placeholder={t('address:residencyForm.notesPlaceholder')}
              rows={3}
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              disabled={loading || uploading}
              className="flex-1"
            >
              {uploading ? t('address:residencyForm.uploading') : loading ? t('address:residencyForm.working') : editingVerification ? t('address:residencyForm.update') : t('address:residencyForm.send')}
            </Button>
            {onCancel && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel}
                disabled={loading || uploading}
                className={loading || uploading ? 'opacity-50 cursor-not-allowed' : ''}
              >
                {t('common:buttons.cancel')}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};