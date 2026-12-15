import { Card } from "@/components/ui/card";
import { Home, Search, FileText, MapPin, QrCode, Building2, Users, Shield, Phone } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function CitizenGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.citizen.citizenUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.citizen.completeGuideForCitizensUsing')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Home className="h-5 w-5" />
          {t('guides.citizen.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.citizen.welcome')}</strong>{' '}{t('guides.citizen.theBiakamNationalAddressSystem')}</p>
          <p><strong>{t('guides.citizen.access')}</strong>{' '}{t('guides.citizen.visitThePublicPortalNo')}</p>
          <p><strong>{t('guides.citizen.registration')}</strong>{' '}{t('guides.citizen.createAFreeAccountTo')}</p>
        </div>
      </Card>

      {/* Short address code */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Phone className="h-5 w-5" />
          {t('guides.citizen.shortCodeTitle')}
        </h2>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>{t('guides.citizen.shortCodeWhat')}</li>
          <li>{t('guides.citizen.shortCodeUse')}</li>
          <li>{t('guides.citizen.shortCodeCheck')}</li>
          <li>{t('guides.citizen.shortCodeSms')}</li>
        </ul>
      </Card>

      {/* Unified Address Request - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('guides.citizen.unifiedAddressRequest')}
        </h2>
        <div className="space-y-4">
          <p>{t('guides.citizen.theUnifiedAddressRequestWizard')}</p>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step1AddressLookup')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.searchForExistingAddressBy')}</li>
              <li>{t('guides.citizen.ifFoundProceedToDeclare')}</li>
              <li>{t('guides.citizen.ifNotFoundYouCan')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step2ChooseAction')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.citizen.declareAsResidenceCar')}</strong>{' '}{t('guides.citizen.linkThisAddressToYour')}</li>
              <li><strong>{t('guides.citizen.registerBusiness')}</strong>{' '}{t('guides.citizen.registerYourBusinessAtThis')}</li>
              <li><strong>{t('guides.citizen.requestNewAddress')}</strong>{' '}{t('guides.citizen.ifAddressDoesnTExist')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step3CompleteForm')}</h3>
            <p>{t('guides.citizen.fillInTheRequiredDetails')}</p>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm"><strong>{t('guides.citizen.tip')}</strong>{' '}{t('guides.citizen.ifYouReDeclaringAn')}</p>
          </div>
        </div>
      </Card>

      {/* Searching for Addresses */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Search className="h-5 w-5" />
          {t('guides.citizen.searchingForAddresses')}
        </h2>
        <div className="space-y-4">
          <p>{t('guides.citizen.findAnyPublishedAddressIn')}</p>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.searchByUacUnifiedAddress')}</h3>
            <p className="mb-2">{t('guides.citizen.theMostAccurateWayTo')}</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.enterTheUacCodeFormat')}</li>
              <li>{t('guides.citizen.clickSearch')}</li>
              <li>{t('guides.citizen.viewCompleteAddressDetailsAnd')}</li>
            </ol>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.searchByAddressComponents')}</h3>
            <p className="mb-2">{t('guides.citizen.searchUsingStreetCityOr')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.typeStreetNameBuildingOr')}</li>
              <li>{t('guides.citizen.selectCityAndOrRegion')}</li>
              <li>{t('guides.citizen.viewMatchingAddressesInList')}</li>
              <li>{t('guides.citizen.clickAnyResultForFull')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.qrCodeSearch')}</h3>
            <p className="mb-2">{t('guides.citizen.scanABuildingSQr')}</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.clickScanQrCodeButton')}</li>
              <li>{t('guides.citizen.allowCameraPermissions')}</li>
              <li>{t('guides.citizen.pointCameraAtQrCode')}</li>
              <li>{t('guides.citizen.addressDetailsAppearAutomatically')}</li>
            </ol>
          </div>
        </div>
      </Card>

      {/* Business Address Registration - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          {t('guides.citizen.businessAddressRegistration')}
        </h2>
        <div className="space-y-4">
          <p>{t('guides.citizen.registerYourBusinessToAppear')}</p>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step1AccessViaUnified')}</h3>
            <p>{t('guides.citizen.startFromTheDashboardAnd')}</p>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step2SelectAddress')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.searchForExistingAddressBy2')}</li>
              <li>{t('guides.citizen.orRequestCreationOfNew')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step3BusinessInformationRequired')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>{t('guides.citizen.organizationName')}</strong>{' '}{t('guides.citizen.officialBusinessName')}</li>
              <li><strong>{t('guides.citizen.businessCategory')}</strong>{' '}{t('guides.citizen.retailRestaurantHealthcareEtc')}</li>
              <li><strong>{t('guides.citizen.contactDetails')}</strong>{' '}{t('guides.citizen.phoneEmailWebsite')}</li>
              <li><strong>{t('guides.citizen.services')}</strong>{' '}{t('guides.citizen.whatYourBusinessOffers')}</li>
              <li><strong>{t('guides.citizen.operatingHours')}</strong>{' '}{t('guides.citizen.whenYouReOpen')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.step4ApprovalDirectoryListing')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.businessAddressesAreAutoPublished')}</li>
              <li>{t('guides.citizen.yourBusinessAppearsInThe')}</li>
              <li>{t('guides.citizen.customersCanFindYouVia')}</li>
            </ul>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg">
            <p className="text-sm"><strong>{t('guides.citizen.important')}</strong>{' '}{t('guides.citizen.organizationNameAndBusinessCategory')}</p>
          </div>
        </div>
      </Card>

      {/* Managing Personal Addresses (CAR) */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {t('guides.citizen.managingYourPersonalAddressesCar')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.citizen.carCitizenAddressRepository')}</strong>{' '}{t('guides.citizen.declareAndManageYourHome')}</p>

          <h3 className="font-semibold mt-4">{t('guides.citizen.settingYourPrimaryAddress')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.citizen.logInToTheCitizen')}</li>
            <li>{t('guides.citizen.navigateToMyAddressesOr')}</li>
            <li>{t('guides.citizen.clickSetPrimaryAddress')}</li>
            <li>{t('guides.citizen.enterTheUacOfYour')}</li>
            <li>{t('guides.citizen.specifyScope')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li><strong>{t('guides.citizen.building')}</strong>{' '}{t('guides.citizen.youLiveInTheWhole')}</li>
                <li><strong>{t('guides.citizen.unit')}</strong>{' '}{t('guides.citizen.youLiveInASpecific')}</li>
              </ul>
            </li>
            <li>{t('guides.citizen.addUnitUacIfApplicable')}</li>
            <li>{t('guides.citizen.selectOccupantTypeOwnerTenant')}</li>
            <li>{t('guides.citizen.clickSaveAddressIsPending')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.citizen.addingSecondaryAddresses')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.workAddressVacationHomeEtc')}</li>
            <li>{t('guides.citizen.followSameProcessAsPrimary')}</li>
            <li>{t('guides.citizen.markAddressKindAsSecondary')}</li>
            <li>{t('guides.citizen.canHaveMultipleSecondaryAddresses')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.addressVerificationStatus')}</h3>
          <ul className="space-y-1 ml-4">
            <li><strong className="text-yellow-600">{t('guides.citizen.selfDeclared')}</strong>{' '}{t('guides.citizen.awaitingVerification')}</li>
            <li><strong className="text-green-600">{t('guides.citizen.confirmed')}</strong>{' '}{t('guides.citizen.verifiedAndActive')}</li>
            <li><strong className="text-red-600">{t('guides.citizen.rejected')}</strong>{' '}{t('guides.citizen.issuesFoundNeedsCorrection')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.citizen.autoVerification')}</strong>{' '}{t('guides.citizen.ifYourUacReferencesA')}</p>
          </div>
        </div>
      </Card>

      {/* Household Management - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.citizen.householdManagement')}
        </h2>
        <div className="space-y-4">
          <p>{t('guides.citizen.manageYourHouseholdGroupAnd')}</p>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.creatingAHousehold')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.navigateToHouseholdManagementFrom')}</li>
              <li>{t('guides.citizen.clickCreateHousehold')}</li>
              <li>{t('guides.citizen.enterHouseholdNameAndPrimary')}</li>
              <li>{t('guides.citizen.youBecomeTheHouseholdHead')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.addingDependents')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.addMinorsUnder18As')}</li>
              <li>{t('guides.citizen.specifyRelationshipChildGrandchildSibling')}</li>
              <li>{t('guides.citizen.provideDateOfBirthAnd')}</li>
              <li>{t('guides.citizen.systemTracksWhenDependentsReach')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.householdMembers')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.addAdultHouseholdMembersSpouse')}</li>
              <li>{t('guides.citizen.membersCanHaveTheirOwn')}</li>
              <li>{t('guides.citizen.designatePrimaryVsSecondaryResidents')}</li>
              <li>{t('guides.citizen.trackMoveInAndMove')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.citizen.sharedCustodySupport')}</h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.citizen.dependentsCanBelongToMultiple')}</li>
              <li>{t('guides.citizen.setCustodyTypeSoleJoint')}</li>
              <li>{t('guides.citizen.defineResidencePercentageIfShared')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Privacy Levels - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          {t('guides.citizen.privacySettings')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.citizen.controlWhoCanSeeYour')}</p>

          <h3 className="font-semibold mt-4">{t('guides.citizen.privacyLevels')}</h3>
          <ul className="space-y-3 ml-4">
            <li>
              <strong className="text-red-600">{t('guides.citizen.private')}</strong>
              <p className="text-sm ml-4">{t('guides.citizen.onlyYouAndAuthorizedGovernment')}</p>
            </li>
            <li>
              <strong className="text-yellow-600">REGION_ONLY:</strong>
              <p className="text-sm ml-4">{t('guides.citizen.visibleToUsersWithinYour')}</p>
            </li>
            <li>
              <strong className="text-green-600">{t('guides.citizen.public')}</strong>
              <p className="text-sm ml-4">{t('guides.citizen.fullySearchableUsefulIfYou')}</p>
            </li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.changingPrivacyLevel')}</h3>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.goToMyAddressesIn')}</li>
            <li>{t('guides.citizen.selectTheAddressToModify')}</li>
            <li>{t('guides.citizen.clickPrivacySettings')}</li>
            <li>{t('guides.citizen.chooseYourPreferredLevel')}</li>
            <li>{t('guides.citizen.saveChangesAppliesImmediately')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.citizen.note')}</strong>{' '}{t('guides.citizen.regardlessOfYourPrivacySetting')}</p>
          </div>
        </div>
      </Card>

      {/* Viewing Address Details */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.citizen.viewingAddressDetails')}</h2>
        <div className="space-y-3">
          <p>{t('guides.citizen.whenYouFindAnAddress')}</p>
          
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.citizen.uacCode')}</strong>{' '}{t('guides.citizen.uniqueIdentifier')}</li>
            <li><strong>{t('guides.citizen.fullAddress')}</strong>{' '}{t('guides.citizen.streetBuildingCityRegion')}</li>
            <li><strong>{t('guides.citizen.mapLocation')}</strong>{' '}{t('guides.citizen.interactiveMapWithPinGoogle')}</li>
            <li><strong>{t('guides.citizen.coordinates')}</strong>{' '}{t('guides.citizen.gpsLatitudeLongitude')}</li>
            <li><strong>{t('guides.citizen.addressType')}</strong>{' '}{t('guides.citizen.residentialCommercialEtc')}</li>
            <li><strong>{t('guides.citizen.qrCode')}</strong>{' '}{t('guides.citizen.downloadForPrintingSharing')}</li>
            <li><strong>{t('guides.citizen.directions')}</strong>{' '}{t('guides.citizen.getDirectionsFromYourLocation')}</li>
          </ul>
        </div>
      </Card>

      {/* Using QR Codes */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <QrCode className="h-5 w-5" />
          {t('guides.citizen.usingQrCodes')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.citizen.generatingQrCodes')}</h3>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.searchForAnyAddress')}</li>
            <li>{t('guides.citizen.clickViewDetails')}</li>
            <li>{t('guides.citizen.clickGenerateQrCode')}</li>
            <li>{t('guides.citizen.downloadOrPrintTheQr')}</li>
            <li>{t('guides.citizen.displayAtYourBuildingEntrance')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.citizen.scanningQrCodes')}</h3>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.clickScanQrCodeButton')}</li>
            <li>{t('guides.citizen.allowCameraAccess')}</li>
            <li>{t('guides.citizen.pointCameraAtQrCode')}</li>
            <li>{t('guides.citizen.addressDetailsLoadAutomatically')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.citizen.benefitsOfQrCodes')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.easyForDeliveryServicesTo')}</li>
            <li>{t('guides.citizen.quickAddressLookupForEmergency')}</li>
            <li>{t('guides.citizen.shareYourExactLocationWith')}</li>
            <li>{t('guides.citizen.noNeedToMemorizeComplex')}</li>
          </ul>
        </div>
      </Card>

      {/* Request Status Tracking */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.citizen.trackingYourRequests')}</h2>
        <div className="space-y-3">
          <p>{t('guides.citizen.monitorTheStatusOfYour')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.citizen.requestStatuses')}</h3>
          <ul className="space-y-2 ml-4">
            <li><strong className="text-primary">{t('guides.citizen.pending')}</strong>{' '}{t('guides.citizen.awaitingVerificationReview')}</li>
            <li><strong className="text-gold">{t('guides.citizen.inReview')}</strong>{' '}{t('guides.citizen.beingVerifiedByStaff')}</li>
            <li><strong className="text-yellow-600">{t('guides.citizen.requiresAdditionalDocuments')}</strong>{' '}{t('guides.citizen.uploadRequestedFiles')}</li>
            <li><strong className="text-green-600">{t('guides.citizen.approved')}</strong>{' '}{t('guides.citizen.addressPublishedToNarBusiness')}</li>
            <li><strong className="text-red-600">{t('guides.citizen.rejected')}</strong>{' '}{t('guides.citizen.seeFeedbackForCorrectionsNeeded')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.resubmittingRejectedRequests')}</h3>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.viewRejectionFeedbackInMy')}</li>
            <li>{t('guides.citizen.clickResubmitOnRejectedRequest')}</li>
            <li>{t('guides.citizen.makeNecessaryCorrections')}</li>
            <li>{t('guides.citizen.addUpdatedPhotoIfPhoto')}</li>
            <li>{t('guides.citizen.submitGoesBackToVerification')}</li>
          </ol>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.citizen.rejectedItemsRetention')}</strong>{' '}{t('guides.citizen.rejectedRequestsAreKeptFor')}</p>
          </div>
        </div>
      </Card>

      {/* Privacy & Data */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.citizen.privacyYourData')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.citizen.whatSPublic')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.publishedNarAddressesStreetBuilding')}</li>
            <li>{t('guides.citizen.uacCodesAndMapLocations')}</li>
            <li>{t('guides.citizen.addressTypeAndGeneralInformation')}</li>
            <li>{t('guides.citizen.businessListingsInTheBusiness')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.whatSPrivate')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.yourPersonalInformationNameContact')}</li>
            <li>{t('guides.citizen.yourCarAddressDeclarationsBased')}</li>
            <li>{t('guides.citizen.yourRequestSubmissionHistory')}</li>
            <li>{t('guides.citizen.supportingDocumentsYouUpload')}</li>
            <li>{t('guides.citizen.householdAndDependentInformation')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.dataControl')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.youCanUpdateYourCar')}</li>
            <li>{t('guides.citizen.youCanChangePrivacyLevels')}</li>
            <li>{t('guides.citizen.youCanRetireOldAddresses')}</li>
            <li>{t('guides.citizen.youCanDeletePendingRejected')}</li>
            <li>{t('guides.citizen.youControlWhatDocumentsYou')}</li>
          </ul>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.citizen.tipsForSuccess')}</h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.citizen.whenRequestingNewAddresses')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.searchFirstYourAddressMight')}</li>
            <li>{t('guides.citizen.provideAccurateGpsCoordinates')}</li>
            <li>{t('guides.citizen.takeClearDaytimePhotos')}</li>
            <li>{t('guides.citizen.includeBuildingNumberIfVisible')}</li>
            <li>{t('guides.citizen.addHelpfulLandmarksInDescription')}</li>
            <li>{t('guides.citizen.explainWhyTheAddressIs')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.whenManagingCarAddresses')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.useExactUacFromNar')}</li>
            <li>{t('guides.citizen.specifyCorrectUnitApartmentNumber')}</li>
            <li>{t('guides.citizen.updateWhenYouMoveResidences')}</li>
            <li>{t('guides.citizen.retireOldAddressesInsteadOf')}</li>
            <li>{t('guides.citizen.keepWorkAddressesCurrent')}</li>
            <li>{t('guides.citizen.chooseAppropriatePrivacyLevel')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.whenRegisteringBusinesses')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.provideCompleteBusinessInformation')}</li>
            <li>{t('guides.citizen.chooseAccurateBusinessCategory')}</li>
            <li>{t('guides.citizen.keepOperatingHoursUpdated')}</li>
            <li>{t('guides.citizen.addServicesOfferedForBetter')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.citizen.commonMistakesToAvoid')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.citizen.requestingDuplicateAddresses')}</li>
            <li>{t('guides.citizen.providingInaccurateCoordinates')}</li>
            <li>{t('guides.citizen.usingBlurryOrIndoorPhotos')}</li>
            <li>{t('guides.citizen.notCheckingUacSpelling')}</li>
            <li>{t('guides.citizen.forgettingToUpdateMovedAddresses')}</li>
            <li>{t('guides.citizen.leavingBusinessCategoryBlank')}</li>
          </ul>
        </div>
      </Card>

      {/* FAQ */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.citizen.frequentlyAskedQuestions')}</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">{t('guides.citizen.howLongDoesAddressApproval')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.typically5BusinessDaysHigh')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.canIRequestAddressesFor')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.yesButYouNeedPermission')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.whatIfMyAddressIs')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.reviewTheFeedbackMakeCorrections')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.doINeedToPay')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.noTheNationalAddressSystem')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.canIChangeMyCar')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.yesYouCanUpdateRetire')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.whatIfIDonT')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.useTheSearchFeatureTo')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.canMyDependentsHaveTheir')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.minorsAreLinkedToYour')}</p>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.citizen.whatHappensToMyBusiness')}</h3>
            <p className="text-sm ml-2">{t('guides.citizen.youCanUpdateYourBusiness')}</p>
          </div>
        </div>
      </Card>

      {/* Support */}
      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.citizen.needHelp')}</h2>
        <p>{t('guides.citizen.visitThePublicPortalHelp')}</p>
      </Card>
    </div>
  );
}
