// Field mode: the phone layout of ConEG Work for postal agents and police
// officers. One list for today, the next stop or assignment on top with big
// buttons, and every update saved on the phone first, so it works without a
// connection (src/hooks/useFieldWork.ts).
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import {
  AlertTriangle, Camera, CheckCircle2, ChevronRight, ClipboardList, CloudOff, Loader2, LogOut, Map as MapIcon,
  MessageSquare, Navigation, RefreshCw, User, XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useFieldWork, type NewFieldAction } from '@/hooks/useFieldWork';
import { isDone, type FieldItem, type FieldKind } from '@/lib/fieldQueue';
import { cn } from '@/lib/utils';
import { nextStep, type UnitStep } from '@/lib/unitStatus';
import { useUnitPosition } from '@/hooks/useUnitPosition';
import { useMapWindow } from '@/hooks/useMapWindow';
import { OfficerAlertButton } from '@/components/OfficerAlertButton';
import { AskBackup } from '@/components/AskBackup';
import { UnitMessages, useUnitMessages } from '@/components/UnitMessages';
import { UnitTeam } from '@/components/unit/UnitTeam';
import { serviceOf } from '@/lib/emergencyServices';

type Sheet =
  | { type: 'delivered'; item: FieldItem }
  | { type: 'not-delivered'; item: FieldItem }
  | { type: 'resolved'; item: FieldItem }
  | null;

