import React, { useState } from 'react';
import i18n from '@/i18n/config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  MapPin, 
  Navigation, 
  Copy, 
  ArrowLeft,
  Maximize2} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { OSMMapView } from './OSMMapView';
import AddressDirections from './AddressDirections';
import type { AddressParts } from '@/lib/addressPlace';
import AddressCard from './AddressCard';
import { SaveLocationButton } from './SaveLocationButton';

interface SearchResult {
  uac: string;
  readable: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: string;
  verified: boolean;
  /** The address's parts; without them only the one-line text is shown */
  parts?: AddressParts;
}

interface AddressMapViewerProps {
  address: SearchResult;
  onBack: () => void;
  autoShowDirections?: boolean;
}

const AddressMapViewer: React.FC<AddressMapViewerProps> = ({ address, onBack, autoShowDirections = false }) => {
  const [showDirections, setShowDirections] = useState(!!autoShowDirections);
  const { toast } = useToast();
  const { t } = useTranslation('common');

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: i18n.t('common:notices.copiedTitle'),
      description: `${label} has been copied to your clipboard`,
    });
  };

  const openInMaps = () => {
    const lat = address.coordinates.lat;
    const lng = address.coordinates.lng;
    const userAgent = navigator.userAgent || navigator.vendor;
    
    let url = '';
    
    if (/iPad|iPhone|iPod/.test(userAgent)) {
      // iOS - Apple Maps
      url = `http://maps.apple.com/?q=${lat},${lng}`;
    } else if (/android/i.test(userAgent)) {
      // Android - Google Maps
      url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    } else {
      // Desktop - Google Maps
      url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    
    window.open(url, '_blank');
  };

  // The address's parts as given. Without them, show the one-line text as the
  // place and leave the rest empty: taking the text apart guessed wrongly (a
  // building number read as the town, the town as the region).
  const parts = {
    street: address.parts?.place || address.readable,
    building: address.parts?.building ?? '',
    city: address.parts?.city ?? '',
    region: address.parts?.region ?? '',
    country: address.parts?.country ?? '',
  };

  // Convert SearchResult to MapLocation format
  const mapLocation = {
    id: address.uac,
    uac: address.uac,
    coordinates: [address.coordinates.lng, address.coordinates.lat] as [number, number],
    name: address.readable,
    type: address.type as 'residential' | 'commercial' | 'landmark' | 'government',
    verified: address.verified,
    street: parts.street,
    building: parts.building,
    city: parts.city,
    region: parts.region,
    country: parts.country,
    latitude: address.coordinates.lat,
    longitude: address.coordinates.lng,
    address_type: address.type,
    public: true,
    description: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  if (showDirections) {
    return (
      <div className="space-y-4">
        <AddressDirections 
          destination={address} 
          onClose={() => setShowDirections(false)} 
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onBack} aria-label={t('common:buttons.back')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                {t('address:addressLocation')}
              </CardTitle>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Address Card and Map Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Address Card with QR Code */}
        <div className="space-y-4">
          <AddressCard 
            address={{
              uac: address.uac,
              country: parts.country,
              region: parts.region,
              city: parts.city,
              street: parts.street,
              building: parts.building,
              coordinates: address.coordinates,
              metadata: {
                type: address.type,
                description: '',
                verified: address.verified
              }
            }}
            onViewMap={openInMaps}
          />
          
          {/* Quick Actions */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <Button 
                  variant="default"
                  onClick={() => setShowDirections(true)}
                  className="w-full flex items-center gap-2"
                >
                  <Navigation className="h-4 w-4" />
                  {t('getTurnByTurnDirections')}
                </Button>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button 
                    variant="secondary"
                    onClick={() => copyToClipboard(address.uac, "UAC Code")}
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    {t('copyUAC')}
                  </Button>
                  <Button 
                    variant="secondary"
                    onClick={() => copyToClipboard(
                      `${address.coordinates.lat},${address.coordinates.lng}`, 
                      "Coordinates"
                    )}
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    {t('copyCoords')}
                  </Button>
                </div>

                <SaveLocationButton
                  address={{
                    uac: address.uac,
                    street: parts.street,
                    building: parts.building || undefined,
                    city: parts.city,
                    region: parts.region,
                    country: parts.country,
                    latitude: address.coordinates.lat,
                    longitude: address.coordinates.lng,
                    addressType: address.type
                  }}
                  variant="outline"
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Interactive Map */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Maximize2 className="h-5 w-5" />
              {t('interactiveMap')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OSMMapView
              center={[address.coordinates.lat, address.coordinates.lng]}
              zoom={15}
              locations={[mapLocation]}
              highlightUac={address.uac}
              onLocationSelect={(location) => {
                toast({
                  title: i18n.t('common:notices.addressPickedTitle'),
                  description: i18n.t('common:notices.addressPicked', { code: location.uac }),
                });
              }}
            />
          </CardContent>
        </Card>
      </div>

      {/* Additional Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="text-sm text-muted-foreground space-y-2">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5" />
              <div>
                <p className="font-medium mb-1">{t('locationInformation')}</p>
                <p>{t('qrCodeContainsInfo')}</p>
                <p>{t('clickGetDirections')}</p>
                <p>{t('useViewOnMapButton')}</p>
                <p>{t('coordinatesProvidedPrecision')}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AddressMapViewer;