import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OrganizationForm } from '@/components/OrganizationForm';

/** /business/register, from "My businesses" */
export const RegisterOrganization = () => {
  const { t } = useTranslation('business');
  const navigate = useNavigate();
  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('registration.title')}</CardTitle>
          <CardDescription>{t('registration.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <OrganizationForm onSuccess={() => navigate('/citizen/addresses?show=requests')} onCancel={() => navigate(-1)} />
        </CardContent>
      </Card>
    </div>
  );
};
