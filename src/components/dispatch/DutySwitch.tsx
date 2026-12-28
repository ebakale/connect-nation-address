// Whether the dispatcher takes new cases: on duty, or on a break.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Coffee, Headset } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

interface DutySwitchProps {
  session: { id: string; status: string } | null;
  onChanged: (session: { id: string; status: string }) => void;
}

export const DutySwitch = ({ session, onChanged }: DutySwitchProps) => {
  const { t } = useTranslation('emergency');
  const [saving, setSaving] = useState(false);
  if (!session) return <p className="text-sm text-muted-foreground">{t('noActiveSession')}</p>;
  const working = session.status === 'active';

  const change = async () => {
    setSaving(true);
    const { data, error } = await supabase
      .from('emergency_operator_sessions')
      .update({ status: working ? 'break' : 'active' })
      .eq('id', session.id)
      .select('id, status');
    setSaving(false);
    // No row back means the database changed nothing
    if (error || !data?.length) {
      console.error('Duty not changed:', error);
      toast.error(t('dispatchBoard.dutyFailed'));
      return;
    }
    onChanged({ ...session, status: data[0].status });
  };

  return (
    <div className="flex items-center gap-3" data-testid="duty">
      <span className={`flex items-center gap-2 text-sm font-medium ${working ? 'text-success' : 'text-destructive'}`}>
        {working ? <Headset className="h-4 w-4" aria-hidden="true" /> : <Coffee className="h-4 w-4" aria-hidden="true" />}
        {t(working ? 'dispatchBoard.onDuty' : 'dispatchBoard.onBreak')}
      </span>
      <Button variant={working ? 'outline' : 'default'} className="h-11" disabled={saving} onClick={() => void change()}>
        {t(working ? 'dispatchBoard.takeBreak' : 'dispatchBoard.comeBack')}
      </Button>
    </div>
  );
};
