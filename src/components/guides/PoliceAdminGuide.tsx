import { Card } from "@/components/ui/card";
import { Shield, Settings, Database, Users, FileText, BarChart, Save } from "lucide-react";
import { useTranslation } from 'react-i18next';

export function PoliceAdminGuide() {
  const { t } = useTranslation('docs');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold mb-2">{t('guides.policeAdmin.policeAdminUserGuide')}</h1>
        <p className="text-muted-foreground">{t('guides.policeAdmin.completeGuideForAdministeringThe')}</p>
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          {t('guides.policeAdmin.gettingStarted')}
        </h2>
        <div className="space-y-3">
          <p><strong>{t('guides.policeAdmin.yourRole')}</strong>{' '}{t('guides.policeAdmin.policeAdministratorsHaveTheHighest')}</p>
          <p><strong>{t('guides.policeAdmin.access')}</strong>{' '}{t('guides.policeAdmin.fullPoliceDashboardWithAdministrative')}</p>
          <p><strong>{t('guides.policeAdmin.keyPermissions')}</strong>{' '}{t('guides.policeAdmin.manageAllUsersConfigureSystem')}</p>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          {t('guides.policeAdmin.userRoleManagement')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeAdmin.policeRoleTypes')}</h3>
          <ul className="space-y-2 ml-4">
            <li><strong>{t('guides.policeAdmin.policeAdmin')}</strong>{' '}{t('guides.policeAdmin.fullSystemAdministrationBackupApproval')}</li>
            <li><strong>{t('guides.policeAdmin.policeDispatcher')}</strong>{' '}{t('guides.policeAdmin.incidentManagementBackupCoordinationAcknowledge')}</li>
            <li><strong>{t('guides.policeAdmin.policeSupervisor')}</strong>{' '}{t('guides.policeAdmin.unitManagementBackupApprovalAuthority')}</li>
            <li><strong>{t('guides.policeAdmin.policeOperator')}</strong>{' '}{t('guides.policeAdmin.fieldResponseOfficersRequestBackup')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.assigningRoles')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeAdmin.navigateToUserManager')}</li>
            <li>{t('guides.policeAdmin.selectUserToModify')}</li>
            <li>{t('guides.policeAdmin.addAppropriatePoliceRole')}</li>
            <li>{t('guides.policeAdmin.forSupervisorsSetGeographicScope')}
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>{t('guides.policeAdmin.scopeTypeCityRegionOr')}</li>
                <li>{t('guides.policeAdmin.scopeValueSpecificCityRegion')}</li>
              </ul>
            </li>
            <li>{t('guides.policeAdmin.saveChangesUserReceivesUpdated')}</li>
          </ol>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800"><strong>{t('guides.policeAdmin.security')}</strong>{' '}{t('guides.policeAdmin.beCarefulWithPoliceAdmin')}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('guides.policeAdmin.auditLogs')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeAdmin.theAuditLogsTabProvides')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.accessingAuditLogs')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeAdmin.navigateToPoliceAdminDashboard')}</li>
            <li>{t('guides.policeAdmin.clickTheAuditLogsTab')}</li>
            <li>{t('guides.policeAdmin.viewAllIncidentRelatedActions')}</li>
          </ol>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.filteringOptions')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeAdmin.search')}</strong>{' '}{t('guides.policeAdmin.filterByUserNameOr')}</li>
            <li><strong>{t('guides.policeAdmin.actionType')}</strong>{' '}{t('guides.policeAdmin.filterByStatusChangeAssignment')}</li>
            <li><strong>{t('guides.policeAdmin.dateRange')}</strong>{' '}{t('guides.policeAdmin.filterByLast24Hours')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.exportCapabilities')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.exportFilteredLogsToCsv')}</li>
            <li>{t('guides.policeAdmin.includesTimestampUserActionIncident')}</li>
            <li>{t('guides.policeAdmin.usefulForComplianceReportsAnd')}</li>
          </ul>

          <div className="bg-muted p-4 rounded-lg mt-4">
            <p className="text-sm"><strong>{t('guides.policeAdmin.tip')}</strong>{' '}{t('guides.policeAdmin.regularlyReviewAuditLogsTo')}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart className="h-5 w-5" />
          {t('guides.policeAdmin.realTimeAnalytics')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeAdmin.theAnalyticsTabProvidesLive')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.keyMetrics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeAdmin.totalIncidents')}</strong>{' '}{t('guides.policeAdmin.countWithinSelectedTimeRange')}</li>
            <li><strong>{t('guides.policeAdmin.resolutionRate')}</strong>{' '}{t('guides.policeAdmin.percentageOfIncidentsResolved')}</li>
            <li><strong>{t('guides.policeAdmin.averageResponseTime')}</strong>{' '}{t('guides.policeAdmin.timeFromReportToOn')}</li>
            <li><strong>{t('guides.policeAdmin.incidentsByType')}</strong>{' '}{t('guides.policeAdmin.breakdownByEmergencyType')}</li>
            <li><strong>{t('guides.policeAdmin.incidentsByPriority')}</strong>{' '}{t('guides.policeAdmin.distributionAcrossPriorityLevels')}</li>
            <li><strong>{t('guides.policeAdmin.unitPerformance')}</strong>{' '}{t('guides.policeAdmin.responseMetricsPerUnit')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.timeRangeFilters')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.last7DaysRecentOperational')}</li>
            <li>{t('guides.policeAdmin.last30DaysMonthlyPerformance')}</li>
            <li>{t('guides.policeAdmin.last90DaysQuarterlyAnalysis')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.usingAnalytics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.identifyHighIncidentAreasFor')}</li>
            <li>{t('guides.policeAdmin.monitorResponseTimeTrends')}</li>
            <li>{t('guides.policeAdmin.evaluateUnitAndPersonnelPerformance')}</li>
            <li>{t('guides.policeAdmin.generateReportsForStakeholders')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6 border-amber-500/30">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-amber-500" />
          {t('guides.policeAdmin.backupRequestApprovalSystem')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeAdmin.asAPoliceAdminYou')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.tieredAuthorizationModel')}</h3>
          <div className="bg-muted p-4 rounded-lg space-y-3">
            <div>
              <p className="font-semibold text-sm">{t('guides.policeAdmin.dispatchersCoordinatorActionsOnly')}</p>
              <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
                <li>{t('guides.policeAdmin.acknowledgeReceiptOfBackupRequests')}</li>
                <li>{t('guides.policeAdmin.markBackupUnitsAsEn')}</li>
                <li>{t('guides.policeAdmin.markBackupUnitsAsOn')}</li>
                <li>{t('guides.policeAdmin.escalateToSupervisorWhenApproval')}</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-sm">{t('guides.policeAdmin.supervisorsAdminsFullAuthority')}</p>
              <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
                <li>{t('guides.policeAdmin.allCoordinatorActionsAbove')}</li>
                <li>{t('guides.policeAdmin.approveBackupRequests')}</li>
                <li>{t('guides.policeAdmin.denyBackupRequestsWithDocumented')}</li>
                <li>{t('guides.policeAdmin.modifyBackupRequestPriorityLevel')}</li>
              </ul>
            </div>
          </div>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.officerDownProtocol')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.bypassesNormalApprovalWorkflow')}</li>
            <li>{t('guides.policeAdmin.broadcastsToAllPolicePersonnel')}</li>
            <li>{t('guides.policeAdmin.maximumPriority0AutomaticallySet')}</li>
            <li>{t('guides.policeAdmin.requiresImmediateResponseCoordination')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Save className="h-5 w-5" />
          {t('guides.policeAdmin.persistentSystemConfiguration')}
        </h2>
        <div className="space-y-3">
          <p>{t('guides.policeAdmin.systemConfigurationChangesAreSaved')}</p>
          
          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.configurationCategories')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>{t('guides.policeAdmin.general')}</strong>{' '}{t('guides.policeAdmin.systemNameTimezoneLanguageDefaults')}</li>
            <li><strong>{t('guides.policeAdmin.emergency')}</strong>{' '}{t('guides.policeAdmin.priorityLevelsResponseTimeSlas')}</li>
            <li><strong>{t('guides.policeAdmin.notifications')}</strong>{' '}{t('guides.policeAdmin.alertChannelsEscalationPolicies')}</li>
            <li><strong>{t('guides.policeAdmin.security2')}</strong>{' '}{t('guides.policeAdmin.sessionTimeoutsEncryptionSettingsAccess')}</li>
            <li><strong>{t('guides.policeAdmin.location')}</strong>{' '}{t('guides.policeAdmin.gpsTrackingIntervalsAccuracyThresholds')}</li>
            <li><strong>{t('guides.policeAdmin.api')}</strong>{' '}{t('guides.policeAdmin.externalIntegrationsWebhookEndpoints')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.howConfigurationWorks')}</h3>
          <ol className="list-decimal list-inside space-y-2 ml-4">
            <li>{t('guides.policeAdmin.navigateToSystemConfigurationTab')}</li>
            <li>{t('guides.policeAdmin.modifyDesiredSettings')}</li>
            <li>{t('guides.policeAdmin.clickSaveChangesStoredIn')}</li>
            <li>{t('guides.policeAdmin.settingsApplySystemWideAnd')}</li>
          </ol>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mt-4">
            <p className="text-sm text-yellow-800"><strong>{t('guides.policeAdmin.caution')}</strong>{' '}{t('guides.policeAdmin.configurationChangesAffectAllUsers')}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5" />
          {t('guides.policeAdmin.systemConfiguration')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeAdmin.emergencySettings')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.configureEmergencyTypesAndPriorities')}</li>
            <li>{t('guides.policeAdmin.setAutomaticDispatchRules')}</li>
            <li>{t('guides.policeAdmin.defineResponseTimeSlas')}</li>
            <li>{t('guides.policeAdmin.configureEncryptionSettingsForSensitive')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.unitConfiguration')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.defineUnitTypesPatrolMotorcycle')}</li>
            <li>{t('guides.policeAdmin.setCoverageAreaRequirements')}</li>
            <li>{t('guides.policeAdmin.configureGpsTrackingSettings')}</li>
            <li>{t('guides.policeAdmin.manageUnitStatusOptions')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Database className="h-5 w-5" />
          {t('guides.policeAdmin.dataManagement')}
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">{t('guides.policeAdmin.accessControl')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.viewAllIncidentsSystemWide')}</li>
            <li>{t('guides.policeAdmin.accessIncidentLogsAndAudit')}</li>
            <li>{t('guides.policeAdmin.exportIncidentDataForReporting')}</li>
            <li>{t('guides.policeAdmin.manageDataRetentionPolicies')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.evidenceManagement')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.viewAllFieldCapturedEvidence')}</li>
            <li>{t('guides.policeAdmin.deleteInappropriateOrDuplicateEvidence')}</li>
            <li>{t('guides.policeAdmin.monitorEvidenceStorageUsage')}</li>
            <li>{t('guides.policeAdmin.reviewEvidenceCapturePatterns')}</li>
          </ul>

          <h3 className="font-semibold mt-4">{t('guides.policeAdmin.analytics')}</h3>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>{t('guides.policeAdmin.systemWidePerformanceMetrics')}</li>
            <li>{t('guides.policeAdmin.regionalAndCityLevelAnalytics')}</li>
            <li>{t('guides.policeAdmin.responseTimeAnalysis')}</li>
            <li>{t('guides.policeAdmin.resourceUtilizationReports')}</li>
          </ul>
        </div>
      </Card>

      <Card className="p-6 bg-muted">
        <h2 className="text-xl font-semibold mb-3">{t('guides.policeAdmin.needHelp')}</h2>
        <p>{t('guides.policeAdmin.contactTheSystemAdministratorFor')}</p>
      </Card>
    </div>
  );
}
