import { Card } from "@/components/ui/card";
import { CheckCircle, XCircle, Flag, Search, FileCheck, Users, MapPin, AlertCircle, Shield } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from 'react-i18next';

export function VerifierGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.verifier.verifierUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.verifier.completeGuideForReviewingAnd')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileCheck className="h-5 w-5" />
          {t('guides.verifier.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.verifier.yourRole')}</strong>{' '}{t('guides.verifier.verifiersEnsureTheQualityAnd')}</p>
          <p><strong>{t('guides.verifier.access')}</strong>{' '}{t('guides.verifier.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.verifier.verificationDomains')}</strong></p>
          <ul className="list-disc list-inside ml-4 space-y-1">
            <li><strong>{t('guides.verifier.narScope')}</strong>{' '}{t('guides.verifier.reviewAndVerifyAddressSubmissions')}</li>
            <li><strong>{t('guides.verifier.carScope')}</strong>{' '}{t('guides.verifier.reviewAndVerifyCitizenResidency')}</li>
          </ul>
        </div>
      </Card>

      {/* Domain-Specific Guides */}
      <Tabs defaultValue="nar" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="nar">{t('guides.verifier.narVerification')}</TabsTrigger>
          <TabsTrigger value="car">{t('guides.verifier.carVerification')}</TabsTrigger>
        </TabsList>

        {/* NAR Verification Tab */}
        <TabsContent value="nar" className="space-y-6 mt-4">
          {/* NAR Verification Queue */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">{t('guides.verifier.narVerificationQueue')}</h2>
            <div className="space-y-4">
              <div className="border-l-4 border-primary pl-4">
                <h3 className="font-semibold mb-2">{t('guides.verifier.step1AccessVerificationQueue')}</h3>
                <p>{t('guides.verifier.fromYourDashboardClickVerification')}</p>
              </div>
              
              <div className="border-l-4 border-primary pl-4">
                <h3 className="font-semibold mb-2">{t('guides.verifier.step2ReviewRequestDetails')}</h3>
                <p className="mb-2">{t('guides.verifier.clickOnAnyRequestTo')}</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li><strong>{t('guides.verifier.gpsCoordinates')}</strong>{' '}{t('guides.verifier.verifyOnMapViewer')}</li>
                  <li><strong>{t('guides.verifier.addressComponents')}</strong>{' '}{t('guides.verifier.streetBuildingCityRegion')}</li>
                  <li><strong>{t('guides.verifier.photoEvidence')}</strong>{' '}{t('guides.verifier.reviewSubmittedPhotos')}</li>
                  <li><strong>{t('guides.verifier.submitterInfo')}</strong>{' '}{t('guides.verifier.fieldAgentOrCitizenDetails')}</li>
                  <li><strong>{t('guides.verifier.autoVerificationScore')}</strong>{' '}{t('guides.verifier.systemQualityAssessment')}</li>
                  <li><strong>{t('guides.verifier.completenessScore')}</strong>{' '}{t('guides.verifier.dataCompletenessRating')}</li>
                </ul>
              </div>

              <div className="border-l-4 border-primary pl-4">
                <h3 className="font-semibold mb-2">{t('guides.verifier.step3VerifyQuality')}</h3>
                <p className="mb-2">{t('guides.verifier.checkTheFollowingCriteria')}</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>{t('guides.verifier.gpsCoordinatesMatchTheAddress')}</li>
                  <li>{t('guides.verifier.photoClearlyShowsTheBuilding')}</li>
                  <li>{t('guides.verifier.addressComponentsAreCompleteAnd')}</li>
                  <li>{t('guides.verifier.noDuplicateAddressesExist')}</li>
                  <li>{t('guides.verifier.streetNameSpellingIsCorrect')}</li>
                  <li>{t('guides.verifier.regionAndCityAreCorrectly')}</li>
                </ul>
              </div>

              <div className="border-l-4 border-primary pl-4">
                <h3 className="font-semibold mb-2">{t('guides.verifier.step4MakeADecision')}</h3>
                <ul className="space-y-2 ml-2">
                  <li><strong className="text-green-600">{t('guides.verifier.approve')}</strong>{' '}{t('guides.verifier.ifAllCriteriaPassForward')}</li>
                  <li><strong className="text-red-600">{t('guides.verifier.reject')}</strong>{' '}{t('guides.verifier.ifQualityIssuesExistReject')}</li>
                  <li><strong className="text-yellow-600">{t('guides.verifier.flagForReview')}</strong>{' '}{t('guides.verifier.ifUncertainFlagForSenior')}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* NAR Approval Process */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              {t('guides.verifier.approvingNarRequests')}
            </h2>
            <div className="space-y-3">
              <p>{t('guides.verifier.whenApprovingARequest')}</p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>{t('guides.verifier.clickTheApproveButtonOn')}</li>
                <li>{t('guides.verifier.reviewTheConfirmationDialog')}</li>
                <li>{t('guides.verifier.addAnyVerificationNotesOptional')}</li>
                <li>{t('guides.verifier.confirmApproval')}</li>
              </ol>
              
              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.verifier.note')}</strong>{' '}{t('guides.verifier.approvedRequestsAreForwardedTo')}</p>
              </div>
            </div>
          </Card>

          {/* NAR Rejection Process */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              {t('guides.verifier.rejectingNarRequests')}
            </h2>
            <div className="space-y-3">
              <p>{t('guides.verifier.whenRejectingARequest')}</p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>{t('guides.verifier.clickTheRejectButton')}</li>
                <li>{t('guides.verifier.selectARejectionReasonFrom')}</li>
                <li>{t('guides.verifier.addDetailedFeedbackExplainingThe')}</li>
                <li>{t('guides.verifier.submitRejection')}</li>
              </ol>

              <h3 className="font-semibold mt-4">{t('guides.verifier.commonRejectionReasons')}</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><strong>{t('guides.verifier.inaccurateGps')}</strong>{' '}{t('guides.verifier.coordinatesDonTMatchLocation')}</li>
                <li><strong>{t('guides.verifier.poorPhotoQuality')}</strong>{' '}{t('guides.verifier.blurryDarkOrUnclearImage')}</li>
                <li><strong>{t('guides.verifier.incompleteInformation')}</strong>{' '}{t('guides.verifier.missingRequiredFields')}</li>
                <li><strong>{t('guides.verifier.duplicateAddress')}</strong>{' '}{t('guides.verifier.addressAlreadyExists')}</li>
                <li><strong>{t('guides.verifier.invalidLocation')}</strong>{' '}{t('guides.verifier.locationDoesnTExistOr')}</li>
                <li><strong>{t('guides.verifier.incorrectRegionCity')}</strong>{' '}{t('guides.verifier.administrativeAreaMismatch')}</li>
              </ul>

              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.verifier.tip')}</strong>{' '}{t('guides.verifier.provideClearActionableFeedbackSo')}</p>
              </div>
            </div>
          </Card>

          {/* Duplicate Detection */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Search className="h-5 w-5" />
              {t('guides.verifier.checkingForDuplicates')}
            </h2>
            <div className="space-y-3">
              <p>{t('guides.verifier.theSystemAutomaticallyChecksFor')}</p>
              
              <h3 className="font-semibold mt-4">{t('guides.verifier.automaticChecks')}</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>{t('guides.verifier.gpsCoordinatesWithin111Meters')}</li>
                <li>{t('guides.verifier.identicalStreetCityRegionCombination')}</li>
                <li>{t('guides.verifier.duplicateAnalysisShownInRequest')}</li>
              </ul>

              <h3 className="font-semibold mt-4">{t('guides.verifier.manualVerification')}</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>{t('guides.verifier.useTheMapViewerTo')}</li>
                <li>{t('guides.verifier.searchExistingAddressesByUac')}</li>
                <li>{t('guides.verifier.compareBuildingNumbersAndDescriptions')}</li>
                <li>{t('guides.verifier.ifDuplicateFoundRejectWith')}</li>
              </ul>
            </div>
          </Card>
        </TabsContent>

        {/* CAR Verification Tab */}
        <TabsContent value="car" className="space-y-6 mt-4">
          {/* CAR Role Overview */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <Users className="h-6 w-6 text-primary mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.carVerificationRole')}</h2>
                <p className="text-muted-foreground mb-4">
                  {t('guides.verifier.withCarVerificationScopeYou')}
                </p>
                <div className="space-y-2">
                  <h3 className="font-semibold">{t('guides.verifier.keyResponsibilities')}</h3>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>{t('guides.verifier.verifyCitizenResidencyClaimsThrough')}</li>
                    <li>{t('guides.verifier.reviewSupportingDocumentsUtilityBills')}</li>
                    <li>{t('guides.verifier.conductFieldVisitsWhenNecessary')}</li>
                    <li>{t('guides.verifier.approveRejectOrFlagResidency')}</li>
                    <li>{t('guides.verifier.maintainAccurateResidencyVerificationRecords')}</li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>

          {/* CAR Verification Process */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <FileCheck className="h-6 w-6 text-primary mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.carVerificationProcess')}</h2>
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.step1ReviewClaim')}</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      <li>{t('guides.verifier.openAResidencyClaimFrom')}</li>
                      <li>{t('guides.verifier.reviewCitizenInformationNameId')}</li>
                      <li>{t('guides.verifier.checkDeclaredAddressAndProperty')}</li>
                      <li>{t('guides.verifier.reviewSupportingDocumentsProvided')}</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.step2DocumentReview')}</h3>
                    <p className="text-muted-foreground mb-2">{t('guides.verifier.acceptableProofOfResidencyIncludes')}</p>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      <li>{t('guides.verifier.utilityBillsElectricityWaterIn')}</li>
                      <li>{t('guides.verifier.rentalOrLeaseAgreements')}</li>
                      <li>{t('guides.verifier.propertyOwnershipDocuments')}</li>
                      <li>{t('guides.verifier.landlordVerificationLetters')}</li>
                      <li>{t('guides.verifier.taxReceiptsShowingTheAddress')}</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.step3FieldVerificationIf')}</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      <li>{t('guides.verifier.scheduleAFieldVisitIf')}</li>
                      <li>{t('guides.verifier.visitThePropertyAndVerify')}</li>
                      <li>{t('guides.verifier.interviewNeighborsOrLandlordsIf')}</li>
                      <li>{t('guides.verifier.takePhotosOfTheProperty')}</li>
                      <li>{t('guides.verifier.recordGpsCoordinatesToConfirm')}</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.step4MakeDecision')}</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      <li><strong>{t('guides.verifier.approve')}</strong>{' '}{t('guides.verifier.ifResidencyIsConfirmed')}</li>
                      <li><strong>{t('guides.verifier.reject')}</strong>{' '}{t('guides.verifier.ifCitizenDoesNotReside')}</li>
                      <li><strong>{t('guides.verifier.flag')}</strong>{' '}{t('guides.verifier.ifAdditionalInvestigationIsNeeded')}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* CAR Approval Criteria */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-6 w-6 text-green-600 mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.carApprovalCriteria')}</h2>
                <p className="text-muted-foreground mb-3">{t('guides.verifier.approveAResidencyClaimWhen')}</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.verifier.validProofOfResidencyDocuments')}</li>
                  <li>{t('guides.verifier.documentsAreRecentTypicallyWithin')}</li>
                  <li>{t('guides.verifier.citizenSNameMatchesThe')}</li>
                  <li>{t('guides.verifier.addressMatchesTheCarDeclaration')}</li>
                  <li>{t('guides.verifier.fieldVerificationConfirmsOccupancyIf')}</li>
                  <li>{t('guides.verifier.noRedFlagsOrInconsistencies')}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* CAR Rejection Criteria */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <XCircle className="h-6 w-6 text-red-600 mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.carRejectionCriteria')}</h2>
                <p className="text-muted-foreground mb-3">{t('guides.verifier.rejectAResidencyClaimWhen')}</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.verifier.noValidProofOfResidency')}</li>
                  <li>{t('guides.verifier.documentsAreOutdatedOrExpired')}</li>
                  <li>{t('guides.verifier.nameOnDocumentsDoesnT')}</li>
                  <li>{t('guides.verifier.addressMismatchBetweenDocumentsAnd')}</li>
                  <li>{t('guides.verifier.fieldVisitConfirmsCitizenDoes')}</li>
                  <li>{t('guides.verifier.evidenceOfFraudulentDocumentation')}</li>
                </ul>
                <div className="mt-3">
                  <h3 className="font-semibold mb-2">{t('guides.verifier.rejectionNotes')}</h3>
                  <p className="text-muted-foreground">
                    {t('guides.verifier.alwaysProvideClearSpecificReasons')}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Field Verification Tips */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <MapPin className="h-6 w-6 text-primary mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.fieldVerificationTips')}</h2>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li><strong>{t('guides.verifier.safetyFirst')}</strong>{' '}{t('guides.verifier.conductFieldVisitsInPairs')}</li>
                  <li><strong>{t('guides.verifier.identifyYourself')}</strong>{' '}{t('guides.verifier.alwaysShowYourOfficialCredentials')}</li>
                  <li><strong>{t('guides.verifier.beRespectful')}</strong>{' '}{t('guides.verifier.explainTheVerificationProcessPolitely')}</li>
                  <li><strong>{t('guides.verifier.documentEverything')}</strong>{' '}{t('guides.verifier.takeClearPhotosAndDetailed')}</li>
                  <li><strong>{t('guides.verifier.verifyGps')}</strong>{' '}{t('guides.verifier.ensureCoordinatesMatchTheDeclared')}</li>
                  <li><strong>{t('guides.verifier.askNeighbors')}</strong>{' '}{t('guides.verifier.confirmOccupancyWithNearbyResidents')}</li>
                  <li><strong>{t('guides.verifier.checkLandmarks')}</strong>{' '}{t('guides.verifier.verifyPropertyDescriptionsAndLandmarks')}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Special Cases */}
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-yellow-600 mt-1" />
              <div>
                <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.specialCases')}</h2>
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.rentersWithoutLease')}</h3>
                    <p className="text-muted-foreground">
                      {t('guides.verifier.acceptLandlordVerificationLettersWith')}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.sharedHousing')}</h3>
                    <p className="text-muted-foreground">
                      {t('guides.verifier.multipleResidentsAtOneAddress')}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.newResidency')}</h3>
                    <p className="text-muted-foreground">
                      {t('guides.verifier.forRecentMovesWithin1')}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">{t('guides.verifier.noFormalDocumentation')}</h3>
                    <p className="text-muted-foreground">
                      {t('guides.verifier.inRuralAreasOrInformal')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Auto-Approval Info */}
          <Card className="p-6 bg-muted/50">
            <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.autoApprovalForCar')}</h2>
            <p className="text-muted-foreground">
              {t('guides.verifier.ifACitizenReferencesA')}
            </p>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Common Sections for Both */}
      {/* Flagging System */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Flag className="h-5 w-5 text-yellow-600" />
          {t('guides.verifier.flaggingForManualReview')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.verifier.useTheFlaggingSystemWhen')}</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.verifier.youReUncertainAboutThe')}</li>
            <li>{t('guides.verifier.unusualOrComplexAddressSituation')}</li>
            <li>{t('guides.verifier.potentialFraudOrSuspiciousActivity')}</li>
            <li>{t('guides.verifier.conflictingInformationNeedsSeniorReview')}</li>
            <li>{t('guides.verifier.systemAutoVerificationScoreIs')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.verifier.howToFlag')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.verifier.clickFlagForReviewButton')}</li>
            <li>{t('guides.verifier.selectFlagReason')}</li>
            <li>{t('guides.verifier.addDetailedNotesForSenior')}</li>
            <li>{t('guides.verifier.submitFlagRequestMovesTo')}</li>
          </ol>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          {t('guides.verifier.verificationBestPractices')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.verifier.qualityStandards')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.verifier.alwaysVerifyGpsCoordinatesOn')}</li>
            <li>{t('guides.verifier.checkCompletenessScoreAimFor')}</li>
            <li>{t('guides.verifier.ensurePhotosAreClearAnd')}</li>
            <li>{t('guides.verifier.verifySpellingAgainstOfficialStreet')}</li>
            <li>{t('guides.verifier.checkThatAddressTypeMatches')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.verifier.efficiencyTips')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.verifier.processRequestsInGeographicBatches')}</li>
            <li>{t('guides.verifier.useKeyboardShortcutsForFaster')}</li>
            <li>{t('guides.verifier.reviewHighAutoVerificationScores')}</li>
            <li>{t('guides.verifier.saveComplexCasesForManual')}</li>
            <li>{t('guides.verifier.addVerificationNotesForFuture')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.verifier.commonIssuesToWatchFor')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.verifier.gpsCoordinatesInWaterOr')}</li>
            <li>{t('guides.verifier.photosShowingDifferentLocationThan')}</li>
            <li>{t('guides.verifier.suspiciousPatternsSameSubmitterSame')}</li>
            <li>{t('guides.verifier.buildingNumberDoesnTMatch')}</li>
            <li>{t('guides.verifier.multipleAddressesAtExactSame')}</li>
          </ul>
        </div>
      </Card>

      {/* Quality Metrics */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.verifier.understandingQualityMetrics')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.verifier.autoVerificationScore0100')}</h3>
          <ul className="space-y-1 ml-4">
            <li><strong>80-100:</strong>{' '}{t('guides.verifier.highQualityQuickApproveRecommended')}</li>
            <li><strong>60-79:</strong>{' '}{t('guides.verifier.mediumQualityCarefulReviewNeeded')}</li>
            <li><strong>{t('guides.verifier.below60')}</strong>{' '}{t('guides.verifier.lowQualityLikelyRejectOr')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.verifier.completenessScore0100')}</h3>
          <ul className="space-y-1 ml-4">
            <li><strong>{t('guides.verifier.requiredFields60Pts')}</strong>{' '}{t('guides.verifier.streetCityRegionCountry')}</li>
            <li><strong>{t('guides.verifier.coordinates20Pts')}</strong>{' '}{t('guides.verifier.gpsLatitudeLongitude')}</li>
            <li><strong>{t('guides.verifier.optionalFields20Pts')}</strong>{' '}{t('guides.verifier.buildingDescriptionPhoto')}</li>
          </ul>
        </div>
      </Card>

      {/* Troubleshooting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.verifier.troubleshooting')}</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">{t('guides.verifier.mapNotLoading')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.verifier.checkInternetConnection')}</li>
              <li>{t('guides.verifier.refreshThePage')}</li>
              <li>{t('guides.verifier.clearBrowserCache')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.verifier.canTSeePhoto')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.verifier.photoMayNotHaveBeen')}</li>
              <li>{t('guides.verifier.tryRefreshingTheRequestDetails')}</li>
              <li>{t('guides.verifier.contactFieldAgentIfPhoto')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.verifier.duplicateCheckNotWorking')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.verifier.useManualSearchInNar')}</li>
              <li>{t('guides.verifier.checkNearbyAddressesOnMap')}</li>
              <li>{t('guides.verifier.reportSystemIssueToAdmin')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Support */}
      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.verifier.needHelp')}</h2>
        <p>{t('guides.verifier.contactYourRegistrarCarAdmin')}</p>
      </Card>
    </div>
  );
}