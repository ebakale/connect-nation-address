// Emergency type, caller and location details.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, User, MessageSquare, AlertTriangle, Navigation } from 'lucide-react';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';
import { formatUnit } from '@/lib/units';

export const EmergencyInfoCard = ({ view }: { view: IncidentDetailDialogContext }) => {
  const { incident, reporterInfo, sensitive, t } = view;
  // Plain fields when the report has them, otherwise the decrypted ones
  const message = incident.incident_message || sensitive?.message;
  const contact = incident.reporter_contact_info || reporterInfo.contact || sensitive?.contact_info;
  const latitude = incident.location_latitude ?? sensitive?.latitude ?? null;
  const longitude = incident.location_longitude ?? sensitive?.longitude ?? null;
  const hasCoordinates = latitude != null && longitude != null;
  return (
    <Card className="border-destructive/20 bg-destructive/5">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          {t('incidentDetails.emergencyInformation')}
        </CardTitle>
        <CardDescription>
          {t('incidentDetails.criticalIncidentDetails')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
      {message && (
        <div>
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            {t('incidentDetails.emergencyMessage')}
          </label>
          <p className="mt-1 p-3 bg-white rounded border">{message}</p>
        </div>
      )}

      {/* Reporter Information */}
      {(incident.reporter_name || incident.reporter_email || reporterInfo.name || reporterInfo.email || contact) && (
        <div>
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <User className="h-4 w-4" />
            {t('incidentDetails.reporterInformation')}
          </label>
          <div className="mt-1 space-y-1">
             {(incident.reporter_name || reporterInfo.name) && (
               <p className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                 <span className="text-sm font-medium shrink-0">{t('incidentDetails.name')}:</span>
                 <span className="break-words">{incident.reporter_name || reporterInfo.name}</span>
               </p>
             )}
             {(incident.reporter_email || reporterInfo.email) && (
               <p className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                 <span className="text-sm font-medium shrink-0">{t('incidentDetails.email')}:</span>
                 <span className="font-mono text-xs sm:text-sm break-all overflow-hidden">{incident.reporter_email || reporterInfo.email}</span>
               </p>
             )}
             {contact && (
               <p className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                 <span className="text-sm font-medium shrink-0">{t('incidentDetails.contact')}:</span>
                 <span className="font-mono text-xs sm:text-sm break-all overflow-hidden">{contact}</span>
               </p>
             )}
          </div>
        </div>
      )}

      {(hasCoordinates || incident.incident_uac || incident.location_address || incident.city) && (
        <div>
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            {t('incidentDetails.emergencyLocation')}
          </label>
          <div className="mt-1 space-y-3">
             {/* Primary: UAC */}
             {incident.incident_uac && (
               <div className="bg-primary/5 border border-primary/20 p-3 rounded-lg">
                 <p className="text-xs font-medium text-primary mb-1">{t('incidentDetails.unifiedAddressCode')}</p>
                 <p className="font-mono text-xs sm:text-sm lg:text-base font-semibold text-primary break-all overflow-hidden">{incident.incident_uac}</p>
                 {incident.incident_unit && <p className="mt-1 text-sm font-semibold sm:text-base">{formatUnit(incident.incident_unit, t)}</p>}
               </div>
             )}

            {/* Secondary: Structured Address (if available) */}
            {(incident.street || incident.city || incident.region || incident.country) && (
              <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg">
                <p className="text-xs font-medium text-gray-600 mb-2">{t('incidentDetails.addressInformation')}</p>
                 <div className="space-y-1 text-sm">
                   {incident.building && (
                     <p className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                       <span className="font-medium shrink-0">{t('incidentDetails.building')}:</span> 
                       <span className="break-words">{incident.building}</span>
                     </p>
                   )}
                   {incident.street && (
                     <p className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                       <span className="font-medium shrink-0">{t('incidentDetails.street')}:</span> 
                       <span className="break-words">{incident.street}</span>
                     </p>
                   )}
                   {incident.city && (
                     <p className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                       <span className="font-medium shrink-0">{t('incidentDetails.city')}:</span> 
                       <span className="break-words">{incident.city}</span>
                     </p>
                   )}
                   {incident.region && (
                     <p className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                       <span className="font-medium shrink-0">{t('incidentDetails.region')}:</span> 
                       <span className="break-words">{incident.region}</span>
                     </p>
                   )}
                   {incident.country && (
                     <p className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                       <span className="font-medium shrink-0">{t('incidentDetails.country')}:</span> 
                       <span className="break-words">{incident.country}</span>
                     </p>
                   )}
                 </div>
              </div>
            )}

             {/* Coordinates */}
             {hasCoordinates && (
             <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg">
               <p className="text-xs font-medium text-gray-600 mb-1">{t('incidentDetails.gpsCoordinates')}</p>
                <p className="font-mono text-xs break-all overflow-hidden">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
             </div>
             )}

            {/* Described or generated address */}
            {incident.location_address && !incident.street && (
              <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg">
                <p className="text-xs font-medium text-gray-600 mb-1">{t('incidentDetails.generatedAddress')}</p>
                <p className="text-xs sm:text-sm text-muted-foreground break-words overflow-hidden">{incident.location_address}</p>
              </div>
            )}

            {hasCoordinates && (
            <Button 
              size="sm" 
              variant="outline"
              onClick={async () => {
                const dest = `${latitude},${longitude}`;

                try {
                  // Request location permission and get current position
                  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                    if (!('geolocation' in navigator)) {
                      reject(new Error('Geolocation not supported'));
                      return;
                    }

                    navigator.geolocation.getCurrentPosition(
                      resolve,
                      reject,
                      {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 0,
                      }
                    );
                  });

                  const origin = `${position.coords.latitude},${position.coords.longitude}`;

                  // iOS-specific navigation handling
                  const userAgent = navigator.userAgent || navigator.vendor;
                  if (/iPad|iPhone|iPod/.test(userAgent)) {
                    // Use Apple Maps on iOS
                    const appleUrl = `maps://maps.apple.com/?saddr=${origin}&daddr=${dest}`;
                    try {
                      window.location.href = appleUrl;
                    } catch (error) {
                      // Fallback to web maps
                      const webUrl = `https://maps.apple.com/?saddr=${origin}&daddr=${dest}`;
                      window.location.href = webUrl;
                    }
                  } else {
                    // Use Google Maps for other platforms
                    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}`;
                    window.open(url, '_blank');
                  }

                } catch (error) {
                  // Fallback: open with destination only
                  const userAgent = navigator.userAgent || navigator.vendor;
                  if (/iPad|iPhone|iPod/.test(userAgent)) {
                    const appleUrl = `maps://maps.apple.com/?daddr=${dest}`;
                    try {
                      window.location.href = appleUrl;
                    } catch (error) {
                      window.location.href = `https://maps.apple.com/?daddr=${dest}`;
                    }
                  } else {
                    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
                    window.open(url, '_blank');
                  }
                }
               }}
               className="w-full text-xs sm:text-sm"
             >
               <Navigation className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
               {t('incidentDetails.navigate')}
             </Button>
            )}
          </div>
        </div>
      )}
      </CardContent>
    </Card>
  );
};
