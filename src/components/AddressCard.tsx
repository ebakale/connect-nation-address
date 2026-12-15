import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Copy, ExternalLink, Check, Navigation } from 'lucide-react';
import { QRCodeGenerator } from '@/components/QRCodeGenerator';
import { useTranslation } from 'react-i18next';
import { formatPlace } from '@/lib/addressPlace';
import { ShortAddressCode } from '@/components/ShortAddressCode';

interface AddressData {
  uac: string;
  shortCode?: string | null;
  country: string;
  region: string;
  city: string;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  metadata: {
    type: string;
    description: string;
    verified: boolean;
  };
}

interface AddressCardProps {
  address: AddressData;
  onViewMap?: () => void;
}

const AddressCard: React.FC<AddressCardProps> = ({ address, onViewMap }) => {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation('common');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // The address on one line, skipping parts that are empty
  const oneLine = [formatPlace(address), address.building, address.city, address.region, address.country].filter(Boolean).join(', ');

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(6)}° N, ${lng.toFixed(6)}° E`;
  };

  const getDirections = () => {
    const { lat, lng } = address.coordinates;
    const addressString = oneLine;
    
    // Detect user's device/browser and open appropriate map app
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);
    
    let url;
    
    if (isIOS) {
      // iOS: Try Apple Maps first, fallback to Google Maps
      url = `maps://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`;
      
      // Fallback to Google Maps if Apple Maps fails
      setTimeout(() => {
        window.open(`https://maps.google.com/maps?daddr=${lat},${lng}&amp;ll=`);
      }, 25);
    } else if (isAndroid) {
      // Android: Use Google Maps intent
      url = `intent://navigate?q=${lat},${lng}#Intent;scheme=google.navigation;package=com.google.android.apps.maps;end`;
      
      // Fallback to web version
      setTimeout(() => {
        window.open(`https://maps.google.com/maps?daddr=${lat},${lng}&amp;ll=`);
      }, 25);
    } else {
      // Desktop: Open Google Maps in new tab
      url = `https://maps.google.com/maps?daddr=${lat},${lng}&amp;ll=`;
    }
    
    if (url) {
      window.open(url, '_blank');
    }
  };

  return (
    <Card className="w-full max-w-md shadow-card hover:shadow-elegant transition-all duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">
            {t('digitalAddress')}
          </CardTitle>
          <Badge 
            variant={address.metadata.verified ? "default" : "secondary"}
            className={address.metadata.verified ? "bg-success text-success-foreground" : ""}
          >
            {address.metadata.verified ? t('verified') : t('pending')}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* UAC Code */}
        <div className="bg-muted/50 p-3 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{t('uniqueAddressCode')}</p>
              <p className="text-lg font-mono font-bold text-primary">{address.uac}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(address.uac)}
              className="h-8 w-8 p-0"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <ShortAddressCode
            uac={address.uac}
            shortCode={address.shortCode}
            city={address.city}
            variant="block"
            className="mt-3 border-t border-border pt-3"
          />
        </div>

        {/* Readable Address */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{t('readableAddress')}</p>
          <div className="space-y-1">
            {address.country && <p className="font-semibold">{address.country}</p>}
            {address.region && <p className="text-sm">{address.region}</p>}
            {address.city && <p className="text-sm">{address.city}</p>}
            <p className="text-sm">{[formatPlace(address), address.building].filter(Boolean).join(', ')}</p>
          </div>
        </div>

        {/* GPS Coordinates */}
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <span className="text-sm font-mono">
            {formatCoordinates(address.coordinates.lat, address.coordinates.lng)}
          </span>
        </div>

        {/* Metadata */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{t('propertyDetails')}</p>
          <div className="flex gap-2">
            <Badge variant="outline">{address.metadata.type}</Badge>
          </div>
          {address.metadata.description && (
            <p className="text-sm text-muted-foreground">{address.metadata.description}</p>
          )}
        </div>

        {/* QR Code */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{t('qrCode')}</p>
          <div className="flex justify-center">
            <QRCodeGenerator 
              uac={address.uac}
              addressText={oneLine}
              variant="button"
              size="sm"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <div className="flex gap-2 flex-1">
            <Button variant="default" size="sm" onClick={onViewMap} className="flex-1">
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline ml-2">{t('viewOnMap')}</span>
            </Button>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={getDirections}
              className="flex-1"
            >
              <Navigation className="h-4 w-4" />
              <span className="hidden sm:inline ml-2">{t('directions')}</span>
            </Button>
          </div>
          <QRCodeGenerator 
            uac={address.uac}
            addressText={oneLine}
            variant="icon"
            size="sm"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default AddressCard;