// One person's account: their roles and areas first, then their details, a new
// password, and deleting the account. Nothing is taken away without asking.
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { Fold } from '@/components/review/AddressReviews';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  RETIRED_ROLES, areaChoice, changeArea, deleteAccount, giveRole, holdsKind, newPassword, removeRole, updateAccount, useRoleText,
  type Account, type Area, type RoleChoices,
} from '@/lib/staffAccounts';
import { useAccountError } from './NewAccountDialog';
import { Credentials } from './Credentials';
import { AreaPicker, RolePicker } from './RoleAndArea';

interface Props { account: Account; choices: RoleChoices; onClose: () => void; onChanged: () => Promise<unknown> }

export const PersonDialog = ({ account, choices, onClose, onChanged }: Props) => {
  const { t } = useTranslation('system');
  const { user } = useUnifiedAuth();
  const { roleName, scopeText } = useRoleText();
  const explain = useAccountError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // What is being changed: a role's area, taking a role away, a new role, or deleting the account
  const [asking, setAsking] = useState('');
  const [role, setRole] = useState('');
  const [area, setArea] = useState<Area | null>(null);
  const [details, setDetails] = useState({ name: account.name, email: account.email, phone: account.phone });
  const [password, setPassword] = useState('');
  // With the email: another person may have the same name
  const who = account.email && account.email !== account.name ? `${account.name} (${account.email})` : account.name;
  const itself = user?.id === account.userId;
  const mine = Object.values(choices).flat() as string[];
  const free = Object.fromEntries(Object.entries(choices).map(([a, roles]) => [a, roles.filter((r) => !holdsKind(account.roles, r))])) as RoleChoices;

  const ask = (what: string) => { setAsking(asking === what ? '' : what); setRole(''); setArea(null); setError(''); };
  const run = async (action: () => Promise<unknown>, then?: () => void) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await onChanged();
      setAsking('');
      then?.();
    } catch (err) {
      console.error('Account not changed:', err);
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  };
  const confirm = (text: string, label: string, action: () => void): ReactNode => (
    <div className="space-y-2 rounded-md bg-destructive/10 p-3">
      <p className="text-sm">{text}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsking('')}>{t('accounts.cancel')}</Button>
        <Button size="sm" variant="destructive" disabled={busy} onClick={action}>{label}</Button>
      </div>
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-words">{account.name}</DialogTitle>
          <DialogDescription className="break-all">{[account.email, account.phone].filter(Boolean).join(' · ')}</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <section className="space-y-2">
          {account.roles.length === 0 && <p className="text-sm text-muted-foreground">{t('accounts.noRole')}</p>}
          {account.roles.map((r) => {
            const retired = RETIRED_ROLES.includes(r.role);
            const changes = mine.includes(r.role) || (retired && mine.includes('admin'));
            const lastKey = itself && ['admin', 'ndaa_admin'].includes(r.role);
            return (
              <div key={r.id} className="space-y-2 rounded-lg border p-3" data-testid="held-role">
                <p className="font-medium">{roleName(r.role)}</p>
                <p className="text-sm text-muted-foreground">{retired ? t('accounts.retiredHint') : scopeText(r) || (areaChoice(r.role) ? t('accounts.wholeCountry') : t('accounts.noArea'))}</p>
                {changes && !lastKey && (
                  <div className="flex flex-wrap gap-2">
                    {areaChoice(r.role) && <Button size="sm" variant="outline" onClick={() => ask(`area:${r.id}`)}>{t('accounts.changeArea')}</Button>}
                    <Button size="sm" variant="outline" onClick={() => ask(`remove:${r.id}`)}>{t('accounts.takeAway')}</Button>
                  </div>
                )}
                {asking === `area:${r.id}` && (
                  <div className="space-y-2">
                    <AreaPicker role={r.role} value={area} onChange={setArea} />
                    <Button className="w-full" disabled={!area || busy} onClick={() => area && run(() => changeArea(r, area))}>{t('accounts.save')}</Button>
                  </div>
                )}
                {asking === `remove:${r.id}` && confirm(t('accounts.takeAwaySure', { role: roleName(r.role), name: who }), t('accounts.takeAway'), () => run(() => removeRole(r.id)))}
              </div>
            );
          })}
          {asking === 'give' ? (
            <div className="space-y-3 rounded-lg border p-3">
              <RolePicker choices={free} value={role} onChange={(x) => { setRole(x); setArea(null); }} />
              {role && areaChoice(role) && <AreaPicker role={role} value={area} onChange={setArea} />}
              <div className="flex gap-2">
                <Button variant="outline" disabled={busy} onClick={() => setAsking('')}>{t('accounts.cancel')}</Button>
                <Button className="flex-1" disabled={!role || (!!areaChoice(role) && !area) || busy} onClick={() => run(() => giveRole(account.userId, role, area))}>{t('accounts.give')}</Button>
              </div>
            </div>
          ) : Object.values(free).some((r) => r.length > 0) && <Button variant="outline" className="h-11 w-full" onClick={() => ask('give')}>{account.roles.length ? t('accounts.giveAnother') : t('accounts.giveOne')}</Button>}
        </section>

        <Fold title={t('accounts.details')}>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => updateAccount(account, details)); }}>
            {(['name', 'email', 'phone'] as const).map((name) => (
              <div key={name} className="space-y-1.5">
                <Label htmlFor={`edit-${name}`}>{t(`accounts.fields.${name}`)}</Label>
                <Input id={`edit-${name}`} type={name === 'email' ? 'email' : name === 'phone' ? 'tel' : 'text'} className="h-11" value={details[name]} onChange={(e) => setDetails({ ...details, [name]: e.target.value })} />
              </div>
            ))}
            <Button type="submit" className="w-full" disabled={busy || !details.name.trim() || !details.email.trim()}>{t('accounts.save')}</Button>
          </form>
        </Fold>

        <Fold title={t('accounts.newPassword')}>
          {password ? <Credentials people={[{ email: account.email, password }]} /> : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{t('accounts.newPasswordHint')}</p>
              <Button className="w-full" disabled={busy} onClick={() => {
                const made = newPassword();
                run(() => updateAccount(account, { name: account.name, email: account.email, phone: account.phone, password: made }), () => setPassword(made));
              }}>{t('accounts.makePassword')}</Button>
            </div>
          )}
        </Fold>

        {!itself && (
          <Fold title={t('accounts.delete')}>
            {asking === 'delete' ? confirm(t('accounts.deleteSure', { name: who }), t('accounts.deleteNow'), () => run(() => deleteAccount(account.userId), onClose)) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{t('accounts.deleteHint')}</p>
                <Button variant="outline" className="w-full text-destructive" onClick={() => ask('delete')}>{t('accounts.delete')}</Button>
              </div>
            )}
          </Fold>
        )}
      </DialogContent>
    </Dialog>
  );
};
