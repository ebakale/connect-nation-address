// Many accounts at once from a spreadsheet saved as CSV. The list is checked and
// shown before anything is created; at the end, the passwords to hand out.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { placeKey } from '@/lib/places';
import { areaChoice, areaFromText, createAccount, newPassword, useRoleText, type Area, type RoleChoices } from '@/lib/staffAccounts';
import { useAccountError } from './NewAccountDialog';
import { Credentials } from './Credentials';

/** The cells of a CSV text; Excel writes ";" or "," depending on the language */
export const readCsv = (text: string): string[][] => {
  const clean = text.replace(/^\uFEFF/, '');
  const first = clean.split('\n', 1)[0];
  const separator = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === separator) { rows[rows.length - 1].push(cell.trim()); cell = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cell.trim()); cell = ''; rows.push([]); }
    else cell += c;
  }
  rows[rows.length - 1].push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
};

interface Row { line: number; name: string; email: string; phone: string; password: string; role: string; area: Area | null; problem: string }
interface Props { choices: RoleChoices; onClose: () => void; onDone: () => void }

export const ImportAccounts = ({ choices, onClose, onDone }: Props) => {
  const { t } = useTranslation('system');
  const { roleName, areaName } = useRoleText();
  const explain = useAccountError();
  const [text, setText] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ made: Row[]; failed: Row[] } | null>(null);
  const roles = useMemo(() => Object.values(choices).flat() as string[], [choices]);

  const rows = useMemo((): Row[] => {
    const seen = new Set<string>();
    // The first line has the column names
    return readCsv(text).slice(1).map((cells, i) => {
      const [name = '', email = '', phone = '', roleText = '', areaText = '', password = ''] = cells;
      const role = roles.find((r) => r === roleText || placeKey(roleName(r)) === placeKey(roleText)) ?? '';
      const area = role && areaChoice(role) && areaText ? areaFromText(role, areaText, t('accounts.wholeCountry')) : null;
      const key = email.toLowerCase();
      const problem = !name ? 'name' : !/^\S+@\S+\.\S+$/.test(email) ? 'email' : seen.has(key) ? 'repeated' : !role ? 'role'
        : areaChoice(role) && !area ? 'area' : password && password.length < 8 ? 'password' : '';
      seen.add(key);
      return { line: i + 2, name, email, phone, role, area, password: password || newPassword(), problem };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the names change only with the language
  }, [text, roles]);
  const wrong = rows.filter((r) => r.problem);

  const download = () => {
    const withArea = roles.find(areaChoice);
    const example = [t('accounts.import.exampleName'), 'ana@example.com', '+240222000000', roleName(withArea ?? roles[0]), withArea ? 'Malabo' : '', ''];
    const columns = (['name', 'email', 'phone', 'role', 'area', 'password'] as const).map((c) => t(`accounts.fields.${c}`));
    const url = URL.createObjectURL(new Blob([`\uFEFF${columns.join(';')}\n${example.join(';')}\n`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'coneg-accounts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const create = async () => {
    const made: Row[] = [];
    const failed: Row[] = [];
    for (const row of rows) {
      setProgress(made.length + failed.length + 1);
      try {
        await createAccount(row);
        made.push(row);
      } catch (err) {
        console.error('Account not created:', err);
        failed.push({ ...row, problem: explain(err) });
      }
    }
    setProgress(null);
    setResult({ made, failed });
    onDone();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && progress === null) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('accounts.import.title')}</DialogTitle>
          <DialogDescription>{result ? t('accounts.handOver') : t('accounts.import.hint')}</DialogDescription>
        </DialogHeader>
        {result ? (
          <div className="space-y-4">
            <p role="status">{t('accounts.import.made', { count: result.made.length })}</p>
            {result.made.length > 0 && <Credentials people={result.made} />}
            {result.failed.map((r) => <p key={r.line} className="text-sm text-destructive">{r.email}: {r.problem}</p>)}
            <Button className="h-11 w-full" onClick={onClose}>{t('accounts.finish')}</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Button variant="outline" className="h-11 w-full" onClick={download}><Download className="mr-2 h-4 w-4" />{t('accounts.import.template')}</Button>
            <p className="text-xs text-muted-foreground">{t('accounts.import.roles', { roles: roles.map(roleName).join(', ') })}</p>
            <div className="space-y-1.5">
              <Label htmlFor="accounts-file">{t('accounts.import.file')}</Label>
              <Input id="accounts-file" type="file" accept=".csv,text/csv" onChange={async (e) => setText(await e.target.files?.[0]?.text() ?? '')} />
            </div>
            {text && rows.length === 0 && <p role="alert" className="text-sm text-destructive">{t('accounts.import.empty')}</p>}
            {wrong.length > 0 && (
              <ul role="alert" className="space-y-1 rounded-md bg-destructive/10 p-3 text-sm">
                {wrong.slice(0, 10).map((r) => <li key={r.line}>{t('accounts.import.line', { line: r.line })}: {t(`accounts.import.problems.${r.problem}`)}</li>)}
                {wrong.length > 10 && <li>{t('accounts.import.more', { count: wrong.length - 10 })}</li>}
              </ul>
            )}
            {rows.length > 0 && wrong.length === 0 && (
              <ul className="max-h-60 divide-y overflow-auto rounded-md border text-sm" data-testid="import-rows">
                {rows.map((r) => <li key={r.line} className="p-2"><span className="font-medium">{r.name}</span> · {[roleName(r.role), r.area && areaName(r.area)].filter(Boolean).join(' · ')}</li>)}
              </ul>
            )}
            <Button className="h-11 w-full" disabled={rows.length === 0 || wrong.length > 0 || progress !== null} onClick={create}>
              {progress !== null && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {progress !== null ? t('accounts.import.progress', { done: progress, total: rows.length }) : t('accounts.import.create', { count: rows.length })}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
