import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Building, CheckCircle, Clock, FileText, Home, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StepIndicator } from '@/components/ui/step-indicator';
import { AddressRequestForm } from './AddressRequestForm';
import { BuildingFinder } from './BuildingFinder';
import { CARDeclarationForm } from './CARDeclarationForm';
import { OrganizationForm } from './OrganizationForm';

/**
 * find: is it a home or an organisation, and does its building have a code?
 * request: the building has none, ask for one
 * declare: it has one, declare it as a home
 */
type Step = 'find' | 'request' | 'organization' | 'declare' | 'sent' | 'declared';

interface UnifiedAddressRequestFlowProps {
  /** 'request' opens the form for a building with no code at once */
  start?: 'find' | 'request';
  onComplete?: () => void;
  onCancel?: () => void;
}

const POSITION: Record<Step, number> = { find: 0, request: 1, organization: 1, declare: 1, sent: 2, declared: 2 };

export function UnifiedAddressRequestFlow({ start = 'find', onComplete, onCancel }: UnifiedAddressRequestFlowProps) {
  const { t } = useTranslation(['address', 'business', 'common']);
  const [step, setStep] = useState<Step>(start);
  const [uac, setUac] = useState('');
  const [sentBy, setSentBy] = useState<'citizen' | 'organization'>('citizen');

  const declareIn = (code: string) => { setUac(code); setStep('declare'); };

  const steps = [
    { label: t('address:flow.find'), icon: Search },
    { label: t('address:flow.details'), icon: FileText },
    { label: t('address:flow.done'), icon: CheckCircle },
  ];
  const titles: Record<Step, [string, string]> = {
    find: [t('address:unifiedFlow.title'), t('address:flow.findHint')],
    request: [t('address:submitRequestTitle'), t('address:submitRequestDescription')],
    organization: [t('business:registration.title'), t('business:registration.subtitle')],
    declare: [t('address:unifiedFlow.declareAsCAR'), t('address:unifiedFlow.carDeclarationDescription')],
    sent: [t('address:flow.sentTitle'), t(sentBy === 'citizen' ? 'address:flow.sentCitizen' : 'address:flow.sentOrganization')],
    declared: [t('address:flow.declaredTitle'), t('address:flow.declaredBody')],
  };
  const [title, description] = titles[step];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <StepIndicator steps={steps} currentStep={POSITION[step]} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {step === 'sent' && <Clock className="h-5 w-5 text-primary" aria-hidden="true" />}
            {step === 'declared' && <CheckCircle className="h-5 w-5 text-success" aria-hidden="true" />}
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {step === 'find' && (
            <>
              <div className="space-y-2">
                <p className="flex items-center gap-2 font-medium"><Home className="h-4 w-4" aria-hidden="true" />{t('address:flow.home')}</p>
                <BuildingFinder onSelect={(building) => declareIn(building.uac)}
                  onNotListed={() => setStep('request')} notListedLabel={t('address:finder.notListed')} />
              </div>
              <div className="space-y-2 border-t border-border pt-4">
                <p className="flex items-center gap-2 font-medium"><Building className="h-4 w-4" aria-hidden="true" />{t('address:flow.organization')}</p>
                <Button type="button" variant="outline" className="h-auto w-full whitespace-normal py-3" onClick={() => setStep('organization')}>
                  {t('business:registration.title')}
                </Button>
              </div>
            </>
          )}
          {step === 'request' && (
            <AddressRequestForm onSuccess={() => { setSentBy('citizen'); setStep('sent'); }} onCancel={() => setStep('find')} onBuilding={declareIn} />
          )}
          {step === 'organization' && (
            <OrganizationForm onSuccess={() => { setSentBy('organization'); setStep('sent'); }} onCancel={() => setStep('find')} />
          )}
          {step === 'declare' && (
            <CARDeclarationForm prefilledUAC={uac} onSuccess={() => setStep('declared')} onCancel={() => setStep('find')} />
          )}
          {(step === 'sent' || step === 'declared') && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" onClick={() => setStep('find')}>{t('address:unifiedFlow.registerAnother')}</Button>
              <Button className="flex-1" onClick={() => (onComplete ?? onCancel)?.()}>{t('common:buttons.close')}</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
