import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { openOwnershipDocument } from '@/lib/requestFiles';

interface RequestDocumentProps {
  request: { proof_path?: string | null; proof_of_ownership_url?: string | null; claimant_type?: string | null };
  /** What the reviewer has to make sure of with this document */
  check: string;
}

const CLAIMANTS: Record<string, string> = { owner: 'propertyOwner', resident: 'resident', representative: 'authorizedRepresentative', other: 'other' };

/** The document sent with a request, for the reviewer */
export const RequestDocument = ({ request, check }: RequestDocumentProps) => {
  const { t } = useTranslation('address');
  const claimant = request.claimant_type ? CLAIMANTS[request.claimant_type] : undefined;
  const open = async () => {
    try {
      if (request.proof_path) await openOwnershipDocument(request.proof_path);
      // Sent before documents were private, and not moved yet
      else if (request.proof_of_ownership_url?.startsWith('https://')) window.open(request.proof_of_ownership_url, '_blank', 'noopener');
    } catch (error) {
      console.error('Ownership document not opened:', error);
      toast.error(t('units.document.openFailed'));
    }
  };
  const sent = !!(request.proof_path || request.proof_of_ownership_url);
  return (
    <div className="space-y-2 rounded-md border border-border p-3" data-testid="request-document">
      <p className="text-sm font-medium">{t('proof.title')}</p>
      {claimant && <p className="text-sm text-muted-foreground">{t('proof.sentBy', { who: t(claimant) })}</p>}
      {sent ? (
        <>
          <p className="text-sm text-muted-foreground">{check}</p>
          <Button type="button" variant="outline" size="sm" onClick={open}>
            <FileText className="mr-2 h-4 w-4" />{t('units.document.open')}
          </Button>
        </>
      ) : <p className="text-sm text-muted-foreground">{t('proof.none')}</p>}
    </div>
  );
};
