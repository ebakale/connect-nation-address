import { useTranslation } from 'react-i18next';
import { CheckCircle2, AlertTriangle, XCircle, ListChecks } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { sortedChecks, type AddressCheck, type CheckLevel, type CheckStatus } from '@/lib/addressCheck';

const levelTone: Record<CheckLevel, 'default' | 'secondary' | 'destructive'> = { ok: 'default', review: 'secondary', problem: 'destructive' };
const statusIcon: Record<CheckStatus, JSX.Element> = {
  pass: <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-green-600" aria-hidden />,
  warn: <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-yellow-600" aria-hidden />,
  fail: <XCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-red-600" aria-hidden />,
};

/** The rule check of an address request, for the reviewer */
export function AddressCheckResult({ check }: { check: AddressCheck }) {
  const { t, i18n } = useTranslation('address');
  const message = (id: string, status: CheckStatus, params: Record<string, number | string> = {}) => {
    const values: Record<string, number | string> = { ...params };
    if (typeof params.at === 'string') values.at = t(`addressCheck.areas.${params.at}`);
    return t(`addressCheck.checks.${id}.${status}`, { ...values, defaultValue: t(`addressCheck.status.${status}`) });
  };
  const when = new Date(check.checkedAt);
  return (
    <div className="space-y-2 rounded border border-border bg-card p-3" data-testid="address-check">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <ListChecks className="h-4 w-4 text-primary" aria-hidden />
          {t('addressCheck.title')}
        </span>
        <Badge variant={levelTone[check.level]}>{t(`addressCheck.levels.${check.level}`)}</Badge>
      </div>
      <ul className="space-y-1">
        {sortedChecks(check).map((c) => (
          <li key={c.id} className={`flex items-start gap-2 text-xs ${c.status === 'pass' ? 'text-muted-foreground' : ''}`}>
            {statusIcon[c.status]}
            <span>{message(c.id, c.status, c.params)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-muted-foreground">
        {Number.isNaN(when.getTime()) ? null : `${t('addressCheck.checkedOn', { date: when.toLocaleString(i18n.language) })} · `}
        {t('addressCheck.personDecides')}
      </p>
    </div>
  );
}
