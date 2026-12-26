import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

type Result = { moved: number; failed: number } | 'error';

/** Makes the ownership documents sent before January 2027 private (move-ownership-documents function) */
export const MoveOwnershipDocuments = () => {
  const { t } = useTranslation('address');
  const [moving, setMoving] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const move = async () => {
    setMoving(true);
    setResult(null);
    let moved = 0;
    for (;;) {
      const { data, error } = await supabase.functions.invoke('move-ownership-documents');
      if (error || typeof data?.moved !== 'number') {
        console.error('Ownership documents not moved:', error ?? data);
        setResult('error');
        break;
      }
      moved += data.moved;
      // Stop when all are done, or when the ones left cannot be moved
      if (!data.more || data.moved === 0) {
        setResult({ moved, failed: data.failed });
        break;
      }
    }
    setMoving(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" />{t('proof.moveTitle')}</CardTitle>
        <CardDescription>{t('proof.moveBody')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={move} disabled={moving}>{moving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t('proof.move')}</Button>
        <div role="status" className="text-sm">
          {result === 'error' && <p className="text-destructive">{t('proof.moveError')}</p>}
          {result && result !== 'error' && <p>{t('proof.moveDone', { moved: result.moved })}</p>}
          {result && result !== 'error' && result.failed > 0 && <p className="text-destructive">{t('proof.moveFailed', { failed: result.failed })}</p>}
        </div>
      </CardContent>
    </Card>
  );
};
