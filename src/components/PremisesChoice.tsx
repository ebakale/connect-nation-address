import { useEffect, useId, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UnitFields } from '@/components/UnitFields';
import { supabase } from '@/integrations/supabase/client';

export type Premises = 'BUILDING' | 'UNIT';

interface PremisesChoiceProps {
  scope: Premises | undefined;
  onScope: (scope: Premises) => void;
  onUnit: (unit: string | null) => void;
  hint: string;
  /** The building has several homes, so the whole of it cannot be chosen */
  unitOnly?: boolean;
  /** Show what is missing, once the person has tried to send */
  scopeMissing?: boolean;
  unitMissing?: boolean;
  disabled?: boolean;
}

/** The whole house or building, or a home, shop or office inside it. Nothing is chosen beforehand */
export const PremisesChoice = ({ scope, onScope, onUnit, hint, unitOnly, scopeMissing, unitMissing, disabled }: PremisesChoiceProps) => {
  const { t } = useTranslation('address');
  const id = useId();
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={id}>{t('address:scope')} *</Label>
        <Select value={scope ?? ''} onValueChange={(v) => onScope(v as Premises)} disabled={disabled}>
          <SelectTrigger id={id}><SelectValue placeholder={t('address:units.choose')} /></SelectTrigger>
          <SelectContent>
            {!unitOnly && <SelectItem value="BUILDING">{t('address:entireBuilding')}</SelectItem>}
            <SelectItem value="UNIT">{t('address:specificUnit')}</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">{unitOnly ? t('address:units.severalHomes') : hint}</p>
        {scopeMissing && <p className="text-sm font-medium text-destructive" role="alert">{t('address:units.chooseRequired')}</p>}
      </div>
      {scope === 'UNIT' && (
        <div className="space-y-2">
          <UnitFields onChange={onUnit} disabled={disabled} />
          <p className="text-sm text-muted-foreground">{t('address:units.fieldHint')}</p>
          {unitMissing && <p className="text-sm font-medium text-destructive" role="alert">{t('address:units.required')}</p>}
        </div>
      )}
    </div>
  );
};

/** The two fields of a residency form that PremisesFields fills in, and what they need */
export const premisesShape = {
  scope: z.enum(['BUILDING', 'UNIT']).optional(),
  unit_uac: z.string().optional(),
};
export const checkPremises = (d: { scope?: Premises; unit_uac?: string }, ctx: z.RefinementCtx) => {
  if (!d.scope) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['scope'], message: 'address:units.chooseRequired' });
  if (d.scope === 'UNIT' && !d.unit_uac) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['unit_uac'], message: 'address:units.required' });
};

/** Whether the building of this code has several registered homes. The database refuses a home there without a floor and door */
const useSeveralHomes = (uac: string | undefined) => {
  const [several, setSeveral] = useState(false);
  const code = (uac ?? '').trim();
  useEffect(() => {
    setSeveral(false);
    if (code.length < 8) return;
    let current = true;
    const timer = setTimeout(async () => {
      const { data } = await supabase.rpc('building_needs_unit', { p_uac: code });
      if (current) setSeveral(data === true);
    }, 400);
    return () => { current = false; clearTimeout(timer); };
  }, [code]);
  return several;
};

/** PremisesChoice inside a residency form (react-hook-form) */
export const PremisesFields = ({ hint, disabled }: { hint: string; disabled?: boolean }) => {
  const { watch, setValue, formState } = useFormContext<{ uac: string; scope?: Premises; unit_uac?: string }>();
  const scope = watch('scope');
  const several = useSeveralHomes(watch('uac'));

  useEffect(() => {
    if (several && scope !== 'UNIT') setValue('scope', 'UNIT', { shouldValidate: formState.isSubmitted });
  }, [several, scope, setValue, formState.isSubmitted]);

  return (
    <PremisesChoice scope={scope} hint={hint} unitOnly={several} disabled={disabled}
      scopeMissing={!!formState.errors.scope} unitMissing={!!formState.errors.unit_uac}
      onScope={(v) => { setValue('scope', v, { shouldValidate: formState.isSubmitted }); if (v === 'BUILDING') setValue('unit_uac', undefined); }}
      onUnit={(u) => setValue('unit_uac', u ?? undefined, { shouldValidate: formState.isSubmitted })} />
  );
};
