// The PO boxes tab: for a post office, the mail its counter has to deal with
// and the boxes it rents out. Supervisors also keep the list of post offices.
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Building2, Inbox, Plus, Search, Settings2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePostalRole } from '@/hooks/usePostalRole';
import { useBoxMail, usePoBoxes, usePostOffices } from '@/hooks/usePoBoxes';
import { useMyPostOffice } from '@/hooks/usePostOfficeStaff';
import { isRentExpired, poBoxTone } from '@/lib/poBox';
import { statusTone } from '@/lib/statusTone';
import type { PoBox } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';
import { PoBoxCounterActions } from './PoBoxCounterActions';
import { PoBoxDialog } from './PoBoxDialog';
import { PostOfficesDialog } from './PostOfficesDialog';

type BoxFilter = 'all' | 'available' | 'active' | 'suspended' | 'closed' | 'expired';

export const PoBoxManager = () => {
  const { t } = useTranslation('postal');
  const { isPostalSupervisor, isAdmin } = usePostalRole();
  const canManageOffices = isPostalSupervisor || isAdmin;
  const { offices, loading: officesLoading, refresh: refreshOffices } = usePostOffices();
  const { officeId: myOfficeId, loading: myOfficeLoading } = useMyPostOffice();
  const [officeId, setOfficeId] = useState<string | null>(null);
  const [view, setView] = useState<'counter' | 'boxes'>('counter');
  const [officesOpen, setOfficesOpen] = useState(false);

  // The person's own office, else the first one, until they pick one
  useEffect(() => {
    if (officeId || myOfficeLoading || offices.length === 0) return;
    setOfficeId(offices.some((o) => o.id === myOfficeId) ? myOfficeId : offices[0].id);
  }, [offices, officeId, myOfficeId, myOfficeLoading]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="space-y-2 sm:w-80">
          <Label>{t('poBox.office')}</Label>
          <Select value={officeId ?? ''} onValueChange={setOfficeId} disabled={officesLoading || offices.length === 0}>
            <SelectTrigger>
              <SelectValue placeholder={t('poBox.chooseOffice')} />
            </SelectTrigger>
            <SelectContent>
              {offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.name} · {o.city}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {canManageOffices && (
          <Button variant="outline" onClick={() => setOfficesOpen(true)}>
            <Settings2 className="h-4 w-4 mr-2" />
            {t('poBox.offices.title')}
          </Button>
        )}
      </div>

      {!officesLoading && offices.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('poBox.noOffices')}
          description={canManageOffices ? t('poBox.noOfficesHintSupervisor') : t('poBox.noOfficesHint')}
          action={canManageOffices ? { label: t('poBox.offices.add'), onClick: () => setOfficesOpen(true) } : undefined}
        />
      ) : officeId && (
        <>
          <FilterTabs value={view} onValueChange={(v) => setView(v as 'counter' | 'boxes')}>
            <FilterList aria-label={t('poBox.title')}>
              <FilterTrigger value="counter">{t('poBox.counter.title')}</FilterTrigger>
              <FilterTrigger value="boxes">{t('poBox.boxes')}</FilterTrigger>
            </FilterList>
          </FilterTabs>
          {view === 'counter' ? <BoxMailCounter officeId={officeId} /> : <BoxList officeId={officeId} />}
        </>
      )}

      {officesOpen && <PostOfficesDialog onClose={() => { setOfficesOpen(false); refreshOffices(); }} />}
    </div>
  );
};

