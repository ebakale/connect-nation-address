import { Card } from "@/components/ui/card";
import { Shield, Database, Key, Settings, Globe, FileCheck, Users, Clock } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function NDAAdminGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.ndaAdmin.ndaaAdminUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.ndaAdmin.completeGuideForNationalDigital')}</p>
      </div>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Shield className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.yourRole')}</h2>
            <p className="text-muted-foreground mb-4">
              {t('guides.ndaAdmin.asAnNdaaAdminYou')}
            </p>
            <div className="space-y-2">
              <h3 className="font-semibold">{t('guides.ndaAdmin.keyResponsibilities')}</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>{t('guides.ndaAdmin.nationalLevelSystemGovernanceAnd')}</li>
                <li>{t('guides.ndaAdmin.apiKeyAndIntegrationManagement')}</li>
                <li>{t('guides.ndaAdmin.overrideAuthorityOnAllDecisions')}</li>
                <li>{t('guides.ndaAdmin.strategicOversightOfAllRegistries')}</li>
                <li>{t('guides.ndaAdmin.nationalAuditLogAccessAnd')}</li>
                <li>{t('guides.ndaAdmin.retentionPolicyOversight')}</li>
                <li>{t('guides.ndaAdmin.autoPublishingPolicyManagement')}</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Globe className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.gettingStarted')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.access')}</h3>
                <p className="text-muted-foreground">
                  {t('guides.ndaAdmin.logInAt')}{' '}<strong>/dashboard</strong>{' '}{t('guides.ndaAdmin.withYourNdaaAdminCredentials')}
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.scope')}</h3>
                <p className="text-muted-foreground">
                  {t('guides.ndaAdmin.youHaveNationalLevelAccess')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Role & User Management - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Users className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.roleUserManagement')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">{t('guides.ndaAdmin.manageThe20SystemRoles')}</p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.ndaAdmin.addressRoles')}</h4>
                  <ul className="text-sm space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.adminRegistrarVerifier')}</li>
                    <li>{t('guides.ndaAdmin.fieldAgentNarAuthority')}</li>
                    <li>{t('guides.ndaAdmin.carAdminDataSteward')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.ndaAdmin.emergencyRoles')}</h4>
                  <ul className="text-sm space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.policeAdminPoliceSupervisor')}</li>
                    <li>{t('guides.ndaAdmin.policeOperatorEmergencyDispatcher')}</li>
                    <li>{t('guides.ndaAdmin.unitLead')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.ndaAdmin.supportRoles')}</h4>
                  <ul className="text-sm space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.systemAdminSupport')}</li>
                    <li>{t('guides.ndaAdmin.auditorPartner')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.ndaAdmin.publicRoles')}</h4>
                  <ul className="text-sm space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.citizenBusinessOwner')}</li>
                  </ul>
                </div>
              </div>

              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.ndaAdmin.geographicScope')}</strong>{' '}{t('guides.ndaAdmin.allUsersCanBeAssigned')}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Key className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.apiIntegrationManagement')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.apiKeyManagement')}</h3>
                <p className="text-muted-foreground mb-2">{t('guides.ndaAdmin.onlyNdaaAdminsCanCreate')}</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.generateNewApiKeysFor')}</li>
                  <li>{t('guides.ndaAdmin.revokeCompromisedOrExpiredApi')}</li>
                  <li>{t('guides.ndaAdmin.monitorApiUsageAndRate')}</li>
                  <li>{t('guides.ndaAdmin.setAccessLevelsAndPermissions')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.webhookConfiguration')}</h3>
                <p className="text-muted-foreground mb-2">{t('guides.ndaAdmin.configureExternalIntegrations')}</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.setUpWebhookEndpointsFor')}</li>
                  <li>{t('guides.ndaAdmin.configureEventTriggersForGovernment')}</li>
                  <li>{t('guides.ndaAdmin.monitorWebhookDeliveryStatusAnd')}</li>
                  <li>{t('guides.ndaAdmin.manageRetryPoliciesAndError')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Auto-Publishing Policy - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Globe className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.autoPublishingPolicy')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.ndaAdmin.uponAddressApprovalTheSystem')}
              </p>
              
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-green-700 dark:text-green-400">{t('guides.ndaAdmin.autoPublishedPublicTrue')}</h4>
                  <ul className="list-disc list-inside text-sm mt-2 space-y-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.businessCommercial')}</li>
                    <li>{t('guides.ndaAdmin.governmentLandmark')}</li>
                    <li>{t('guides.ndaAdmin.institutionalIndustrial')}</li>
                    <li>{t('guides.ndaAdmin.public')}</li>
                  </ul>
                </div>
                <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">{t('guides.ndaAdmin.privatePublicFalse')}</h4>
                  <ul className="list-disc list-inside text-sm mt-2 space-y-1 text-muted-foreground">
                    <li>{t('guides.ndaAdmin.residential')}</li>
                  </ul>
                </div>
              </div>

              <p className="text-sm text-muted-foreground mt-4">
                {t('guides.ndaAdmin.thisPolicyEliminatesManualPublishing')}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Retention Policy - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Clock className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.dataRetentionPolicy')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.ndaAdmin.overseeTheTieredRetentionPolicy')}
              </p>
              
              <div className="space-y-3 mt-4">
                <div className="flex items-start gap-3">
                  <div className="w-24 text-sm font-medium">{t('guides.ndaAdmin.n06Months')}</div>
                  <div className="flex-1">
                    <p className="font-semibold">{t('guides.ndaAdmin.activeRetention')}</p>
                    <p className="text-sm text-muted-foreground">{t('guides.ndaAdmin.fullDataInMainTables')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-24 text-sm font-medium">{t('guides.ndaAdmin.n624Months')}</div>
                  <div className="flex-1">
                    <p className="font-semibold">{t('guides.ndaAdmin.archive')}</p>
                    <p className="text-sm text-muted-foreground">{t('guides.ndaAdmin.movedToArchiveTablesPii')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-24 text-sm font-medium">{t('guides.ndaAdmin.n24Months')}</div>
                  <div className="flex-1">
                    <p className="font-semibold">{t('guides.ndaAdmin.anonymization')}</p>
                    <p className="text-sm text-muted-foreground">{t('guides.ndaAdmin.piiRemovedStatisticalDataRetained')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.ndaAdmin.monthlyCleanup')}</strong>{' '}{t('guides.ndaAdmin.cronJobRuns1stOf')}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <FileCheck className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.overrideAuthority')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.ndaAdmin.asNdaaAdminYouHave')}
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><strong>{t('guides.ndaAdmin.verificationOverrides')}</strong>{' '}{t('guides.ndaAdmin.overrideVerifierRejectionsOrApprovals')}</li>
                <li><strong>{t('guides.ndaAdmin.publishingOverrides')}</strong>{' '}{t('guides.ndaAdmin.forcePublishOrUnpublishAddresses')}</li>
                <li><strong>{t('guides.ndaAdmin.carOverrides')}</strong>{' '}{t('guides.ndaAdmin.overrideCarVerificationDecisions')}</li>
                <li><strong>{t('guides.ndaAdmin.policyExceptions')}</strong>{' '}{t('guides.ndaAdmin.grantExceptionsToStandardPolicies')}</li>
                <li><strong>{t('guides.ndaAdmin.geographicScope')}</strong>{' '}{t('guides.ndaAdmin.overrideUserScopeRestrictionsWhen')}</li>
              </ul>
              <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                <p className="text-sm text-yellow-600 dark:text-yellow-500">
                  <strong>{t('guides.ndaAdmin.important')}</strong>{' '}{t('guides.ndaAdmin.allOverrideActionsAreLogged')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Database className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.nationalOversight')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.narNationalAddressRegistry')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.monitorNationalAddressCoverageAnd')}</li>
                  <li>{t('guides.ndaAdmin.reviewRegistrarPerformanceAcrossProvinces')}</li>
                  <li>{t('guides.ndaAdmin.setNationalStandardsAndQuality')}</li>
                  <li>{t('guides.ndaAdmin.accessFullEvidenceAndVerification')}</li>
                  <li>{t('guides.ndaAdmin.monitorAutoPublishingPolicyCompliance')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.carCitizenAddressRepository')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.overseeCitizenAddressDeclarationsNationwide')}</li>
                  <li>{t('guides.ndaAdmin.monitorCarVerifierPerformance')}</li>
                  <li>{t('guides.ndaAdmin.reviewResidencyVerificationProcesses')}</li>
                  <li>{t('guides.ndaAdmin.accessAggregatedPersonAndHousehold')}</li>
                  <li>{t('guides.ndaAdmin.monitorPrivacyLevelDistribution')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.emergencyServicesIntegration')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.monitorAddressSystemUsageBy')}</li>
                  <li>{t('guides.ndaAdmin.reviewIncidentResponseTimesAnd')}</li>
                  <li>{t('guides.ndaAdmin.coordinateWithPoliceAdminsOn')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Settings className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.systemConfiguration')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.nationalPolicies')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.defineNationalAddressAssignmentStandards')}</li>
                  <li>{t('guides.ndaAdmin.setVerificationRequirementsAndQuality')}</li>
                  <li>{t('guides.ndaAdmin.configureAutoVerificationRulesAnd')}</li>
                  <li>{t('guides.ndaAdmin.establishDataRetentionAndPrivacy')}</li>
                  <li>{t('guides.ndaAdmin.configureAutoPublishingRulesBy')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.hierarchyManagement')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.editNationalAdministrativeHierarchyProvinces')}</li>
                  <li>{t('guides.ndaAdmin.defineGeographicBoundariesAndJurisdictions')}</li>
                  <li>{t('guides.ndaAdmin.manageOrganizationalStructuresAndReporting')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.ndaAdmin.userRoleManagement')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.ndaAdmin.createAndManageRegistrarAccounts')}</li>
                  <li>{t('guides.ndaAdmin.assignGeographicAndOrganizationalScopes')}</li>
                  <li>{t('guides.ndaAdmin.configureVerificationDomainsForVerifiers')}</li>
                  <li>{t('guides.ndaAdmin.auditUserPermissionsAndAccess')}</li>
                  <li>{t('guides.ndaAdmin.deactivateOrTransferUserResponsibilities')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Database className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.analyticsReporting')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">{t('guides.ndaAdmin.accessComprehensiveNationalLevelAnalytics')}</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><strong>{t('guides.ndaAdmin.coverageMetrics')}</strong>{' '}{t('guides.ndaAdmin.nationalAddressCoverageByProvince')}</li>
                <li><strong>{t('guides.ndaAdmin.performanceAnalytics')}</strong>{' '}{t('guides.ndaAdmin.verificationTimesApprovalRatesAnd')}</li>
                <li><strong>{t('guides.ndaAdmin.qualityMetrics')}</strong>{' '}{t('guides.ndaAdmin.dataQualityScoresPhotoQuality')}</li>
                <li><strong>{t('guides.ndaAdmin.usageStatistics')}</strong>{' '}{t('guides.ndaAdmin.apiCallsSearchQueriesCitizen')}</li>
                <li><strong>{t('guides.ndaAdmin.carAnalytics')}</strong>{' '}{t('guides.ndaAdmin.citizenAdoptionHouseholdFormationPrivacy')}</li>
                <li><strong>{t('guides.ndaAdmin.auditTrails')}</strong>{' '}{t('guides.ndaAdmin.fullAccessToAllSystem')}</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Shield className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.bestPractices')}</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li><strong>{t('guides.ndaAdmin.documentOverrides')}</strong>{' '}{t('guides.ndaAdmin.alwaysDocumentReasonsWhenOverriding')}</li>
              <li><strong>{t('guides.ndaAdmin.apiKeySecurity')}</strong>{' '}{t('guides.ndaAdmin.useSecureKeyRotationSchedules')}</li>
              <li><strong>{t('guides.ndaAdmin.policyUpdates')}</strong>{' '}{t('guides.ndaAdmin.communicatePolicyChangesToAll')}</li>
              <li><strong>{t('guides.ndaAdmin.regularAudits')}</strong>{' '}{t('guides.ndaAdmin.reviewAuditLogsRegularlyFor')}</li>
              <li><strong>{t('guides.ndaAdmin.stakeholderCommunication')}</strong>{' '}{t('guides.ndaAdmin.keepGovernmentAgenciesInformedOf')}</li>
              <li><strong>{t('guides.ndaAdmin.dataPrivacy')}</strong>{' '}{t('guides.ndaAdmin.ensureAllConfigurationsComplyWith')}</li>
              <li><strong>{t('guides.ndaAdmin.retentionOversight')}</strong>{' '}{t('guides.ndaAdmin.monitorCleanupOperationsAndVerify')}</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.ndaAdmin.helpSupport')}</h2>
        <p className="text-muted-foreground">
          {t('guides.ndaAdmin.forTechnicalAssistanceOrEscalations')}
        </p>
      </Card>
    </div>
  );
}
