import { Card } from "@/components/ui/card";
import { Radio, AlertTriangle, Users, ImageIcon, Navigation, PhoneIncoming, Flame, Copy } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function EmergencyDispatcherGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.emergencyDispatcher.emergencyDispatcherUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.emergencyDispatcher.completeGuideForManagingEmergency')}</p>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Radio className="h-5 w-5" />
          {t('guides.emergencyDispatcher.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.emergencyDispatcher.yourRole')}</strong>{' '}{t('guides.emergencyDispatcher.emergencyDispatchersManageIncomingIncidents')}</p>
          <p><strong>{t('guides.emergencyDispatcher.access')}</strong>{' '}{t('guides.emergencyDispatcher.policeDashboardAtPoliceDashboard')}</p>
          <p><strong>{t('guides.emergencyDispatcher.keyPermissions')}</strong>{' '}{t('guides.emergencyDispatcher.viewAllIncidentsDispatchUnits')}</p>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          {t('guides.emergencyDispatcher.managingIncidents')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.emergencyDispatcher.incidentDashboard')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.viewAllActiveIncidentsOn')}</li>
            <li>{t('guides.emergencyDispatcher.filterByStatusPriorityType')}</li>
            <li>{t('guides.emergencyDispatcher.clickIncidentForFullDetails')}</li>
            <li>{t('guides.emergencyDispatcher.assignUnitsToIncidents')}</li>
            <li>{t('guides.emergencyDispatcher.trackIncidentStatusAndResponse')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.incidentDetails')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.emergencyDispatcher.location')}</strong>{' '}{t('guides.emergencyDispatcher.addressCoordinatesDistanceToNearest')}</li>
            <li><strong>{t('guides.emergencyDispatcher.navigateButton')}</strong>{' '}{t('guides.emergencyDispatcher.opensMapAppForField')}</li>
            <li><strong>{t('guides.emergencyDispatcher.reporterInfo')}</strong>{' '}{t('guides.emergencyDispatcher.contactDetailsEncrypted')}</li>
            <li><strong>{t('guides.emergencyDispatcher.fieldNotes')}</strong>{' '}{t('guides.emergencyDispatcher.updatesFromRespondingOfficers')}</li>
            <li><strong>{t('guides.emergencyDispatcher.evidenceTab')}</strong>{' '}{t('guides.emergencyDispatcher.photosCapturedByFieldOfficers')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <PhoneIncoming className="h-5 w-5" />
          {t('guides.emergencyDispatcher.takingPhoneCalls')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.emergencyDispatcher.takingPhoneCallsIntro')}</p>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.phoneCallStep1')}</li>
            <li>{t('guides.emergencyDispatcher.phoneCallStep2')}</li>
            <li>{t('guides.emergencyDispatcher.phoneCallStep3')}</li>
            <li>{t('guides.emergencyDispatcher.phoneCallStep4')}</li>
            <li>{t('guides.emergencyDispatcher.phoneCallStep5')}</li>
          </ol>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.emergencyDispatcher.unitCoordination')}
        </h2>
        <div className="space-y-3">
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.viewAvailableUnitsByLocation')}</li>
            <li>{t('guides.emergencyDispatcher.dispatchUnitsToIncidents')}</li>
            <li>{t('guides.emergencyDispatcher.sendMessagesToUnits')}</li>
            <li>{t('guides.emergencyDispatcher.requestBackupWhenNeeded')}</li>
            <li>{t('guides.emergencyDispatcher.monitorUnitStatusInReal')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.distanceTimeEstimates')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.viewDistanceFromEachUnit')}</li>
            <li>{t('guides.emergencyDispatcher.estimatedArrivalTimesDisplayed')}</li>
            <li>{t('guides.emergencyDispatcher.helpsSelectOptimalUnitFor')}</li>
          </ul>
        </div>
      </Card>

      {/* Backup Request Management - UPDATED for Tiered Approval */}
      <Card className="p-6 border-amber-500/30">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          {t('guides.emergencyDispatcher.backupRequestManagement')}
        </h2>
        <div className="space-y-4">
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-red-600 mb-2">{t('guides.emergencyDispatcher.officerDownAlerts')}</h3>
            <p className="text-sm">{t('guides.emergencyDispatcher.criticalAlertsThatBypassNormal')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm mt-2">
              <li>{t('guides.emergencyDispatcher.immediateNotificationToAllDispatchers')}</li>
              <li>{t('guides.emergencyDispatcher.maximumPriorityRequiresImmediateCoordination')}</li>
              <li>{t('guides.emergencyDispatcher.officerLocationIncludedInAlert')}</li>
              <li>{t('guides.emergencyDispatcher.coordinateMassResponseWithAvailable')}</li>
            </ul>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-amber-700 mb-2">{t('guides.emergencyDispatcher.dispatcherCapabilities')}</h3>
            <p className="text-sm mb-2">{t('guides.emergencyDispatcher.asADispatcherYouCan')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
              <li><strong>{t('guides.emergencyDispatcher.acknowledgeReceipt')}</strong>{' '}{t('guides.emergencyDispatcher.confirmYouVeReceivedThe')}</li>
              <li><strong>{t('guides.emergencyDispatcher.markEnRoute')}</strong>{' '}{t('guides.emergencyDispatcher.indicateBackupUnitIsResponding')}</li>
              <li><strong>{t('guides.emergencyDispatcher.markOnScene')}</strong>{' '}{t('guides.emergencyDispatcher.confirmBackupHasArrived')}</li>
              <li><strong>{t('guides.emergencyDispatcher.escalateToSupervisor')}</strong>{' '}{t('guides.emergencyDispatcher.sendForApprovalWhenNeeded')}</li>
            </ul>
            <p className="text-sm mt-3 text-amber-700"><strong>{t('guides.emergencyDispatcher.note')}</strong>{' '}{t('guides.emergencyDispatcher.approvalAndDenialOfBackup')}</p>
          </div>

          <h3 className="font-semibold">{t('guides.emergencyDispatcher.handlingBackupRequests')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li><strong>{t('guides.emergencyDispatcher.acknowledge')}</strong>{' '}{t('guides.emergencyDispatcher.confirmYouVeReceivedThe2')}</li>
            <li><strong>{t('guides.emergencyDispatcher.review')}</strong>{' '}{t('guides.emergencyDispatcher.checkIncidentDetailsUrgencyRequesting')}</li>
            <li><strong>{t('guides.emergencyDispatcher.coordinate')}</strong>{' '}{t('guides.emergencyDispatcher.identifyNearestAvailableBackupUnit')}</li>
            <li><strong>{t('guides.emergencyDispatcher.escalate')}</strong>{' '}{t('guides.emergencyDispatcher.ifApprovalNeededEscalateTo')}</li>
            <li><strong>{t('guides.emergencyDispatcher.track')}</strong>{' '}{t('guides.emergencyDispatcher.monitorBackupUnitAcknowledgmentsAnd')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.escalatingToSupervisor')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.clickEscalateToSupervisorButton')}</li>
            <li>{t('guides.emergencyDispatcher.addNotesExplainingUrgencyOr')}</li>
            <li>{t('guides.emergencyDispatcher.allSupervisorsInTheArea')}</li>
            <li>{t('guides.emergencyDispatcher.requestStatusChangesToEscalated')}</li>
            <li>{t('guides.emergencyDispatcher.supervisorCanThenApproveModify')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.acknowledgmentSystem')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.emergencyDispatcher.receipt')}</strong>{' '}{t('guides.emergencyDispatcher.markRequestAsSeenReceived')}</li>
            <li><strong>{t('guides.emergencyDispatcher.enRoute')}</strong>{' '}{t('guides.emergencyDispatcher.backupUnitConfirmsResponseWith')}</li>
            <li><strong>{t('guides.emergencyDispatcher.onScene')}</strong>{' '}{t('guides.emergencyDispatcher.backupUnitArrived')}</li>
            <li><strong>{t('guides.emergencyDispatcher.allClear')}</strong>{' '}{t('guides.emergencyDispatcher.situationResolved')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.emergencyDispatcher.priority')}</strong>{' '}{t('guides.emergencyDispatcher.officerDownAlertsShouldBe')}</p>
          </div>
        </div>
      </Card>

      {/* Evidence Viewing - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          {t('guides.emergencyDispatcher.fieldEvidence')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.emergencyDispatcher.viewEvidenceCapturedByField')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.accessingEvidence')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.emergencyDispatcher.openIncidentDetails')}</li>
            <li>{t('guides.emergencyDispatcher.scrollToEvidenceSectionOr')}</li>
            <li>{t('guides.emergencyDispatcher.viewPhotosWithDescriptions')}</li>
            <li>{t('guides.emergencyDispatcher.seeCaptureLocationAndTimestamp')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.usingEvidence')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.assessSituationSeverityFromPhotos')}</li>
            <li>{t('guides.emergencyDispatcher.coordinateAdditionalResourcesIfNeeded')}</li>
            <li>{t('guides.emergencyDispatcher.briefBackupUnitsOnScene')}</li>
            <li>{t('guides.emergencyDispatcher.documentIncidentDetailsForRecords')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.emergencyDispatcher.tip')}</strong>{' '}{t('guides.emergencyDispatcher.checkEvidenceRegularlyDuringActive')}</p>
          </div>
        </div>
      </Card>

      {/* Navigation Support - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          {t('guides.emergencyDispatcher.navigationSupport')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.emergencyDispatcher.helpFieldUnitsNavigateTo')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.features')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.viewIncidentLocationOnMap')}</li>
            <li>{t('guides.emergencyDispatcher.navigateButtonOpensExternalMaps')}</li>
            <li>{t('guides.emergencyDispatcher.distanceAndTimeEstimatesFor')}</li>
            <li>{t('guides.emergencyDispatcher.uacUnifiedAddressCodeFor')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.emergencyDispatcher.guidingUnits')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.emergencyDispatcher.shareUacForAddressVerification')}</li>
            <li>{t('guides.emergencyDispatcher.shortCodeCallers')}</li>
            <li>{t('guides.emergencyDispatcher.provideAdditionalLandmarksIfNeeded')}</li>
            <li>{t('guides.emergencyDispatcher.monitorUnitProgressOnMap')}</li>
            <li>{t('guides.emergencyDispatcher.redirectUnitsIfRouteIssues')}</li>
          </ul>
        </div>
      </Card>

      {/* Fire and ambulance units */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5" />
          {t('guides.emergencyDispatcher.servicesTitle')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.emergencyDispatcher.servicesWho')}</li>
          <li>{t('guides.emergencyDispatcher.servicesSuggested')}</li>
        </ul>
      </Card>

      {/* Several reports of one emergency */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Copy className="h-5 w-5" />
          {t('guides.emergencyDispatcher.mergeTitle')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.emergencyDispatcher.mergeFlag')}</li>
          <li>{t('guides.emergencyDispatcher.mergeHow')}</li>
          <li>{t('guides.emergencyDispatcher.mergeEffect')}</li>
          <li>{t('guides.emergencyDispatcher.mergeUndo')}</li>
        </ul>
      </Card>

      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.emergencyDispatcher.needHelp')}</h2>
        <p>{t('guides.emergencyDispatcher.contactYourSupervisorOrSystem')}</p>
      </Card>
    </div>
  );
}
