// The Post offices tab: each office with where it is, when it opens and who
// works there. Supervisors keep the list of offices and place staff at them.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Building2, Clock, MapPin, Phone, Settings2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { usePostalRole } from '@/hooks/usePostalRole';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { useMyPostOffice, usePostalStaff } from '@/hooks/usePostOfficeStaff';
import { PostOfficesDialog } from './PostOfficesDialog';

import { formatOpeningHours } from '@/lib/openingHours';
import { getErrorMessage } from '@/lib/utils';
const NO_OFFICE = 'none';

export const PostOfficesManager = () => {
  const { t } = useTranslation('postal');
  const { isPostalSupervisor, isAdmin } = usePostalRole();
  const canManage = isPostalSupervisor || isAdmin;
  const { offices, loading, refresh } = usePostOffices(canManage);
  const { staff, loading: staffLoading, placeAt } = usePostalStaff();
  const { officeId: myOfficeId } = useMyPostOffice();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const staffByOffice = useMemo(() => {
    const map = new Map<string, typeof staff>();
    for (const s of staff) {
      if (s.post_office_id) map.set(s.post_office_id, [...(map.get(s.post_office_id) ?? []), s]);
    }
    return map;
  }, [staff]);

  const place = async (userId: string, value: string) => {
    setSaving(userId);
    try {
      await placeAt(userId, value === NO_OFFICE ? null : value);
      toast.success(t('offices.staffSaved'));
    } catch (err) {
      toast.error(t('offices.staffFailed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t('offices.hint')}</p>
        {canManage && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Settings2 className="h-4 w-4 mr-2" />
            {t('offices.edit')}
          </Button>
        )}
      </div>

      {offices.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('poBox.noOffices')}
          description={canManage ? t('offices.noneHintSupervisor') : t('poBox.noOfficesHint')}
          action={canManage ? { label: t('poBox.offices.add'), onClick: () => setEditing(true) } : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {offices.map((o) => {
            const people = staffByOffice.get(o.id) ?? [];
            return (
              <Card key={o.id} className={o.id === myOfficeId ? 'border-primary' : undefined}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                    {o.name}
                    <span className="font-mono text-xs text-muted-foreground">{o.code}</span>
                    {o.id === myOfficeId && <Badge variant="info">{t('offices.yours')}</Badge>}
                    {!o.active && <Badge variant="muted">{t('poBox.offices.inactive')}</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{[o.street_address, o.city, o.region].filter(Boolean).join(', ')}</span>
                  </p>
                  {o.opening_hours && (
                    <p className="flex items-start gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4 mt-0.5 shrink-0" />
                      <span>{formatOpeningHours(o.opening_hours, t)}</span>
                    </p>
                  )}
                  {o.phone && (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4 shrink-0" />
                      <span>{o.phone}</span>
                    </p>
                  )}
                  <div className="flex items-start gap-2 pt-1">
                    <Users className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                    <span>
                      {people.length === 0
                        ? <span className="text-muted-foreground">{t('offices.noStaff')}</span>
                        : people.map((p) => p.full_name ?? t('offices.unnamed')).join(', ')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {canManage && offices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('offices.staffTitle')}</CardTitle>
            <p className="text-sm text-muted-foreground">{t('offices.staffHint')}</p>
          </CardHeader>
          <CardContent>
            {staffLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : staff.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('offices.noPostalStaff')}</p>
            ) : (
              <ul className="divide-y rounded-md border">
                {staff.map((s) => (
                  <li key={s.user_id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{s.full_name ?? t('offices.unnamed')}</p>
                      <p className="text-xs text-muted-foreground">{s.roles.map((r) => t(`roles.${r}`)).join(' · ')}</p>
                    </div>
                    <Select value={s.post_office_id ?? NO_OFFICE} onValueChange={(v) => place(s.user_id, v)} disabled={saving === s.user_id}>
                      <SelectTrigger className="sm:w-64" aria-label={t('offices.officeOf', { name: s.full_name ?? '' })}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_OFFICE}>{t('offices.noOffice')}</SelectItem>
                        {offices.filter((o) => o.active || o.id === s.post_office_id).map((o) => (
                          <SelectItem key={o.id} value={o.id}>{o.name} · {o.city}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {editing && <PostOfficesDialog onClose={() => { setEditing(false); refresh(); }} />}
    </div>
  );
};
