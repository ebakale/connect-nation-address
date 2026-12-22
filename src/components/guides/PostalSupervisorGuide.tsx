import { Card } from "@/components/ui/card";
import { BarChart3, Users, Package, FileText, Shield, Clock, DollarSign, RotateCcw, Truck, Landmark, Receipt, Globe, MessageSquare } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PostalSupervisorGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.postalSupervisor.postalSupervisorUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.postalSupervisor.completeGuideForOverseeingPostal')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          {t('guides.postalSupervisor.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.postalSupervisor.yourRole')}</strong>{' '}{t('guides.postalSupervisor.postalSupervisorsOverseeAllPostal')}</p>
          <p><strong>{t('guides.postalSupervisor.access')}</strong>{' '}{t('guides.postalSupervisor.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.postalSupervisor.keyPermissions')}</strong>{' '}{t('guides.postalSupervisor.viewAllOrdersApproveReject')}</p>
        </div>
      </Card>

      {/* Dashboard Overview */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {t('guides.postalSupervisor.dashboardOverview')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.yourDashboardProvidesRealTime')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.keyMetrics')}</h3>
          <div className="grid md:grid-cols-2 gap-4 mt-2">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalSupervisor.orderStatistics')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalSupervisor.totalOrdersToday')}</li>
                <li>{t('guides.postalSupervisor.pendingIntakeCount')}</li>
                <li>{t('guides.postalSupervisor.outForDeliveryCount')}</li>
                <li>{t('guides.postalSupervisor.deliveredTodayCount')}</li>
                <li>{t('guides.postalSupervisor.failedDeliveries')}</li>
                <li>{t('guides.postalSupervisor.codOrdersPendingCollection')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalSupervisor.performanceMetrics')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalSupervisor.deliverySuccessRate')}</li>
                <li>{t('guides.postalSupervisor.averageDeliveryTime')}</li>
                <li>{t('guides.postalSupervisor.onTimeDeliveryPercentage')}</li>
                <li>{t('guides.postalSupervisor.agentUtilizationRate')}</li>
                <li>{t('guides.postalSupervisor.pickupCompletionRate')}</li>
              </ul>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalSupervisor.filters')}</strong>{' '}{t('guides.postalSupervisor.useDateRangeAndStatus')}</p>
          </div>
        </div>
      </Card>

      {/* COD Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          {t('guides.postalSupervisor.codManagementReconciliation')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.trackAndReconcileCashOn')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.codDashboard')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.totalCodPendingCollection')}</li>
            <li>{t('guides.postalSupervisor.totalCodCollectedAwaitingRemittance')}</li>
            <li>{t('guides.postalSupervisor.totalCodRemittedToday')}</li>
            <li>{t('guides.postalSupervisor.outstandingByAgent')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.dailyReconciliationProcess')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalSupervisor.atEndOfShiftAgents')}</li>
            <li>{t('guides.postalSupervisor.accessTheCodTabTo')}</li>
            <li>{t('guides.postalSupervisor.verifyCashAmountsMatchSystem')}</li>
            <li>{t('guides.postalSupervisor.markCollectionsAsRemittedWhen')}</li>
            <li>{t('guides.postalSupervisor.enterRemittanceReferenceNumber')}</li>
            <li>{t('guides.postalSupervisor.systemUpdatesCollectionStatus')}</li>
          </ol>

          <div className="grid md:grid-cols-3 gap-4 mt-4">
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-yellow-600">{t('guides.postalSupervisor.pending')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalSupervisor.codNotYetCollected')}</p>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-primary">{t('guides.postalSupervisor.collected')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalSupervisor.agentHasCashNotRemitted')}</p>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-green-600">{t('guides.postalSupervisor.remitted')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalSupervisor.cashSubmittedToOffice')}</p>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalSupervisor.important')}</strong>{' '}{t('guides.postalSupervisor.reconcileCodCollectionsDailyDiscrepancies')}</p>
          </div>
        </div>
      </Card>

      {/* Returns Tracking */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <RotateCcw className="h-5 w-5" />
          {t('guides.postalSupervisor.returnsTracking')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.monitorTheCompleteReturnOrder')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.returnPipeline')}</h3>
          <div className="grid md:grid-cols-2 gap-4 mt-2">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalSupervisor.returnReasons')}</h4>
              <ul className="text-sm mt-2 space-y-1">
                <li>{t('guides.postalSupervisor.failedDeliveryMaxAttempts')}</li>
                <li>{t('guides.postalSupervisor.customerReturnRequest')}</li>
                <li>{t('guides.postalSupervisor.senderRecall')}</li>
                <li>{t('guides.postalSupervisor.refusedByRecipient')}</li>
                <li>{t('guides.postalSupervisor.wrongItemDamaged')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalSupervisor.returnMetrics')}</h4>
              <ul className="text-sm mt-2 space-y-1">
                <li>{t('guides.postalSupervisor.returnsInitiatedToday')}</li>
                <li>{t('guides.postalSupervisor.returnsInTransit')}</li>
                <li>{t('guides.postalSupervisor.returnsReceivedAtOffice')}</li>
                <li>{t('guides.postalSupervisor.returnsProcessedClosed')}</li>
                <li>{t('guides.postalSupervisor.averageReturnTime')}</li>
              </ul>
            </div>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.supervisorActions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.reviewReturnReasonsForPatterns')}</li>
            <li>{t('guides.postalSupervisor.approveReturnRequests')}</li>
            <li>{t('guides.postalSupervisor.markReturnsAsReceivedWhen')}</li>
            <li>{t('guides.postalSupervisor.closeReturnsAfterProcessing')}</li>
            <li>{t('guides.postalSupervisor.investigateHighReturnRates')}</li>
          </ul>
        </div>
      </Card>

      {/* Pickup Oversight */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Truck className="h-5 w-5" />
          {t('guides.postalSupervisor.pickupRequestOversight')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.monitorCitizenPickupRequestFulfillment')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.pickupMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.totalRequestsToday')}</li>
            <li>{t('guides.postalSupervisor.pendingScheduling')}</li>
            <li>{t('guides.postalSupervisor.scheduledForToday')}</li>
            <li>{t('guides.postalSupervisor.completedToday')}</li>
            <li>{t('guides.postalSupervisor.failedCancelled')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.supervisorActions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.reviewOverduePickupRequests')}</li>
            <li>{t('guides.postalSupervisor.reassignFailedPickups')}</li>
            <li>{t('guides.postalSupervisor.monitorCitizenComplaints')}</li>
            <li>{t('guides.postalSupervisor.trackPickupCompletionRatesBy')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalSupervisor.sla')}</strong>{' '}{t('guides.postalSupervisor.pickupRequestsShouldBeScheduled')}</p>
          </div>
        </div>
      </Card>

      {/* Order Approval */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          {t('guides.postalSupervisor.orderOversight')}
        </h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalSupervisor.reviewingOrders')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalSupervisor.accessAllOrdersViewFor')}</li>
              <li>{t('guides.postalSupervisor.filterByStatusDateAgent')}</li>
              <li>{t('guides.postalSupervisor.clickAnyOrderToSee')}</li>
              <li>{t('guides.postalSupervisor.viewCompleteStatusHistoryTimeline')}</li>
            </ul>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalSupervisor.approvingRejectingOrders')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalSupervisor.reviewOrderDetailsAndRecipient')}</li>
              <li>{t('guides.postalSupervisor.verifyUacIsValidAnd')}</li>
              <li>{t('guides.postalSupervisor.approveLegitimateOrdersForDispatch')}</li>
              <li>{t('guides.postalSupervisor.rejectOrdersWithIssuesProvide')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalSupervisor.reviewingProofOfDelivery')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalSupervisor.accessDeliveredOrders')}</li>
              <li>{t('guides.postalSupervisor.viewCapturedPhotosAndSignatures')}</li>
              <li>{t('guides.postalSupervisor.verifyGpsLocationMatchesUac')}</li>
              <li>{t('guides.postalSupervisor.flagIssuesForInvestigationIf')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Agent Performance */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.postalSupervisor.agentPerformanceMonitoring')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.trackAndManageDeliveryAgent')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.agentMetrics')}</h3>
          <div className="grid md:grid-cols-3 gap-4 mt-2">
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-primary">{t('guides.postalSupervisor.deliveries')}</h4>
              <ul className="text-sm mt-1 space-y-1">
                <li>{t('guides.postalSupervisor.totalAssigned')}</li>
                <li>{t('guides.postalSupervisor.completedToday')}</li>
                <li>{t('guides.postalSupervisor.successRate')}</li>
              </ul>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-green-600">{t('guides.postalSupervisor.efficiency')}</h4>
              <ul className="text-sm mt-1 space-y-1">
                <li>{t('guides.postalSupervisor.avgDeliveryTime')}</li>
                <li>{t('guides.postalSupervisor.onTimeRate')}</li>
                <li>{t('guides.postalSupervisor.routeAdherence')}</li>
              </ul>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-gold">{t('guides.postalSupervisor.quality')}</h4>
              <ul className="text-sm mt-1 space-y-1">
                <li>{t('guides.postalSupervisor.proofCaptureRate')}</li>
                <li>{t('guides.postalSupervisor.customerComplaints')}</li>
                <li>{t('guides.postalSupervisor.failedDeliveries')}</li>
              </ul>
            </div>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.additionalMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.pickupCompletionRate')}</li>
            <li>{t('guides.postalSupervisor.codCollectionAccuracy')}</li>
            <li>{t('guides.postalSupervisor.returnHandlingTime')}</li>
          </ul>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalSupervisor.actionItems')}</strong>{' '}{t('guides.postalSupervisor.agentsWithHighFailureRates')}</p>
          </div>
        </div>
      </Card>

      {/* Reporting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('guides.postalSupervisor.reportsExport')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.generateReportsForAnalysisAnd')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.availableReports')}</h3>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li><strong>{t('guides.postalSupervisor.dailyDeliveryReport')}</strong>{' '}{t('guides.postalSupervisor.allDeliveriesWithStatusAnd')}</li>
            <li><strong>{t('guides.postalSupervisor.agentPerformanceReport')}</strong>{' '}{t('guides.postalSupervisor.metricsByAgent')}</li>
            <li><strong>{t('guides.postalSupervisor.failedDeliveriesReport')}</strong>{' '}{t('guides.postalSupervisor.allFailuresWithReasons')}</li>
            <li><strong>{t('guides.postalSupervisor.geographicCoverageReport')}</strong>{' '}{t('guides.postalSupervisor.deliveriesByRegion')}</li>
            <li><strong>{t('guides.postalSupervisor.codReconciliationReport')}</strong>{' '}{t('guides.postalSupervisor.collectionsAndRemittances')}</li>
            <li><strong>{t('guides.postalSupervisor.returnsReport')}</strong>{' '}{t('guides.postalSupervisor.returnOrdersAndReasons')}</li>
            <li><strong>{t('guides.postalSupervisor.pickupReport')}</strong>{' '}{t('guides.postalSupervisor.pickupRequestsAndCompletion')}</li>
            <li><strong>{t('guides.postalSupervisor.bulkImportSummary')}</strong>{' '}{t('guides.postalSupervisor.importJobResults')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.exportOptions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.postalSupervisor.csv')}</strong>{' '}{t('guides.postalSupervisor.forSpreadsheetAnalysis')}</li>
            <li><strong>{t('guides.postalSupervisor.pdf')}</strong>{' '}{t('guides.postalSupervisor.forOfficialDocumentation')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalSupervisor.scheduling')}</strong>{' '}{t('guides.postalSupervisor.useDateRangeFiltersTo')}</p>
          </div>
        </div>
      </Card>

      {/* Escalation Handling */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          {t('guides.postalSupervisor.handlingEscalations')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.manageDeliveryIssuesAndCustomer')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalSupervisor.commonEscalationTypes')}</h3>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li><strong>{t('guides.postalSupervisor.multipleFailedAttempts')}</strong>{' '}{t('guides.postalSupervisor.after3FailuresReviewAnd')}</li>
            <li><strong>{t('guides.postalSupervisor.addressIssues')}</strong>{' '}{t('guides.postalSupervisor.coordinateWithNarTeamFor')}</li>
            <li><strong>{t('guides.postalSupervisor.customerComplaints2')}</strong>{' '}{t('guides.postalSupervisor.reviewProofOfDeliveryInvestigate')}</li>
            <li><strong>{t('guides.postalSupervisor.missingPackages')}</strong>{' '}{t('guides.postalSupervisor.trackStatusHistoryIdentifyLast')}</li>
            <li><strong>{t('guides.postalSupervisor.codDisputes')}</strong>{' '}{t('guides.postalSupervisor.verifyCollectionRecordsAndReceipts')}</li>
            <li><strong>{t('guides.postalSupervisor.pickupNoShows')}</strong>{' '}{t('guides.postalSupervisor.contactRequesterRescheduleOrCancel')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalSupervisor.resolution')}</strong>{' '}{t('guides.postalSupervisor.documentAllEscalationResolutionsFor')}</p>
          </div>
        </div>
      </Card>

      {/* Post offices and staff */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Landmark className="h-5 w-5" />
          {t('guides.postalSupervisor.postOffices')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.postOfficesIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.postOfficesKeep')}</li>
            <li>{t('guides.postalSupervisor.postOfficesStaff')}</li>
            <li>{t('guides.postalSupervisor.postOfficesMove')}</li>
            <li>{t('guides.postalSupervisor.postOfficesMissing')}</li>
          </ul>
        </div>
      </Card>

      {/* Prices, takings and receipts */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          {t('guides.postalSupervisor.payments')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.paymentsIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.paymentsPrices')}</li>
            <li>{t('guides.postalSupervisor.paymentsTakings')}</li>
            <li>{t('guides.postalSupervisor.paymentsVoid')}</li>
          </ul>
        </div>
      </Card>

      {/* Mail from abroad */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5" />
          {t('guides.postalSupervisor.international')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalSupervisor.internationalIntro')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalSupervisor.internationalOverdue')}</li>
            <li>{t('guides.postalSupervisor.internationalVoid')}</li>
          </ul>
        </div>
      </Card>

      {/* Text messages to recipients */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          {t('guides.postalSupervisor.sms')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.postalSupervisor.smsSetup')}</li>
          <li>{t('guides.postalSupervisor.smsOptOut')}</li>
        </ul>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.postalSupervisor.bestPractices')}</h2>
        <div className="space-y-3">
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>{t('guides.postalSupervisor.reviewDashboardMetricsAtStart')}</li>
            <li>{t('guides.postalSupervisor.reconcileCodCollectionsDaily')}</li>
            <li>{t('guides.postalSupervisor.monitorRealTimeDeliveryStatus')}</li>
            <li>{t('guides.postalSupervisor.investigateFailedDeliveriesPromptly')}</li>
            <li>{t('guides.postalSupervisor.trackReturnPipelineForBottlenecks')}</li>
            <li>{t('guides.postalSupervisor.reviewPickupCompletionRates')}</li>
            <li>{t('guides.postalSupervisor.provideFeedbackToAgentsOn')}</li>
            <li>{t('guides.postalSupervisor.generateWeeklyReportsForManagement')}</li>
            <li>{t('guides.postalSupervisor.reviewProofOfDeliveryFor')}</li>
            <li>{t('guides.postalSupervisor.addressEscalationsWithin24Hours')}</li>
            <li>{t('guides.postalSupervisor.trackTrendsInDeliverySuccess')}</li>
            <li>{t('guides.postalSupervisor.coordinateWithDispatchersOnWorkload')}</li>
            <li>{t('guides.postalSupervisor.monitorBulkImportErrorRates')}</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
