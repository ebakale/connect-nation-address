// The sign-in details to hand to people. They are shown only now: passwords
// cannot be read afterwards.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const Credentials = ({ people }: { people: { email: string; password: string }[] }) => {
  const { t } = useTranslation('system');
  const [copied, setCopied] = useState(false);
  const text = people.map((p) => `${t('accounts.fields.email')}: ${p.email}\n${t('accounts.fields.password')}: ${p.password}`).join('\n\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="space-y-2">
      <pre className="max-h-60 select-all overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-sm" data-testid="credentials">{text}</pre>
      <Button type="button" variant="outline" className="h-11 w-full" onClick={copy}><Copy className="mr-2 h-4 w-4" />{copied ? t('accounts.copied') : t('accounts.copy')}</Button>
    </div>
  );
};
