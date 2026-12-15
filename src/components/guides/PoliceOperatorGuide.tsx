import { Card } from "@/components/ui/card";
import { Radio, MapPin, Camera, MessageSquare, AlertCircle, Navigation, ImagePlus, Ruler, Flame } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PoliceOperatorGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.policeOperator.policeOperatorFieldUnitUser')}</h1>
        <p className="text-muted-foreground">{t('guides.policeOperator.completeGuideForRespondingTo')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Radio className="h-5 w-5" />
          {t('guides.policeOperator.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.policeOperator.yourRole')}</strong>{' '}{t('guides.policeOperator.policeOperatorsAreFieldOfficers')}</p>
          <p><strong>{t('guides.policeOperator.access')}</strong>{' '}{t('guides.policeOperator.policeDashboardAtPoliceDashboard')}</p>
          <p><strong>{t('guides.policeOperator.keyPermissions')}</strong>{' '}{t('guides.policeOperator.viewAssignedIncidentsUpdateIncident')}</p>
        </div>
      </Card>

      {/* Unit Assignment */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeOperator.yourUnitAssignment')}</h2>
        <div className="space-y-3">
          <p>{t('guides.policeOperator.youAreAssignedToA')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.unitInformation')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeOperator.unitCode')}</strong>{' '}{t('guides.policeOperator.yourUniqueIdentifierEG')}</li>
            <li><strong>{t('guides.policeOperator.unitType')}</strong>{' '}{t('guides.policeOperator.patrolMotorcycleK9Etc')}</li>
            <li><strong>{t('guides.policeOperator.coverageArea')}</strong>{' '}{t('guides.policeOperator.yourAssignedRegionCity')}</li>
            <li><strong>{t('guides.policeOperator.unitMembers')}</strong>{' '}{t('guides.policeOperator.yourTeamMembers')}</li>
            <li><strong>{t('guides.policeOperator.unitLead')}</strong>{' '}{t('guides.policeOperator.yourTeamLeaderIfApplicable')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.unitStatus')}</h3>
          <ul className="space-y-1 ml-4">
            <li><strong className="text-green-600">{t('guides.policeOperator.available')}</strong>{' '}{t('guides.policeOperator.readyForDispatch')}</li>
            <li><strong className="text-primary">{t('guides.policeOperator.enRoute')}</strong>{' '}{t('guides.policeOperator.travelingToIncident')}</li>
            <li><strong className="text-yellow-600">{t('guides.policeOperator.onScene')}</strong>{' '}{t('guides.policeOperator.atIncidentLocation')}</li>
            <li><strong className="text-gold">{t('guides.policeOperator.busy')}</strong>{' '}{t('guides.policeOperator.engagedInIncident')}</li>
            <li><strong className="text-red-600">{t('guides.policeOperator.offline')}</strong>{' '}{t('guides.policeOperator.notAvailableForDispatch')}</li>
          </ul>
        </div>
      </Card>

      {/* Receiving Incidents */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          {t('guides.policeOperator.receivingIncidentAssignments')}
        </h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.policeOperator.step1ReceiveNotification')}</h3>
            <p className="mb-2">{t('guides.policeOperator.whenDispatchedToAnIncident')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.policeOperator.pushNotificationIfOnMobile')}</li>
              <li>{t('guides.policeOperator.alertInYourDashboard')}</li>
              <li>{t('guides.policeOperator.radioCommunicationFromDispatcher')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.policeOperator.step2ReviewIncidentDetails')}</h3>
            <p className="mb-2">{t('guides.policeOperator.clickTheIncidentToView')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.policeOperator.incidentNumber')}</strong>{' '}{t('guides.policeOperator.uniqueIdEGInc')}</li>
              <li><strong>{t('guides.policeOperator.emergencyType')}</strong>{' '}{t('guides.policeOperator.medicalCrimeFireEtc')}</li>
              <li><strong>{t('guides.policeOperator.priorityLevel')}</strong>{' '}{t('guides.policeOperator.n1HighestTo5Lowest')}</li>
              <li><strong>{t('guides.policeOperator.location')}</strong>{' '}{t('guides.policeOperator.addressWithUacAndCoordinates')}</li>
              <li><strong>{t('guides.policeOperator.incidentUac')}</strong>{' '}{t('guides.policeOperator.locationIdentifier')}</li>
              <li><strong>{t('guides.policeOperator.reporterInfo')}</strong>{' '}{t('guides.policeOperator.contactDetailsEncrypted')}</li>
              <li><strong>{t('guides.policeOperator.description')}</strong>{' '}{t('guides.policeOperator.whatHappened')}</li>
              <li><strong>{t('guides.policeOperator.distance')}</strong>{' '}{t('guides.policeOperator.fromYourCurrentLocation')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.policeOperator.step3AcknowledgeAssignment')}</h3>
            <p>{t('guides.policeOperator.changeYourStatusToEn')}</p>
          </div>
        </div>
      </Card>

      {/* Navigation Integration - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          {t('guides.policeOperator.navigationToIncident')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeOperator.useTheIntegratedNavigationFeature')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.howToNavigate')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeOperator.openTheIncidentDetails')}</li>
            <li>{t('guides.policeOperator.clickTheNavigateButton')}</li>
            <li>{t('guides.policeOperator.yourDeviceSDefaultMaps')}</li>
            <li>{t('guides.policeOperator.followTurnByTurnNavigation')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.platformSupport')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeOperator.ios')}</strong>{' '}{t('guides.policeOperator.opensAppleMapsByDefault')}</li>
            <li><strong>{t('guides.policeOperator.android')}</strong>{' '}{t('guides.policeOperator.opensGoogleMaps')}</li>
            <li><strong>{t('guides.policeOperator.web')}</strong>{' '}{t('guides.policeOperator.opensGoogleMapsInBrowser')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.distanceTimeEstimates')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.viewDistanceToIncidentFrom')}</li>
            <li>{t('guides.policeOperator.estimatedTravelTimeDisplayedBased')}</li>
            <li>{t('guides.policeOperator.updatesAsYouMoveCloser')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.policeOperator.tip')}</strong>{' '}{t('guides.policeOperator.enableLocationServicesForAccurate')}</p>
          </div>
        </div>
      </Card>

      {/* Evidence Capture - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <ImagePlus className="h-5 w-5" />
          {t('guides.policeOperator.evidenceCapture')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeOperator.documentIncidentScenesWithPhotos')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.capturingEvidence')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeOperator.openTheIncidentDetailsWhile')}</li>
            <li>{t('guides.policeOperator.clickCaptureEvidenceButton')}</li>
            <li>{t('guides.policeOperator.takeAPhotoUsingYour')}</li>
            <li>{t('guides.policeOperator.addADescriptionOfWhat')}</li>
            <li>{t('guides.policeOperator.locationCoordinatesAreAutomaticallyCaptured')}</li>
            <li>{t('guides.policeOperator.submitPhotoIsSecurelyUploaded')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.whatToDocument')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.sceneOverviewUponArrival')}</li>
            <li>{t('guides.policeOperator.damageOrInjuriesIfAppropriate')}</li>
            <li>{t('guides.policeOperator.evidenceAtTheScene')}</li>
            <li>{t('guides.policeOperator.relevantEnvironmentalConditions')}</li>
            <li>{t('guides.policeOperator.vehiclePositionsTrafficIncidents')}</li>
            <li>{t('guides.policeOperator.identifiableLandmarksForLocationContext')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.evidenceSecurity')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.photosStoredInSecureCloud')}</li>
            <li>{t('guides.policeOperator.linkedToIncidentRecordAutomatically')}</li>
            <li>{t('guides.policeOperator.visibleToSupervisorsAndDispatchers')}</li>
            <li>{t('guides.policeOperator.locationAndTimestampMetadataPreserved')}</li>
            <li>{t('guides.policeOperator.cannotBeEditedAfterUpload')}</li>
          </ul>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800"><strong>{t('guides.policeOperator.privacy')}</strong>{' '}{t('guides.policeOperator.onlyCaptureEvidenceRelevantTo')}</p>
          </div>
        </div>
      </Card>

      {/* Responding to Incidents */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeOperator.respondingToIncidents')}</h2>
        <div className="space-y-4">
          <h3 className="font-semibold">{t('guides.policeOperator.navigation')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.useTheNavigateButtonFor')}</li>
            <li>{t('guides.policeOperator.viewDistanceAndEstimatedArrival')}</li>
            <li>{t('guides.policeOperator.uacHelpsIdentifyExactBuilding')}</li>
            <li>{t('guides.policeOperator.lookForQrCodesOn')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.statusUpdates')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li><strong>{t('guides.policeOperator.enRoute')}</strong>{' '}{t('guides.policeOperator.setWhenLeavingForIncident')}</li>
            <li><strong>{t('guides.policeOperator.onScene')}</strong>{' '}{t('guides.policeOperator.setWhenArrivingAtLocation')}</li>
            <li><strong>{t('guides.policeOperator.resolved')}</strong>{' '}{t('guides.policeOperator.setWhenIncidentHandled')}</li>
            <li><strong>{t('guides.policeOperator.available')}</strong>{' '}{t('guides.policeOperator.setWhenReadyForNext')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.policeOperator.important')}</strong>{' '}{t('guides.policeOperator.updateStatusPromptlyResponseTimes')}</p>
          </div>
        </div>
      </Card>

      {/* Field Reporting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Camera className="h-5 w-5" />
          {t('guides.policeOperator.fieldReporting')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeOperator.addingFieldNotes')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeOperator.openTheIncidentDetails')}</li>
            <li>{t('guides.policeOperator.clickAddFieldNotes')}</li>
            <li>{t('guides.policeOperator.documentWhatYouFound')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>{t('guides.policeOperator.situationUponArrival')}</li>
                <li>{t('guides.policeOperator.actionsTaken')}</li>
                <li>{t('guides.policeOperator.peopleInvolved')}</li>
                <li>{t('guides.policeOperator.evidenceCollected')}</li>
                <li>{t('guides.policeOperator.anySafetyConcerns')}</li>
              </ul>
            </li>
            <li>{t('guides.policeOperator.saveNotesDispatcherAndSupervisors')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.photoEvidence')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.useCaptureEvidenceForScene')}</li>
            <li>{t('guides.policeOperator.photosAreEncryptedAndSecurely')}</li>
            <li>{t('guides.policeOperator.includeInIncidentReportAutomatically')}</li>
            <li>{t('guides.policeOperator.viewableInEvidenceTabOf')}</li>
          </ul>
        </div>
      </Card>

      {/* Communication */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          {t('guides.policeOperator.communication')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeOperator.withDispatch')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.receiveMessagesFromDispatchers')}</li>
            <li>{t('guides.policeOperator.replyToDispatcherQueries')}</li>
            <li>{t('guides.policeOperator.reportStatusChanges')}</li>
            <li>{t('guides.policeOperator.requestAdditionalInformation')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.withOtherUnits')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.seeOtherUnitsAssignedTo')}</li>
            <li>{t('guides.policeOperator.coordinateResponseWithBackupUnits')}</li>
            <li>{t('guides.policeOperator.shareFieldObservations')}</li>
          </ul>
        </div>
      </Card>

      {/* Enhanced Backup Request System - NEW */}
      <Card className="p-6 border-red-500/30">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-red-500" />
          {t('guides.policeOperator.backupRequestSystem')}
        </h2>
        <div className="space-y-4">
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg">
            <h3 className="font-semibold text-red-600 mb-2">{t('guides.policeOperator.officerDownEmergencyButton')}</h3>
            <p className="text-sm mb-2">{t('guides.policeOperator.forLifeThreateningSituationsRequiring')}</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
              <li><strong>{t('guides.policeOperator.location')}</strong>{' '}{t('guides.policeOperator.largeRedButtonAtTop')}</li>
              <li><strong>{t('guides.policeOperator.action')}</strong>{' '}{t('guides.policeOperator.sendsImmediateMassBroadcastTo')}</li>
              <li><strong>{t('guides.policeOperator.priority')}</strong>{' '}{t('guides.policeOperator.maximum0BypassesNormalApproval')}</li>
              <li><strong>{t('guides.policeOperator.notification')}</strong>{' '}{t('guides.policeOperator.allOperatorsSupervisorsDispatchersAnd')}</li>
              <li><strong>{t('guides.policeOperator.gps')}</strong>{' '}{t('guides.policeOperator.yourCurrentLocationAutomaticallyIncluded')}</li>
            </ul>
            <p className="text-sm mt-2 text-red-600"><strong>{t('guides.policeOperator.useOnlyInGenuineEmergencies')}</strong></p>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.standardBackupRequest')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeOperator.clickRequestBackupOnActive')}</li>
            <li>{t('guides.policeOperator.selectBackupTypeAdditionalOfficers')}</li>
            <li>{t('guides.policeOperator.setUrgencyLevel15')}</li>
            <li>{t('guides.policeOperator.addDescriptionOfSituation')}</li>
            <li>{t('guides.policeOperator.submitNotifiesDispatchAndSupervisor')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.trackingYourRequest')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeOperator.pending')}</strong>{' '}{t('guides.policeOperator.requestSubmittedAwaitingReview')}</li>
            <li><strong>{t('guides.policeOperator.acknowledged')}</strong>{' '}{t('guides.policeOperator.dispatcherHasSeenYourRequest')}</li>
            <li><strong>{t('guides.policeOperator.escalated')}</strong>{' '}{t('guides.policeOperator.dispatcherHasEscalatedToSupervisor')}</li>
            <li><strong>{t('guides.policeOperator.approved')}</strong>{' '}{t('guides.policeOperator.supervisorApprovedBackupBeingDispatched')}</li>
            <li><strong>{t('guides.policeOperator.enRoute')}</strong>{' '}{t('guides.policeOperator.backupUnitOnTheWay')}</li>
            <li><strong>{t('guides.policeOperator.onScene')}</strong>{' '}{t('guides.policeOperator.backupHasArrived')}</li>
            <li><strong>{t('guides.policeOperator.denied')}</strong>{' '}{t('guides.policeOperator.supervisorDeniedReasonProvided')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.tieredApprovalSystem')}</h3>
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm mb-2"><strong>{t('guides.policeOperator.dispatchers')}</strong>{' '}{t('guides.policeOperator.canAcknowledgeMarkEnRoute')}</p>
            <p className="text-sm"><strong>{t('guides.policeOperator.supervisorsAdmins')}</strong>{' '}{t('guides.policeOperator.haveApprovalAuthorityApproveDeny')}</p>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.acknowledgmentNotifications')}</h3>
          <p className="text-sm text-muted-foreground">{t('guides.policeOperator.youLlReceiveRealTime')}</p>
        </div>
      </Card>

      {/* Location Tracking */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {t('guides.policeOperator.locationTracking')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.policeOperator.gpsTracking')}</strong>{' '}{t('guides.policeOperator.yourUnitSLocationIs')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.whyItMatters')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.dispatchCanSeeYourLocation')}</li>
            <li>{t('guides.policeOperator.safetyMonitoringSupervisorKnowsWhere')}</li>
            <li>{t('guides.policeOperator.accurateResponseTimeCalculation')}</li>
            <li>{t('guides.policeOperator.helpsBackupUnitsFindYou')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.updatingLocation')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.locationUpdatesAutomaticallyWhenGps')}</li>
            <li>{t('guides.policeOperator.ensureLocationPermissionsAreAllowed')}</li>
            <li>{t('guides.policeOperator.locationAccuracyShownInDashboard')}</li>
          </ul>
        </div>
      </Card>

      {/* Distance Estimates - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Ruler className="h-5 w-5" />
          {t('guides.policeOperator.distanceTimeEstimates2')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeOperator.viewDistanceAndEstimatedTravel')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.distanceDisplay')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.distancesUnder1KmShown')}</li>
            <li>{t('guides.policeOperator.distancesOver1KmShown')}</li>
            <li>{t('guides.policeOperator.calculatedUsingHaversineFormulaStraight')}</li>
            <li>{t('guides.policeOperator.actualRoadDistanceMayBe')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.timeEstimates')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.basedOnAverageUrbanSpeed')}</li>
            <li>{t('guides.policeOperator.displayedAsMinutesOrHours')}</li>
            <li>{t('guides.policeOperator.useAsRoughGuideActual')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.requirements')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.locationServicesMustBeEnabled')}</li>
            <li>{t('guides.policeOperator.incidentMustHaveValidCoordinates')}</li>
            <li>{t('guides.policeOperator.updatesWhenYouRefreshIncident')}</li>
          </ul>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeOperator.bestPractices')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeOperator.forEffectiveResponse')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.updateStatusPromptlyAtEach')}</li>
            <li>{t('guides.policeOperator.reviewFullIncidentDetailsBefore')}</li>
            <li>{t('guides.policeOperator.useNavigateButtonForFastest')}</li>
            <li>{t('guides.policeOperator.captureEvidenceUponArrival')}</li>
            <li>{t('guides.policeOperator.documentThoroughlyWithFieldNotes')}</li>
            <li>{t('guides.policeOperator.communicateClearlyWithDispatch')}</li>
            <li>{t('guides.policeOperator.requestBackupEarlyIfSituation')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.safetyFirst')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.assessSceneSafetyBeforeEngaging')}</li>
            <li>{t('guides.policeOperator.keepDispatchInformedOfSituation')}</li>
            <li>{t('guides.policeOperator.donTHesitateToRequest')}</li>
            <li>{t('guides.policeOperator.reportAnySafetyConcernsImmediately')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeOperator.commonMistakesToAvoid')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeOperator.notUpdatingStatusDispatchCan')}</li>
            <li>{t('guides.policeOperator.incompleteFieldNotesPoorDocumentation')}</li>
            <li>{t('guides.policeOperator.notCapturingEvidenceAtScene')}</li>
            <li>{t('guides.policeOperator.notRequestingBackupWhenNeeded')}</li>
            <li>{t('guides.policeOperator.forgettingToSetAvailableAfter')}</li>
          </ul>
        </div>
      </Card>

      {/* Performance */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.policeOperator.performanceTracking')}</h2>
        <div className="space-y-3">
          <p>{t('guides.policeOperator.yourPerformanceIsTrackedTo')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeOperator.keyMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeOperator.responseTime')}</strong>{' '}{t('guides.policeOperator.timeFromDispatchToOn')}</li>
            <li><strong>{t('guides.policeOperator.resolutionTime')}</strong>{' '}{t('guides.policeOperator.timeFromOnSceneTo')}</li>
            <li><strong>{t('guides.policeOperator.incidentsHandled')}</strong>{' '}{t('guides.policeOperator.totalCountPerShift')}</li>
            <li><strong>{t('guides.policeOperator.statusUpdateCompliance')}</strong>{' '}{t('guides.policeOperator.timelyStatusChanges')}</li>
            <li><strong>{t('guides.policeOperator.evidenceCaptured')}</strong>{' '}{t('guides.policeOperator.documentationQuality')}</li>
          </ul>

          <p className="mt-4 text-sm text-muted-foreground">{t('guides.policeOperator.viewYourPerformanceStatisticsIn')}</p>
        </div>
      </Card>

      {/* Responders of every service */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5" />
          {t('guides.policeOperator.responderTitle')}
        </h2>
        <p>{t('guides.policeOperator.responderAllServices')}</p>
      </Card>

      {/* Support */}
      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.policeOperator.needHelp')}</h2>
        <p>{t('guides.policeOperator.contactYourUnitLeadSupervisor')}</p>
      </Card>
    </div>
  );
}
