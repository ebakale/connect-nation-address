// Detailed activity log.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const ActivityLogCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const {
    currentPage,
    incident,
    logs,
    logsPerPage,
    reporterInfo,
    setCurrentPage,
    t,
    userNames,
  } = view;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('incidentDetails.activityLog')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {logs.length > 0 ? (
            <>
              {logs
                .slice((currentPage - 1) * logsPerPage, currentPage * logsPerPage)
                .map((log, index) => (
                  <div key={log.id || index} className="border-l-2 border-gray-200 pl-3 pb-3">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {log.action.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium mb-1">
                      {userNames[log.user_id]
                        || (log.user_id === incident.reporter_id && reporterInfo.name)
                        || t(log.user_id === incident.reporter_id ? 'responseServices.caller' : 'incidentDetails.unknownUser')}
                    </p>
                    {(log.details?.message || log.details?.notes) && (
                      <p className="text-sm text-gray-700 mb-1">
                        {log.details?.notes || log.details?.message}
                      </p>
                    )}
                    {log.details?.unit_name && (
                      <p className="text-xs text-muted-foreground">
                        {t('incidentDetails.unit')}: {log.details.unit_name} ({log.details.unit_code})
                      </p>
                    )}
                  </div>
                ))}

              {/* Pagination */}
              {logs.length > logsPerPage && (
                <div className="mt-4 flex justify-center">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious 
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (currentPage > 1) setCurrentPage(currentPage - 1);
                          }}
                          className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>

                      {Array.from({ length: Math.ceil(logs.length / logsPerPage) }, (_, i) => i + 1).map((page) => (
                        <PaginationItem key={page}>
                          <PaginationLink
                            href="#"
                            isActive={currentPage === page}
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(page);
                            }}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ))}

                      <PaginationItem>
                        <PaginationNext 
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (currentPage < Math.ceil(logs.length / logsPerPage)) setCurrentPage(currentPage + 1);
                          }}
                          className={currentPage === Math.ceil(logs.length / logsPerPage) ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t('incidentDetails.noActivityLogsAvailable')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
