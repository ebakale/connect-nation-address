// Who attends, who has command at the scene, and dangers to the crews.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HAZARDS, commandService, servicesFor } from '@/lib/emergencyServices';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const SafetyCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const { canMarkHazards, hazards, incident, savingHazard, t, toggleHazard } = view;
  const services = incident.services?.length ? incident.services : servicesFor(incident.emergency_type);
  const command = commandService(incident.emergency_type, hazards, services);
  const name = (s: string) => t(`responseServices.names.${s}`);
  return (
    <Card data-testid="incident-safety" className={hazards.length > 0 ? 'border-destructive' : undefined}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldAlert className="h-4 w-4" />
          {t('responseServices.safetyTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>{t('responseServices.attending')}: {services.map(name).join(', ')}</p>
        {command && services.length > 1 && (
          <p>
            <span className="font-medium">{t('responseServices.command')}: {name(command)}</span>
            {services.includes('ambulance') && command !== 'ambulance' && (
              <span className="text-muted-foreground"> · {t('responseServices.medicalDecides')}</span>
            )}
          </p>
        )}
        <div className="space-y-2">
          <p className="text-muted-foreground">{t(canMarkHazards ? 'responseServices.hazardsHint' : 'responseServices.hazards')}</p>
          <div className="flex flex-wrap gap-2">
            {canMarkHazards ? HAZARDS.map((h) => (
              <Button
                key={h}
                size="sm"
                variant={hazards.includes(h) ? 'destructive' : 'outline'}
                aria-pressed={hazards.includes(h)}
                disabled={savingHazard}
                onClick={() => toggleHazard(h)}
              >
                {t(`responseServices.hazardNames.${h}`)}
              </Button>
            )) : hazards.length > 0
              ? hazards.map((h) => <Badge key={h} variant="destructive">{t(`responseServices.hazardNames.${h}`)}</Badge>)
              : <span>{t('responseServices.noHazards')}</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
