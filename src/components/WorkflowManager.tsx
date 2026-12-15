import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUserRole } from '@/hooks/useUserRole';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Clock, CheckCircle, AlertTriangle } from 'lucide-react';


export const WorkflowManager: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { role, getWorkflowStage, canAccessLocation, hasCARAccess } = useUserRole();

  const addressWorkflows = [
    {
      name: t('admin:standardAddressCreation'),
      description: t('admin:standardAddressCreationFlow'),
      steps: [
        { stage: 'submit_request', role: t('admin:roleLabels.citizen'), description: t('admin:stepDescriptions.submit_request'), status: 'completed' as const },
        { stage: 'capture_draft', role: t('admin:roleLabels.field_agent'), description: t('admin:stepDescriptions.capture_draft'), status: 'current' as const },
        { stage: 'verify', role: t('admin:roleLabels.verifier'), description: t('admin:stepDescriptions.verify'), status: 'pending' as const },
        { stage: 'publish', role: t('admin:roleLabels.registrar'), description: t('admin:stepDescriptions.publish'), status: 'pending' as const }
      ]
    },
    {
      name: t('admin:partnerBulkUpdate'),
      description: t('admin:partnerBulkUpdateFlow'),
      steps: [
        { stage: 'bulk_upload', role: t('admin:roleLabels.partnerUtility'), description: t('admin:stepDescriptions.bulk_upload'), status: 'completed' as const },
        { stage: 'qa_review', role: t('admin:roleLabels.data_steward'), description: t('admin:stepDescriptions.qa_review'), status: 'current' as const },
        { stage: 'batch_verify', role: t('admin:roleLabels.verifier'), description: t('admin:stepDescriptions.batch_verify'), status: 'pending' as const },
        { stage: 'bulk_publish', role: t('admin:roleLabels.registrar'), description: t('admin:stepDescriptions.bulk_publish'), status: 'pending' as const }
      ]
    },
    {
      name: t('admin:emergencyFastTrack'),
      description: t('admin:emergencyFastTrackFlow'),
      steps: [
        { stage: 'emergency_flag', role: t('admin:roleLabels.partnerEMS'), description: t('admin:stepDescriptions.emergency_flag'), status: 'completed' as const },
        { stage: 'priority_verify', role: t('admin:roleLabels.verifier'), description: t('admin:stepDescriptions.priority_verify'), status: 'current' as const },
        { stage: 'fast_publish', role: t('admin:roleLabels.registrar'), description: t('admin:stepDescriptions.fast_publish'), status: 'pending' as const },
        { stage: 'webhook_confirm', role: t('admin:roleLabels.partner'), description: t('admin:stepDescriptions.webhook_confirm'), status: 'pending' as const }
      ]
    }
  ];

  const policeWorkflows = [
    {
      name: t('admin:workflowNames.emergencyResponse'),
      description: t('admin:workflowNames.emergencyResponseHelp'),
      steps: [
        { stage: 'incident_report', role: t('admin:roleLabels.citizenOrSystem'), description: t('admin:stepDescriptions.incident_report'), status: 'completed' as const },
        { stage: 'dispatch_coordination', role: t('admin:roleLabels.policeDispatcher'), description: t('admin:stepDescriptions.dispatch_coordination'), status: 'current' as const },
        { stage: 'field_response', role: t('admin:roleLabels.policeOperator'), description: t('admin:stepDescriptions.field_response'), status: 'pending' as const },
        { stage: 'supervision_followup', role: t('admin:roleLabels.policeSupervisor'), description: t('admin:stepDescriptions.supervision_followup'), status: 'pending' as const }
      ]
    },
    {
      name: t('admin:workflowNames.backupRequest'),
      description: t('admin:workflowNames.backupRequestHelp'),
      steps: [
        { stage: 'backup_request', role: t('admin:roleLabels.policeOperator'), description: t('admin:stepDescriptions.backup_request'), status: 'completed' as const },
        { stage: 'resource_coordination', role: t('admin:roleLabels.policeDispatcher'), description: t('admin:stepDescriptions.resource_coordination'), status: 'current' as const },
        { stage: 'approval_deployment', role: t('admin:roleLabels.policeSupervisor'), description: t('admin:stepDescriptions.approval_deployment'), status: 'pending' as const }
      ]
    },
    {
      name: t('admin:workflowNames.emergencyAddressCheck'),
      description: t('admin:workflowNames.emergencyAddressCheckHelp'),
      steps: [
        { stage: 'emergency_location_issue', role: t('admin:roleLabels.policeDispatcher'), description: t('admin:stepDescriptions.emergency_location_issue'), status: 'completed' as const },
        { stage: 'priority_verification', role: t('admin:roleLabels.addressVerifier'), description: t('admin:stepDescriptions.priority_verification'), status: 'current' as const },
        { stage: 'emergency_publication', role: t('admin:roleLabels.addressRegistrar'), description: t('admin:stepDescriptions.emergency_publication'), status: 'pending' as const }
      ]
    }
  ];

  const carWorkflows = [
    {
      name: t('admin:workflowNames.citizenRegistration'),
      description: t('admin:workflowNames.citizenRegistrationHelp'),
      steps: [
        { stage: 'self_declaration', role: t('admin:roleLabels.citizen'), description: t('admin:stepDescriptions.self_declaration'), status: 'completed' as const },
        { stage: 'review_submission', role: t('admin:roleLabels.carVerifier'), description: t('admin:stepDescriptions.review_submission'), status: 'current' as const },
        { stage: 'verify_residency', role: t('admin:roleLabels.carVerifier'), description: t('admin:stepDescriptions.verify_residency'), status: 'pending' as const },
        { stage: 'confirm_address', role: t('admin:roleLabels.carVerifier'), description: t('admin:stepDescriptions.confirm_address'), status: 'pending' as const }
      ]
    },
    {
      name: t('admin:workflowNames.duplicatePersons'),
      description: t('admin:workflowNames.duplicatePersonsHelp'),
      steps: [
        { stage: 'detect_duplicate', role: t('admin:roleLabels.system'), description: t('admin:stepDescriptions.detect_duplicate'), status: 'completed' as const },
        { stage: 'manual_review', role: t('admin:roleLabels.carAdmin'), description: t('admin:stepDescriptions.manual_review'), status: 'current' as const },
        { stage: 'merge_records', role: t('admin:roleLabels.carAdmin'), description: t('admin:stepDescriptions.merge_records'), status: 'pending' as const },
        { stage: 'update_addresses', role: t('admin:roleLabels.system'), description: t('admin:stepDescriptions.update_addresses'), status: 'pending' as const }
      ]
    }
  ];

  const allWorkflows = [
    ...addressWorkflows, 
    ...policeWorkflows,
    ...(hasCARAccess ? carWorkflows : [])
  ];

  const currentStage = getWorkflowStage();

  const getStageIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'current':
        return <Clock className="h-4 w-4 text-primary" />;
      case 'pending':
        return <AlertTriangle className="h-4 w-4 text-gray-400" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'current':
        return 'bg-primary/10 text-primary';
      case 'pending':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('admin:workflowStatus')}</CardTitle>
          <CardDescription>
            {t('admin:currentRolePosition')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <Badge variant="secondary" className="text-sm whitespace-nowrap truncate max-w-[200px]">
              {t('admin:currentRole')}: {role ? t(`admin:roleLabels.${role}`, { defaultValue: role.replace('_', ' ') }) : t('admin:notAssigned')}
            </Badge>
            <ArrowRight className="h-4 w-4 text-muted-foreground hidden sm:block" />
            <Badge variant="outline" className="text-sm whitespace-nowrap max-w-[300px]">
              {t('admin:workflowStage')}: {t(`admin:workflowStages.${currentStage}`, { defaultValue: currentStage.replace('_', ' ') })}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        {allWorkflows.map((workflow, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="text-lg">{workflow.name}</CardTitle>
              <CardDescription>{workflow.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {workflow.steps.map((step, stepIndex) => (
                  <div key={stepIndex} className="flex items-center gap-4 p-3 rounded-lg border">
                    <div className="flex items-center gap-2">
                      {getStageIcon(step.status)}
                      <Badge className={getStatusColor(step.status)}>
                        {step.role}
                      </Badge>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{step.description}</p>
                    </div>
                    {stepIndex < workflow.steps.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin:abacExamples')}</CardTitle>
          <CardDescription>
            {t('admin:attributeBasedAccessControl')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-primary/5 rounded-lg">
            <h4 className="font-medium text-primary mb-2">{t('admin:verifierGeographicScope')}</h4>
            <p className="text-sm text-primary">
              {t('admin:verifierGeographicScopeDesc')}
            </p>
          </div>
          
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900 mb-2">{t('admin:partnerApiScope')}</h4>
            <p className="text-sm text-green-700">
              {t('admin:partnerApiScopeDesc')}
            </p>
          </div>
          
          <div className="p-4 bg-gold/5 rounded-lg">
            <h4 className="font-medium text-gold mb-2">{t('admin:yourGeographicAccess')}</h4>
            <p className="text-sm text-gold">
              {canAccessLocation('TEST_DISTRICT', 'TEST_PROVINCE') 
                ? t('admin:hasGeographicAccess')
                : t('admin:limitedGeographicAccess')}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};