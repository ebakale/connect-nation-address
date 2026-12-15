// Deliveries: parcels on their way, the person's PO boxes and pickup requests,
// delivery preferences, and the post offices.
// "?new=pickup" opens the pickup form straight away (Home links here that way).
import { useSearchParams } from 'react-router-dom';
import { Settings, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CitizenDeliveriesView from '@/components/citizen/CitizenDeliveriesView';
import { PickupRequestForm } from '@/components/postal';
import { CitizenPickupRequestCard } from '@/components/postal/CitizenPickupRequestCard';
import { usePickupRequests } from '@/hooks/usePickupRequests';
import { ActionRow, SectionTitle, SignInCard, type CitizenAppContext } from './parts';
import { MyPoBoxes } from '@/components/citizen/MyPoBoxes';
import { PostOfficesList } from '@/components/citizen/PostOfficesList';

export const DeliveriesTab = ({ app }: { app: CitizenAppContext }) => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { requests, fetchRequests, updateRequest, cancelRequest } = usePickupRequests();

  if (!app.isAuthenticated) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">{t('citizenApp.tabs.deliveries')}</h1>
        <SignInCard />
      </div>
    );
  }

  // Staff can read every pickup; here a person sees only their own.
  const myPickups = requests.filter((r) => r.requester_id === app.userId);
  const pickupOpen = params.get('new') === 'pickup';
  const setPickupOpen = (open: boolean) => setParams(open ? { new: 'pickup' } : {}, { replace: true });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">{t('citizenApp.tabs.deliveries')}</h1>

      <section className="space-y-2">
        <ActionRow icon={Truck} title={t('citizenApp.requestPickup')} hint={t('citizenApp.requestPickupHint')} onClick={() => setPickupOpen(true)} />
        <ActionRow
          icon={Settings}
          title={t('citizenApp.deliveryPreferences')}
          hint={app.primaryAddress ? undefined : t('citizenApp.setHomeFirst')}
          onClick={app.openPreferences}
          disabled={!app.primaryAddress}
        />
      </section>

      <CitizenDeliveriesView onRequestPickup={() => setPickupOpen(true)} />

      <MyPoBoxes userId={app.userId} />

      {myPickups.length > 0 && (
        <section className="space-y-2">
          <SectionTitle>{t('citizenApp.myPickups')}</SectionTitle>
          <p className="px-1 text-sm text-muted-foreground">{t('citizenApp.myPickupsHint')}</p>
          {myPickups.map((request) => (
            <CitizenPickupRequestCard key={request.id} request={request} onCancel={cancelRequest} onUpdate={updateRequest} />
          ))}
        </section>
      )}

      <PostOfficesList />

      <PickupRequestForm
        open={pickupOpen}
        onClose={() => {
          setPickupOpen(false);
          fetchRequests();
        }}
      />
    </div>
  );
};
