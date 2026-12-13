// Evidence attached to the incident.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Camera } from 'lucide-react';
import { IncidentEvidenceViewer } from '@/components/IncidentEvidenceViewer';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const EvidenceCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const { evidenceRefresh, incident, t } = view;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Camera className="h-4 w-4" />
          {t('evidence.title')}
        </CardTitle>
        <CardDescription>{t('evidence.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <IncidentEvidenceViewer 
          incidentId={incident.id} 
          refreshTrigger={evidenceRefresh}
        />
      </CardContent>
    </Card>
  );
};
