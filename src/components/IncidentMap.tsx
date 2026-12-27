/// <reference types="google.maps" />
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { placeCenter, samePlace } from '@/lib/places';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navigation, Layers, AlertTriangle } from 'lucide-react';
import { 
  createMapLoader, 
  initializeGoogleMaps, 
  createStandardMap, 
  createMapTypeToggle,
  MAP_CONFIG
} from '@/lib/mapConfig';

interface EmergencyIncident {
  id: string;
  incident_number: string;
  emergency_type: string;
  priority_level: number;
  status: string;
  reported_at: string;
  language_code?: string | null;
  location_latitude?: number | null;
  location_longitude?: number | null;
  incident_uac?: string | null;
  location_address?: string | null;
  city?: string | null;
}

interface MapUnit {
  id: string;
  unit_code: string;
  unit_name: string;
  status: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  location_updated_at?: string | null;
}

interface IncidentMapProps {
  incidents: EmergencyIncident[];
  selectedIncident: EmergencyIncident | null;
  /** A marker was clicked */
  onSelectIncident: (incident: EmergencyIncident) => void;
  /** "View details" in a marker's window; without it, the same as selecting */
  onOpenIncident?: (incident: EmergencyIncident) => void;
  /** Units to show with their last known position */
  units?: MapUnit[];
  /** The town the person works in: the map opens there */
  focusCity?: string | null;
}

// Default center using unified configuration
const DEFAULT_CENTER = MAP_CONFIG.defaultCenter;

