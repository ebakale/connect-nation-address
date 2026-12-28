// A new staff account in three steps: the person, their role, and where they
// work. At the end, the details to hand to the person.
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { accountsWithName, areaChoice, createAccount, newPassword, useRoleText, type Area, type RoleChoices } from '@/lib/staffAccounts';
import { AreaPicker, RolePicker } from './RoleAndArea';
import { Credentials } from './Credentials';

export const useAccountError = () => {
  const { t } = useTranslation('system');
  return (error: unknown) => {
    const text = error instanceof Error ? error.message : (error as { message?: string } | null)?.message ?? '';
    if (/already (been )?registered|already exists|email_exists/i.test(text)) return t('accounts.emailTaken');
    if (/password/i.test(text)) return t('accounts.weakPassword');
    if (/invalid.*email|validate email/i.test(text)) return t('accounts.badEmail');
    if (/only manage staff|insufficient permissions|row-level security/i.test(text)) return t('accounts.notYours');
    return t('accounts.failed');
  };
};

interface Props { choices: RoleChoices; onClose: () => void; onDone: () => void }

export const NewAccountDialog = ({ choices, onClose, onDone }: Props) => {
  const { t } = useTranslation('system');
  const { roleName, areaName } = useRoleText();
  const explain = useAccountError();
  const [step, setStep] = useState(0);
  const [person, setPerson] = useState(() => ({ name: '', email: '', phone: '', password: newPassword() }));
  const [role, setRole] = useState('');
  const [area, setArea] = useState<Area | null>(null);
  const [state, setState] = useState<'editing' | 'saving' | 'done'>('editing');
  const [error, setError] = useState('');

  // The same name does not stop the account: two people may share it. It is shown
  // in case the person has an account already
  const [settledName, setSettledName] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettledName(person.name.trim()), 400);
    return () => clearTimeout(timer);
  }, [person.name]);
  const namesakes = useQuery({ queryKey: ['accounts', 'name', settledName], queryFn: () => accountsWithName(settledName), enabled: state === 'editing' && settledName.length >= 3 }).data ?? [];

  const ready = [
    !!person.name.trim() && /^\S+@\S+\.\S+$/.test(person.email.trim()) && person.password.length >= 8,
    !!role,
    !!role && (!areaChoice(role) || !!area),
  ];
  const next = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready[step]) return;
    if (step < 2) { setStep(step + 1); return; }
    setState('saving');
    setError('');
    try {
      await createAccount({ ...person, role, area });
      setState('done');
      onDone();
    } catch (err) {
      console.error('Account not created:', err);
      setError(explain(err));
      setState('editing');
    }
  };
  const field = (name: 'name' | 'email' | 'phone' | 'password', type: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`new-${name}`}>{t(`accounts.fields.${name}`)}</Label>
      <Input id={`new-${name}`} type={type} className="h-11" autoComplete="off" value={person[name]} onChange={(e) => setPerson({ ...person, [name]: e.target.value })} />
    </div>
  );
  const what = role && [roleName(role), area && areaName(area)].filter(Boolean).join(' · ');

  return (
    <Dialog open onOpenChange={(open) => { if (!open && state !== 'saving') onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{state === 'done' ? t('accounts.created') : t('accounts.new')}</DialogTitle>
          <DialogDescription>{state === 'done' ? t('accounts.handOver') : t('accounts.step', { step: step + 1, name: t(`accounts.steps.${step}`) })}</DialogDescription>
        </DialogHeader>
        {state === 'done' ? (
          <div className="space-y-4">
            <Credentials people={[person]} />
            <Button className="h-11 w-full" onClick={onClose}>{t('accounts.finish')}</Button>
          </div>
        ) : (
          <form onSubmit={next} className="space-y-4">
            {step === 0 && <>
              {field('name', 'text')}
              {namesakes.length > 0 && settledName === person.name.trim() && (
                <div role="status" className="space-y-1 rounded-md bg-warning/10 p-3 text-sm" data-testid="namesakes">
                  <p>{t('accounts.sameName', { count: namesakes.length })}</p>
                  <ul>{namesakes.map((n) => <li key={n.user_id} className="break-all font-medium">{[n.email, n.phone].filter(Boolean).join(' · ') || n.full_name}</li>)}</ul>
                </div>
              )}
              {field('email', 'email')}
              {field('phone', 'tel')}
              {field('password', 'text')}
              <p className="text-xs text-muted-foreground">{t('accounts.passwordHint')}</p>
            </>}
            {step === 1 && <RolePicker choices={choices} value={role} onChange={(r) => { setRole(r); setArea(null); }} />}
            {step === 2 && <>
              {areaChoice(role) ? <AreaPicker role={role} value={area} onChange={setArea} /> : <p className="text-sm">{t('accounts.noArea')}</p>}
              <p className="rounded-md bg-muted p-3 text-sm"><span className="font-medium">{person.name}</span><br />{what}</p>
            </>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="sticky bottom-0 -mb-6 flex gap-2 bg-background pb-6 pt-2">
              {step > 0 && <Button type="button" variant="outline" className="h-11" disabled={state === 'saving'} onClick={() => setStep(step - 1)}>{t('accounts.back')}</Button>}
              <Button type="submit" className="h-11 flex-1" disabled={!ready[step] || state === 'saving'}>
                {state === 'saving' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{step < 2 ? t('accounts.continue') : t('accounts.create')}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
