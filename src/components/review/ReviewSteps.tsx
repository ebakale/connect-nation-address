// The steps of a review, a visit or a capture: where the person is, going back
// and on, and the reason written when something is refused or sent back.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export interface Step {
  title: string;
  content: ReactNode;
  /** False while something needed is missing; "Next" then waits */
  ready?: boolean;
}

interface StepsProps {
  steps: Step[];
  /** Back from the first step */
  onLeave: () => void;
  leaveLabel: string;
}

/** One step at a time. The last one has its own buttons, as each task ends differently */
export const Steps = ({ steps, onLeave, leaveLabel }: StepsProps) => {
  const { t } = useTranslation('registry');
  const [at, setAt] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const go = (n: number) => { moved.current = true; setAt(n); };
  useEffect(() => { if (moved.current) top.current?.scrollIntoView({ block: 'start' }); }, [at]);
  const step = steps[at];
  return (
    <div ref={top} className="scroll-mt-24 space-y-4" data-testid="steps">
      <ol className="flex gap-2">
        {steps.map((s, i) => (
          <li key={s.title} className="min-w-0 flex-1" aria-current={i === at ? 'step' : undefined}>
            <button type="button" disabled={i >= at} onClick={() => go(i)}
              className={cn('w-full border-t-4 pt-2 text-left text-sm', i <= at ? 'border-primary' : 'border-muted text-muted-foreground', i === at && 'font-semibold')}>
              <span className="flex items-start gap-1">
                {i < at ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> : `${i + 1}.`} <span>{s.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="space-y-4">{step.content}</div>
      <div className="flex justify-between gap-2 border-t pt-4">
        <Button type="button" variant="ghost" onClick={() => (at === 0 ? onLeave() : go(at - 1))}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />{at === 0 ? leaveLabel : t('steps.back')}
        </Button>
        {at < steps.length - 1 && (
          <Button type="button" onClick={() => go(at + 1)} disabled={step.ready === false}>
            {t('steps.next')}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
};

interface ReasonFormProps {
  title: string;
  /** Usual reasons, to pick instead of typing */
  reasons: string[];
  action: string;
  busy: boolean;
  onSend: (reason: string) => void;
  onCancel: () => void;
  destructive?: boolean;
}

/** Why something is refused or sent back. The person reads it, so it is never empty */
export const ReasonForm = ({ title, reasons, action, busy, onSend, onCancel, destructive }: ReasonFormProps) => {
  const { t } = useTranslation('registry');
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-3 rounded-lg border p-4" data-testid="reason-form">
      <Label htmlFor="reason">{title}</Label>
      <div className="flex flex-wrap gap-2">
        {reasons.map((r) => (
          <Button key={r} type="button" size="sm" variant={reason === r ? 'default' : 'outline'} className="h-auto whitespace-normal text-left" onClick={() => setReason(r)}>{r}</Button>
        ))}
      </div>
      <Textarea id="reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('reason.placeholder')} />
      <p className="text-xs text-muted-foreground">{t('reason.hint')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={destructive ? 'destructive' : 'default'} disabled={busy || !reason.trim()} onClick={() => onSend(reason.trim())}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{action}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>{t('steps.cancel')}</Button>
      </div>
    </div>
  );
};

/** A translated list of texts */
export const useTexts = () => {
  const { t } = useTranslation('registry');
  return (key: string): string[] => {
    const list = t(key, { returnObjects: true }) as unknown;
    return Array.isArray(list) ? list as string[] : [];
  };
};