const IncidentMap = ({ incidents, selectedIncident, onSelectIncident, onOpenIncident, units, focusCity }: IncidentMapProps) => {
  const { t, i18n } = useTranslation(['emergency', 'common']);
  const mapContainer = useRef<HTMLDivElement>(null);
  // One window at a time; the latest callbacks for the window's button
  const infoWindow = useRef<google.maps.InfoWindow | null>(null);
  const openRef = useRef(onOpenIncident ?? onSelectIncident);
  openRef.current = onOpenIncident ?? onSelectIncident;
  // The centre of the person's town or region (src/lib/places.ts)
  const cityCenter = placeCenter(focusCity);
  const map = useRef<google.maps.Map | null>(null);
  const [googleMapsApiKey, setGoogleMapsApiKey] = useState<string>('');
  const [isApiReady, setIsApiReady] = useState(false);
  const [apiError, setApiError] = useState<string>('');
  const markers = useRef<google.maps.Marker[]>([]);
  const unitMarkers = useRef<google.maps.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);

  // Fetch Google Maps API key using unified configuration
  useEffect(() => {
    const fetchGoogleMapsApiKey = async () => {
      try {
        const apiKey = await createMapLoader();
        setGoogleMapsApiKey(apiKey);
        setIsApiReady(true);
      } catch (error) {
        console.error('Error fetching Google Maps API key:', error);
        setApiError(t('emergency:incidentMap.keyFailed'));
      }
    };
    
    fetchGoogleMapsApiKey();
  }, []);

  const getPriorityColor = (priority: number): string => {
    return MAP_CONFIG.markers.priorityColors[priority as keyof typeof MAP_CONFIG.markers.priorityColors] || MAP_CONFIG.markers.priorityColors[5];
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'reported': return '#ef4444'; // red
      case 'dispatched': return '#f97316'; // orange
      case 'responding': return '#3b82f6'; // blue
      case 'on_scene': return '#8b5cf6'; // purple
      case 'resolved': return '#22c55e'; // green
      case 'closed': return '#6b7280'; // gray
      default: return '#6b7280';
    }
  };

  const clearMarkers = () => {
    markers.current.forEach(marker => marker.setMap(null));
    markers.current = [];
  };

  const addIncidentMarkers = () => {
    if (!map.current) return;

    clearMarkers();

    incidents.forEach((incident) => {
      if (!incident.location_latitude || !incident.location_longitude) return;

      const marker = new google.maps.Marker({
        position: {
          lat: incident.location_latitude,
          lng: incident.location_longitude
        },
        map: map.current,
        title: `${incident.incident_number} - ${incident.emergency_type.replace(/_/g, ' ').toUpperCase()}`,
        icon: {
          url: `data:image/svg+xml,${encodeURIComponent(`
            <svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
              <circle cx="10" cy="10" r="8" fill="${getPriorityColor(incident.priority_level)}" stroke="white" stroke-width="3"/>
              ${incident.priority_level <= 2 ? `
                <circle cx="10" cy="10" r="12" fill="none" stroke="${getPriorityColor(incident.priority_level)}" stroke-width="1" opacity="0.3">
                  <animate attributeName="r" values="8;16;8" dur="2s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite"/>
                </circle>
              ` : ''}
            </svg>
          `)}`,
          scaledSize: new google.maps.Size(20, 20),
          anchor: new google.maps.Point(10, 10)
        }
      });

      marker.addListener('click', () => {
        infoWindow.current?.close();
        infoWindow.current = new google.maps.InfoWindow({ content: popupFor(incident), maxWidth: 300 });
        infoWindow.current.open({ map: map.current, anchor: marker });
        onSelectIncident(incident);
      });

      // Add hover effects
      marker.addListener('mouseover', () => {
        marker.setIcon({
          url: `data:image/svg+xml,${encodeURIComponent(`
            <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" fill="${getPriorityColor(incident.priority_level)}" stroke="white" stroke-width="3"/>
            </svg>
          `)}`,
          scaledSize: new google.maps.Size(24, 24),
          anchor: new google.maps.Point(12, 12)
        });
      });

      marker.addListener('mouseout', () => {
        marker.setIcon({
          url: `data:image/svg+xml,${encodeURIComponent(`
            <svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
              <circle cx="10" cy="10" r="8" fill="${getPriorityColor(incident.priority_level)}" stroke="white" stroke-width="3"/>
            </svg>
          `)}`,
          scaledSize: new google.maps.Size(20, 20),
          anchor: new google.maps.Point(10, 10)
        });
      });

      markers.current.push(marker);
    });

    // Open on the person's town: its incidents, else its centre; without a town, all incidents
    const mine = focusCity ? incidents.filter((i) => samePlace(i.city, focusCity)) : incidents;
    const located = (list: EmergencyIncident[]) => list.filter((i) => i.location_latitude && i.location_longitude);
    if (focusCity && located(mine).length === 0 && cityCenter) {
      map.current.setCenter(cityCenter);
      map.current.setZoom(13);
      return;
    }
    const shown = focusCity && located(mine).length > 0 ? mine : incidents;
    if (shown.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      shown.forEach(incident => {
        if (incident.location_latitude && incident.location_longitude) {
          bounds.extend(new google.maps.LatLng(incident.location_latitude, incident.location_longitude));
        }
      });
      
      // Only fit bounds if we have valid coordinates
      if (!bounds.isEmpty()) {
        map.current!.fitBounds(bounds);
        // Set max zoom to prevent too much zoom on single incident
        if (located(shown).length === 1) {
          google.maps.event.addListenerOnce(map.current!, 'bounds_changed', () => {
            if (map.current!.getZoom()! > 15) {
              map.current!.setZoom(15);
            }
          });
        }
      }
    }
  };

  const initializeMap = async () => {
    if (!mapContainer.current || !googleMapsApiKey) return;

    try {
      await initializeGoogleMaps(googleMapsApiKey);

      // Open on the person's area, never on a default town
      map.current = createStandardMap(mapContainer.current, {
        center: cityCenter ?? DEFAULT_CENTER,
        zoom: cityCenter ? 13 : MAP_CONFIG.defaultZoom,
      });

      console.log('Google Maps loaded successfully for incident map');
      
      // Add incident markers when map loads
      addIncidentMarkers();
      setMapReady(true);

    } catch (error) {
      console.error('Error initializing Google Maps for incidents:', error);
      setApiError(t('emergency:incidentMap.loadFailed'));
    }
  };

  // A marker's window: number, type, priority, status, time and address, and
  // "View details". Built from elements, so an address is always shown as text.
  const popupFor = (incident: EmergencyIncident) => {
    const color = getPriorityColor(incident.priority_level);
    const root = document.createElement('div');
    root.style.cssText = 'padding:2px 4px 4px;min-width:200px;max-width:280px;font:13px/1.4 system-ui,sans-serif;color:#1f2937';
    const line = (text: string, style = '') => {
      const div = document.createElement('div');
      div.textContent = text;
      div.style.cssText = `margin-bottom:4px;${style}`;
      root.appendChild(div);
    };
    const row = (label: string, value: string, valueColor?: string) => {
      const div = document.createElement('div');
      div.style.cssText = 'margin-bottom:3px';
      const b = document.createElement('strong');
      b.textContent = `${label}: `;
      const span = document.createElement('span');
      span.textContent = value;
      if (valueColor) span.style.color = valueColor;
      div.append(b, span);
      root.appendChild(div);
    };
    line(incident.incident_number, `font-weight:600;font-size:14px;color:${color}`);
    row(t('emergency:incidentMap.type'), t(`emergency:emergencyTypeLabels.${incident.emergency_type}`, { defaultValue: incident.emergency_type.replace(/_/g, ' ') }));
    row(t('emergency:incidentMap.priority'), `P${incident.priority_level}`, color);
    row(t('emergency:incidentMap.status'), t(`emergency:statusLabels.${incident.status}`, { defaultValue: incident.status.replace(/_/g, ' ') }), getStatusColor(incident.status));
    row(t('emergency:incidentMap.reported'), new Date(incident.reported_at).toLocaleString(i18n.language));
    if (incident.location_address) row(t('emergency:incidentMap.address'), incident.location_address);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = t('emergency:incidentMap.viewDetails');
    button.style.cssText = `margin-top:8px;width:100%;background:${color};color:#fff;border:0;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600`;
    button.addEventListener('click', () => {
      infoWindow.current?.close();
      openRef.current(incident);
    });
    root.appendChild(button);
    return root;
  };


  useEffect(() => {
    if (isApiReady) {
      initializeMap();
    }

    return () => {
      clearMarkers();
    };
  }, [isApiReady, googleMapsApiKey]);

  // Update markers when incidents change, and open on the town once its centre is known
  useEffect(() => {
    if (map.current && isApiReady) {
      addIncidentMarkers();
    }
  }, [incidents, isApiReady, focusCity]);

  // Units are drawn on their own: they move often, and the map stays where it is
  useEffect(() => {
    if (!map.current || !mapReady) return;
    unitMarkers.current = (units ?? [])
      .filter((u) => u.location_latitude && u.location_longitude)
      .map((u) => new google.maps.Marker({
        map: map.current,
        position: { lat: Number(u.location_latitude), lng: Number(u.location_longitude) },
        title: [
          `${u.unit_code} · ${u.unit_name}`,
          t(`emergency:centre.unitStatus.${u.status}`, { defaultValue: u.status ?? '' }),
          u.location_updated_at && new Date(u.location_updated_at).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }),
        ].filter(Boolean).join(' · '),
        label: { text: u.unit_code, fontSize: '11px', fontWeight: '600', color: '#111827' },
        icon: {
          url: `data:image/svg+xml,${encodeURIComponent(
            `<svg width="64" height="22" viewBox="0 0 64 22" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="62" height="20" rx="4" fill="white" stroke="${u.status === 'available' ? '#16a34a' : '#ea580c'}" stroke-width="2"/></svg>`,
          )}`,
          anchor: new google.maps.Point(32, 11),
        },
      }));
    return () => { unitMarkers.current.forEach((m) => m.setMap(null)); unitMarkers.current = []; };
  }, [units, mapReady, t, i18n.language]);

  const centerOnIncident = () => {
    if (!map.current || !selectedIncident?.location_latitude || !selectedIncident?.location_longitude) return;
    
    map.current.panTo({
      lat: selectedIncident.location_latitude,
      lng: selectedIncident.location_longitude
    });
    map.current.setZoom(16);
  };

  if (!isApiReady) {
    return (
      <Card className="w-full h-[400px] flex items-center justify-center">
        <CardContent className="text-center space-y-4 w-full max-w-md">
          {apiError ? (
            <>
              <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto" />
              <div className="text-sm text-destructive">{apiError}</div>
              <Button onClick={() => window.location.reload()} className="w-full">
                {t('common:buttons.refresh')}
              </Button>
            </>
          ) : (
            <>
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-sm text-muted-foreground">{t('emergency:incidentMap.loading')}</p>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Live Map */}
      <div className="relative w-full h-[55vh] min-h-[360px] rounded-lg overflow-hidden shadow-lg">
        <div ref={mapContainer} className="absolute inset-0" />
      </div>
      
      {/* Map Controls */}
      <div className="flex gap-2">
        <Button 
          size="sm" 
          variant="outline" 
          onClick={centerOnIncident}
          disabled={!selectedIncident?.location_latitude}
        >
          <Navigation className="h-4 w-4 mr-1" />
          {t('emergency:incidentMap.centerOnSelected')}
        </Button>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={() => {
            if (map.current) {
              const toggle = createMapTypeToggle(map.current);
              toggle();
            }
          }}
        >
          <Layers className="h-4 w-4 mr-1" />
          {t('emergency:incidentMap.satellite')}
        </Button>
      </div>

      {/* Legend */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('emergency:incidentMap.legend')}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>{t('emergency:incidentMap.critical')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>{t('emergency:incidentMap.high')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span>{t('emergency:incidentMap.medium')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-primary rounded-full"></div>
              <span>{t('emergency:incidentMap.low')}</span>
            </div>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {t('emergency:incidentMap.help')}
          </div>
        </CardContent>
      </Card>

      {/* Incident Summary */}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className="text-center p-2 bg-red-50 rounded">
          <div className="text-red-600 font-semibold">
            {incidents.filter(i => i.priority_level <= 2).length}
          </div>
          <div className="text-red-500 text-xs">{t('emergency:incidentMap.highPriority')}</div>
        </div>
        <div className="text-center p-2 bg-primary/5 rounded">
          <div className="text-primary font-semibold">
            {incidents.filter(i => !['resolved', 'closed'].includes(i.status)).length}
          </div>
          <div className="text-primary text-xs">{t('emergency:incidentMap.active')}</div>
        </div>
        <div className="text-center p-2 bg-green-50 rounded">
          <div className="text-green-600 font-semibold">
            {incidents.filter(i => i.location_latitude && i.location_longitude).length}
          </div>
          <div className="text-green-500 text-xs">{t('emergency:incidentMap.mapped')}</div>
        </div>
      </div>
    </div>
  );
};

export default IncidentMap;