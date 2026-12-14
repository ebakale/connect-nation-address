import { Card } from "@/components/ui/card";
import { Shield, Settings, Users, Database, Eye, Globe, Clock } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function RegistrarGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.registrar.registrarUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.registrar.completeGuideForManagingThe')}</p>
      </div>

      {/* Getting Started */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          {t('guides.registrar.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.registrar.yourRole')}</strong>{' '}{t('guides.registrar.registrarsHaveTheHighestLevel')}</p>
          <p><strong>{t('guides.registrar.access')}</strong>{' '}{t('guides.registrar.logInAndNavigateTo')}</p>
          <p><strong>{t('guides.registrar.keyPermissions')}</strong>{' '}{t('guides.registrar.approveRejectAddressesManageUsers')}</p>
        </div>
      </Card>

      {/* Geographic Scope - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5" />
          {t('guides.registrar.geographicScope')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.registrar.yourAccessIsLimitedTo')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.registrar.scopeTypes')}</h3>
          <ul className="space-y-2 ml-4">
            <li><strong>{t('guides.registrar.national')}</strong>{' '}{t('guides.registrar.fullAccessToAllProvinces')}</li>
            <li><strong>{t('guides.registrar.regional')}</strong>{' '}{t('guides.registrar.accessToASpecificRegion')}</li>
            <li><strong>{t('guides.registrar.provincial')}</strong>{' '}{t('guides.registrar.accessToASpecificProvince')}</li>
            <li><strong>{t('guides.registrar.city')}</strong>{' '}{t('guides.registrar.accessToASpecificCity')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.registrar.scopeBadge')}</strong>{' '}{t('guides.registrar.yourCurrentScopeIsDisplayed')}</p>
          </div>
        </div>
      </Card>

      {/* Final Approval Process */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.registrar.finalAddressApproval')}</h2>
        <div className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.registrar.step1AccessApprovalQueue')}</h3>
            <p>{t('guides.registrar.fromDashboardNavigateToPending')}</p>
          </div>
          
          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.registrar.step2ReviewVerifiedAddresses')}</h3>
            <p className="mb-2">{t('guides.registrar.eachAddressShows')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('guides.registrar.completeAddressDetails')}</li>
              <li>{t('guides.registrar.gpsCoordinatesAndMapView')}</li>
              <li>{t('guides.registrar.submittedPhotoEvidence')}</li>
              <li>{t('guides.registrar.verifierApprovalAndNotes')}</li>
              <li>{t('guides.registrar.qualityScoresAndAnalysis')}</li>
              <li>{t('guides.registrar.duplicateCheckResults')}</li>
            </ul>
          </div>

          <div className="border-l-4 border-primary pl-4">
            <h3 className="font-semibold mb-2">{t('guides.registrar.step3FinalDecision')}</h3>
            <ul className="space-y-2 ml-2">
              <li><strong className="text-green-600">{t('guides.registrar.approve')}</strong>
                <ul className="list-disc list-inside ml-4 text-sm mt-1">
                  <li>{t('guides.registrar.generatesUniqueUacUnifiedAddress')}</li>
                  <li>{t('guides.registrar.autoPublishingAppliesBasedOn')}</li>
                  <li>{t('guides.registrar.notifiesSubmitterOfApproval')}</li>
                </ul>
              </li>
              <li><strong className="text-red-600">{t('guides.registrar.reject')}</strong>
                <ul className="list-disc list-inside ml-4 text-sm mt-1">
                  <li>{t('guides.registrar.sendBackToVerifierWith')}</li>
                  <li>{t('guides.registrar.specifyQualityConcerns')}</li>
                  <li>{t('guides.registrar.requestAdditionalVerification')}</li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Auto-Publishing Policy - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.registrar.autoPublishingPolicy')}</h2>
        <div className="space-y-3">
          <p>{t('guides.registrar.uponApprovalTheSystemAutomatically')}</p>
          
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg">
              <h4 className="font-semibold text-green-700 dark:text-green-400">{t('guides.registrar.autoPublishedPublicTrue')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.registrar.business')}</li>
                <li>{t('guides.registrar.commercial')}</li>
                <li>{t('guides.registrar.government')}</li>
                <li>{t('guides.registrar.landmark')}</li>
                <li>{t('guides.registrar.institutional')}</li>
                <li>{t('guides.registrar.industrial')}</li>
                <li>{t('guides.registrar.public')}</li>
              </ul>
            </div>
            <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg">
              <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">{t('guides.registrar.privateByDefaultPublicFalse')}</h4>
              <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                <li>{t('guides.registrar.residential')}</li>
              </ul>
              <p className="text-sm mt-2 text-muted-foreground">{t('guides.registrar.residentialAddressesRequireExplicitPublication')}</p>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.registrar.note')}</strong>{' '}{t('guides.registrar.thisEliminatesTheNeedFor')}</p>
          </div>
        </div>
      </Card>

      {/* User Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.registrar.userManagement')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.registrar.accessUserManagerToControl')}</p>

          <h3 className="font-semibold mt-4">{t('guides.registrar.availableRoles20')}</h3>
          <div className="grid md:grid-cols-2 gap-4 mt-2">
            <div>
              <h4 className="font-medium text-sm text-primary">{t('guides.registrar.addressManagement')}</h4>
              <ul className="text-sm space-y-1 ml-4 mt-1">
                <li>• <strong>{t('guides.registrar.admin')}</strong>{' '}{t('guides.registrar.fullSystemAccess')}</li>
                <li>• <strong>{t('guides.registrar.registrar')}</strong>{' '}{t('guides.registrar.registryManagement')}</li>
                <li>• <strong>{t('guides.registrar.verifier')}</strong>{' '}{t('guides.registrar.addressResidencyVerification')}</li>
                <li>• <strong>field_agent:</strong>{' '}{t('guides.registrar.fieldAddressCapture')}</li>
                <li>• <strong>nar_authority:</strong>{' '}{t('guides.registrar.directAddressCreation')}</li>
                <li>• <strong>car_admin:</strong>{' '}{t('guides.registrar.carSystemAdministration')}</li>
                <li>• <strong>data_steward:</strong>{' '}{t('guides.registrar.dataQualityManagement')}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-sm text-primary">{t('guides.registrar.emergencyServices')}</h4>
              <ul className="text-sm space-y-1 ml-4 mt-1">
                <li>• <strong>police_admin:</strong>{' '}{t('guides.registrar.policeAdministration')}</li>
                <li>• <strong>police_supervisor:</strong>{' '}{t('guides.registrar.unitSupervision')}</li>
                <li>• <strong>police_operator:</strong>{' '}{t('guides.registrar.fieldOperations')}</li>
                <li>• <strong>emergency_dispatcher:</strong>{' '}{t('guides.registrar.dispatchManagement')}</li>
                <li>• <strong>unit_lead:</strong>{' '}{t('guides.registrar.unitLeadership')}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-sm text-primary">{t('guides.registrar.systemSupport')}</h4>
              <ul className="text-sm space-y-1 ml-4 mt-1">
                <li>• <strong>system_admin:</strong>{' '}{t('guides.registrar.technicalAdministration')}</li>
                <li>• <strong>{t('guides.registrar.support')}</strong>{' '}{t('guides.registrar.userSupport')}</li>
                <li>• <strong>{t('guides.registrar.auditor')}</strong>{' '}{t('guides.registrar.complianceAuditing')}</li>
                <li>• <strong>{t('guides.registrar.partner')}</strong>{' '}{t('guides.registrar.externalPartnerAccess')}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-sm text-primary">{t('guides.registrar.publicAccess')}</h4>
              <ul className="text-sm space-y-1 ml-4 mt-1">
                <li>• <strong>{t('guides.registrar.citizen')}</strong>{' '}{t('guides.registrar.basicCitizenAccess')}</li>
                <li>• <strong>business_owner:</strong>{' '}{t('guides.registrar.businessRegistration')}</li>
              </ul>
            </div>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.registrar.userManagementActions')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.registrar.clickUserManagerFromDashboard')}</li>
            <li>{t('guides.registrar.viewAllUsersWithinYour')}</li>
            <li>{t('guides.registrar.clickEditToModifyUser')}</li>
            <li>{t('guides.registrar.selectAppropriateRoleSFrom')}</li>
            <li>{t('guides.registrar.addRoleMetadata')}
              <ul className="list-disc list-inside ml-4 mt-1 text-sm">
                <li><strong>{t('guides.registrar.geographicScope2')}</strong>{' '}{t('guides.registrar.cityRegionProvinceOrNational')}</li>
                <li><strong>{t('guides.registrar.verificationDomain')}</strong>{' '}{t('guides.registrar.narCarOrBothFor')}</li>
              </ul>
            </li>
            <li>{t('guides.registrar.saveChangesUserReceivesUpdated')}</li>
          </ol>

          <div className="bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200"><strong>{t('guides.registrar.security')}</strong>{' '}{t('guides.registrar.onlyAssignRolesToVerified')}</p>
          </div>
        </div>
      </Card>

      {/* Retention Policy - NEW */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          {t('guides.registrar.dataRetentionPolicy')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.registrar.rejectedItemsFollowATiered')}</p>

          <div className="space-y-3 mt-4">
            <div className="flex items-start gap-3">
              <div className="w-24 text-sm font-medium">{t('guides.registrar.n06Months')}</div>
              <div className="flex-1">
                <p className="font-semibold">{t('guides.registrar.activeRetention')}</p>
                <p className="text-sm text-muted-foreground">{t('guides.registrar.fullDataInMainTables')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-24 text-sm font-medium">{t('guides.registrar.n624Months')}</div>
              <div className="flex-1">
                <p className="font-semibold">{t('guides.registrar.archive')}</p>
                <p className="text-sm text-muted-foreground">{t('guides.registrar.movedToArchiveTablesPii')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-24 text-sm font-medium">{t('guides.registrar.n24Months')}</div>
              <div className="flex-1">
                <p className="font-semibold">{t('guides.registrar.anonymization')}</p>
                <p className="text-sm text-muted-foreground">{t('guides.registrar.piiRemovedStatisticalDataRetained')}</p>
              </div>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.registrar.cleanupSchedule')}</strong>{' '}{t('guides.registrar.monthlyCronJobRunsOn')}</p>
          </div>
        </div>
      </Card>

      {/* NAR Authority Management */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.registrar.narAuthorityManagement')}</h2>
        <div className="space-y-3">
          <p><strong>{t('guides.registrar.purpose')}</strong>{' '}{t('guides.registrar.narAuthoritiesAreSpecialUsers')}</p>

          <h3 className="font-semibold mt-4">{t('guides.registrar.creatingNarAuthority')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.registrar.navigateToNarAuthorityManager')}</li>
            <li>{t('guides.registrar.clickCreateNewAuthority')}</li>
            <li>{t('guides.registrar.selectUserToGrantAuthority')}</li>
            <li>{t('guides.registrar.chooseAuthorityLevel')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li><strong>{t('guides.registrar.national')}</strong>{' '}{t('guides.registrar.createAddressesAnywhere')}</li>
                <li><strong>{t('guides.registrar.regional')}</strong>{' '}{t('guides.registrar.limitedToSpecificRegion')}</li>
                <li><strong>{t('guides.registrar.city')}</strong>{' '}{t('guides.registrar.limitedToSpecificCity')}</li>
              </ul>
            </li>
            <li>{t('guides.registrar.setPermissions')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>{t('guides.registrar.canCreateAddressesRecommendedYes')}</li>
                <li>{t('guides.registrar.canVerifyAddressesRecommendedYes')}</li>
                <li>{t('guides.registrar.canUpdateAddressesUseWith')}</li>
              </ul>
            </li>
            <li>{t('guides.registrar.defineJurisdictionRegionCityIf')}</li>
            <li>{t('guides.registrar.saveAuthorityIsActiveImmediately')}</li>
          </ol>
        </div>
      </Card>

      {/* System Configuration */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5" />
          {t('guides.registrar.systemConfiguration')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.registrar.accessSystemConfigurationToManage')}</p>

          <h3 className="font-semibold mt-4">{t('guides.registrar.autoVerificationSettings')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.enableDisableAutoVerificationFor')}</li>
            <li>{t('guides.registrar.setMinimumQualityScoreThreshold')}</li>
            <li>{t('guides.registrar.configureDuplicateDetectionSensitivity')}</li>
            <li>{t('guides.registrar.setPhotoRequirementRules')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.registrar.workflowConfiguration')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.setSlaTimelinesForVerification')}</li>
            <li>{t('guides.registrar.configureNotificationSettings')}</li>
            <li>{t('guides.registrar.enableDisableSpecificFeatures')}</li>
            <li>{t('guides.registrar.manageApprovalWorkflowStages')}</li>
          </ul>
        </div>
      </Card>

      {/* Analytics & Reporting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Database className="h-5 w-5" />
          {t('guides.registrar.analyticsReporting')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.registrar.coverageAnalytics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.viewAddressCoverageByRegion')}</li>
            <li>{t('guides.registrar.trackVerificationAndPublicationRates')}</li>
            <li>{t('guides.registrar.monitorGrowthTrendsOverTime')}</li>
            <li>{t('guides.registrar.identifyUnderservedAreas')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.registrar.qualityMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.completenessScoreDistribution')}</li>
            <li>{t('guides.registrar.verificationSuccessRejectionRates')}</li>
            <li>{t('guides.registrar.averageProcessingTimePerStage')}</li>
            <li>{t('guides.registrar.fieldAgentPerformanceMetrics')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.registrar.carAnalytics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.citizenAdoptionRateUsersWith')}</li>
            <li>{t('guides.registrar.carVerificationRateConfirmedAddresses')}</li>
            <li>{t('guides.registrar.householdFormationMetrics')}</li>
            <li>{t('guides.registrar.privacyLevelDistribution')}</li>
          </ul>
        </div>
      </Card>

      {/* Best Practices */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Eye className="h-5 w-5" />
          {t('guides.registrar.bestPractices')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.registrar.security2')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.reviewUserAccessPermissionsMonthly')}</li>
            <li>{t('guides.registrar.limitNarAuthorityAssignmentsTo')}</li>
            <li>{t('guides.registrar.monitorAuditLogsForSuspicious')}</li>
            <li>{t('guides.registrar.useStrongAuthenticationForAll')}</li>
            <li>{t('guides.registrar.keepBackupExportsInSecure')}</li>
            <li>{t('guides.registrar.assignExplicitGeographicScopeTo')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.registrar.dataQuality')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.reviewRejectionReasonsAndProvide')}</li>
            <li>{t('guides.registrar.runMonthlyQualityAuditsOn')}</li>
            <li>{t('guides.registrar.monitorCompletenessScoresAndTrends')}</li>
            <li>{t('guides.registrar.addressDuplicateDetectionIssuesPromptly')}</li>
            <li>{t('guides.registrar.validateBusinessMetadataBeforeApproval')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.registrar.workflowEfficiency')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.registrar.processApprovalQueueDailyTo')}</li>
            <li>{t('guides.registrar.useBulkOperationsForRoutine')}</li>
            <li>{t('guides.registrar.configureAutoVerificationToReduce')}</li>
            <li>{t('guides.registrar.trustAutoPublishingForNon')}</li>
          </ul>
        </div>
      </Card>

      {/* Troubleshooting */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">{t('guides.registrar.commonIssues')}</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">{t('guides.registrar.businessApprovalFailing')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.registrar.checkThatOrganizationNameIs')}</li>
              <li>{t('guides.registrar.verifyBusinessCategoryIsSet')}</li>
              <li>{t('guides.registrar.systemPreventsUnknownOrganizationRecords')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.registrar.usersNotSeeingExpectedData')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.registrar.checkTheirGeographicScopeAssignment')}</li>
              <li>{t('guides.registrar.verifyTheyHaveTheCorrect')}</li>
              <li>{t('guides.registrar.reviewTheirVerificationDomainNar')}</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">{t('guides.registrar.addressNotAppearingAfterApproval')}</h3>
            <ul className="list-disc list-inside ml-4 text-sm">
              <li>{t('guides.registrar.residentialAddressesArePrivateBy')}</li>
              <li>{t('guides.registrar.checkThePublicFlagStatus')}</li>
              <li>{t('guides.registrar.usePublishingQueueForExplicit')}</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Support */}
      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.registrar.needHelp')}</h2>
        <p>{t('guides.registrar.asARegistrarYouHave')}</p>
      </Card>
    </div>
  );
}
