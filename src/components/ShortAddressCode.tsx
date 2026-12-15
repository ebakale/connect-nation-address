// An address's short code (e.g. MAL-4821-7), shown beside its full code.
// "block" for an address's own card or page: the code, how to say it and a
// copy button. "inline" for lists: the code alone.
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useShortCode } from '@/hooks/useShortCodes';
import { spokenShortCode } from '@/lib/shortCode';
import { cn } from '@/lib/utils';

interface Props {
  uac: string | null | undefined;
  /** The short code, when the address row already carries it */
  shortCode?: string | null;
  /** The town, to say the code with its name */
  city?: string | null;
  variant?: 'block' | 'inline';
  className?: string;
}

export function ShortAddressCode({ uac, shortCode, city, variant = 'inline', className }: Props) {
  const { t } = useTranslation('address');
  const code = useShortCode(uac, shortCode);
  const [copied, setCopied] = useState(false);
  if (!code) return null;

  const spoken = spokenShortCode(code, city);

  if (variant === 'inline') {
    return (
      <span
        className={cn('inline-flex items-center gap-1 font-mono text-xs text-muted-foreground', className)}
        title={t('shortCode.sayIt', { spoken })}
        data-testid="short-code"
      >
        <span className="sr-only">{t('shortCode.label')}: </span>
        {code}
      </span>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // nothing to do: the code is on screen
    }
  };

  return (
    <div className={cn('flex items-start justify-between gap-3', className)} data-testid="short-code">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{t('shortCode.label')}</p>
        <p className="font-mono text-lg font-bold tracking-wide">{code}</p>
        <p className="text-xs text-muted-foreground">{t('shortCode.sayIt', { spoken })}</p>
        <p className="text-xs text-muted-foreground">{t('shortCode.hint')}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={copy}
        className="h-8 w-8 shrink-0 p-0"
        aria-label={copied ? t('shortCode.copied') : t('shortCode.copy')}
        title={copied ? t('shortCode.copied') : t('shortCode.copy')}
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </Button>
    </div>
  );
}
