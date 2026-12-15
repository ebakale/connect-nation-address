// The PO boxes a person holds or may collect from. The holder keeps the list
// of people allowed to collect; mail for the box shows with their deliveries.
import { useTranslation } from 'react-i18next';
import { Inbox } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useMyPoBoxes } from '@/hooks/usePoBoxes';
import { isRentExpired, poBoxLineParams } from '@/lib/poBox';
import { PoBoxCollectorsEditor } from '@/components/postal/PoBoxCollectorsEditor';
import { PoBoxSmsSwitch } from '@/components/postal/PoBoxSmsSwitch';
import { SectionTitle } from '@/pages/citizen-app/parts';

export const MyPoBoxes = ({ userId }: { userId?: string }) => {
  const { t } = useTranslation('postal');
  const { boxes, refresh } = useMyPoBoxes(userId);

  if (boxes.length === 0) return null;

  return (
    <section className="space-y-2">
      <SectionTitle>{t('poBox.mine.title')}</SectionTitle>
      {boxes.map((box) => {
        const isHolder = box.holder_user_id === userId;
        const expired = isRentExpired(box);
        return (
          <Card key={box.id}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex flex-wrap items-center gap-2">
                <Inbox className="h-4 w-4" />
                {t('poBox.line', poBoxLineParams(box))}
                {box.status === 'suspended' && <Badge variant="warning">{t('poBox.status.suspended')}</Badge>}
                {expired && <Badge variant="warning">{t('poBox.rentExpired')}</Badge>}
              </CardTitle>
              <CardDescription>
                {box.post_office?.name}
                {' · '}
                {isHolder ? t('poBox.mine.youHold') : t('poBox.mine.youCollect', { name: box.holder_name })}
                {box.paid_until && <> · {t('poBox.paidUntilDate', { date: box.paid_until })}</>}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(expired || box.status === 'suspended') && (
                <p className="text-sm text-warning-foreground">{t('poBox.mine.atCounterHint')}</p>
              )}
              {isHolder && <PoBoxSmsSwitch box={box} onChanged={refresh} />}
              {isHolder && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">{t('poBox.collectors.title')}</h3>
                  <PoBoxCollectorsEditor boxId={box.id} canEdit />
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
};
