import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { EMERGENCY_NUMBERS, EMERGENCY_SERVICES, type EmergencyService } from '@/lib/emergencyNumbers';

/** Who to telephone for each kind of emergency, the most needed first */
export const SERVICES_TO_CALL: Record<string, readonly EmergencyService[]> = {
  fire: ['fire'],
  medical: ['medical'],
  police: ['police'],
  accident: ['medical', 'police'],
  other: ['police'],
};

/** Buttons that dial. Without a type, the three numbers side by side. */
export const CallButtons = ({ type }: { type?: string }) => {
  const { t } = useTranslation('emergency');
  const services = type ? SERVICES_TO_CALL[type] ?? SERVICES_TO_CALL.other : EMERGENCY_SERVICES;
  return (
    <div className={cn('grid gap-2', services.length === 3 && 'grid-cols-3', services.length === 2 && 'sm:grid-cols-2')}>
      {services.map((service) => (
        <a
          key={service}
          href={`tel:${EMERGENCY_NUMBERS[service]}`}
          className={cn(
            'flex items-center justify-center gap-2 rounded-md bg-destructive px-2 text-center font-bold text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2',
            type ? 'min-h-14 text-lg' : 'min-h-16 flex-col !gap-0.5 text-sm',
          )}
        >
          {type && <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />}
          {type
            ? t('sos.callService', { service: t(`sos.services.${service}`), number: EMERGENCY_NUMBERS[service] })
            : <><span>{t(`sos.services.${service}`)}</span><span className="text-xl leading-none">{EMERGENCY_NUMBERS[service]}</span></>}
        </a>
      ))}
    </div>
  );
};
