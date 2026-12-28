import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { DetailPanel } from '@/components/staff/DetailPanel';
import { FileText, Eye } from 'lucide-react';
import { openResidencyDocument } from '@/lib/residencyReview';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

interface VerificationRequest {
  id: string;
  user_id: string;
  verification_type: string;
  status: string;
  claimant_relationship?: string;
  primary_document_type?: string;
  privacy_level?: string;
  consent_given?: boolean;
  primary_document_url?: string;
  verification_notes?: string;
  created_at?: string;
  uac?: string;
  address_request_id?: string;
  citizen_address_id?: string;
  profiles?: {
    full_name?: string;
    email?: string;
  } | null;
}

interface VerificationReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  verification: VerificationRequest | null;
}

/** One residency request, to look at: for who oversees the reviews. Reviewers decide in ResidencyReviews */
export function VerificationReviewDialog({
  isOpen,
  onClose,
  verification,
}: VerificationReviewDialogProps) {
  const { toast } = useToast();
  const { t } = useTranslation(['admin', 'common']);

  const formatStatus = (status: string) => {
    return status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';
  };

  const handleViewDocument = () => openResidencyDocument(verification!.primary_document_url!).catch((error) => {
    console.error('Error viewing document:', error);
    toast({ title: t('admin:documentAccessError'), description: t('admin:couldNotAccessDocumentReupload'), variant: 'destructive' });
  });

  // Shown in a side panel beside the list (see DetailPanel)
  return (
    <DetailPanel
      open={isOpen && !!verification}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={t('admin:verificationRequestReview')}
    >
      {verification && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>{t('admin:applicant')}</Label>
                <p className="text-sm">{verification.profiles?.full_name}</p>
                <p className="text-xs text-muted-foreground">{verification.profiles?.email}</p>
              </div>
              <div>
                <Label>{t('admin:verificationTypeLabel')}</Label>
                <p className="text-sm">{t(`admin:verificationType.${verification.verification_type}`, { defaultValue: formatStatus(verification.verification_type) })}</p>
              </div>
              {verification.uac && (
                <div>
                  <Label>UAC</Label>
                  <p className="text-sm font-mono bg-muted px-2 py-1 rounded">{verification.uac}</p>
                </div>
              )}
              {verification.claimant_relationship && (
                <div>
                  <Label>{t('admin:claimantRelationshipLabel')}</Label>
                  <p className="text-sm">{t(`admin:claimantRelationship.${verification.claimant_relationship}`, { defaultValue: formatStatus(verification.claimant_relationship) })}</p>
                </div>
              )}
              {verification.primary_document_type && (
                <div>
                  <Label>{t('admin:documentTypeLabel')}</Label>
                  <p className="text-sm">{t(`admin:documentType.${verification.primary_document_type}`, { defaultValue: formatStatus(verification.primary_document_type) })}</p>
                </div>
              )}
              {verification.privacy_level && (
                <div>
                  <Label>{t('admin:privacyLevel')}</Label>
                  <p className="text-sm">{t(`admin:privacyLevel.${verification.privacy_level}`, { defaultValue: formatStatus(verification.privacy_level) })}</p>
                </div>
              )}
              {verification.consent_given !== undefined && (
                <div>
                  <Label>{t('admin:consentGiven')}</Label>
                  <p className="text-sm">{verification.consent_given ? t('common:yes') : t('common:no')}</p>
                </div>
              )}
            </div>

            {verification.primary_document_url && (
              <div>
                <Label>{t('admin:submittedDocument')}</Label>
                <div className="border rounded-lg p-4 bg-muted/50">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {verification.primary_document_type ? 
                        t(`admin:documentType.${verification.primary_document_type}`, { defaultValue: formatStatus(verification.primary_document_type) }) :
                        'Document'
                      }
                    </span>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleViewDocument}>
                    <Eye className="w-4 h-4 mr-1" />
                    {t('admin:viewDocument')}
                  </Button>
                </div>
              </div>
            )}

            {verification.verification_notes && (
              <div>
                <Label>{t('admin:currentNotes')}</Label>
                <p className="text-sm bg-muted p-2 rounded">
                  {verification.verification_notes}
                </p>
              </div>
            )}
          </div>
      )}
    </DetailPanel>
  );
}
