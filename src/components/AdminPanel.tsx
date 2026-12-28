import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { PermissionMatrix } from './PermissionMatrix';
import { WorkflowManager } from './WorkflowManager';
import UserManager from './UserManager';
import { UACManager } from './UACManager';
import { StrategicOverviewPDF } from './StrategicOverviewPDF';
import { QualityDashboard } from './QualityDashboard';
import ApiWebhookManager from './ApiWebhookManager';
import { IntegrationAPIManager } from './IntegrationAPIManager';
import { ExternalSystemsManager } from './ExternalSystemsManager';
import { IntegrationHealthMonitor } from './IntegrationHealthMonitor';
import { GoogleMapsImporter } from './GoogleMapsImporter';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { useSearchParams } from 'react-router-dom';
import { Download, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DOCUMENTS } from '@/lib/publicDocuments';
import { TranslationAuditTool } from './TranslationAuditTool';
import { SmsLookupLog } from './SmsLookupLog';
import { FixMissingNARAddress } from './admin/FixMissingNARAddress';
import { MoveOwnershipDocuments } from './admin/MoveOwnershipDocuments';

/** The same manual as on the public Documentation page, so there is one version to keep up to date */
const ManualLink = ({ name }: { name: string }) => {
  const { t } = useTranslation('common');
  return (
    <Button asChild className="w-full flex items-center gap-2 text-xs px-3 py-2 h-auto min-h-8">
      <a href={DOCUMENTS[name].pdf} download>
        <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
        {t('common:download')}
      </a>
    </Button>
  );
};

const AdminPanel: React.FC = () => {
  const { t, i18n } = useTranslation('admin');
  const { user } = useUnifiedAuth();
  const { loading, hasAdminAccess, hasNDAAAccess, hasSystemAdminAccess } = useUserRole();
  // The open tab is in the page address (?tab=...), so links and reloads keep it
  const [searchParams, setSearchParams] = useSearchParams();

  if (!user || !hasAdminAccess) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {t('admin:rolePermissionManagement')}
          </CardTitle>
          <CardDescription>
            {!user ? t('admin:pleaseLogInToAccess') : t('admin:adminAccessRequired')}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">{t('admin:loadingRoleInformation')}</p>
        </CardContent>
      </Card>
    );
  }

  const adminTabs = [
    { value: 'users', label: t('userManagement') },
    { value: 'permissions', label: t('permissions') },
    { value: 'workflows', label: t('workflows') },
    { value: 'uac', label: t('uacSystem') },
    { value: 'quality', label: t('qualityTab') },
    { value: 'system-tools', label: t('systemTools') },
    { value: 'translations', label: t('admin:translations') },
    { value: 'documentation', label: t('admin:documentation') },
    { value: 'api-webhooks', label: t('admin:apiWebhooks'), condition: hasSystemAdminAccess },
  ];
  const requestedTab = searchParams.get('tab');
  const activeTab = adminTabs.some((x) => x.value === requestedTab && x.condition !== false) ? requestedTab! : 'users';
  const setActiveTab = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'users') next.delete('tab'); else next.set('tab', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6 overflow-hidden">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="border-b">
          <ResponsiveTabsList
            tabs={adminTabs}
            value={activeTab}
            onValueChange={setActiveTab}
          />
        </div>
        
        <TabsContent value="users">
          <UserManager />
        </TabsContent>
        
        <TabsContent value="permissions">
          <PermissionMatrix />
        </TabsContent>
        
        <TabsContent value="workflows">
          <WorkflowManager />
        </TabsContent>
        
        <TabsContent value="uac">
          <UACManager />
        </TabsContent>
        
        
        <TabsContent value="system-tools">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">{t('admin:systemTools')}</h2>
                <p className="text-muted-foreground">{t('admin:systemToolsDescription')}</p>
              </div>
            </div>
            {hasSystemAdminAccess && <GoogleMapsImporter />}
            {hasSystemAdminAccess && <MoveOwnershipDocuments />}
            {hasSystemAdminAccess && <SmsLookupLog />}
            {/* Registry repair: create the national address a request should have made */}
            {hasSystemAdminAccess && <FixMissingNARAddress />}
          </div>
        </TabsContent>
        
        <TabsContent value="quality" key={i18n.resolvedLanguage || i18n.language}>
          <QualityDashboard />
        </TabsContent>
        
        <TabsContent value="translations">
          <TranslationAuditTool />
        </TabsContent>
        
        <TabsContent value="documentation">
          <div className="space-y-6">
            {/* Document Generators - Top section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{t('admin:documentGenerators')}</h2>
                  <p className="text-sm text-muted-foreground">{t('admin:documentGeneratorsDescription')}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4">
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm">{t('admin:systemRolesDocumentation')}</h3>
                    <p className="text-xs text-muted-foreground">
                      {t('admin:generateComprehensiveDocumentation')}
                    </p>
                    <ManualLink name="manual-personal" />
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm">{t('admin:userManual')}</h3>
                    <p className="text-xs text-muted-foreground">
                      {t('admin:generateUserManualDescription')}
                    </p>
                    <ManualLink name="manual-ciudadanos" />
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm">{t('strategicOverview.title')}</h3>
                    <p className="text-xs text-muted-foreground">
                      {t('admin:strategicOverviewDescription')}
                    </p>
                    <StrategicOverviewPDF />
                  </div>
                </Card>
              </div>
            </div>
            
            {/* Additional documentation features */}
            <div className="border-t pt-6">
              <div className="min-h-[200px] flex items-center justify-center border-2 border-dashed border-muted rounded-lg">
                <p className="text-muted-foreground">{t('admin:additionalDocumentationFeatures')}</p>
              </div>
            </div>
          </div>
        </TabsContent>
        
        {hasSystemAdminAccess && (
          // Connections with other systems, one section after another (these were on a
          // separate System Integration page that no menu led to)
          <TabsContent value="api-webhooks" className="space-y-10">
            <section className="space-y-4">
              <ApiWebhookManager />
            </section>
            <section className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold">{t('dashboard:apiManagement')}</h3>
              <IntegrationAPIManager />
            </section>
            <section className="space-y-4 border-t pt-6">
              <ExternalSystemsManager />
            </section>
            <section className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold">{t('dashboard:monitoring')}</h3>
              <IntegrationHealthMonitor />
            </section>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AdminPanel;