const FieldPage = () => {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  // Downloaded now, so that a place can also be shown without a connection
  useEffect(() => { import('@/components/MapWindow').catch(() => {}); }, []);
  const { roles, rolesReady } = useUserRole();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const tab = requested === 'me' || requested === 'unit' ? requested : 'today';

  const roleKinds: FieldKind[] | null = rolesReady
    ? [
        ...(roles.includes('police_operator') ? ['incident' as const] : []),
        ...(roles.includes('postal_agent') ? ['delivery' as const] : []),
      ]
    : null;
  const field = useFieldWork(user?.id, roleKinds);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);

  const open = field.items.filter((i) => !isDone(i));
  const done = field.items.filter(isDone);
  // The centre sees where the unit is while it has something to attend
  const next = open.find((i) => i.id === chosenId) ?? open[0] ?? null;
  const attending = [next, ...open].find((i) => i?.kind === 'incident');
  useUnitPosition(attending?.unit?.id ?? field.unit?.id, !!attending);
  const responder = roles.includes('police_operator');
  const comingUp = open.filter((i) => i !== next);
  const waitingFor = (item: FieldItem) => field.waiting.some((a) => a.recordId === item.id);

  const act = (item: FieldItem, action: Omit<NewFieldAction, 'kind' | 'recordId' | 'from' | 'unit'>) => {
    const original = field.items.find((i) => i.id === item.id);
    field.act({
      kind: item.kind, recordId: item.id, from: original?.status ?? item.status,
      unit: item.unit ?? field.unit, ...action,
    });
    setSheet(null);
    setChosenId(null);
  };

  const heading = field.kinds.length === 0 ? t('fieldMode.title')
    : field.kinds.includes('incident') && field.unit ? field.unit.name
    : t('fieldMode.postalRound');

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-muted/40 text-foreground">
      <ConnectionBar
        online={field.online}
        waiting={field.waiting.length}
        savedAt={field.savedAt}
      />

      {responder && <div className="px-4 pt-4"><OfficerAlertButton /></div>}

      {tab === 'me' ? (
        <main className="flex-1 space-y-4 px-4 py-5">
          <h1 className="text-2xl font-bold">{t('fieldMode.me')}</h1>
          <div className="rounded-md border border-border bg-card p-4">
            <p className="font-semibold">{(user?.user_metadata?.full_name as string | undefined) || user?.email}</p>
            {field.unit && <p className="text-sm text-muted-foreground">{field.unit.name} · {field.unit.code}</p>}
          </div>
          <nav className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            <MeLink to="/work" icon={<ClipboardList className="h-5 w-5" />}>{t('fieldMode.fullApp')}</MeLink>
            <MeLink to="/dashboard?view=profile" icon={<User className="h-5 w-5" />}>{t('fieldMode.profile')}</MeLink>
          </nav>
          <div className="flex items-center justify-between rounded-md border border-border bg-card p-4">
            <span className="text-sm font-medium">{t('fieldMode.language')}</span>
            <LanguageSwitcher />
          </div>
          <Button variant="outline" className="h-12 w-full text-base" onClick={() => void signOut()}>
            <LogOut className="mr-2 h-5 w-5" aria-hidden="true" />
            {t('fieldMode.signOut')}
          </Button>
        </main>
      ) : tab === 'unit' ? (
        <main className="flex-1 space-y-4 px-4 py-5">
          <h1 className="text-2xl font-bold">{field.unit?.name ?? t('fieldMode.unit')}</h1>
          {!field.online ? <Empty><p>{t('fieldMode.needsConnection')}</p></Empty>
            : field.unit && user ? (
              <>
                <section className="space-y-3 rounded-md border border-border bg-card p-4">
                  <h2 className="font-semibold">{t('emergency:leadPage.messages')}</h2>
                  <UnitMessages unitId={field.unit.id} userId={user.id} />
                </section>
                <section className="space-y-2 rounded-md border border-border bg-card p-4">
                  <h2 className="font-semibold">{t('emergency:leadPage.team')}</h2>
                  <UnitTeam unitId={field.unit.id} userId={user.id} />
                </section>
              </>
            ) : !field.loading && <Empty><p>{t('emergency:leadPage.noUnit')}</p></Empty>}
        </main>
      ) : (
        <main className="flex-1 space-y-4 px-4 py-5">
          <header className="space-y-1 px-1">
            <p className="text-sm text-muted-foreground">{heading}</p>
            <h1 className="text-2xl font-bold tracking-tight">
              {t('fieldMode.progress', { done: done.length, total: field.items.length })}
            </h1>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <div
                className="h-full rounded-full bg-success transition-[width]"
                style={{ width: `${field.items.length ? (done.length / field.items.length) * 100 : 0}%` }}
              />
            </div>
          </header>

          {field.problems.map((problem) => (
            <div key={problem.id} role="alert" className="flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold">
                  {t(problem.problem === 'changed' ? 'fieldMode.problemChanged' : 'fieldMode.problemRefused', {
                    record: field.items.find((i) => i.id === problem.recordId)?.title ?? '',
                  })}
                </p>
                <p className="text-muted-foreground">{t('fieldMode.problemHint')}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => field.dismiss(problem.id)}>{t('fieldMode.dismiss')}</Button>
            </div>
          ))}

          {field.kinds.length === 0 && rolesReady ? (
            <Empty>
              <p>{t('fieldMode.notForYou')}</p>
              <Button asChild variant="outline"><Link to="/work">{t('fieldMode.fullApp')}</Link></Button>
            </Empty>
          ) : field.loading ? (
            <Empty><Loader2 className="h-6 w-6 animate-spin" aria-label={t('fieldMode.loading')} /></Empty>
          ) : field.loadFailed ? (
            <Empty>
              <p>{t('fieldMode.couldNotLoad')}</p>
              <Button variant="outline" onClick={() => void field.reload()}>
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />{t('fieldMode.tryAgain')}
              </Button>
            </Empty>
          ) : next ? (
            <NextCard
              item={next}
              number={field.items.indexOf(field.items.find((i) => i.id === next.id)!) + 1}
              onAction={(type) => setSheet({ type, item: next })}
              onStep={(to) => act(next, { to })}
              online={field.online}
              onChanged={() => void field.reload()}
            />
          ) : field.items.length > 0 || rolesReady ? (
            <Empty>
              <CheckCircle2 className="h-10 w-10 text-success" aria-hidden="true" />
              <p className="font-semibold text-foreground">{t('fieldMode.allDone')}</p>
            </Empty>
          ) : null}

          {comingUp.length > 0 && (
            <section className="space-y-2">
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">{t('fieldMode.comingUp')}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
                {comingUp.map((item) => (
                  <li key={`${item.kind}:${item.id}`}>
                    <button
                      type="button"
                      onClick={() => setChosenId(item.id)}
                      className="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/60"
                    >
                      <span className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                        item.kind === 'incident' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
                      )}>
                        {item.kind === 'incident' ? `P${item.priority}` : field.items.indexOf(item) + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[15px]">{item.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{item.subtitle}</span>
                        {item.warning && <span className="block text-xs font-semibold text-destructive">⚠ {item.warning}</span>}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {done.length > 0 && (
            <section className="space-y-2">
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">{t('fieldMode.doneToday')}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
                {done.map((item) => (
                  <li key={`${item.kind}:${item.id}`} className="flex items-center gap-3 px-4 py-3 text-sm">
                    {['delivered', 'resolved', 'closed'].includes(item.status)
                      ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                      : <XCircle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                    <span className="flex-1 truncate font-mono">{item.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {waitingFor(item) ? t('fieldMode.savedOnPhone') : t(`fieldMode.status.${item.status}`, { defaultValue: item.status })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      )}

      <BottomBar tab={tab} unitId={responder ? field.unit?.id : undefined} userId={user?.id} />

      <ActionSheet sheet={sheet} onClose={() => setSheet(null)} onSubmit={act} />
    </div>
  );
};

/** "Offline · 3 updates saved on this phone", or nothing while all is well */
const ConnectionBar = ({ online, waiting, savedAt }: { online: boolean; waiting: number; savedAt: string | null }) => {
  const { t } = useTranslation();
  if (online && waiting === 0) return null;
  return (
    <div
      role="status"
      className={cn(
        'sticky top-0 z-10 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold',
        online ? 'bg-primary/10 text-primary' : 'bg-warning/15 text-warning-foreground',
      )}
      data-testid="field-connection"
    >
      {online ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudOff className="h-4 w-4" aria-hidden="true" />}
      {online
        ? t('fieldMode.sending', { count: waiting })
        : waiting > 0
          ? t('fieldMode.offlineWaiting', { count: waiting })
          : savedAt
            ? t('fieldMode.offlineSaved', { time: format(new Date(savedAt), 'HH:mm') })
            : t('fieldMode.offline')}
    </div>
  );
};

const NextCard = ({ item, number, online, onAction, onStep, onChanged }: {
  item: FieldItem;
  number: number;
  onAction: (type: 'delivered' | 'not-delivered' | 'resolved') => void;
  onStep: (to: UnitStep) => void;
  online: boolean;
  onChanged: () => void;
}) => {
  const { t } = useTranslation();
  const { showRoute } = useMapWindow();
  const big = 'h-[52px] rounded-md text-base font-bold';
  const step = item.kind === 'incident' ? nextStep(item.status) : null;
  return (
    <section aria-labelledby="field-next" className="space-y-3 rounded-md border border-border bg-card p-5 shadow-sm" data-testid="field-next">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
        <span id="field-next" className={item.kind === 'incident' ? 'text-destructive' : 'text-primary'}>
          {item.kind === 'incident'
            ? t('fieldMode.assignment', { priority: item.priority })
            : t('fieldMode.nextStop', { number })}
        </span>
        {item.kind === 'incident' && (
          <span className="font-medium normal-case tracking-normal text-muted-foreground">
            {t(`fieldMode.status.${item.status}`, { defaultValue: item.status })}
          </span>
        )}
      </div>
      <p className="font-mono text-[22px] font-semibold leading-tight">{item.title}</p>
      <div className="space-y-1 text-[15px] leading-snug text-foreground/80">
        <p>{item.subtitle}</p>
        {item.warning && <p role="alert" className="font-semibold text-destructive">⚠ {item.warning}</p>}
        {item.note && <p className="text-muted-foreground">{item.note}</p>}
      </div>

      {item.lat !== null && item.lng !== null ? (
        <Button variant={item.kind === 'incident' ? 'outline' : 'default'} className={cn(big, 'w-full')} onClick={() => showRoute({ lat: item.lat!, lng: item.lng!, title: item.title, subtitle: item.subtitle })}>
          <Navigation className="mr-2 h-5 w-5" aria-hidden="true" />{t('fieldMode.navigate')}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{t('fieldMode.noPosition')}</p>
      )}

      {item.kind === 'delivery' && item.needsFullScreen ? (
        <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <p>{t(`fieldMode.needs.${item.needsFullScreen}`)}</p>
          <Button asChild variant="outline" className="h-12 w-full">
            <Link to="/postal?tab=my-deliveries">{t('fieldMode.openDeliveryScreen')}</Link>
          </Button>
        </div>
      ) : item.kind === 'delivery' ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Button className={cn(big, 'bg-success text-success-foreground hover:bg-success/90')} onClick={() => onAction('delivered')}>
            {t('fieldMode.delivered')}
          </Button>
          <Button variant="outline" className={cn(big, 'font-semibold')} onClick={() => onAction('not-delivered')}>
            {t('fieldMode.notDelivered')}
          </Button>
        </div>
      ) : (
        step && (
          <Button
            className={cn('h-16 w-full rounded-md text-xl font-bold', step === 'resolved' && 'bg-success text-success-foreground hover:bg-success/90')}
            onClick={() => (step === 'resolved' ? onAction('resolved') : onStep(step))}
          >
            {t(`emergency:unitSteps.do.${step}`)}
          </Button>
        )
      )}

      {item.kind === 'incident' && step && (online ? (
        <div className="space-y-2.5 border-t border-border pt-3">
          {item.backup && item.unit && (
            <AskBackup key={item.id} incident={item.backup} unit={{ id: item.unit.id, unit_code: item.unit.code }} service={serviceOf(item.unit)} onChanged={onChanged} />
          )}
          <Button asChild variant="outline" className="h-12 w-full text-base">
            <Link to={`/police?tab=field&incident=${item.id}`}>
              <Camera className="mr-2 h-5 w-5" aria-hidden="true" />{t('fieldMode.notesAndPhotos')}
            </Link>
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('fieldMode.backupOffline')}</p>
      ))}
    </section>
  );
};

/** Asks for what each update needs: who took the parcel, why it could not be delivered, what was done */
const ActionSheet = ({ sheet, onClose, onSubmit }: {
  sheet: Sheet;
  onClose: () => void;
  onSubmit: (item: FieldItem, action: { to: string; reason?: string; receivedBy?: string; note?: string }) => void;
}) => {
  const { t } = useTranslation();
  const [receivedBy, setReceivedBy] = useState('');
  const [note, setNote] = useState('');
  const reset = () => { setReceivedBy(''); setNote(''); };
  const close = () => { reset(); onClose(); };
  const submit = (action: { to: string; reason?: string; receivedBy?: string; note?: string }) => {
    if (!sheet) return;
    onSubmit(sheet.item, { ...action, note: action.note ?? (note.trim() || undefined) });
    reset();
  };

  const reasons = [
    { key: 'recipient_absent', to: 'failed_delivery' },
    { key: 'refused', to: 'failed_delivery' },
    { key: 'address_not_found', to: 'address_not_found' },
  ];

  return (
    <Drawer open={!!sheet} onOpenChange={(isOpen) => !isOpen && close()}>
      <DrawerContent className="mx-auto max-w-md">
        {sheet && (
          <>
            <DrawerHeader className="text-left">
              <DrawerTitle>
                {sheet.type === 'delivered' ? t('fieldMode.sheet.deliveredTitle')
                  : sheet.type === 'not-delivered' ? t('fieldMode.sheet.notDeliveredTitle')
                  : t('fieldMode.sheet.resolvedTitle')}
              </DrawerTitle>
              <DrawerDescription className="font-mono">{sheet.item.title}</DrawerDescription>
            </DrawerHeader>

            <div className="space-y-4 px-4">
              {sheet.type === 'delivered' && (
                <div className="space-y-2">
                  <Label htmlFor="field-received-by">{t('fieldMode.sheet.receivedBy')}</Label>
                  <Input id="field-received-by" className="h-12 text-base" value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} autoComplete="off" />
                </div>
              )}
              {sheet.type === 'not-delivered' && (
                <div className="grid gap-2">
                  {reasons.map((reason) => (
                    <Button
                      key={reason.key}
                      variant="outline"
                      className="h-12 justify-start text-base"
                      onClick={() => submit({ to: reason.to, reason: reason.key })}
                    >
                      {t(`fieldMode.sheet.reasons.${reason.key}`)}
                    </Button>
                  ))}
                </div>
              )}
              {sheet.type !== 'not-delivered' && (
                <div className="space-y-2">
                  <Label htmlFor="field-note">
                    {t('fieldMode.sheet.note')}
                  </Label>
                  <Textarea id="field-note" rows={3} className="text-base" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
              )}
              <p className="text-xs text-muted-foreground">{t('fieldMode.sheet.savedFirst')}</p>
            </div>

            <DrawerFooter>
              {sheet.type === 'delivered' && (
                <Button className="h-12 text-base" disabled={!receivedBy.trim()} onClick={() => submit({ to: 'delivered', receivedBy: receivedBy.trim() })}>
                  {t('fieldMode.sheet.confirmDelivered')}
                </Button>
              )}
              {sheet.type === 'resolved' && (
                <Button className="h-12 text-base" onClick={() => submit({ to: 'resolved' })}>
                  {t('fieldMode.sheet.confirmResolved')}
                </Button>
              )}
              <Button variant="ghost" className="h-12" onClick={close}>{t('fieldMode.sheet.cancel')}</Button>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
};

const BottomBar = ({ tab, unitId, userId }: { tab: 'today' | 'unit' | 'me'; unitId?: string; userId?: string }) => {
  const { t } = useTranslation();
  const messages = useUnitMessages(unitId);
  const unread = (messages.data ?? []).filter((m) => m.from_user_id !== userId && !m.acknowledged).length;
  const tabs = [
    { key: 'today', to: '/field', label: t('fieldMode.today'), icon: ClipboardList },
    ...(unitId ? [{ key: 'unit', to: '/field?tab=unit', label: t('fieldMode.unit'), icon: MessageSquare }] : []),
    { key: 'map', to: '/map', label: t('fieldMode.map'), icon: MapIcon },
    { key: 'me', to: '/field?tab=me', label: t('fieldMode.me'), icon: User },
  ];
  return (
    <nav aria-label={t('fieldMode.title')} className={cn('sticky bottom-0 grid border-t border-border bg-background px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2', unitId ? 'grid-cols-4' : 'grid-cols-3')}>
      {tabs.map(({ key, to, label, icon: Icon }) => (
        <Link
          key={key}
          to={to}
          aria-current={key === tab ? 'page' : undefined}
          className={cn(
            'flex min-h-[52px] flex-col items-center justify-center gap-1 text-xs',
            key === tab ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
          )}
        >
          <span className="relative">
            <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
            {key === 'unit' && unread > 0 && (
              <span className="absolute -right-3 -top-2 min-w-5 rounded-full bg-destructive px-1 text-center text-xs font-bold text-destructive-foreground" aria-label={t('fieldMode.unread', { count: unread })}>{unread}</span>
            )}
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
};

const Empty = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
    {children}
  </div>
);

const MeLink = ({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) => (
  <Link to={to} className="flex min-h-[52px] items-center gap-3 px-4 py-3 text-[15px] hover:bg-muted/60">
    <span className="text-muted-foreground" aria-hidden="true">{icon}</span>
    <span className="flex-1">{children}</span>
    <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
  </Link>
);

export default FieldPage;
