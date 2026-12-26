// Floor and door for an order, asked for once the address is chosen. When the
// building is known to have several homes, the clerk is told it is needed.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { UnitFields } from '@/components/UnitFields';

interface OrderUnitFieldsProps {
  uac: string;
  /** The recipient's own unit, when the search found it */
  initial?: string | null;
  onChange: (unit: string | null) => void;
}

export const OrderUnitFields = ({ uac, initial, onChange }: OrderUnitFieldsProps) => {
  const { t } = useTranslation(['postal', 'address']);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    let live = true;
    setShared(false);
    supabase.rpc('building_has_units', { p_uac: uac }).then(({ data }) => { if (live) setShared(data === true); });
    return () => { live = false; };
  }, [uac]);

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{t('address:units.orderLabel')}</legend>
      {/* A new address or recipient starts again with their unit */}
      <UnitFields key={`${uac}|${initial ?? ''}`} initial={initial} onChange={onChange} />
      {shared && <p role="status" className="text-sm text-warning">{t('address:units.orderNeeded')}</p>}
    </fieldset>
  );
};
