import React, { useEffect, useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { OSM_CONFIG, createMarkerIcon, getMarkerColor } from '@/lib/osmConfig';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { CloudOff, Download, MapPin, Navigation, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { toast } from 'sonner';
import { formatPlace } from '@/lib/addressPlace';
import { useAuth } from '@/hooks/useAuth';
import { useOffline } from '@/hooks/useOffline';
import { onCaptureQueueChange, waitingCaptures } from '@/lib/captureQueue';
import type { OfflineAddress } from '@/lib/offlineStorage';
import { canSaveMaps, saveAreaMap, savedTileCount } from '@/lib/offlineMap';

import { FIELD_AGENT_ROLES, areaOfRoles } from '@/lib/roleArea';
interface FieldAddress {
  id: string;
  latitude: number;
  longitude: number;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  country: string;
  verified: boolean;
  address_type: string;
  uac: string;
}

interface PendingSubmission {
  id: string;
  latitude: number | null;
  longitude: number | null;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  country: string;
  status: string;
  address_type: string;
}

interface OSMFieldMapProps {
  onClose?: () => void;
}

// Component to handle map operations
const MapController: React.FC<{ 
  center: [number, number] | null;
  userLocation: [number, number] | null;
}> = ({ center, userLocation }) => {
  const map = useMap();
  
  useEffect(() => {
    if (userLocation) {
      map.setView(userLocation, 15);
    } else if (center) {
      map.setView(center, 12);
    }
  }, [map, center, userLocation]);
  
  return null;
};

// Hands the Leaflet map to the page (to save the area on screen)
const MapHandle: React.FC<{ onMap: (map: L.Map) => void }> = ({ onMap }) => {
  const map = useMap();
  useEffect(() => { onMap(map); }, [map, onMap]);
  return null;
};

// Create Leaflet icon
const createLeafletIcon = (color: string, size: number = 24) => {
  return L.icon({
    iconUrl: createMarkerIcon(color, size),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2]
  });
};

export const OSMFieldMap: React.FC<OSMFieldMapProps> = ({ onClose }) => {
  const { t } = useTranslation('dashboard');
  const { role, scopesByRole } = useUserRole();
  
  const [addresses, setAddresses] = useState<FieldAddress[]>([]);
  const [pendingSubmissions, setPendingSubmissions] = useState<PendingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDrafts, setShowDrafts] = useState(true);
  const [showVerified, setShowVerified] = useState(true);
  const [showPending, setShowPending] = useState(true);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(OSM_CONFIG.defaultCenter);
  
  const isFieldAgent = role === 'field_agent';
  const { user } = useAuth();
  const { isOnline } = useOffline();

  // Captures still on the phone, waiting for a connection (src/lib/captureQueue.ts)
  const [onPhone, setOnPhone] = useState<OfflineAddress[]>([]);
  useEffect(() => {
    if (!user) return;
    const load = async () => setOnPhone(await waitingCaptures(user.id));
    load();
    return onCaptureQueueChange(load);
  }, [user]);

  // Saving the map of the area on screen, for use without a connection
  const mapRef = useRef<L.Map | null>(null);
  const handleMap = useCallback((map: L.Map) => { mapRef.current = map; }, []);
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
  const [savedTiles, setSavedTiles] = useState(0);
  useEffect(() => { savedTileCount().then(setSavedTiles); }, []);
  const saveArea = async () => {
    const map = mapRef.current;
    if (!map || saving) return;
    const b = map.getBounds();
    try {
      const result = await saveAreaMap(
        { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() },
        (done, total) => setSaving({ done, total }),
      );
      if (result.failed) toast.warning(t('fieldMap.offlineMap.partly', { count: result.failed }));
      else if (result.shrunk) toast.success(t('fieldMap.offlineMap.savedCentre', { km: Math.max(1, result.sideKm) }));
      else toast.success(t('fieldMap.offlineMap.saved'));
    } catch {
      toast.error(t('fieldMap.offlineMap.failed'));
    } finally {
      setSaving(null);
      setSavedTiles(await savedTileCount());
    }
  };

  // Get geographical scope from role metadata
  const geographicScope = (areaOfRoles(scopesByRole, FIELD_AGENT_ROLES, ['region', 'province', 'city']) ?? undefined);
  const isNationalScope = !geographicScope || !geographicScope.scope_value || 
    geographicScope.scope_value === 'national' || geographicScope.scope_value === 'National';

  // Fetch addresses
  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('addresses')
        .select('id, latitude, longitude, street, neighbourhood, landmark, city, region, country, verified, address_type, uac')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);

      // Apply geographic scope filter
      if (!isNationalScope && geographicScope) {
        if (geographicScope.scope_type === 'city') {
          query = query.ilike('city', geographicScope.scope_value);
        } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
          query = query.ilike('region', geographicScope.scope_value);
        }
      }

      const { data, error } = await query.limit(500);
      
      if (error) throw error;
      setAddresses(data || []);
      
      // Center map on first address if available
      if (data && data.length > 0) {
        setMapCenter([data[0].latitude, data[0].longitude]);
      }
      
      // Fetch pending submissions for field agents
      if (isFieldAgent) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: pendingData, error: pendingError } = await supabase
            .from('address_requests')
            .select('id, latitude, longitude, street, neighbourhood, landmark, city, region, country, status, address_type')
            .eq('requester_id', user.id)
            .eq('status', 'pending')
            .not('latitude', 'is', null)
            .not('longitude', 'is', null);
          
          if (!pendingError && pendingData) {
            setPendingSubmissions(pendingData);
            // If no addresses but has pending, center on first pending
            const first = pendingData[0];
            if ((!data || data.length === 0) && first?.latitude != null && first.longitude != null) {
              setMapCenter([first.latitude, first.longitude]);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
      toast.error(t('fieldMap.failedToLoadAddresses'));
    } finally {
      setLoading(false);
    }
  }, [geographicScope, isNationalScope, isFieldAgent, t]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // Get current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(t('fieldMap.geolocationNotSupported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation: [number, number] = [
          position.coords.latitude,
          position.coords.longitude
        ];
        setUserLocation(newLocation);
        toast.success(t('fieldMap.locationFound', 'Location found'));
      },
      (error) => {
        console.error('Error getting location:', {
          code: error.code,
          message: error.message
        });
        
        let errorMessage = t('fieldMap.unableToGetLocation');
        if (error.code === 1) {
          errorMessage = t('fieldMap.locationPermissionDenied');
        } else if (error.code === 3) {
          errorMessage = t('fieldMap.locationTimeout');
        }
        toast.error(errorMessage);
      },
      // Satellite GPS also works without a connection
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
    );
  };

  // Filter addresses based on toggle states
  const filteredAddresses = addresses.filter(addr => {
    if (addr.verified && !showVerified) return false;
    if (!addr.verified && !showDrafts) return false;
    return true;
  });

  // Statistics
  const stats = {
    drafts: addresses.filter(a => !a.verified).length,
    verified: addresses.filter(a => a.verified).length,
    pending: pendingSubmissions.length,
    total: addresses.length + pendingSubmissions.length
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-muted rounded-lg">
        <p className="text-muted-foreground">{t('fieldMap.loadingGoogleMaps')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold">{t('fieldMap.title')}</h3>
          <Badge variant="outline" className="text-xs">
            OpenStreetMap
          </Badge>
          {!isNationalScope && geographicScope && (
            <Badge variant="secondary" className="text-xs">
              {t('fieldMap.scope')}: {geographicScope.scope_value}
            </Badge>
          )}
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="show-drafts"
                checked={showDrafts}
                onCheckedChange={setShowDrafts}
              />
              <Label htmlFor="show-drafts" className="text-sm">
                {t('fieldMap.showDrafts')}
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="show-verified"
                checked={showVerified}
                onCheckedChange={setShowVerified}
              />
              <Label htmlFor="show-verified" className="text-sm">
                {t('fieldMap.showVerified')}
              </Label>
            </div>
            {isFieldAgent && (
              <div className="flex items-center gap-2">
                <Switch
                  id="show-pending"
                  checked={showPending}
                  onCheckedChange={setShowPending}
                />
                <Label htmlFor="show-pending" className="text-sm">
                  {t('fieldMap.showPending', 'My Pending')}
                </Label>
              </div>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" size="sm" onClick={getCurrentLocation}>
                <Navigation className="h-4 w-4 mr-1" />
                {t('fieldMap.myLocation')}
              </Button>
              <Button variant="outline" size="sm" onClick={fetchAddresses}>
                <RefreshCw className="h-4 w-4 mr-1" />
                {t('fieldMap.refresh')}
              </Button>
              {canSaveMaps() && (
                <Button variant="outline" size="sm" onClick={saveArea} disabled={!isOnline || !!saving} data-testid="save-area-map">
                  {saving ? <RefreshCw className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
                  {saving ? t('fieldMap.offlineMap.saving', { done: saving.done, total: saving.total }) : t('fieldMap.offlineMap.save')}
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <CloudOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {isOnline ? t('fieldMap.offlineMap.help') : t('fieldMap.offlineMap.offlineNow')}
              {savedTiles > 0 && <> {t('fieldMap.offlineMap.savedCount', { count: savedTiles })}</>}
            </span>
          </p>
        </CardContent>
      </Card>

      {/* Map */}
      <div className="relative h-[500px] rounded-lg overflow-hidden border">
        <MapContainer
          center={mapCenter}
          zoom={12}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution={OSM_CONFIG.attribution}
            url={OSM_CONFIG.tileLayer} crossOrigin="anonymous"
          />
          <MapController center={mapCenter} userLocation={userLocation} />
          <MapHandle onMap={handleMap} />
          
          {/* User location circle */}
          {userLocation && (
            <Circle
              center={userLocation}
              radius={100}
              pathOptions={{ 
                color: OSM_CONFIG.markerColors.userLocation,
                fillColor: OSM_CONFIG.markerColors.userLocation,
                fillOpacity: 0.2
              }}
            />
          )}
          
          {/* User location marker */}
          {userLocation && (
            <Marker
              position={userLocation}
              icon={createLeafletIcon(OSM_CONFIG.markerColors.userLocation, 20)}
            >
              <Popup>{t('fieldMap.yourLocation', 'Your Location')}</Popup>
            </Marker>
          )}
          
          {/* Address markers */}
          {filteredAddresses.map((address) => (
            <Marker
              key={address.id}
              position={[address.latitude, address.longitude]}
              icon={createLeafletIcon(getMarkerColor(address), 24)}
            >
              <Popup>
                <div className="p-1 min-w-[180px]">
                  <p className="font-medium text-sm">{formatPlace(address)}</p>
                  <p className="text-xs text-muted-foreground">
                    {address.city}, {address.region}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    UAC: {address.uac}
                  </p>
                  <Badge 
                    variant={address.verified ? 'default' : 'secondary'}
                    className="mt-2"
                  >
                    {address.verified ? t('fieldMap.verified') : t('fieldMap.draft')}
                  </Badge>
                </div>
              </Popup>
            </Marker>
          ))}
          
          {/* Pending submission markers for field agents */}
          {isFieldAgent && showPending && pendingSubmissions.filter((s) => s.latitude != null && s.longitude != null).map((submission) => (
            <Marker
              key={`pending-${submission.id}`}
              position={[submission.latitude!, submission.longitude!]}
              icon={createLeafletIcon('#f59e0b', 24)}
            >
              <Popup>
                <div className="p-1 min-w-[180px]">
                  <p className="font-medium text-sm">{formatPlace(submission)}</p>
                  <p className="text-xs text-muted-foreground">
                    {submission.city}, {submission.region}
                  </p>
                  <Badge variant="outline" className="mt-2 border-amber-500 text-amber-600">
                    {t('fieldMap.pendingReview', 'Pending Review')}
                  </Badge>
                </div>
              </Popup>
            </Marker>
          ))}
          {/* Captures still on the phone */}
          {onPhone.filter((c) => Number.isFinite(c.latitude) && Number.isFinite(c.longitude)).map((c) => (
            <Marker key={`phone-${c.id}`} position={[c.latitude, c.longitude]} icon={createLeafletIcon('#64748b', 24)}>
              <Popup>
                <div className="p-1 min-w-[180px]">
                  <p className="font-medium text-sm">{formatPlace(c)}</p>
                  <p className="text-xs text-muted-foreground">{c.city}, {c.region}</p>
                  <Badge variant="outline" className="mt-2">{t('fieldMap.offlineMap.notSent')}</Badge>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Legend */}
        <Card className="absolute bottom-4 left-4 z-[1000] bg-background/95 backdrop-blur-sm">
          <CardContent className="py-2 px-3 space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: OSM_CONFIG.markerColors.verified }}
              />
              <span>{t('fieldMap.verified')}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: OSM_CONFIG.markerColors.draft }}
              />
              <span>{t('fieldMap.drafts')}</span>
            </div>
            {isFieldAgent && (
              <div className="flex items-center gap-2 text-xs">
                <div 
                  className="w-3 h-3 rounded-full bg-amber-500"
                />
                <span>{t('fieldMap.pending', 'Pending')}</span>
              </div>
            )}
            {onPhone.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <div className="w-3 h-3 rounded-full bg-slate-500" />
                <span>{t('fieldMap.offlineMap.notSent')}</span>
              </div>
            )}
            {userLocation && (
              <div className="flex items-center gap-2 text-xs">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: OSM_CONFIG.markerColors.userLocation }}
                />
                <span>{t('fieldMap.yourLocation', 'You')}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{t('fieldMap.drafts')}: <strong>{stats.drafts}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-green-500" />
              <span>{t('fieldMap.verified')}: <strong>{stats.verified}</strong></span>
            </div>
            {isFieldAgent && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-amber-500" />
                <span>{t('fieldMap.pending', 'Pending')}: <strong>{stats.pending}</strong></span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span>{t('fieldMap.total')}: <strong>{stats.total}</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