/** Mail for the office's boxes: to sort into boxes, and waiting at the counter */
const BoxMailCounter = ({ officeId }: { officeId: string }) => {
  const { isCounterStaff } = usePostalRole();
  const { t } = useTranslation('postal');
  const { orders, loading, receive, handOver } = useBoxMail(officeId);
  const toSort = orders.filter((o) => o.status !== 'awaiting_collection');
  const waiting = orders.filter((o) => o.status === 'awaiting_collection');

  if (!loading && orders.length === 0) {
    return <EmptyState icon={Inbox} title={t('poBox.counter.empty')} description={t('poBox.counter.emptyHint')} />;
  }

  const section = (title: string, hint: string, list: typeof orders) => list.length > 0 && (
    <section className="space-y-2">
      <h3 className="font-medium">{title} <span className="text-muted-foreground">({list.length})</span></h3>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <div className="space-y-2">
        {list.map((o) => (
          <Card key={o.id}>
            <CardContent className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{t('poBox.boxNumber', { number: o.po_box?.box_number })}</span>
                  <span className="font-mono text-xs text-muted-foreground">{o.order_number}</span>
                  <Badge variant={statusTone(o.status)}>{t(`status.${o.status}`)}</Badge>
                  {o.cod_required && <Badge variant="warning">{t('poBox.counter.cashToCollect', { amount: (o.cod_amount ?? 0).toLocaleString() })}</Badge>}
                </div>
                <p className="text-sm">
                  {o.recipient_name}
                  {o.po_box?.holder_name && o.po_box.holder_name !== o.recipient_name && (
                    <span className="text-muted-foreground"> · {t('poBox.picker.heldBy', { name: o.po_box.holder_name })}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(`package.types.${o.package_type}`)} · {t('poBox.counter.from', { sender: o.sender_name })}
                </p>
              </div>
              {/* Counter work: clerks and dispatchers (supervisors oversee it) */}
              {isCounterStaff && <PoBoxCounterActions order={o} holderName={o.po_box?.holder_name} receive={receive} handOver={handOver} />}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <div className="space-y-6">
      {section(t('poBox.counter.toSort'), t('poBox.counter.toSortHint'), toSort)}
      {section(t('poBox.counter.waiting'), t('poBox.counter.waitingHint'), waiting)}
    </div>
  );
};

/** The office's boxes, with who holds them and until when they are paid */
const BoxList = ({ officeId }: { officeId: string }) => {
  const { t } = useTranslation('postal');
  const { boxes, loading, refresh, addBoxes, assignHolder, setStatus, renew, release } = usePoBoxes(officeId);
  const [filter, setFilter] = useState<BoxFilter>('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return boxes.filter((b) => {
      if (filter === 'expired' ? !(b.status === 'active' && isRentExpired(b)) : filter !== 'all' && b.status !== filter) return false;
      if (!q) return true;
      return [b.box_number, b.holder_name, b.holder_organization].some((v) => v?.toLowerCase().includes(q));
    });
  }, [boxes, filter, search]);

  const counts = useMemo(() => ({
    all: boxes.length,
    available: boxes.filter((b) => b.status === 'available').length,
    active: boxes.filter((b) => b.status === 'active').length,
    suspended: boxes.filter((b) => b.status === 'suspended').length,
    closed: boxes.filter((b) => b.status === 'closed').length,
    expired: boxes.filter((b) => b.status === 'active' && isRentExpired(b)).length,
  }), [boxes]);

  const openBox = openId ? boxes.find((b) => b.id === openId) ?? null : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={t('poBox.searchPlaceholder')} aria-label={t('poBox.searchPlaceholder')}
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as BoxFilter)}>
          <SelectTrigger className="sm:w-56" aria-label={t('poBox.filter')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(['all', 'available', 'active', 'expired', 'suspended', 'closed'] as BoxFilter[]).map((f) => (
              <SelectItem key={f} value={f}>{t(`poBox.filters.${f}`)} ({counts[f]})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4 mr-1" />
          {t('poBox.add.title')}
        </Button>
      </div>

      {!loading && shown.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={boxes.length === 0 ? t('poBox.noBoxes') : t('poBox.noMatch')}
          description={boxes.length === 0 ? t('poBox.noBoxesHint') : undefined}
          action={boxes.length === 0 ? { label: t('poBox.add.title'), onClick: () => setAdding(true) } : undefined}
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => <BoxCard key={b.id} box={b} onOpen={() => setOpenId(b.id)} />)}
        </div>
      )}

      {openBox && (
        <PoBoxDialog box={openBox} onClose={() => setOpenId(null)}
          assignHolder={assignHolder} setStatus={setStatus} renew={renew} release={release} refresh={refresh} />
      )}
      {adding && <AddBoxesDialog onClose={() => setAdding(false)} addBoxes={addBoxes} />}
    </div>
  );
};

const BoxCard = ({ box, onOpen }: { box: PoBox; onOpen: () => void }) => {
  const { t } = useTranslation('postal');
  const expired = box.status === 'active' && isRentExpired(box);
  return (
    <button type="button" onClick={onOpen}
      className="text-left rounded-lg border bg-card p-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{t('poBox.boxNumber', { number: box.box_number })}</span>
        <Badge variant={poBoxTone(box)}>{expired ? t('poBox.rentExpired') : t(`poBox.status.${box.status}`)}</Badge>
      </div>
      {box.holder_name ? (
        <p className="text-sm mt-1 truncate">{box.holder_name}{box.holder_organization && box.holder_organization !== box.holder_name ? ` · ${box.holder_organization}` : ''}</p>
      ) : (
        <p className="text-sm mt-1 text-muted-foreground">{t('poBox.picker.noHolder')}</p>
      )}
      {box.paid_until && (
        <p className={`text-xs mt-1 ${expired ? 'text-destructive' : 'text-muted-foreground'}`}>
          {t('poBox.paidUntilDate', { date: box.paid_until })}
        </p>
      )}
    </button>
  );
};

const AddBoxesDialog = ({ onClose, addBoxes }: { onClose: () => void; addBoxes: (from: number, to: number) => Promise<number> }) => {
  const { t } = useTranslation('postal');
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState('50');
  const [saving, setSaving] = useState(false);
  const a = Number(from), b = Number(to);
  // At most 500 at a time, so a slip of the finger does not create thousands
  const valid = Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b - a < 500 && b < 10 ** 10;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      const added = await addBoxes(a, b);
      toast.success(t('poBox.add.done', { count: added }));
      onClose();
    } catch (err) {
      toast.error(t('poBox.manage.failed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('poBox.add.title')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">{t('poBox.add.hint')}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="po-box-from">{t('poBox.add.from')}</Label>
              <Input id="po-box-from" type="number" min={1} value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-box-to">{t('poBox.add.to')}</Label>
              <Input id="po-box-to" type="number" min={1} value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          {!valid && <p className="text-sm text-destructive">{t('poBox.add.invalid')}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('common:buttons.cancel')}</Button>
            <Button type="submit" disabled={saving || !valid}>{t('poBox.add.submit')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
