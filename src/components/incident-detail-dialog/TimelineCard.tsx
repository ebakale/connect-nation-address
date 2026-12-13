// Timeline of key incident events.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, Shield, CheckCircle, Play } from 'lucide-react';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const TimelineCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const { incident, t } = view;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('incidentDetails.timeline')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="font-medium">{t('incidentDetails.reported')}:</span>
            <span>{new Date(incident.reported_at).toLocaleString()}</span>
          </div>
          {incident.dispatched_at && (
            <div className="flex items-center gap-2">
              <Play className="h-4 w-4 text-orange-600" />
              <span className="font-medium">{t('incidentDetails.dispatched')}:</span>
              <span>{new Date(incident.dispatched_at).toLocaleString()}</span>
            </div>
          )}
          {incident.responded_at && (
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-purple-600" />
              <span className="font-medium">{t('incidentDetails.responded')}:</span>
              <span>{new Date(incident.responded_at).toLocaleString()}</span>
            </div>
          )}
          {incident.resolved_at && (
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="font-medium">{t('incidentDetails.resolved')}:</span>
              <span>{new Date(incident.resolved_at).toLocaleString()}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
