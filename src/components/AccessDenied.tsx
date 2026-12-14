import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/** Shown when a signed-in user opens a page their roles don't allow. */
export const AccessDenied = () => {
  const { t } = useTranslation('common');
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md" data-testid="access-denied">
        <CardContent className="p-8 text-center space-y-4">
          <ShieldAlert className="h-10 w-10 mx-auto text-destructive" />
          <h1 className="text-2xl font-bold">{t('accessDenied')}</h1>
          <p className="text-muted-foreground">{t('accessDeniedPageMessage')}</p>
          <Button asChild className="w-full">
            <Link to="/dashboard">{t('goToDashboard')}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
