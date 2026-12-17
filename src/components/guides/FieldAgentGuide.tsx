import { Card } from "@/components/ui/card";
import { MapPin, WifiOff, CheckCircle, Globe, FileText } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function FieldAgentGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.fieldAgent.fieldAgentUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.fieldAgent.completeGuideForCapturingAnd')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {t('guides.fieldAgent.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.fieldAgent.yourRole')}</strong>{' '}{t('guides.fieldAgent.fieldAgentsAreResponsibleFor')}</p>
          <p><strong>{t('guides.fieldAgent.access')}</strong>{' '}{t('guides.fieldAgent.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.fieldAgent.keyPermissions')}</strong>{' '}{t('guides.fieldAgent.createAddressDraftsCaptureGps')}</p>
        </div>
      </Card>

      {/* Geographic Scope - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5" />
          {t('guides.fieldAgent.geographicScope')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.fieldAgent.yourAccessIsLimitedTo')}</p>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.scopeBadge')}</h3>
            <p>{t('guides.fieldAgent.yourCurrentWorkingRegionIs')}</p>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.whatYouSee')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.fieldAgent.onlyPendingRequestsWithinYour')}</li>
              <li>{t('guides.fieldAgent.onlyYourOwnDraftsAnd')}</li>
              <li>{t('guides.fieldAgent.statisticsFilteredToYourGeographic')}</li>
            </ul>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.fieldAgent.note')}</strong>{' '}{t('guides.fieldAgent.ifYouNeedToWork')}</p>
          </div>
        </div>
      </Card>

      {/* Submission Workflow - UPDATED */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('guides.fieldAgent.submissionWorkflow')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.fieldAgent.important')}</strong>{' '}{t('guides.fieldAgent.fieldAgentsSubmitAddressesThrough')}</p>
          
          <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg">
            <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">{t('guides.fieldAgent.howItWorks')}</h4>
            <ol className="list-decimal list-inside space-y-1 mt-2 text-sm">
              <li>{t('guides.fieldAgent.youCaptureAddressDataIn')}</li>
              <li>{t('guides.fieldAgent.submissionGoesTo')}{' '}<strong>address_requests</strong>{' '}{t('guides.fieldAgent.tableWithPendingStatus')}</li>
              <li>{t('guides.fieldAgent.verifiersReviewYourSubmission')}</li>
              <li>{t('guides.fieldAgent.registrarGivesFinalApproval')}</li>
              <li>{t('guides.fieldAgent.autoPublishingAppliesBasedOn')}</li>
            </ol>
          </div>

          <p className="text-sm text-muted-foreground mt-4">{t('guides.fieldAgent.thisEnsuresAllFieldCaptures')}</p>
        </div>
      </Card>

      {/* Capturing New Addresses */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.fieldAgent.capturingNewAddresses')}</h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.step1NavigateToAddress')}</h3>
            <p>{t('guides.fieldAgent.clickCaptureAddressButtonOn')}</p>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.step2GetGpsLocation')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.fieldAgent.allowLocationPermissionsWhenPrompted')}</li>
              <li>{t('guides.fieldAgent.waitForGpsAccuracyIndicator')}</li>
              <li>{t('guides.fieldAgent.verifyCoordinatesOnTheMap')}</li>
              <li>{t('guides.fieldAgent.youCanManuallyAdjustLocation')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.step3FillAddressDetails')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.fieldAgent.street')}</strong>{' '}{t('guides.fieldAgent.enterTheStreetNameOr')}</li>
              <li><strong>{t('guides.fieldAgent.neighbourhood')}</strong>{' '}{t('guides.fieldAgent.neighbourhoodHint')}</li>
              <li><strong>{t('guides.fieldAgent.landmark')}</strong>{' '}{t('guides.fieldAgent.landmarkHint')}</li>
              <li><strong>{t('guides.fieldAgent.building')}</strong>{' '}{t('guides.fieldAgent.buildingNameNumberOrDescription')}</li>
              <li><strong>{t('guides.fieldAgent.city')}</strong>{' '}{t('guides.fieldAgent.selectFromDropdownOrType')}</li>
              <li><strong>{t('guides.fieldAgent.region')}</strong>{' '}{t('guides.fieldAgent.selectTheAdministrativeRegion')}</li>
              <li><strong>{t('guides.fieldAgent.country')}</strong>{' '}{t('guides.fieldAgent.defaultIsEquatorialGuinea')}</li>
              <li><strong>{t('guides.fieldAgent.addressType')}</strong>{' '}{t('guides.fieldAgent.residentialCommercialGovernmentEtc')}</li>
              <li><strong>{t('guides.fieldAgent.description')}</strong>{' '}{t('guides.fieldAgent.addHelpfulDetailsOptional')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.step4TakePhoto')}</h3>
            <p className="mb-2">{t('guides.fieldAgent.photosAreRecommendedForVerification')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.fieldAgent.clickTheCameraIconTo')}</li>
              <li>{t('guides.fieldAgent.takeAClearPhotoShowing')}</li>
              <li>{t('guides.fieldAgent.includeStreetSignsOrLandmarks')}</li>
              <li>{t('guides.fieldAgent.reviewAndRetakeIfNeeded')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.fieldAgent.step5SubmitForVerification')}</h3>
            <p>{t('guides.fieldAgent.clickSubmitRequestYourSubmission')}</p>
          </div>
        </div>
      </Card>

      {/* Map Provider Note - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.fieldAgent.mapDisplay')}</h2>
        <div className="space-y-3">
          <p>{t('guides.fieldAgent.theSystemSupportsTwoMap')}</p>
          
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li><strong>{t('guides.fieldAgent.googleMaps')}</strong>{' '}{t('guides.fieldAgent.primaryProviderRequiresBilling')}</li>
            <li><strong>{t('guides.fieldAgent.openstreetmap')}</strong>{' '}{t('guides.fieldAgent.automaticFallbackFree')}</li>
          </ul>

          <p className="text-sm text-muted-foreground mt-4">{t('guides.fieldAgent.ifYouSeeOpenstreetmapInstead')}</p>
        </div>
      </Card>

      {/* Offline Mode */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <WifiOff className="h-5 w-5" />
          {t('guides.fieldAgent.workingOffline')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.fieldAgent.automaticOfflineDetection')}</strong>{' '}{t('guides.fieldAgent.theAppAutomaticallyDetectsWhen')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.offlineCapabilities')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.offCan1')}</li>
            <li>{t('guides.fieldAgent.offCan2')}</li>
            <li>{t('guides.fieldAgent.offCan3')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.offCannotTitle')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.offCannot1')}</li>
            <li>{t('guides.fieldAgent.offCannot2')}</li>
            <li>{t('guides.fieldAgent.offCannot3')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.syncingWhenBackOnline')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.offSync1')}</li>
            <li>{t('guides.fieldAgent.offSync2')}</li>
            <li>{t('guides.fieldAgent.offSync3')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.fieldAgent.tip')}</strong>{' '}{t('guides.fieldAgent.offTip')}</p>
          </div>
        </div>
      </Card>

      {/* Managing Drafts */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.fieldAgent.managingYourDrafts')}</h2>
        <div className="space-y-3">
          <p><strong>{t('guides.fieldAgent.draftManager')}</strong>{' '}{t('guides.fieldAgent.accessFromDashboardToView')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.draftStatuses')}</h3>
          <ul className="space-y-2 ml-4">
            <li><strong className="text-yellow-600">{t('guides.fieldAgent.pending')}</strong>{' '}{t('guides.fieldAgent.awaitingVerificationReview')}</li>
            <li><strong className="text-primary">{t('guides.fieldAgent.inReview')}</strong>{' '}{t('guides.fieldAgent.currentlyBeingVerified')}</li>
            <li><strong className="text-green-600">{t('guides.fieldAgent.approved')}</strong>{' '}{t('guides.fieldAgent.approvedAndAutoPublishedBased')}</li>
            <li><strong className="text-red-600">{t('guides.fieldAgent.rejected')}</strong>{' '}{t('guides.fieldAgent.needsCorrectionsSeeFeedback')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.actions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.fieldAgent.view')}</strong>{' '}{t('guides.fieldAgent.seeCompleteAddressDetails')}</li>
            <li><strong>{t('guides.fieldAgent.edit')}</strong>{' '}{t('guides.fieldAgent.modifyPendingDraftsBeforeVerification')}</li>
            <li><strong>{t('guides.fieldAgent.resubmit')}</strong>{' '}{t('guides.fieldAgent.fixAndResubmitRejectedAddresses')}</li>
            <li><strong>{t('guides.fieldAgent.delete')}</strong>{' '}{t('guides.fieldAgent.removeUnwantedDrafts')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.fieldAgent.scopeFilter')}</strong>{' '}{t('guides.fieldAgent.draftManagerAutomaticallyFiltersTo')}</p>
          </div>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <CheckCircle className="h-5 w-5" />
          {t('guides.fieldAgent.bestPractices')}
        </h2>
        <div className="space-y-2">
          <h3 className="font-semibold">{t('guides.fieldAgent.forHighQualityData')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.alwaysCaptureGpsAtThe')}</li>
            <li>{t('guides.fieldAgent.takeClearWellLitPhotos')}</li>
            <li>{t('guides.fieldAgent.doubleCheckSpellingOfStreet')}</li>
            <li>{t('guides.fieldAgent.includeBuildingNumbersInThe')}</li>
            <li>{t('guides.fieldAgent.addHelpfulLandmarksInThe')}</li>
            <li>{t('guides.fieldAgent.verifyCoordinatesMatchTheLocation')}</li>
            <li>{t('guides.fieldAgent.selectTheCorrectAddressType')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.forEfficientFieldwork')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.planYourRouteToCover')}</li>
            <li>{t('guides.fieldAgent.captureMultipleAddressesInOne')}</li>
            <li>{t('guides.fieldAgent.syncDataRegularlyWhenYou')}</li>
            <li>{t('guides.fieldAgent.chargeYourDeviceFullyBefore')}</li>
            <li>{t('guides.fieldAgent.enableHighAccuracyGpsIn')}</li>
            <li>{t('guides.fieldAgent.stayWithinYourAssignedGeographic')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.fieldAgent.commonMistakesToAvoid')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.fieldAgent.takingGpsReadingWhileInside')}</li>
            <li>{t('guides.fieldAgent.blurryOrDarkPhotos')}</li>
            <li>{t('guides.fieldAgent.mixingUpBuildingNameAnd')}</li>
            <li>{t('guides.fieldAgent.submittingWithoutVerifyingLocationOn')}</li>
            <li>{t('guides.fieldAgent.usingUnofficialOrSlangStreet')}</li>
            <li>{t('guides.fieldAgent.capturingAddressesOutsideYourAssigned')}</li>
          </ul>
        </div>
      </Card>

      {/* Troubleshooting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.fieldAgent.troubleshooting')}</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">{t('guides.fieldAgent.gpsNotWorking')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.fieldAgent.checkIfLocationPermissionsAre')}</li>
              <li>{t('guides.fieldAgent.moveToAnOpenArea')}</li>
              <li>{t('guides.fieldAgent.wait1030SecondsFor')}</li>
              <li>{t('guides.fieldAgent.restartTheAppIfIssue')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.fieldAgent.cameraNotOpening')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.fieldAgent.checkCameraPermissionsInDevice')}</li>
              <li>{t('guides.fieldAgent.closeOtherAppsUsingThe')}</li>
              <li>{t('guides.fieldAgent.restartTheApp')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.fieldAgent.uploadFailing')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.fieldAgent.checkInternetConnectionStrength')}</li>
              <li>{t('guides.fieldAgent.tryUploadingOneAddressAt')}</li>
              <li>{t('guides.fieldAgent.contactYourSupervisorIfPersistent')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.fieldAgent.notSeeingExpectedAddressesIn')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.fieldAgent.verifyYourGeographicScopeAssignment')}</li>
              <li>{t('guides.fieldAgent.checkIfAddressesAreIn')}</li>
              <li>{t('guides.fieldAgent.contactSupervisorToAdjustScope')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Support */}
      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.fieldAgent.needHelp')}</h2>
        <p>{t('guides.fieldAgent.contactYourSupervisorOrSystem')}</p>
      </Card>
    </div>
  );
}
