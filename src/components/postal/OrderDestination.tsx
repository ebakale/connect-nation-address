// Where an order goes: an address code (with its short code), or a PO box at a post office.
import { useTranslation } from 'react-i18next';
import { Inbox, MapPin } from 'lucide-react';
import { usePoBox } from '@/hooks/usePoBoxes';
import { poBoxLineParams } from '@/lib/poBox';
import { cn } from '@/lib/utils';
import { ShortAddressCode } from '@/components/ShortAddressCode';

interface OrderDestinationProps {
  uac?: string | null;
  poBoxId?: string | null;
  /** Show the pin or box icon before the text */
  withIcon?: boolean;
  className?: string;
}

export const OrderDestination = ({ uac, poBoxId, withIcon = false, className }: OrderDestinationProps) => {
  const { t } = useTranslation('postal');
  const box = usePoBox(poBoxId);
  const Icon = poBoxId ? Inbox : MapPin;
  const text = poBoxId
    ? (box ? t('poBox.line', poBoxLineParams(box)) : t('poBox.label'))
    : uac;
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      {withIcon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className={poBoxId ? 'text-sm' : 'font-mono text-xs'}>{text}</span>
      {!poBoxId && <ShortAddressCode uac={uac} />}
    </span>
  );
};
