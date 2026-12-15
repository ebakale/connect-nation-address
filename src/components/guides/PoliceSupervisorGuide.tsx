import { Card } from "@/components/ui/card";
import { Shield, Users, BarChart, MapPin, Radio, ImageIcon, Flame } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PoliceSupervisorGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.policeSupervisor.policeSupervisorUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.policeSupervisor.completeGuideForSupervisingEmergency')}</p>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          {t('guides.policeSupervisor.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.policeSupervisor.yourRole')}</strong>{' '}{t('guides.policeSupervisor.policeSupervisorsOverseeEmergencyUnits')}</p>
          <p><strong>{t('guides.policeSupervisor.access')}</strong>{' '}{t('guides.policeSupervisor.policeDashboardWithExpandedSupervisor')}</p>
          <p><strong>{t('guides.policeSupervisor.keyPermissions')}</strong>{' '}{t('guides.policeSupervisor.manageUnitsViewAllIncidents')}</p>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.policeSupervisor.unitManagement')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeSupervisor.creatingManagingUnits')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeSupervisor.navigateToUnitManagement')}</li>
            <li>{t('guides.policeSupervisor.clickCreateNewUnit')}</li>
            <li>{t('guides.policeSupervisor.configureUnitDetails')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li><strong>{t('guides.policeSupervisor.unitCode')}</strong>{' '}{t('guides.policeSupervisor.uniqueIdentifierEGP')}</li>
                <li><strong>{t('guides.policeSupervisor.unitName')}</strong>{' '}{t('guides.policeSupervisor.descriptiveName')}</li>
                <li><strong>{t('guides.policeSupervisor.unitType')}</strong>{' '}{t('guides.policeSupervisor.patrolMotorcycleK9SwatEtc')}</li>
                <li><strong>{t('guides.policeSupervisor.coverageRegionCity')}</strong>{' '}{t('guides.policeSupervisor.assignedArea')}</li>
                <li><strong>{t('guides.policeSupervisor.vehicleId')}</strong>{' '}{t('guides.policeSupervisor.policeVehicleNumber')}</li>
                <li><strong>{t('guides.policeSupervisor.radioFrequency')}</strong>{' '}{t('guides.policeSupervisor.communicationChannel')}</li>
              </ul>
            </li>
            <li>{t('guides.policeSupervisor.assignOfficersToUnit')}</li>
            <li>{t('guides.policeSupervisor.designateUnitLead')}</li>
            <li>{t('guides.policeSupervisor.saveUnitBecomesActive')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.assigningOfficersToUnits')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.onlyPoliceOperatorsCanBe')}</li>
            <li>{t('guides.policeSupervisor.dispatchersAndSupervisorsHaveSystem')}</li>
            <li>{t('guides.policeSupervisor.setOfficerRoleOfficerOr')}</li>
            <li>{t('guides.policeSupervisor.officersSeeOnlyTheirUnit')}</li>
            <li>{t('guides.policeSupervisor.reassignOfficersBetweenUnitsAs')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {t('guides.policeSupervisor.monitoringOperations')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeSupervisor.realTimeUnitTracking')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.viewAllUnitsInYour')}</li>
            <li>{t('guides.policeSupervisor.seeUnitStatusAvailableEn')}</li>
            <li>{t('guides.policeSupervisor.trackUnitLocationsInReal')}</li>
            <li>{t('guides.policeSupervisor.monitorActiveIncidentsPerUnit')}</li>
            <li>{t('guides.policeSupervisor.viewDistanceFromUnitsTo')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.incidentOversight')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.viewAllIncidentsInYour')}</li>
            <li>{t('guides.policeSupervisor.monitorIncidentStatusAndResponse')}</li>
            <li>{t('guides.policeSupervisor.reviewFieldNotesFromOperators')}</li>
            <li>{t('guides.policeSupervisor.approveOrDenyBackupRequests')}</li>
            <li>{t('guides.policeSupervisor.reassignIncidentsIfNeeded')}</li>
          </ul>
        </div>
      </Card>

      {/* Evidence Review - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          {t('guides.policeSupervisor.evidenceReview')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeSupervisor.reviewFieldEvidenceCapturedBy')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.viewingEvidence')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeSupervisor.openIncidentDetails')}</li>
            <li>{t('guides.policeSupervisor.navigateToTheEvidenceSection')}</li>
            <li>{t('guides.policeSupervisor.viewPhotosCapturedByField')}</li>
            <li>{t('guides.policeSupervisor.reviewLocationDataAndTimestamps')}</li>
            <li>{t('guides.policeSupervisor.readOfficerDescriptionsOfEvidence')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.evidenceQualityAssessment')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.verifyPhotosAreClearAnd')}</li>
            <li>{t('guides.policeSupervisor.checkDescriptionsAreAdequate')}</li>
            <li>{t('guides.policeSupervisor.ensureProperDocumentationOfScene')}</li>
            <li>{t('guides.policeSupervisor.identifyAnyGapsInEvidence')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.usingEvidenceForOversight')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.verifyOfficersAreFollowingProtocols')}</li>
            <li>{t('guides.policeSupervisor.assessIncidentHandlingQuality')}</li>
            <li>{t('guides.policeSupervisor.identifyTrainingOpportunities')}</li>
            <li>{t('guides.policeSupervisor.supportInvestigationReviews')}</li>
          </ul>
        </div>
      </Card>

      {/* Enhanced Backup Management - UPDATED for Tiered Approval */}
      <Card className="p-6 border-green-500/30">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Radio className="h-5 w-5" />
          {t('guides.policeSupervisor.backupRequestApprovalSupervisorAuthority')}
        </h2>
        <div className="space-y-4">
          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-green-700 mb-2">{t('guides.policeSupervisor.supervisorApprovalAuthority')}</h3>
            <p className="text-sm mb-2">{t('guides.policeSupervisor.asASupervisorYouHave')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
              <li><strong>{t('guides.policeSupervisor.approve')}</strong>{' '}{t('guides.policeSupervisor.backupRequestsDispatchesAdditionalUnits')}</li>
              <li><strong>{t('guides.policeSupervisor.deny')}</strong>{' '}{t('guides.policeSupervisor.backupRequestsRequiresProvidingA')}</li>
              <li><strong>{t('guides.policeSupervisor.modifyPriority')}</strong>{' '}{t('guides.policeSupervisor.adjustUrgencyLevelIfAssessment')}</li>
            </ul>
            <p className="text-sm mt-3 text-green-700">{t('guides.policeSupervisor.dispatchersCanAcknowledgeAndEscalate')}</p>
          </div>

          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-red-600 mb-2">{t('guides.policeSupervisor.officerDownAlerts')}</h3>
            <p className="text-sm">{t('guides.policeSupervisor.whenAnOfficerActivatesThe')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm mt-2">
              <li>{t('guides.policeSupervisor.youReceiveImmediateNotificationRegardless')}</li>
              <li>{t('guides.policeSupervisor.alertIncludesOfficerLocationAnd')}</li>
              <li>{t('guides.policeSupervisor.priorityLevelIsMaximum0')}</li>
              <li>{t('guides.policeSupervisor.allAvailableUnitsShouldRespond')}</li>
            </ul>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-amber-700 mb-2">{t('guides.policeSupervisor.escalatedRequests')}</h3>
            <p className="text-sm">{t('guides.policeSupervisor.whenDispatchersEscalateARequest')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm mt-2">
              <li>{t('guides.policeSupervisor.youReceiveNotificationWithDispatcher')}</li>
              <li>{t('guides.policeSupervisor.requestStatusShowsEscalated')}</li>
              <li>{t('guides.policeSupervisor.reviewContextAndMakeApproval')}</li>
              <li>{t('guides.policeSupervisor.yourDecisionNotifiesBothDispatcher')}</li>
            </ul>
          </div>

          <h3 className="font-semibold">{t('guides.policeSupervisor.approvalWorkflow')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li><strong>{t('guides.policeSupervisor.receiveNotification')}</strong>{' '}{t('guides.policeSupervisor.alertAppearsInBackupRequests')}</li>
            <li><strong>{t('guides.policeSupervisor.acknowledgeReceipt')}</strong>{' '}{t('guides.policeSupervisor.clickAcknowledgeToConfirmYou')}</li>
            <li><strong>{t('guides.policeSupervisor.reviewDetails')}</strong>{' '}{t('guides.policeSupervisor.checkIncidentInfoRequestingUnit')}</li>
            <li><strong>{t('guides.policeSupervisor.makeDecision')}</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li><strong>{t('guides.policeSupervisor.approve2')}</strong>{' '}{t('guides.policeSupervisor.confirmsBackupNotifiesRequestingUnit')}</li>
                <li><strong>{t('guides.policeSupervisor.modifyPriority2')}</strong>{' '}{t('guides.policeSupervisor.adjustUrgencyLevelIfAssessment2')}</li>
                <li><strong>{t('guides.policeSupervisor.deny2')}</strong>{' '}{t('guides.policeSupervisor.mustProvideReasonEG')}</li>
              </ul>
            </li>
            <li><strong>{t('guides.policeSupervisor.monitorResponse')}</strong>{' '}{t('guides.policeSupervisor.trackBackupUnitAcknowledgmentsAnd')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.acknowledgmentTracking')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeSupervisor.receipt')}</strong>{' '}{t('guides.policeSupervisor.yourAcknowledgmentThatRequestWas')}</li>
            <li><strong>{t('guides.policeSupervisor.enRoute')}</strong>{' '}{t('guides.policeSupervisor.backupUnitConfirmsTheyRe')}</li>
            <li><strong>{t('guides.policeSupervisor.onScene')}</strong>{' '}{t('guides.policeSupervisor.backupUnitArrivesAtLocation')}</li>
            <li><strong>{t('guides.policeSupervisor.allClear')}</strong>{' '}{t('guides.policeSupervisor.situationResolvedBackupComplete')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.backupRequestStatuses')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><span className="text-yellow-600 font-medium">{t('guides.policeSupervisor.pending')}</span>{' '}{t('guides.policeSupervisor.awaitingSupervisorReview')}</li>
            <li><span className="text-primary font-medium">{t('guides.policeSupervisor.acknowledged')}</span>{' '}{t('guides.policeSupervisor.requestHasBeenSeen')}</li>
            <li><span className="text-amber-600 font-medium">{t('guides.policeSupervisor.escalated')}</span>{' '}{t('guides.policeSupervisor.dispatcherEscalatedForApproval')}</li>
            <li><span className="text-green-600 font-medium">{t('guides.policeSupervisor.approved')}</span>{' '}{t('guides.policeSupervisor.backupDispatched')}</li>
            <li><span className="text-red-600 font-medium">{t('guides.policeSupervisor.denied')}</span>{' '}{t('guides.policeSupervisor.requestRejectedWithReason')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.policeSupervisor.bestPractice')}</strong>{' '}{t('guides.policeSupervisor.alwaysAcknowledgeReceiptQuicklySo')}</p>
          </div>
        </div>
      </Card>

      {/* Real-Time Analytics - UPDATED */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart className="h-5 w-5" />
          {t('guides.policeSupervisor.realTimePerformanceAnalytics')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeSupervisor.analyticsArePulledDirectlyFrom')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.unitPerformanceMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeSupervisor.responseTimes')}</strong>{' '}{t('guides.policeSupervisor.averageTimeToReachIncidents')}</li>
            <li><strong>{t('guides.policeSupervisor.resolutionTimes')}</strong>{' '}{t('guides.policeSupervisor.timeToHandleIncidents')}</li>
            <li><strong>{t('guides.policeSupervisor.incidentsPerShift')}</strong>{' '}{t('guides.policeSupervisor.workloadTracking')}</li>
            <li><strong>{t('guides.policeSupervisor.statusCompliance')}</strong>{' '}{t('guides.policeSupervisor.timelyStatusUpdates')}</li>
            <li><strong>{t('guides.policeSupervisor.backupRequests')}</strong>{' '}{t('guides.policeSupervisor.frequencyAndReasons')}</li>
            <li><strong>{t('guides.policeSupervisor.evidenceCaptureRate')}</strong>{' '}{t('guides.policeSupervisor.documentationQuality')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.timeRangeOptions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeSupervisor.n7Days')}</strong>{' '}{t('guides.policeSupervisor.recentPerformanceSnapshot')}</li>
            <li><strong>{t('guides.policeSupervisor.n30Days')}</strong>{' '}{t('guides.policeSupervisor.monthlyTrends')}</li>
            <li><strong>{t('guides.policeSupervisor.n90Days')}</strong>{' '}{t('guides.policeSupervisor.quarterlyAnalysis')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.usingAnalytics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.identifyHighPerformingUnits')}</li>
            <li>{t('guides.policeSupervisor.spotAreasNeedingImprovement')}</li>
            <li>{t('guides.policeSupervisor.optimizeUnitCoverageBasedOn')}</li>
            <li>{t('guides.policeSupervisor.planTrainingAndResourcesAllocation')}</li>
            <li>{t('guides.policeSupervisor.generateReportsForUpperManagement')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeSupervisor.personnelManagement')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeSupervisor.officerStatus')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.viewAllOfficersInYour')}</li>
            <li>{t('guides.policeSupervisor.seeCurrentAssignmentsAndAvailability')}</li>
            <li>{t('guides.policeSupervisor.reassignOfficersBetweenUnits')}</li>
            <li>{t('guides.policeSupervisor.removeOfficersFromUnitsShift')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.shiftManagement')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.setUnitsToOfflineAt')}</li>
            <li>{t('guides.policeSupervisor.activateUnitsAtStartOf')}</li>
            <li>{t('guides.policeSupervisor.trackOperatorSessions')}</li>
            <li>{t('guides.policeSupervisor.manageUnitAvailability')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeSupervisor.geographicScope')}</h2>
        <div className="space-y-3">
          <p><strong>{t('guides.policeSupervisor.jurisdictionLimits')}</strong>{' '}{t('guides.policeSupervisor.yourAccessIsLimitedTo')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.scopeTypes')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeSupervisor.city')}</strong>{' '}{t('guides.policeSupervisor.allUnitsAndIncidentsIn')}</li>
            <li><strong>{t('guides.policeSupervisor.regionProvince')}</strong>{' '}{t('guides.policeSupervisor.allCitiesWithinRegion')}</li>
            <li><strong>{t('guides.policeSupervisor.national')}</strong>{' '}{t('guides.policeSupervisor.entireCountryRareHighLevel')}</li>
          </ul>

          <p className="mt-4 text-sm text-muted-foreground">{t('guides.policeSupervisor.yourScopeIsSetBy')}</p>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeSupervisor.bestPractices')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeSupervisor.forEffectiveSupervision')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.monitorUnitLocationsAndStatus')}</li>
            <li>{t('guides.policeSupervisor.respondQuicklyToBackupRequests')}</li>
            <li>{t('guides.policeSupervisor.reviewDailyPerformanceMetrics')}</li>
            <li>{t('guides.policeSupervisor.checkEvidenceQualityFromIncidents')}</li>
            <li>{t('guides.policeSupervisor.ensureBalancedUnitCoverageAcross')}</li>
            <li>{t('guides.policeSupervisor.communicateWithDispatchersForCoordination')}</li>
            <li>{t('guides.policeSupervisor.addressPerformanceIssuesPromptly')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeSupervisor.resourceOptimization')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.deployMoreUnitsToHigh')}</li>
            <li>{t('guides.policeSupervisor.rotateUnitsToBalanceWorkload')}</li>
            <li>{t('guides.policeSupervisor.planCoverageForShiftChanges')}</li>
            <li>{t('guides.policeSupervisor.keepReserveUnitsForBackup')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.policeSupervisor.supervisionPageTitle')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeSupervisor.supervisionPageIntro')}</p>
          <p>{t('guides.policeSupervisor.supervisorScope')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeSupervisor.countryWideStaff')}</li>
            <li>{t('guides.policeSupervisor.countryWideSettings')}</li>
          </ul>
        </div>
      </Card>

      {/* Fire and ambulance units, and merging reports */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5" />
          {t('guides.policeSupervisor.servicesTitle')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.policeSupervisor.servicesUnits')}</li>
          <li>{t('guides.policeSupervisor.mergeSupervisor')}</li>
        </ul>
      </Card>

      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.policeSupervisor.needHelp')}</h2>
        <p>{t('guides.policeSupervisor.contactYourPoliceAdministratorOr')}</p>
      </Card>
    </div>
  );
}
