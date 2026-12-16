// The open post offices, with where they are, when they open and their phone,
// for citizens who collect mail, rent a box or post something.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Landmark, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { SectionTitle } from '@/pages/citizen-app/parts';

import { formatOpeningHours } from '@/lib/openingHours';
const SHOWN_AT_FIRST = 3;

export const PostOfficesList = () => {
  const { t } = useTranslation('postal');
  const { offices } = usePostOffices();
  const [showAll, setShowAll] = useState(false);

  if (offices.length === 0) return null;
  const shown = showAll ? offices : offices.slice(0, SHOWN_AT_FIRST);

  return (
    <section className="space-y-2">
      <SectionTitle>{t('offices.title')}</SectionTitle>
      {shown.map((o) => (
        <Card key={o.id}>
          <CardContent className="p-4 space-y-1.5 text-sm">
            <p className="font-medium flex items-center gap-2">
              <Landmark className="h-4 w-4 shrink-0 text-muted-foreground" />
              {o.name}
            </p>
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{[o.street_address, o.city, o.region].filter(Boolean).join(', ')}</span>
            </p>
            {o.opening_hours && (
              <p className="flex items-start gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{formatOpeningHours(o.opening_hours, t)}</span>
              </p>
            )}
            {o.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={`tel:${o.phone.replace(/\s+/g, '')}`} className="text-primary hover:underline">{o.phone}</a>
              </p>
            )}
          </CardContent>
        </Card>
      ))}
      {offices.length > SHOWN_AT_FIRST && (
        <Button variant="ghost" className="w-full" onClick={() => setShowAll(!showAll)}>
          {showAll ? t('offices.showFewer') : t('offices.showAll', { count: offices.length })}
        </Button>
      )}
    </section>
  );
};
