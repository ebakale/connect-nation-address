// Account: who is signed in, language, notifications and privacy.
import { useSearchParams } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FilterContent, FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ReporterNotifications } from '@/components/ReporterNotifications';
import { AddressPrivacySettings } from '@/components/AddressPrivacySettings';
import { SignInCard, type CitizenAppContext } from './parts';

const VIEWS = ['profile', 'notifications', 'privacy'] as const;
type View = (typeof VIEWS)[number];

export const AccountTab = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const requested = params.get('show') as View | null;
  const view: View = requested && VIEWS.includes(requested) ? requested : 'profile';

  if (!app.isAuthenticated) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">{t('citizenApp.tabs.account')}</h1>
        <SignInCard />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">{t('citizenApp.tabs.account')}</h1>
      <FilterTabs value={view} onValueChange={(v) => setParams({ show: v }, { replace: true })}>
        <FilterList>
          {VIEWS.map((v) => (
            <FilterTrigger key={v} value={v}>{t(`citizenApp.accountViews.${v}`)}</FilterTrigger>
          ))}
        </FilterList>

        <FilterContent value="profile">
          <Card>
            <CardContent className="space-y-5 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{app.userName}</p>
                  {app.email && <p className="truncate text-sm text-muted-foreground">{app.email}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{t('citizenApp.language')}</span>
                <LanguageSwitcher />
              </div>
              <Button variant="outline" className="min-h-[44px] w-full" onClick={app.signOut}>
                <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                {t('citizenApp.signOut')}
              </Button>
            </CardContent>
          </Card>
        </FilterContent>

        <FilterContent value="notifications">
          <ReporterNotifications />
        </FilterContent>

        <FilterContent value="privacy">
          <AddressPrivacySettings />
        </FilterContent>
      </FilterTabs>
    </div>
  );
};
