// Home: the person's own address code, what they most often need, and the emergency button.
import { Link } from 'react-router-dom';
import { FileText, Home, MapPin, Package, Phone, Share2, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { shareText } from '@/lib/shareText';
import { statusTone } from '@/lib/statusTone';
import { ActionRow, SectionTitle, type CitizenAppContext } from './parts';
import { statusLabel, toMapAddress } from './helpers';
import { formatPlace } from '@/lib/addressPlace';
import { HomeDocumentRequests } from '@/components/HomeDocumentRequests';

export const HomeTab = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const home = app.primaryAddress;
  const homeOnMap = home ? toMapAddress(home) : null;

  const shareCode = async () => {
    if (!home) return;
    const result = await shareText(t('citizenApp.myHome'), home.uac);
    if (result === 'copied') toast({ title: t('citizenApp.codeCopied'), description: home.uac });
    if (result === 'failed') toast({ variant: 'destructive', title: t('address:copyFailed'), description: home.uac });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        {app.userName ? `${t('navigation.home')} · ${app.userName}` : t('citizenApp.greeting')}
      </h1>

      <HomeDocumentRequests />

      {home ? (
        <section aria-label={t('citizenApp.myHome')} className="space-y-3 rounded-md bg-primary p-5 text-primary-foreground">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide opacity-90">{t('citizenApp.myHome')}</span>
            {home.status && <Badge variant={statusTone(home.status)}>{statusLabel(home.status)}</Badge>}
          </div>
          <p className="break-all font-mono text-2xl font-semibold tracking-wide">{home.uac}</p>
          {formatPlace(home) && (
            <p className="text-sm opacity-90">
              {[home.building, formatPlace(home)].filter(Boolean).join(', ')} · {[home.city, home.region].filter(Boolean).join(', ')}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="min-h-[44px] flex-1" onClick={shareCode}>
              <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
              {t('citizenApp.shareCode')}
            </Button>
            {homeOnMap && (
              <Button
                variant="outline"
                className="min-h-[44px] flex-1 border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                onClick={() => app.showOnMap(homeOnMap)}
              >
                <MapPin className="mr-2 h-4 w-4" aria-hidden="true" />
                {t('navigation.map')}
              </Button>
            )}
          </div>
        </section>
      ) : (
        <Card>
          <CardContent className="space-y-3 py-6 text-center">
            <Home className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-semibold">{t('citizenApp.noHomeTitle')}</p>
            <p className="text-sm text-muted-foreground">{t('citizenApp.noHomeBody')}</p>
            <Button className="min-h-[44px]" onClick={app.openAddressFlow}>{t('citizenApp.findOrRegister')}</Button>
          </CardContent>
        </Card>
      )}

      <section className="space-y-2">
        <SectionTitle>{t('citizenApp.shortcuts')}</SectionTitle>
        <ActionRow icon={FileText} title={t('citizenApp.myRequests')} hint={t('citizenApp.myRequestsHint')} to="/citizen/addresses?show=requests" />
        <ActionRow icon={Package} title={t('citizenApp.tabs.deliveries')} hint={t('citizenApp.myDeliveriesHint')} to="/citizen/deliveries" />
        <ActionRow icon={Truck} title={t('citizenApp.requestPickup')} hint={t('citizenApp.requestPickupHint')} to="/citizen/deliveries?new=pickup" />
      </section>

      <Link
        to="/citizen/emergency"
        className="flex h-14 items-center justify-center gap-2 rounded-md bg-destructive font-semibold text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
      >
        <Phone className="h-5 w-5" aria-hidden="true" />
        {t('citizenApp.emergencyButton')}
      </Link>
    </div>
  );
};
