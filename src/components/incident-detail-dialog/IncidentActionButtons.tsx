// Dispatch controls of the incident, for dispatchers.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { DispatchUnits } from '@/components/DispatchUnits';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

// framed: shown in its own box at the top of the panel (opened to dispatch), without the divider
export const IncidentActionButtons = ({ view, framed = false }: { view: IncidentDetailDialogContext; framed?: boolean }) => {
  const { canAssignUnits, incident, isEditing, loadIncidentLogs, onUpdate, t } = view;
  if (!canAssignUnits || isEditing) return null;
  return (
    <div className={framed ? 'space-y-3' : 'space-y-3 border-t pt-4'}>
      <h4 className="text-sm font-semibold">{t('dispatchUnits.title')}</h4>
      <DispatchUnits incidentId={incident.id} onSent={() => { void loadIncidentLogs(); onUpdate?.(); }} />
    </div>
  );
};
