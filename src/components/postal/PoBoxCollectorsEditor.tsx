// The people a box's holder allows to collect its mail (at most 5).
// Used by counter staff and by the holder in the citizen app.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePoBoxCollectors } from '@/hooks/usePoBoxes';
import { getErrorMessage } from '@/lib/utils';

export const MAX_COLLECTORS = 5;

export const PoBoxCollectorsEditor = ({ boxId, canEdit }: { boxId: string; canEdit: boolean }) => {
  const { t } = useTranslation('postal');
  const { collectors, add, remove } = usePoBoxCollectors(boxId);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await add({ full_name: name.trim(), phone: phone.trim(), email: email.trim() });
      setName(''); setPhone(''); setEmail('');
    } catch (e) {
      toast.error(t('poBox.collectors.failed'), { description: getErrorMessage(e, '') || undefined });
    } finally {
      setSaving(false);
    }
  };

  const drop = async (id: string) => {
    try {
      await remove(id);
    } catch (e) {
      toast.error(t('poBox.collectors.failed'), { description: getErrorMessage(e, '') || undefined });
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('poBox.collectors.hint', { max: MAX_COLLECTORS })}</p>
      {collectors.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">{t('poBox.collectors.none')}</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {collectors.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 p-2 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate">{c.full_name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {[c.phone, c.email].filter(Boolean).join(' · ')}
                  {c.user_id && <> · {t('poBox.collectors.hasAccount')}</>}
                </p>
              </div>
              {canEdit && (
                <Button size="icon" variant="ghost" onClick={() => drop(c.id)} aria-label={t('poBox.collectors.remove', { name: c.full_name })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && collectors.length < MAX_COLLECTORS && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Input aria-label={t('poBox.collectors.name')} placeholder={t('poBox.collectors.name')} value={name} onChange={(e) => setName(e.target.value)} />
          <Input aria-label={t('poBox.collectors.phone')} placeholder={t('poBox.collectors.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input aria-label={t('poBox.collectors.email')} placeholder={t('poBox.collectors.email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button className="sm:col-span-3 sm:justify-self-start" size="sm" variant="outline" onClick={submit} disabled={saving || !name.trim()}>
            <UserPlus className="h-4 w-4 mr-1" />
            {t('poBox.collectors.add')}
          </Button>
        </div>
      )}
    </div>
  );
};
