import { Card } from "@/components/ui/card";
import { Truck, Users, Route, Clock, BarChart3, Package, RotateCcw, Upload } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PostalDispatcherGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.postalDispatcher.postalDispatcherUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.postalDispatcher.completeGuideForAssigningOrders')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Truck className="h-5 w-5" />
          {t('guides.postalDispatcher.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.postalDispatcher.yourRole')}</strong>{' '}{t('guides.postalDispatcher.postalDispatchersManageOrderAssignments')}</p>
          <p><strong>{t('guides.postalDispatcher.access')}</strong>{' '}{t('guides.postalDispatcher.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.postalDispatcher.keyPermissions')}</strong>{' '}{t('guides.postalDispatcher.assignOrdersToAgentsManage')}</p>
        </div>
      </Card>

      {/* Order Assignment */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.postalDispatcher.orderAssignment')}
        </h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalDispatcher.step1ReviewAssignmentQueue')}</h3>
            <p>{t('guides.postalDispatcher.accessTheReadyForAssignment')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2 mt-2">
              <li>{t('guides.postalDispatcher.filterByPriorityDateOr')}</li>
              <li>{t('guides.postalDispatcher.sortByDeadlineToPrioritize')}</li>
              <li>{t('guides.postalDispatcher.viewRecipientUacLocationOn')}</li>
              <li>{t('guides.postalDispatcher.checkRecipientDeliveryPreferences')}</li>
            </ul>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalDispatcher.step2SelectDeliveryAgent')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalDispatcher.viewAvailableAgentsAndTheir')}</li>
              <li>{t('guides.postalDispatcher.checkAgentAssignedRegionsZones')}</li>
              <li>{t('guides.postalDispatcher.considerAgentProximityToPickup')}</li>
              <li>{t('guides.postalDispatcher.balanceWorkloadAcrossTeam')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalDispatcher.step3AssignOrder')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalDispatcher.clickAssignOnTheOrder')}</li>
              <li>{t('guides.postalDispatcher.selectAgentFromDropdown')}</li>
              <li>{t('guides.postalDispatcher.setRouteSequenceNumberFor')}</li>
              <li>{t('guides.postalDispatcher.addAssignmentNotesIfNeeded')}</li>
              <li>{t('guides.postalDispatcher.setEstimatedDeliveryTime')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalDispatcher.step4ConfirmAssignment')}</h3>
            <p>{t('guides.postalDispatcher.clickConfirmAssignmentAgentReceives')}</p>
          </div>
        </div>
      </Card>

      {/* Pickup Request Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          {t('guides.postalDispatcher.managingPickupRequests')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.citizensCanRequestPackageCollection')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.pickupRequestWorkflow')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalDispatcher.accessThePickupsTabTo')}</li>
            <li>{t('guides.postalDispatcher.reviewRequestDetailsAddressPackage')}</li>
            <li>{t('guides.postalDispatcher.scheduleAPickupDateTime')}</li>
            <li>{t('guides.postalDispatcher.assignToAnAvailableAgent')}</li>
            <li>{t('guides.postalDispatcher.monitorPickupCompletion')}</li>
          </ol>

          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalDispatcher.requestInformation')}</h4>
              <ul className="text-sm mt-2 space-y-1">
                <li>{t('guides.postalDispatcher.requesterNameAndContact')}</li>
                <li>{t('guides.postalDispatcher.pickupAddressUacVerified')}</li>
                <li>{t('guides.postalDispatcher.numberOfPackages')}</li>
                <li>{t('guides.postalDispatcher.estimatedWeight')}</li>
                <li>{t('guides.postalDispatcher.preferredDateTimeWindow')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalDispatcher.pickupStatuses')}</h4>
              <ul className="text-sm mt-2 space-y-1">
                <li><span className="text-yellow-600">●</span>{' '}{t('guides.postalDispatcher.pendingAwaitingScheduling')}</li>
                <li><span className="text-blue-600">●</span>{' '}{t('guides.postalDispatcher.scheduledDateTimeConfirmed')}</li>
                <li><span className="text-purple-600">●</span>{' '}{t('guides.postalDispatcher.assignedAgentAssigned')}</li>
                <li><span className="text-orange-600">●</span>{' '}{t('guides.postalDispatcher.enRouteAgentOnThe')}</li>
                <li><span className="text-green-600">●</span>{' '}{t('guides.postalDispatcher.completedPackagesCollected')}</li>
              </ul>
            </div>
          </div>

          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalDispatcher.tip')}</strong>{' '}{t('guides.postalDispatcher.groupPickupRequestsByArea')}</p>
          </div>
        </div>
      </Card>

      {/* Returns Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <RotateCcw className="h-5 w-5" />
          {t('guides.postalDispatcher.returnsReverseLogistics')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.trackAndManageReturnOrders')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.returnSources')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.postalDispatcher.failedDelivery')}</strong>{' '}{t('guides.postalDispatcher.afterMaxDeliveryAttempts')}</li>
            <li><strong>{t('guides.postalDispatcher.customerReturn')}</strong>{' '}{t('guides.postalDispatcher.recipientInitiatesReturn')}</li>
            <li><strong>{t('guides.postalDispatcher.senderRecall')}</strong>{' '}{t('guides.postalDispatcher.senderRequestsReturnBeforeDelivery')}</li>
            <li><strong>{t('guides.postalDispatcher.refused')}</strong>{' '}{t('guides.postalDispatcher.recipientRefusedPackage')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.returnWorkflow')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalDispatcher.accessTheReturnsTabTo')}</li>
            <li>{t('guides.postalDispatcher.reviewReturnReasonAndOriginal')}</li>
            <li>{t('guides.postalDispatcher.arrangeCollectionAgentPickupOr')}</li>
            <li>{t('guides.postalDispatcher.trackReturnToOriginPost')}</li>
            <li>{t('guides.postalDispatcher.markAsProcessedWhenComplete')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <h4 className="font-semibold">{t('guides.postalDispatcher.returnStatuses')}</h4>
            <ul className="text-sm mt-2 space-y-1">
              <li><span className="text-yellow-600">●</span>{' '}{t('guides.postalDispatcher.initiatedReturnRequested')}</li>
              <li><span className="text-blue-600">●</span>{' '}{t('guides.postalDispatcher.labelGeneratedReturnLabelCreated')}</li>
              <li><span className="text-orange-600">●</span>{' '}{t('guides.postalDispatcher.inTransitBeingReturned')}</li>
              <li><span className="text-green-600">●</span>{' '}{t('guides.postalDispatcher.receivedBackAtOriginOffice')}</li>
              <li><span className="text-gray-600">●</span>{' '}{t('guides.postalDispatcher.processedReturnCompleted')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Bulk Import Review */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Upload className="h-5 w-5" />
          {t('guides.postalDispatcher.bulkImportReview')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.monitorAndReviewBulkOrder')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.importJobInformation')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalDispatcher.totalRowsInUploadedFile')}</li>
            <li>{t('guides.postalDispatcher.successfullyProcessedOrders')}</li>
            <li>{t('guides.postalDispatcher.failedRowsWithErrorDetails')}</li>
            <li>{t('guides.postalDispatcher.processingStatusAndTime')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.commonImportErrors')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.postalDispatcher.invalidUac')}</strong>{' '}{t('guides.postalDispatcher.recipientAddressNotFoundIn')}</li>
            <li><strong>{t('guides.postalDispatcher.missingRequiredField')}</strong>{' '}{t('guides.postalDispatcher.senderNameRecipientNameEtc')}</li>
            <li><strong>{t('guides.postalDispatcher.invalidPackageType')}</strong>{' '}{t('guides.postalDispatcher.unrecognizedPackageTypeValue')}</li>
            <li><strong>{t('guides.postalDispatcher.formatError')}</strong>{' '}{t('guides.postalDispatcher.csvFormattingIssues')}</li>
          </ul>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalDispatcher.action')}</strong>{' '}{t('guides.postalDispatcher.forFailedImportsCoordinateWith')}</p>
          </div>
        </div>
      </Card>

      {/* Route Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Route className="h-5 w-5" />
          {t('guides.postalDispatcher.routeManagement')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.optimizeDeliveryRoutesForEfficiency')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.routeSequencing')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalDispatcher.assignSequenceNumbersToOrders')}</li>
            <li>{t('guides.postalDispatcher.groupOrdersByGeographicArea')}</li>
            <li>{t('guides.postalDispatcher.considerTrafficPatternsAndDelivery')}</li>
            <li>{t('guides.postalDispatcher.placeTimeSensitiveOrdersEarly')}</li>
            <li>{t('guides.postalDispatcher.includePickupRequestsInRoute')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.mapView')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalDispatcher.viewAllAssignedOrdersOn')}</li>
            <li>{t('guides.postalDispatcher.seeAgentCurrentLocationsIf')}</li>
            <li>{t('guides.postalDispatcher.visualizeDeliveryClusters')}</li>
            <li>{t('guides.postalDispatcher.identifyRouteInefficiencies')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalDispatcher.tip2')}</strong>{' '}{t('guides.postalDispatcher.useTheMapViewTo')}</p>
          </div>
        </div>
      </Card>

      {/* Agent Workload */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {t('guides.postalDispatcher.agentWorkloadManagement')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.monitorAndBalanceAgentWorkloads')}</p>
          
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalDispatcher.workloadMetrics')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.postalDispatcher.activeAssignmentsCount')}</li>
                <li>{t('guides.postalDispatcher.pendingPickupsCount')}</li>
                <li>{t('guides.postalDispatcher.completedTodayCount')}</li>
                <li>{t('guides.postalDispatcher.averageDeliveryTime')}</li>
                <li>{t('guides.postalDispatcher.successRatePercentage')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalDispatcher.statusIndicators')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li><span className="text-green-600">●</span>{' '}{t('guides.postalDispatcher.availableCanTakeOrders')}</li>
                <li><span className="text-yellow-600">●</span>{' '}{t('guides.postalDispatcher.busyCurrentlyDelivering')}</li>
                <li><span className="text-red-600">●</span>{' '}{t('guides.postalDispatcher.unavailableOffDuty')}</li>
              </ul>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalDispatcher.balance')}</strong>{' '}{t('guides.postalDispatcher.avoidOverloadingSingleAgentsDistribute')}</p>
          </div>
        </div>
      </Card>

      {/* Status Updates */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          {t('guides.postalDispatcher.monitoringDeliveries')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalDispatcher.trackOrderProgressInReal')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalDispatcher.statusTransitions')}</h3>
          <div className="flex flex-col gap-2 mt-2">
            {[
              { from: t('guides.postalDispatcher.readyForAssignment'), to: t('guides.postalDispatcher.assigned'), actor: t('guides.postalDispatcher.dispatcherAssignsAgent') },
              { from: t('guides.postalDispatcher.assigned'), to: t('guides.postalDispatcher.outForDelivery'), actor: t('guides.postalDispatcher.agentPicksUpPackage') },
              { from: t('guides.postalDispatcher.outForDelivery'), to: t('guides.postalDispatcher.delivered'), actor: t('guides.postalDispatcher.agentCompletesDelivery') },
              { from: t('guides.postalDispatcher.outForDelivery'), to: t('guides.postalDispatcher.failed'), actor: t('guides.postalDispatcher.deliveryAttemptFailed') },
              { from: t('guides.postalDispatcher.failed'), to: t('guides.postalDispatcher.outForDelivery'), actor: t('guides.postalDispatcher.retryScheduled') },
              { from: t('guides.postalDispatcher.failed3x'), to: t('guides.postalDispatcher.returnInitiated'), actor: t('guides.postalDispatcher.autoReturnTriggered') },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm">
                <span className="font-medium">{item.from}</span>
                <span>→</span>
                <span className="font-medium">{item.to}</span>
                <span className="text-muted-foreground">({item.actor})</span>
              </div>
            ))}
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalDispatcher.realTimeUpdates')}</strong>{' '}{t('guides.postalDispatcher.dashboardRefreshesAutomaticallyClickAny')}</p>
          </div>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.postalDispatcher.bestPractices')}</h2>
        <div className="space-y-3">
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>{t('guides.postalDispatcher.processAssignmentQueueAtStart')}</li>
            <li>{t('guides.postalDispatcher.checkRecipientPreferencesBeforeAssignment')}</li>
            <li>{t('guides.postalDispatcher.groupNearbyDeliveriesAndPickups')}</li>
            <li>{t('guides.postalDispatcher.prioritizeOrdersByDeadline')}</li>
            <li>{t('guides.postalDispatcher.schedulePickupsWithinRequestedTime')}</li>
            <li>{t('guides.postalDispatcher.monitorAgentLocationsThroughoutDay')}</li>
            <li>{t('guides.postalDispatcher.reassignFailedDeliveriesPromptly')}</li>
            <li>{t('guides.postalDispatcher.trackReturnOrdersToCompletion')}</li>
            <li>{t('guides.postalDispatcher.reviewBulkImportResultsFor')}</li>
            <li>{t('guides.postalDispatcher.communicateSpecialInstructionsToAgents')}</li>
            <li>{t('guides.postalDispatcher.balanceWorkloadToPreventAgent')}</li>
            <li>{t('guides.postalDispatcher.reviewEndOfDayReports')}</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
