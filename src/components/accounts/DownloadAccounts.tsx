// The list on screen as a file for Excel. It holds personal data that ConEG can
// no longer protect once saved, so it asks why, and the database records it.
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { downloadAccounts, useRoleText, type AccountList } from '@/lib/staffAccounts';

/** One cell. Excel must read names as text, never as a formula */
const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
/** In groups, so Excel does not turn the number into 2.4E+11 */
const phoneText = (phone: string) => {
  const digits = phone.replace(/[^\d+]/g, '');
  const local = digits.replace(/^(\+|00)240/, '');
  return local.length === 9 ? `(240) ${local.replace(/(\d{3})(?=\d)/g, '$1 ')}` : phone;
};

interface Props { list: AccountList; name: string; count: number | null; onClose: () => void; onDone: () => void }

export const DownloadAccounts = ({ list, name, count, onClose, onDone }: Props) => {
  const { t, i18n } = useTranslation('system');
  const { roleName, scopeText } = useRoleText();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const people = await downloadAccounts(list, name, reason.trim());
      const head = (['name', 'email', 'phone', 'role', 'area', 'since'] as const).map((c) => t(`accounts.fields.${c}`));
      const rows = people.map((p) => [
        p.name, p.email, phoneText(p.phone), p.roles.map((r) => roleName(r.role)).join(', ') || t('accounts.citizen'),
        p.roles.map(scopeText).filter(Boolean).join(', '), p.since ? new Date(p.since).toLocaleDateString(i18n.language) : '',
      ]);
      const url = URL.createObjectURL(new Blob([`\uFEFF${[head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `coneg-${t('accounts.download.file')}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(t('accounts.download.done', { count: people.length }));
      onDone();
      onClose();
    } catch (error) {
      console.error('Accounts not downloaded:', error);
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('accounts.download.title')}</DialogTitle>
          <DialogDescription>{name}{count !== null && ` · ${t('accounts.download.people', { count })}`}</DialogDescription>
        </DialogHeader>
        <form onSubmit={download} className="space-y-4">
          <p className="text-sm">{t('accounts.download.contents')}</p>
          <div className="space-y-1.5">
            <Label htmlFor="download-reason">{t('accounts.download.reason')}</Label>
            <Textarea id="download-reason" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('accounts.download.example')} />
          </div>
          <p className="rounded-md bg-warning/10 p-3 text-sm">{t('accounts.download.warning')}</p>
          {failed && <p role="alert" className="text-sm text-destructive">{t('accounts.download.failed')}</p>}
          <Button type="submit" className="h-11 w-full" disabled={busy || reason.trim().length < 5}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}{t('accounts.download.button')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
