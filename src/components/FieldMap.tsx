/// <reference types="google.maps" />
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Navigation, Layers, Target, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { loadGoogleMaps } from '@/services/googleMapsService';
import { useTranslation } from 'react-i18next';
import { formatPlace } from '@/lib/addressPlace';
import { escapeHtml } from '@/lib/safeHtml';
import { useSaveAreaMap } from '@/components/SaveAreaMap';

import { FIELD_AGENT_ROLES, areaOfRoles } from '@/lib/roleArea';
interface FieldAddress {
  id: string;
  latitude: number;
  longitude: number;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building?: string | null;
  city: string;
  region: string;
  verified: boolean;
  public: boolean;
  address_type: string;
  created_at: string;
}

interface FieldMapProps {
  onClose?: () => void;
}

const FieldMap = ({ onClose }: FieldMapProps) => {
  const { user } = useAuth();
  const { scopesByRole } = useUserRole();
  const { t } = useTranslation(['dashboard']);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [addresses, setAddresses] = useState<FieldAddress[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDrafts, setShowDrafts] = useState(true);
  const [showVerified, setShowVerified] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [googleMapsApiKey, setGoogleMapsApiKey] = useState<string>("");
  const [isApiReady, setIsApiReady] = useState(false);
  // 'missing' only when the server answered without a key; a failed request is not that
  const [keyProblem, setKeyProblem] = useState<'missing' | 'unreachable' | null>(null);
  const markers = useRef<google.maps.Marker[]>([]);
  const { saveButton, helpLine } = useSaveAreaMap(() => {
    const b = map.current?.getBounds();
    if (!b) return null;
    const ne = b.getNorthEast(), sw = b.getSouthWest();
    return { south: sw.lat(), west: sw.lng(), north: ne.lat(), east: ne.lng() };
  });

  // Get geographical scope from role metadata
  const geographicScope = (areaOfRoles(scopesByRole, FIELD_AGENT_ROLES, ['region', 'province', 'city']) ?? undefined);

  const fetchGoogleMapsApiKey = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-google-maps-token');
      if (error) throw error;
      if (!data?.apiKey) {
        setKeyProblem('missing');
        return;
      }
      setGoogleMapsApiKey(data.apiKey);
      setIsApiReady(true);
      setKeyProblem(null);
    } catch (error) {
      console.error('Error fetching Google Maps API key:', error);
      setKeyProblem('unreachable');
      toast.error(t('dashboard:fieldMap.failedToLoadMap'));
    }
  };

  const fetchAddresses = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('addresses')
        .select('*')
        .order('created_at', { ascending: false });

      // Filter by geographic scope
      if (geographicScope) {
        if (geographicScope.scope_type === 'city') {
          query = query.ilike('city', geographicScope.scope_value);
        } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
          query = query.ilike('region', geographicScope.scope_value);
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      setAddresses(data || []);
    } catch (error) {
      console.error('Error fetching addresses:', error);
      toast.error(t('dashboard:fieldMap.failedToLoadAddresses'));
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingRequests = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('address_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      // Filter by geographic scope
      if (geographicScope) {
        if (geographicScope.scope_type === 'city') {
          query = query.ilike('city', geographicScope.scope_value);
        } else if (geographicScope.scope_type === 'region' || geographicScope.scope_type === 'province') {
          query = query.ilike('region', geographicScope.scope_value);
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      setPendingRequests(data || []);
    } catch (error) {
      console.error('Error fetching pending requests:', error);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location = { lat: latitude, lng: longitude };
          setUserLocation(location);
          
          if (map.current) {
            map.current.panTo(location);
            map.current.setZoom(14);
          }
        },
        (error) => {
          console.error('Error getting location:', {
            code: error.code,
            message: error.message,
            PERMISSION_DENIED: error.code === 1,
            POSITION_UNAVAILABLE: error.code === 2,
            TIMEOUT: error.code === 3
          });
          
          let errorMessage = t('dashboard:fieldMap.unableToGetLocation');
          if (error.code === 1) {
            errorMessage = t('dashboard:fieldMap.locationPermissionDenied');
          } else if (error.code === 3) {
            errorMessage = t('dashboard:fieldMap.locationTimeout');
          }
          toast.error(errorMessage);
        }
      );
    } else {
      toast.error(t('dashboard:fieldMap.geolocationNotSupported'));
    }
  };

  const initializeMap = async () => {
    if (!mapContainer.current || map.current) return;

    try {
      // Check if Google Maps is already loaded (by useMapProvider hook or elsewhere)
      const googleMapsAvailable = typeof google !== 'undefined' && google.maps && google.maps.Map;
      
      if (googleMapsAvailable) {
        console.log('Using already loaded Google Maps');
      } else if (googleMapsApiKey) {
        // Load Google Maps via Loader if not already loaded
        await loadGoogleMaps(googleMapsApiKey);
      } else {
        // No API key and no pre-loaded Google Maps
        console.warn('Google Maps not available');
        return;
      }

      // Default to Malabo, Equatorial Guinea if no user location
      const defaultCenter = { lat: 3.7518, lng: 8.7832 };
      
      map.current = new google.maps.Map(mapContainer.current, {
        center: userLocation || defaultCenter,
        zoom: userLocation ? 14 : 10,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        zoomControl: true
      });

      console.log('Google Maps initialized for field map');
      addMarkersToMap();

    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      toast.error(t('dashboard:fieldMap.failedToInitializeMap'));
    }
  };

  const addMarkersToMap = () => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.setMap(null));
    markers.current = [];

    // Filter addresses based on toggle settings
    const filteredAddresses = addresses.filter(address => {
      if (address.verified && address.public) return showVerified;
      if (!address.verified || !address.public) return showDrafts;
      return true;
    });

    // Add verified address markers
    filteredAddresses.forEach((address) => {
      const isDraft = !address.verified || !address.public;
      
      const marker = new google.maps.Marker({
        position: { lat: address.latitude, lng: address.longitude },
        map: map.current,
        title: `${formatPlace(address)}${address.building ? `, ${address.building}` : ''}`,
        icon: {
          url: `data:image/svg+xml,${encodeURIComponent(`
            <svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">
              <circle cx="15" cy="15" r="12" fill="${isDraft ? '#f59e0b' : '#10b981'}" stroke="white" stroke-width="3"/>
              <circle cx="15" cy="15" r="6" fill="white"/>
            </svg>
          `)}`,
          scaledSize: new google.maps.Size(30, 30),
          anchor: new google.maps.Point(15, 15)
        }
      });

      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 8px;">
            <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">
              ${escapeHtml(`${formatPlace(address)}${address.building ? `, ${address.building}` : ''}`)}
            </h3>
            <p style="font-size: 12px; color: #666; margin-bottom: 4px;">
              ${escapeHtml(`${address.city}, ${address.region}`)}
            </p>
            <div style="display: flex; gap: 4px; margin-bottom: 4px;">
              <span style="
                display: inline-block; 
                padding: 2px 6px; 
                font-size: 10px; 
                border-radius: 4px;
                 background: ${isDraft ? '#fef3c7' : '#d1fae5'};
                 color: ${isDraft ? '#92400e' : '#065f46'};
               ">
                 ${isDraft ? t('dashboard:fieldMap.draft') : t('dashboard:fieldMap.verified')}
              </span>
              <span style="
                display: inline-block; 
                padding: 2px 6px; 
                font-size: 10px; 
                border-radius: 4px;
                background: #dbeafe;
                color: #1e40af;
              ">
                ${escapeHtml((() => { const v = address.address_type || ''; const cleaned = v.replace(/[{}]/g,'').trim(); return (!v || v.includes('{{') || v.includes('}}') || cleaned.toLowerCase() === 'type' || cleaned === '') ? 'unknown' : cleaned; })())}
              </span>
            </div>
             <p style="font-size: 10px; color: #999; margin: 0;">
               ${t('dashboard:fieldMap.createdOn', { date: new Date(address.created_at).toLocaleDateString() })}
            </p>
          </div>
        `
      });

      marker.addListener('click', () => {
        infoWindow.open(map.current, marker);
      });

      markers.current.push(marker);
    });

    // Add pending request markers (orange color)
    if (showDrafts) {
      pendingRequests.forEach((request) => {
        if (!request.latitude || !request.longitude) return;
        
        const marker = new google.maps.Marker({
          position: { lat: Number(request.latitude), lng: Number(request.longitude) },
          map: map.current,
          title: `${formatPlace(request)}${request.building ? `, ${request.building}` : ''} (${t('dashboard:fieldMap.pending')})`,
          icon: {
            url: `data:image/svg+xml,${encodeURIComponent(`
              <svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">
                <circle cx="15" cy="15" r="12" fill="#ea580c" stroke="white" stroke-width="3"/>
                <circle cx="15" cy="15" r="6" fill="white"/>
              </svg>
            `)}`,
            scaledSize: new google.maps.Size(30, 30),
            anchor: new google.maps.Point(15, 15)
          }
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 8px;">
              <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">
                ${escapeHtml(`${formatPlace(request)}${request.building ? `, ${request.building}` : ''}`)}
              </h3>
              <p style="font-size: 12px; color: #666; margin-bottom: 4px;">
                ${escapeHtml(`${request.city}, ${request.region}`)}
              </p>
              <div style="display: flex; gap: 4px; margin-bottom: 4px;">
                <span style="
                  display: inline-block; 
                  padding: 2px 6px; 
                  font-size: 10px; 
                  border-radius: 4px;
                  background: #fed7aa;
                  color: #9a3412;
                ">
                  ${t('dashboard:fieldMap.pending')}
                </span>
                <span style="
                  display: inline-block; 
                  padding: 2px 6px; 
                  font-size: 10px; 
                  border-radius: 4px;
                  background: #dbeafe;
                  color: #1e40af;
                ">
                  ${escapeHtml(request.address_type || 'unknown')}
                </span>
              </div>
              <p style="font-size: 10px; color: #999; margin: 0;">
                ${t('dashboard:fieldMap.createdOn', { date: new Date(request.created_at).toLocaleDateString() })}
              </p>
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map.current, marker);
        });

        markers.current.push(marker);
      });
    }
  };

  const refreshMap = () => {
    addMarkersToMap();
  };

  useEffect(() => {
    fetchGoogleMapsApiKey();
    fetchAddresses();
    fetchPendingRequests();
    // Auto-request location on mount
    getCurrentLocation();
  }, [user, geographicScope]);

  // Delayed map initialization to ensure container is mounted
  useEffect(() => {
    const timer = setTimeout(() => {
      const googleMapsAvailable = typeof google !== 'undefined' && google.maps && google.maps.Map;
      if ((googleMapsAvailable || isApiReady) && mapContainer.current && !map.current) {
        initializeMap();
      }
    }, 100);
    
    return () => clearTimeout(timer);
  }, [isApiReady, loading]);

  // Re-initialize map if user location changes and map exists
  useEffect(() => {
    if (userLocation && map.current) {
      map.current.panTo(userLocation);
      map.current.setZoom(14);
    }
  }, [userLocation]);

  useEffect(() => {
    refreshMap();
  }, [addresses, pendingRequests, showDrafts, showVerified]);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">{t('dashboard:fieldMap.fieldMap')}</h2>
          <p className="text-muted-foreground">
            {t('dashboard:fieldMap.viewAddressesInArea')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {geographicScope && (
            <Badge variant="secondary">
              {t(`dashboard:fieldMap.${geographicScope.scope_type}`)}: {geographicScope.scope_value}
            </Badge>
          )}
          {onClose && (
            <Button variant="outline" size="sm" onClick={onClose}>
              <X className="h-4 w-4 mr-2" />
              {t('dashboard:fieldMap.close')}
            </Button>
          )}
        </div>
      </div>

      {!isApiReady && keyProblem === 'missing' && (
        <Alert>
          <AlertTitle>{t('dashboard:fieldMap.mapNotConfigured')}</AlertTitle>
          <AlertDescription>
            {t('dashboard:fieldMap.addGoogleMapsApiKey')}
          </AlertDescription>
        </Alert>
      )}
      {!isApiReady && keyProblem === 'unreachable' && (
        <Alert>
          <AlertTitle>{t('dashboard:fieldMap.failedToLoadMap')}</AlertTitle>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            {t('dashboard:fieldMap.mapControls')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <Switch
                id="show-drafts"
                checked={showDrafts}
                onCheckedChange={setShowDrafts}
              />
              <Label htmlFor="show-drafts" className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                {t('dashboard:fieldMap.showDrafts')}
              </Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="show-verified"
                checked={showVerified}
                onCheckedChange={setShowVerified}
              />
              <Label htmlFor="show-verified" className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                {t('dashboard:fieldMap.showVerified')}
              </Label>
            </div>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={getCurrentLocation}
              className="flex items-center gap-2"
            >
              <Navigation className="h-4 w-4" />
              {t('dashboard:fieldMap.myLocation')}
            </Button>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchAddresses}
              className="flex items-center gap-2"
            >
              <Target className="h-4 w-4" />
              {t('dashboard:fieldMap.refresh')}
            </Button>
            {saveButton}
          </div>
          {helpLine}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10 rounded-lg">
              <div className="text-lg">{t('dashboard:fieldMap.loadingGoogleMaps')}</div>
            </div>
          )}
          <div 
            ref={mapContainer} 
            className="w-full h-96 md:h-[500px] rounded-lg"
            style={{ minHeight: '400px' }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard:fieldMap.statistics')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-orange-600">
                {pendingRequests.length}
              </div>
              <div className="text-sm text-muted-foreground">{t('dashboard:fieldMap.pending')}</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {addresses.filter(a => a.verified && a.public).length}
              </div>
              <div className="text-sm text-muted-foreground">{t('dashboard:fieldMap.verified')}</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">
                {addresses.length}
              </div>
              <div className="text-sm text-muted-foreground">{t('dashboard:fieldMap.total')}</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gold truncate max-w-[120px]" title={geographicScope?.scope_value || t('dashboard:fieldMap.national')}>
                {geographicScope ? geographicScope.scope_value : t('dashboard:fieldMap.national')}
              </div>
              <div className="text-sm text-muted-foreground">
                {geographicScope 
                  ? t(`dashboard:fieldMap.${geographicScope.scope_type}`) 
                  : t('dashboard:fieldMap.scope')}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FieldMap;