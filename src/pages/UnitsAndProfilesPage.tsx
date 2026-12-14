import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { UnitManagementDashboard } from '@/components/UnitManagementDashboard';
import { OfficerProfileDashboard } from '@/components/OfficerProfileDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shield, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Footer from '@/components/Footer';
import { ROUTE_ROLES } from '@/lib/routeAccess';

export const UnitsAndProfilesPage: React.FC = () => {
  const { loading, hasAnyRole } = useUserRole();
  const navigate = useNavigate();
  const { t } = useTranslation(['common', 'dashboard']);
  const [activeTab, setActiveTab] = useState('units');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Admins, police supervisors and police admins (see ROUTE_ROLES)
  const hasManagementAccess = hasAnyRole(ROUTE_ROLES.unitsProfiles);

  if (!hasManagementAccess) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-2xl font-bold mb-4">{t('accessDenied')}</h2>
            <p className="text-muted-foreground">
              {t('dashboard:unitsProfiles.accessDeniedMessage')}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="sm" onClick={() => navigate('/police')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('back')}
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{t('dashboard:unitsProfiles.supervisorManagement')}</h1>
          <p className="text-muted-foreground">{t('dashboard:unitsProfiles.manageUnitsAndProfiles')}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex w-full">
          <TabsTrigger value="units" className="flex items-center gap-2 flex-1">
            <Shield className="h-4 w-4" />
            {t('dashboard:unitsProfiles.unitManagement')}
          </TabsTrigger>
          <TabsTrigger value="officers" className="flex items-center gap-2 flex-1">
            <Users className="h-4 w-4 flex-shrink-0" />
            <span className="whitespace-nowrap">{t('dashboard:unitsProfiles.officerProfilesPerformance')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="units" className="mt-6">
          <UnitManagementDashboard onClose={() => navigate('/police')} />
        </TabsContent>

        <TabsContent value="officers" className="mt-6">
          <OfficerProfileDashboard onClose={() => navigate('/police')} />
        </TabsContent>
      </Tabs>
      <Footer />
    </div>
  );
};