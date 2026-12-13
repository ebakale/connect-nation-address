// Add a note to the incident.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { FileText } from 'lucide-react';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const AddNoteCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const {
    addingNote,
    canAddNotes,
    handleAddNote,
    isResolved,
    newNote,
    setNewNote,
    t,
  } = view;
  return (
    <>
      {canAddNotes && (
        <Card className="border-accent/20 bg-accent/5">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-medium">
               {t('incidentDetails.addFieldNote')}
               {isResolved && <span className="text-xs text-muted-foreground ml-2">{t('incidentDetails.documentationOnly')}</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Textarea
                placeholder={t('incidentDetails.addFieldNotesPlaceholder')}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="flex-1 min-h-[80px] resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleAddNote();
                  }
                }}
              />
              <Button 
                onClick={handleAddNote}
                disabled={addingNote || !newNote.trim()}
                className="sm:self-end w-full sm:w-auto"
              >
                <FileText className="h-4 w-4 mr-2" />
                {t('incidentDetails.addNote')}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {t('incidentDetails.ctrlEnterToAdd')}
            </p>
          </CardContent>
        </Card>
      )}
    </>
  );
};
