import { Card } from "@/components/ui/card";
import { Settings, Database, Users, Activity, AlertTriangle, Globe, Shield, Map, Clock, Zap, MessageSquare } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function SystemAdminGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.systemAdmin.systemAdminUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.systemAdmin.completeGuideForSystemAdministrators')}</p>
      </div>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Settings className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.yourRole')}</h2>
            <p className="text-muted-foreground mb-4">
              {t('guides.systemAdmin.asASystemAdminYou')}
            </p>
            <div className="space-y-2">
              <h3 className="font-semibold">{t('guides.systemAdmin.keyResponsibilities')}</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>{t('guides.systemAdmin.technicalSystemMaintenanceAndMonitoring')}</li>
                <li>{t('guides.systemAdmin.regionalUserSupportAndTroubleshooting')}</li>
                <li>{t('guides.systemAdmin.databaseOptimizationAndPerformanceTuning')}</li>
                <li>{t('guides.systemAdmin.webhookAndIntegrationManagement')}</li>
                <li>{t('guides.systemAdmin.systemWideAuditLogAccess')}</li>
                <li>{t('guides.systemAdmin.mapProviderAndApiManagement')}</li>
                <li>{t('guides.systemAdmin.retentionPolicyMonitoring')}</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Globe className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.gettingStarted')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.access')}</h3>
                <p className="text-muted-foreground">
                  {t('guides.systemAdmin.logInAt')}{' '}<strong>/dashboard</strong>{' '}{t('guides.systemAdmin.withYourSystemAdminCredentials')}
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.scope')}</h3>
                <p className="text-muted-foreground">
                  {t('guides.systemAdmin.youHaveRegionalLevelAccess')}
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.initialSetup')}</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.reviewCurrentSystemHealthAnd')}</li>
                  <li>{t('guides.systemAdmin.familiarizeYourselfWithActiveWebhooks')}</li>
                  <li>{t('guides.systemAdmin.checkRecentAuditLogsFor')}</li>
                  <li>{t('guides.systemAdmin.verifyBackupSystemsAreFunctioning')}</li>
                  <li>{t('guides.systemAdmin.reviewMapProviderStatusGoogle')}</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Map Provider Fallback - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Map className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.mapProviderManagement')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.systemAdmin.theSystemImplementsAutomaticOpenstreetmap')}
              </p>
              
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.providerPriority')}</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                  <li><strong>{t('guides.systemAdmin.primary')}</strong>{' '}{t('guides.systemAdmin.googleMapsRequiresBillingEnabled')}</li>
                  <li><strong>{t('guides.systemAdmin.fallback')}</strong>{' '}{t('guides.systemAdmin.openstreetmapLeafletFreeAutomatic')}</li>
                </ol>
              </div>

              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.fallbackDetection')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.systemAutomaticallyDetectsGoogleMaps')}</li>
                  <li>{t('guides.systemAdmin.transparentlySwitchesToOpenstreetmap')}</li>
                  <li>{t('guides.systemAdmin.usersSeeWarningBannerWhen')}</li>
                  <li>{t('guides.systemAdmin.allMapFeaturesContinueWorking')}</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.universalMapComponents')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li><strong>{t('guides.systemAdmin.universalfieldmap')}</strong>{' '}{t('guides.systemAdmin.forFieldAgentOperations')}</li>
                  <li><strong>{t('guides.systemAdmin.universallocationmap')}</strong>{' '}{t('guides.systemAdmin.forAddressViewing')}</li>
                  <li><strong>{t('guides.systemAdmin.universallocationpicker')}</strong>{' '}{t('guides.systemAdmin.forLocationSelection')}</li>
                </ul>
              </div>

              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.systemAdmin.toEnableGoogleMaps')}</strong>{' '}{t('guides.systemAdmin.enableBillingInGoogleCloud')}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Edge Functions - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Zap className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.edgeFunctions42')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.systemAdmin.theSystemUsesSupabaseEdge')}
              </p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.systemAdmin.addressManagement')}</h4>
                  <ul className="text-xs space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.systemAdmin.addressSearchApi')}</li>
                    <li>{t('guides.systemAdmin.addressValidationApi')}</li>
                    <li>{t('guides.systemAdmin.addressWebhookTriggers')}</li>
                    <li>{t('guides.systemAdmin.adminAddressRequests')}</li>
                    <li>{t('guides.systemAdmin.autoVerifyAddress')}</li>
                    <li>{t('guides.systemAdmin.mlAddressValidation')}</li>
                    <li>{t('guides.systemAdmin.unifiedAddressStatistics')}</li>
                    <li>{t('guides.systemAdmin.unifiedAddressAnalytics')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.systemAdmin.emergencyServices')}</h4>
                  <ul className="text-xs space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.systemAdmin.processEmergencyAlert')}</li>
                    <li>{t('guides.systemAdmin.notifyEmergencyOperators')}</li>
                    <li>{t('guides.systemAdmin.notifyUnitAssignment')}</li>
                    <li>{t('guides.systemAdmin.notifyIncidentReporter')}</li>
                    <li>{t('guides.systemAdmin.policeIncidentActions')}</li>
                    <li>{t('guides.systemAdmin.policeOperatorManagement')}</li>
                    <li>{t('guides.systemAdmin.processBackupRequest')}</li>
                    <li>{t('guides.systemAdmin.decryptIncidentData')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.systemAdmin.businessIntegration')}</h4>
                  <ul className="text-xs space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.systemAdmin.registerBusinessAddress')}</li>
                    <li>{t('guides.systemAdmin.externalApi')}</li>
                    <li>{t('guides.systemAdmin.governmentIntegrationApi')}</li>
                    <li>{t('guides.systemAdmin.webhookDeliveryProcessor')}</li>
                    <li>{t('guides.systemAdmin.webhookEvents')}</li>
                    <li>{t('guides.systemAdmin.importGoogleMapsAddresses')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-primary">{t('guides.systemAdmin.systemMaintenance')}</h4>
                  <ul className="text-xs space-y-1 ml-4 mt-1 text-muted-foreground">
                    <li>{t('guides.systemAdmin.cleanupRejectedItems')}</li>
                    <li>{t('guides.systemAdmin.backupSystemApi')}</li>
                    <li>{t('guides.systemAdmin.adminUserOperations')}</li>
                    <li>{t('guides.systemAdmin.seedPoliceUsers')}</li>
                    <li>{t('guides.systemAdmin.generateMissingUacs')}</li>
                    <li>{t('guides.systemAdmin.backfillDependentAddresses')}</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Retention Policy Monitoring - NEW */}
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Clock className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.retentionPolicyMonitoring2')}</h2>
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {t('guides.systemAdmin.monitorTheAutomatedDataRetention')}
              </p>
              
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.retentionSchedule')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li><strong>{t('guides.systemAdmin.n06Months')}</strong>{' '}{t('guides.systemAdmin.activeRetentionInMainTables')}</li>
                  <li><strong>{t('guides.systemAdmin.n624Months')}</strong>{' '}{t('guides.systemAdmin.archivedToHistoryTables')}</li>
                  <li><strong>{t('guides.systemAdmin.n24Months')}</strong>{' '}{t('guides.systemAdmin.piiAnonymized')}</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.archiveTables')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>rejected_requests_archive</li>
                  <li>rejected_citizen_addresses_archive</li>
                  <li>rejected_verifications_archive</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.monitoringTasks')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.verifyMonthlyCleanupJobRuns')}</li>
                  <li>{t('guides.systemAdmin.checkCleanupAuditLogFor')}</li>
                  <li>{t('guides.systemAdmin.monitorArchiveTableGrowth')}</li>
                  <li>{t('guides.systemAdmin.verifyAnonymizationIsWorkingCorrectly')}</li>
                </ul>
              </div>

              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="text-sm"><strong>{t('guides.systemAdmin.cleanupEdgeFunction')}</strong>{' '}{t('guides.systemAdmin.cleanupRejectedItemsHandlesArchiving')}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Database className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.systemMonitoring')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.performanceMonitoring')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.monitorDatabaseQueryPerformanceAnd')}</li>
                  <li>{t('guides.systemAdmin.trackApiResponseTimesAnd')}</li>
                  <li>{t('guides.systemAdmin.reviewEdgeFunctionExecutionTimes')}</li>
                  <li>{t('guides.systemAdmin.monitorStorageUsageAndOptimize')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.systemHealth')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.checkUptimeAndAvailabilityMetrics')}</li>
                  <li>{t('guides.systemAdmin.monitorBackupSuccessRates')}</li>
                  <li>{t('guides.systemAdmin.reviewErrorLogsAndException')}</li>
                  <li>{t('guides.systemAdmin.trackUserAuthenticationIssues')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Users className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.userManagement')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.userSupport')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.resetUserPasswordsAndResolve')}</li>
                  <li>{t('guides.systemAdmin.troubleshootPermissionAndAccessProblems')}</li>
                  <li>{t('guides.systemAdmin.assistWithTechnicalIssuesIn')}</li>
                  <li>{t('guides.systemAdmin.provideTrainingAndOnboardingSupport')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.roleAdministration')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.createUserAccountsForRegistrars')}</li>
                  <li>{t('guides.systemAdmin.assignAppropriateRolesAndGeographic')}</li>
                  <li>{t('guides.systemAdmin.configureVerificationDomainsNarCar')}</li>
                  <li>{t('guides.systemAdmin.manageRoleTransitionsAndPromotions')}</li>
                  <li>{t('guides.systemAdmin.deactivateAccountsForDepartedPersonnel')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Activity className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.integrationManagement')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.webhookManagement')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.configureWebhookEndpointsForExternal')}</li>
                  <li>{t('guides.systemAdmin.monitorWebhookDeliveryStatusAnd')}</li>
                  <li>{t('guides.systemAdmin.debugFailedWebhookDeliveries')}</li>
                  <li>{t('guides.systemAdmin.updateWebhookConfigurationsAsNeeded')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.externalApis')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.monitorGoogleMapsApiUsage')}</li>
                  <li>{t('guides.systemAdmin.trackApiUsageAndQuota')}</li>
                  <li>{t('guides.systemAdmin.troubleshootIntegrationFailures')}</li>
                  <li>{t('guides.systemAdmin.updateApiCredentialsAndConfigurations')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.troubleshooting')}</h2>
            <div className="space-y-3">
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.commonIssues')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li><strong>{t('guides.systemAdmin.userCanTLogin')}</strong>{' '}{t('guides.systemAdmin.checkUserRolesTableAnd')}</li>
                  <li><strong>{t('guides.systemAdmin.slowPerformance')}</strong>{' '}{t('guides.systemAdmin.reviewDatabaseIndexesAndQuery')}</li>
                  <li><strong>{t('guides.systemAdmin.webhookFailures')}</strong>{' '}{t('guides.systemAdmin.checkEndpointAvailabilityAndAuthentication')}</li>
                  <li><strong>{t('guides.systemAdmin.missingPermissions')}</strong>{' '}{t('guides.systemAdmin.verifyRoleAssignmentsAndScope')}</li>
                  <li><strong>{t('guides.systemAdmin.mapNotLoading')}</strong>{' '}{t('guides.systemAdmin.checkGoogleMapsBillingOr')}</li>
                  <li><strong>{t('guides.systemAdmin.geographicScopeIssues')}</strong>{' '}{t('guides.systemAdmin.verifyUserSScopeType')}</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('guides.systemAdmin.diagnosticTools')}</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>{t('guides.systemAdmin.accessSystemWideAuditLogs')}</li>
                  <li>{t('guides.systemAdmin.runDatabaseQueriesToDiagnose')}</li>
                  <li>{t('guides.systemAdmin.checkEdgeFunctionLogsFor')}</li>
                  <li>{t('guides.systemAdmin.monitorNetworkRequestsInBrowser')}</li>
                  <li>{t('guides.systemAdmin.reviewCleanupAuditLogFor')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <Shield className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.bestPractices')}</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li><strong>{t('guides.systemAdmin.regularMonitoring')}</strong>{' '}{t('guides.systemAdmin.checkSystemHealthDashboardsDaily')}</li>
              <li><strong>{t('guides.systemAdmin.proactiveMaintenance')}</strong>{' '}{t('guides.systemAdmin.addressPerformanceIssuesBeforeThey')}</li>
              <li><strong>{t('guides.systemAdmin.documentation')}</strong>{' '}{t('guides.systemAdmin.documentAllConfigurationChangesAnd')}</li>
              <li><strong>{t('guides.systemAdmin.security')}</strong>{' '}{t('guides.systemAdmin.monitorForSuspiciousActivityAnd')}</li>
              <li><strong>{t('guides.systemAdmin.communication')}</strong>{' '}{t('guides.systemAdmin.keepNdaaAdminAndRegistrars')}</li>
              <li><strong>{t('guides.systemAdmin.backupVerification')}</strong>{' '}{t('guides.systemAdmin.regularlyTestBackupRestorationProcedures')}</li>
              <li><strong>{t('guides.systemAdmin.retentionMonitoring')}</strong>{' '}{t('guides.systemAdmin.verifyCleanupJobsRunSuccessfully')}</li>
              <li><strong>{t('guides.systemAdmin.mapProvider')}</strong>{' '}{t('guides.systemAdmin.monitorForGoogleMapsQuota')}</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <MessageSquare className="h-6 w-6 text-primary mt-1" />
          <div>
            <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.smsLookupsTitle')}</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li>{t('guides.systemAdmin.smsLookupsWhat')}</li>
              <li>{t('guides.systemAdmin.smsLookupsMisuse')}</li>
              <li>{t('guides.systemAdmin.smsLookupsSetup')}</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.systemAdmin.helpSupport')}</h2>
        <p className="text-muted-foreground">
          {t('guides.systemAdmin.forInfrastructureIssuesContactThe')}
        </p>
      </Card>
    </div>
  );
}
