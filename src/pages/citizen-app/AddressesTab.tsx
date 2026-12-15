// Addresses: everything about places, as one row of filters instead of separate menus.
// The selected view is in the page address (?show=...), so links can open a view directly.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Home, MoveRight, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FilterContent, FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import { statusTone } from '@/lib/statusTone';
import AddressSearch from '@/components/AddressSearch';
import { AddressRequestStatus } from '@/components/AddressRequestStatus';
import { UserVerificationRequests } from '@/components/UserVerificationRequests';
import { SavedLocationsManager } from '@/components/SavedLocationsManager';
import { AddSecondaryAddressForm } from '@/components/AddSecondaryAddressForm';
import { SetPrimaryAddressForm } from '@/components/SetPrimaryAddressForm';
import { AddressHistoryPanel } from '@/components/AddressHistoryPanel';
import { HouseholdManagement } from '@/components/HouseholdManagement';
import MyBusinesses from '@/pages/MyBusinesses';
import type { CitizenAddress } from '@/types/car';
import { ActionRow, SectionTitle, SignInCard, type CitizenAppContext } from './parts';
import { statusLabel, toMapAddress } from './helpers';
import { formatPlace } from '@/lib/addressPlace';
import { ShortAddressCode } from '@/components/ShortAddressCode';

const SIGNED_IN_VIEWS = ['mine', 'requests', 'household', 'businesses', 'saved', 'search'] as const;
type View = (typeof SIGNED_IN_VIEWS)[number];

export const AddressesTab = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [addOpen, setAddOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);

  const views: readonly View[] = app.isAuthenticated ? SIGNED_IN_VIEWS : ['search'];
  const requested = params.get('show') as View | null;
  const view: View = requested && views.includes(requested) ? requested : views[0];

  const AddressCard = ({ address, kind }: { address: CitizenAddress; kind: string }) => {
    const onMap = toMapAddress(address);
    return (
      <div className="flex items-center gap-3 rounded-md border border-border bg-card p-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="break-all font-mono text-sm font-semibold">{address.uac}</p>
          <ShortAddressCode uac={address.uac} city={address.city} />
          {formatPlace(address) && <p className="truncate text-xs text-muted-foreground">{formatPlace(address)}, {address.city}</p>}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="muted">{kind}</Badge>
            {address.status && <Badge variant={statusTone(address.status)}>{statusLabel(address.status)}</Badge>}
          </div>
        </div>
        {onMap && (
          <Button variant="outline" className="min-h-[44px]" onClick={() => app.showOnMap(onMap)}>
            {t('navigation.map')}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">{t('citizenApp.tabs.addresses')}</h1>

      <FilterTabs value={view} onValueChange={(v) => setParams({ show: v }, { replace: true })}>
        {views.length > 1 && (
          // One row that scrolls sideways on narrow screens, instead of wrapping
          <FilterList className="-mx-4 flex-nowrap overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {views.map((v) => (
              <FilterTrigger key={v} value={v} className="shrink-0">{t(`citizenApp.views.${v}`)}</FilterTrigger>
            ))}
          </FilterList>
        )}

        <FilterContent value="mine" className="space-y-5">
          <section className="space-y-2">
            <SectionTitle>{t('citizenApp.myHome')}</SectionTitle>
            {app.primaryAddress ? (
              <>
                <AddressCard address={app.primaryAddress} kind={t('citizenApp.myHome')} />
                <ActionRow icon={MoveRight} title={t('citizenApp.moveHome')} hint={t('citizenApp.moveHomeHint')} onClick={() => setMoveOpen(true)} />
              </>
            ) : (
              <ActionRow icon={Home} title={t('citizenApp.findOrRegister')} hint={t('citizenApp.noHomeBody')} onClick={app.openAddressFlow} />
            )}
          </section>
          <section className="space-y-2">
            <SectionTitle>{t('citizenApp.otherAddresses')}</SectionTitle>
            {app.secondaryAddresses.map((a) => (
              <AddressCard key={a.id} address={a} kind={statusLabel(a.address_kind)} />
            ))}
            <ActionRow icon={Plus} title={t('citizenApp.addAddress')} hint={t('citizenApp.addAddressHint')} onClick={() => setAddOpen(true)} />
          </section>
          {app.addressHistory.length > 0 && (
            <section className="space-y-2">
              <SectionTitle>{t('citizenApp.views.history')}</SectionTitle>
              <AddressHistoryPanel addressHistory={app.addressHistory} />
            </section>
          )}
        </FilterContent>

        <FilterContent value="requests" className="space-y-6">
          <section className="space-y-2">
            <SectionTitle>{t('citizenApp.addressRequests')}</SectionTitle>
            <AddressRequestStatus onRegisterAddress={app.openAddressFlow} />
          </section>
          <section className="space-y-2">
            <SectionTitle>{t('citizenApp.verificationRequests')}</SectionTitle>
            <UserVerificationRequests />
          </section>
        </FilterContent>

        <FilterContent value="saved">
          <SavedLocationsManager />
        </FilterContent>

        <FilterContent value="household">
          {app.primaryAddress ? (
            <HouseholdManagement />
          ) : (
            <ActionRow icon={Home} title={t('citizenApp.findOrRegister')} hint={t('citizenApp.householdNeedsHome')} onClick={app.openAddressFlow} />
          )}
        </FilterContent>

        <FilterContent value="businesses">
          <MyBusinesses embedded />
        </FilterContent>

        <FilterContent value="search" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4 text-primary" aria-hidden="true" />
                {t('citizenApp.searchTitle')}
              </CardTitle>
              <CardDescription>{t('citizenApp.searchBody')}</CardDescription>
            </CardHeader>
            <CardContent>
              <AddressSearch onSelectAddress={app.showOnMap} onRegisterAddress={app.openAddressFlow} />
            </CardContent>
          </Card>
          {!app.isAuthenticated && <SignInCard />}
        </FilterContent>
      </FilterTabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('citizenApp.addAddress')}</DialogTitle>
            <DialogDescription>{t('citizenApp.addAddressHint')}</DialogDescription>
          </DialogHeader>
          <AddSecondaryAddressForm onSuccess={() => { setAddOpen(false); app.refetchAddresses(); }} />
        </DialogContent>
      </Dialog>

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('citizenApp.moveHome')}</DialogTitle>
            <DialogDescription>{t('citizenApp.moveHomeHint')}</DialogDescription>
          </DialogHeader>
          <SetPrimaryAddressForm onSuccess={() => { setMoveOpen(false); app.refetchAddresses(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
};
