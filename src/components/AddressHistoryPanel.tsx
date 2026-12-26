import { formatUnit } from '@/lib/units';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History, Calendar, MapPin, Home, ArrowRight } from 'lucide-react';
import { format } from "date-fns";
import type { CitizenAddress } from '@/types/car';
import { useTranslation } from 'react-i18next';
import { statusToneClass } from '@/lib/statusTone';

interface AddressHistoryPanelProps {
  addressHistory: CitizenAddress[];
}

export function AddressHistoryPanel({ addressHistory }: AddressHistoryPanelProps) {
  const { t } = useTranslation('address');
 
  const getStatusKey = (status: string | null | undefined) => {
    if (!status) return 'unknown';
    const normalized = status.toLowerCase();
    const lastSegment = normalized.split('.').pop() || normalized;
    return lastSegment;
  };
 
  const getStatusColor = (status: string | null) => statusToneClass(status);

  const getKindIcon = (kind: string) => {
    return kind === 'PRIMARY' ? <Home className="h-4 w-4" /> : <MapPin className="h-4 w-4" />;
  };

  const getKindColor = (kind: string) => {
    return kind === 'PRIMARY' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-gold/10 text-gold border-gold/20';
  };

  if (addressHistory.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <History className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-center">
            {t('noAddressHistoryMessage')}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <History className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">{t('addressHistory')}</h2>
        <Badge variant="outline">{addressHistory.length} {t('records')}</Badge>
      </div>

      <div className="space-y-4">
        {addressHistory.map((address, index) => (
          <Card key={address.id} className="relative">
            {index < addressHistory.length - 1 && (
              <div className="absolute left-6 top-16 w-0.5 h-full bg-border -z-10" />
            )}
            
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary">
                    {getKindIcon(address.address_kind)}
                  </div>
                  <div>
                    <CardTitle className="text-lg font-mono">{address.uac}</CardTitle>
                    {address.unit_uac && (
                      <CardDescription className="text-sm">
                        {formatUnit(address.unit_uac, t)}
                      </CardDescription>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge className={getKindColor(address.address_kind)}>
                    {getKindIcon(address.address_kind)}
                    <span className="ml-1">{t(`kind.${address.address_kind.toLowerCase()}`)}</span>
                  </Badge>
                  <Badge className={getStatusColor(address.status)}>
                    {t(`address:citizenStatus.${getStatusKey(address.status)}`, { defaultValue: address.status ?? '' })}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{t('effectivePeriod')}</p>
                    <p className="text-muted-foreground">
                      {format(new Date(address.effective_from), 'MMM d, yyyy')}
                      {address.effective_to && (
                        <>
                          <ArrowRight className="inline h-3 w-3 mx-1" />
                          {format(new Date(address.effective_to), 'MMM d, yyyy')}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{t('scopeAndOccupant')}</p>
                    <p className="text-muted-foreground">
                      {t(`scopeType.${address.scope.toLowerCase()}`)} - {t(`occupant.${(address.occupant ?? 'other').toLowerCase()}`)}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{t('source')}</p>
                    <p className="text-muted-foreground">{address.source}</p>
                  </div>
                </div>
              </div>
              
              {address.notes && (
                <div className="mt-4 p-3 bg-muted/50 rounded-md">
                  <p className="text-sm text-muted-foreground">
                    <strong>{t('notes')}:</strong> {address.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}