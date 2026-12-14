import { Card } from "@/components/ui/card";
import { Package, Navigation, Camera, CheckCircle, Smartphone, Route, DollarSign, Truck } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PostalAgentGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.postalAgent.postalDeliveryAgentUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.postalAgent.completeGuideForFieldDelivery')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          {t('guides.postalAgent.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.postalAgent.yourRole')}</strong>{' '}{t('guides.postalAgent.postalDeliveryAgentsAreResponsible')}</p>
          <p><strong>{t('guides.postalAgent.access')}</strong>{' '}{t('guides.postalAgent.logInToTheMobile')}</p>
          <p><strong>{t('guides.postalAgent.keyPermissions')}</strong>{' '}{t('guides.postalAgent.viewAssignmentsUpdateDeliveryStatus')}</p>
        </div>
      </Card>

      {/* Daily Workflow */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          {t('guides.postalAgent.dailyDeliveryWorkflow')}
        </h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalAgent.step1StartYourShift')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalAgent.logInToYourAccount')}</li>
              <li>{t('guides.postalAgent.reviewYourAssignedDeliveries')}</li>
              <li>{t('guides.postalAgent.checkRouteSequence12')}</li>
              <li>{t('guides.postalAgent.noteAnyPriorityOrSpecial')}</li>
              <li>{t('guides.postalAgent.checkForCodOrdersPayment')}</li>
            </ul>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalAgent.step2PickUpPackages')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalAgent.collectAssignedPackagesFromDepot')}</li>
              <li>{t('guides.postalAgent.verifyPackageCountMatchesAssignments')}</li>
              <li>{t('guides.postalAgent.noteCodPackagesAndAmounts')}</li>
              <li>{t('guides.postalAgent.markOrdersAsOutFor')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalAgent.step3NavigateToDelivery')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalAgent.tapDeliveryInYourList')}</li>
              <li>{t('guides.postalAgent.chooseNavigationMethodSeeNavigation')}</li>
              <li>{t('guides.postalAgent.systemUsesUacGpsCoordinates')}</li>
              <li>{t('guides.postalAgent.followTurnByTurnNavigation')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalAgent.step4CompleteDelivery')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalAgent.verifyAddressMatchesUac')}</li>
              <li>{t('guides.postalAgent.collectCodPaymentIfRequired')}</li>
              <li>{t('guides.postalAgent.handPackageToRecipient')}</li>
              <li>{t('guides.postalAgent.captureProofOfDeliverySee')}</li>
              <li>{t('guides.postalAgent.markAsDelivered')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.postalAgent.step5HandleFailedDeliveries')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.postalAgent.ifRecipientUnavailableMarkFailed')}</li>
              <li>{t('guides.postalAgent.selectFailureReasonNotHome')}</li>
              <li>{t('guides.postalAgent.addNotesForDispatcher')}</li>
              <li>{t('guides.postalAgent.takePhotoOfLocationIf')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* In-App Routing */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Route className="h-5 w-5" />
          {t('guides.postalAgent.inAppRoutingShowRoute')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.viewEmbeddedRouteMapsWithout')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalAgent.usingInAppRouting')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalAgent.openTheDeliveryOrder')}</li>
            <li>{t('guides.postalAgent.tapThe')}{' '}<strong>{t('guides.postalAgent.showRoute')}</strong>{' '}{t('guides.postalAgent.button')}</li>
            <li>{t('guides.postalAgent.routemapviewOpensWithEmbeddedMap')}</li>
            <li>{t('guides.postalAgent.viewRouteLineFromYour')}</li>
            <li>{t('guides.postalAgent.scrollTheDirectionsPanelFor')}</li>
            <li>{t('guides.postalAgent.tapCloseWhenDoneTo')}</li>
          </ol>

          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalAgent.routeMapFeatures')}</h4>
              <ul className="text-sm mt-1 space-y-1">
                <li>{t('guides.postalAgent.blueMarkerYourLocation')}</li>
                <li>{t('guides.postalAgent.redMarkerDestination')}</li>
                <li>{t('guides.postalAgent.purpleLineRoutePath')}</li>
                <li>{t('guides.postalAgent.distanceAndEtaDisplayed')}</li>
              </ul>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalAgent.directionsPanel')}</h4>
              <ul className="text-sm mt-1 space-y-1">
                <li>{t('guides.postalAgent.turnByTurnInstructions')}</li>
                <li>{t('guides.postalAgent.scrollableDirectionList')}</li>
                <li>{t('guides.postalAgent.distanceForEachStep')}</li>
                <li>{t('guides.postalAgent.roadNamesIncluded')}</li>
              </ul>
            </div>
          </div>

          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalAgent.advantage')}</strong>{' '}{t('guides.postalAgent.inAppRoutingKeepsYou')}</p>
          </div>
        </div>
      </Card>

      {/* External Navigation */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          {t('guides.postalAgent.externalNavigationNavigateButton')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.openDirectionsInYourDevice')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalAgent.usingExternalNavigation')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalAgent.openTheDeliveryOrder')}</li>
            <li>{t('guides.postalAgent.tapThe')}{' '}<strong>{t('guides.postalAgent.navigate')}</strong>{' '}{t('guides.postalAgent.button')}</li>
            <li>{t('guides.postalAgent.yourDeviceSDefaultMaps')}</li>
            <li>{t('guides.postalAgent.followDirectionsToTheGps')}</li>
          </ol>

          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalAgent.iosDevices')}</h4>
              <p className="text-sm mt-1">{t('guides.postalAgent.opensAppleMapsByDefault')}</p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold">{t('guides.postalAgent.androidDevices')}</h4>
              <p className="text-sm mt-1">{t('guides.postalAgent.opensGoogleMapsByDefault')}</p>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalAgent.whenToUse')}</strong>{' '}{t('guides.postalAgent.externalNavigationIsBestFor')}</p>
          </div>
        </div>
      </Card>

      {/* COD Collection */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          {t('guides.postalAgent.codCashOnDeliveryCollection')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.someOrdersRequirePaymentCollection')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalAgent.identifyingCodOrders')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalAgent.codOrdersDisplayABadge')}</li>
            <li>{t('guides.postalAgent.amountShownInOrderDetails')}</li>
            <li>{t('guides.postalAgent.cannotCompleteDeliveryWithoutPayment')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalAgent.collectionProcess')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalAgent.informRecipientOfCodAmount')}{' '}<strong>{t('guides.postalAgent.before')}</strong>{' '}{t('guides.postalAgent.handingPackage')}</li>
            <li>{t('guides.postalAgent.collectExactPaymentAmount')}</li>
            <li>{t('guides.postalAgent.inTheAppTapRecord')}</li>
            <li>{t('guides.postalAgent.selectPaymentMethodCashCard')}</li>
            <li>{t('guides.postalAgent.enterReceiptNumberIfApplicable')}</li>
            <li>{t('guides.postalAgent.confirmCollection')}</li>
            <li>{t('guides.postalAgent.thenProceedWithNormalProof')}</li>
          </ol>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalAgent.important')}</strong>{' '}{t('guides.postalAgent.alwaysCollectPaymentBeforeHanding')}</p>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.postalAgent.dailyRemittance')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalAgent.returnToOfficeAtEnd')}</li>
            <li>{t('guides.postalAgent.submitAllCollectedCodPayments')}</li>
            <li>{t('guides.postalAgent.keepReceiptsForReconciliation')}</li>
            <li>{t('guides.postalAgent.systemTracksYourCollectionsAutomatically')}</li>
          </ul>
        </div>
      </Card>

      {/* Pickup Assignments */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Truck className="h-5 w-5" />
          {t('guides.postalAgent.pickupAssignments')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.youMayBeAssignedTo')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalAgent.pickupWorkflow')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.postalAgent.checkYourPickupsTabFor')}</li>
            <li>{t('guides.postalAgent.reviewPickupDetailsAddressPackage')}</li>
            <li>{t('guides.postalAgent.navigateToThePickupAddress')}</li>
            <li>{t('guides.postalAgent.contactRequesterUponArrival')}</li>
            <li>{t('guides.postalAgent.collectAllPackages')}</li>
            <li>{t('guides.postalAgent.takePhotoProofOfCollected')}</li>
            <li>{t('guides.postalAgent.markPickupAsCompleted')}</li>
            <li>{t('guides.postalAgent.returnPackagesToPostOffice')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <h4 className="font-semibold">{t('guides.postalAgent.pickupInformationShown')}</h4>
            <ul className="text-sm mt-2 space-y-1">
              <li>{t('guides.postalAgent.requesterNameAndContact')}</li>
              <li>{t('guides.postalAgent.pickupAddressUacVerified')}</li>
              <li>{t('guides.postalAgent.numberOfPackages')}</li>
              <li>{t('guides.postalAgent.estimatedWeight')}</li>
              <li>{t('guides.postalAgent.preferredTimeWindow')}</li>
              <li>{t('guides.postalAgent.specialInstructions')}</li>
            </ul>
          </div>

          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalAgent.tip')}</strong>{' '}{t('guides.postalAgent.callTheRequester1015')}</p>
          </div>
        </div>
      </Card>

      {/* Proof of Delivery */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Camera className="h-5 w-5" />
          {t('guides.postalAgent.capturingProofOfDelivery')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.differentOrdersRequireDifferentProof')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.postalAgent.photoCapture')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalAgent.tapCapturePhotoButton')}</li>
            <li>{t('guides.postalAgent.takeClearPhotoOfDelivered')}</li>
            <li>{t('guides.postalAgent.systemAutomaticallyAddsGpsCoordinates')}</li>
            <li>{t('guides.postalAgent.addOptionalDescription')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalAgent.signatureCapture')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalAgent.forRequiresSignatureOrders')}</li>
            <li>{t('guides.postalAgent.tapCaptureSignature')}</li>
            <li>{t('guides.postalAgent.haveRecipientSignOnScreen')}</li>
            <li>{t('guides.postalAgent.confirmAndSave')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.postalAgent.idVerification')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.postalAgent.forRequiresIdVerificationOrders')}</li>
            <li>{t('guides.postalAgent.askRecipientForGovernmentId')}</li>
            <li>{t('guides.postalAgent.verifyNameMatchesOrder')}</li>
            <li>{t('guides.postalAgent.recordIdTypeAndLast')}</li>
          </ul>

          <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.postalAgent.completeProof')}</strong>{' '}{t('guides.postalAgent.alwaysCaptureRequiredProofBefore')}</p>
          </div>
        </div>
      </Card>

      {/* Status Updates */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <CheckCircle className="h-5 w-5" />
          {t('guides.postalAgent.statusUpdates')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.postalAgent.keepStatusCurrentForReal')}</p>
          
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-green-600">{t('guides.postalAgent.delivered')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalAgent.packageSuccessfullyHandedToRecipient')}</p>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-red-600">{t('guides.postalAgent.failedDelivery')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalAgent.couldNotCompleteDeliveryRetry')}</p>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-yellow-600">{t('guides.postalAgent.addressNotFound')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalAgent.locationDoesnTMatchOr')}</p>
            </div>
            <div className="border p-3 rounded-lg">
              <h4 className="font-semibold text-purple-600">{t('guides.postalAgent.returnedToSender')}</h4>
              <p className="text-sm text-muted-foreground">{t('guides.postalAgent.packageReturnedAfterFailedAttempts')}</p>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.postalAgent.important')}</strong>{' '}{t('guides.postalAgent.alwaysAddNotesWhenMarking')}</p>
          </div>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.postalAgent.bestPractices')}</h2>
        <div className="space-y-3">
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>{t('guides.postalAgent.reviewAllAssignmentsBeforeLeaving')}</li>
            <li>{t('guides.postalAgent.useInAppRoutingFor')}</li>
            <li>{t('guides.postalAgent.useExternalNavigationForLonger')}</li>
            <li>{t('guides.postalAgent.followRouteSequenceForEfficiency')}</li>
            <li>{t('guides.postalAgent.updateStatusImmediatelyAfterEach')}</li>
            <li>{t('guides.postalAgent.alwaysCaptureRequiredProofOf')}</li>
            <li>{t('guides.postalAgent.collectCodPaymentBeforeHanding')}</li>
            <li>{t('guides.postalAgent.callRecipientIfHavingTrouble')}</li>
            <li>{t('guides.postalAgent.takePhotosOfDeliveryLocation')}</li>
            <li>{t('guides.postalAgent.checkForSpecialInstructionsBefore')}</li>
            <li>{t('guides.postalAgent.handleFragileHazmatItemsWith')}</li>
            <li>{t('guides.postalAgent.completePickupAssignmentsSameDay')}</li>
            <li>{t('guides.postalAgent.reportAnySystemIssuesTo')}</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
