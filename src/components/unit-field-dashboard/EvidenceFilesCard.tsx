// Evidence files picked for upload.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { FileText } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const EvidenceFilesCard = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { evidenceFiles, t } = field;
  return (
    <>
      {evidenceFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t('fieldDashboard.evidenceFiles')} ({evidenceFiles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {evidenceFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 p-2 border rounded text-xs">
                  <FileText className="h-3 w-3" />
                  <span className="truncate">{file.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};
