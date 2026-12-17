import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Camera, Save, Upload, X, Image, SendHorizonal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CameraCapture from "@/components/CameraCapture";
import { useTranslation } from 'react-i18next';
import { AddressPlaceFields } from "@/components/AddressPlaceFields";
import { hasStreetOrLandmark, placeForSaving } from "@/lib/addressPlace";
import { isNetworkError, queueCapture, type CaptureInput } from "@/lib/captureQueue";

import { CITIES_BY_REGION, REGIONS } from '@/lib/places';
interface AddressCaptureFormProps {
  onSave?: () => void;
  onSuccess?: () => void;
  onCancel?: () => void;
  defaultRegion?: string;
  defaultCity?: string;
  initialData?: {
    id?: string;
    country: string;
    region: string;
    city: string;
    street: string | null;
    neighbourhood?: string | null;
    landmark?: string | null;
    building?: string | null;
    address_type: string;
    latitude: number;
    longitude: number;
    description?: string | null;
    photo_url?: string | null;
  };
}

export const AddressCaptureForm = ({ onSave, onSuccess, onCancel, defaultRegion, defaultCity, initialData }: AddressCaptureFormProps) => {
  const { user } = useAuth();
  const { role } = useUserRole();
  const { t } = useTranslation('address');
  
  // Field agents submit requests for review; registrars create directly
  const isFieldAgent = role === 'field_agent';
  const [formData, setFormData] = useState({
    country: initialData?.country || "Equatorial Guinea",
    region: initialData?.region || defaultRegion || "",
    city: initialData?.city || defaultCity || "",
    street: initialData?.street || "",
    neighbourhood: initialData?.neighbourhood || "",
    landmark: initialData?.landmark || "",
    building: initialData?.building || "",
    latitude: initialData?.latitude?.toString() || "",
    longitude: initialData?.longitude?.toString() || "",
    address_type: initialData?.address_type || "residential",
    description: initialData?.description || ""
  });
  
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>(initialData?.photo_url || "");
  const [uploading, setUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [triedToSave, setTriedToSave] = useState(false);

  // The one place list (src/lib/places.ts)
  const regions = REGIONS;
  const citiesByRegion: Record<string, readonly string[]> = CITIES_BY_REGION;

  const availableCities = formData.region ? citiesByRegion[formData.region] || [] : [];

  // UAC generation is now handled by the centralized system

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString()
          }));
          toast({
            title: t('toasts.locationCaptured'),
            description: t('toasts.gpsCoordinatesSet')
          });
        },
        (error) => {
          toast({
            title: t('toasts.locationError'),
            description: t('toasts.couldNotGetLocation'),
            variant: "destructive"
          });
        },
        // Satellite GPS: it works without a connection, where the network's
        // rough position does not
        { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
      );
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: t('toasts.fileTooLarge'),
          description: t('toasts.selectSmallerImage'),
          variant: "destructive"
        });
        return;
      }

      if (!file.type.startsWith('image/')) {
        toast({
          title: t('toasts.invalidFileType'),
          description: t('toasts.selectImageFile'),
          variant: "destructive"
        });
        return;
      }

      setPhoto(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const photoError = useRef<unknown>(null);
  const uploadPhoto = async (): Promise<string | null> => {
    photoError.current = null;
    if (!photo || !user) return null;

    setUploading(true);
    try {
      const fileExt = photo.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('address-photos')
        .upload(fileName, photo);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('address-photos')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      photoError.current = error;
      // A field agent who lost the connection keeps the capture on the phone (handleSubmit)
      if (isFieldAgent && !initialData?.id && isNetworkError(error)) return null;
      toast({
        title: t('toasts.uploadFailed'),
        description: t('toasts.failedToUploadPhoto'),
        variant: "destructive"
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoPreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setTriedToSave(true);
    // A street, or a landmark when the street has no name
    if (!formData.region || !formData.city || !hasStreetOrLandmark(formData)) {
      toast({
        title: t('toasts.missingInformation'),
        description: hasStreetOrLandmark(formData) ? t('toasts.fillRequiredFields') : t('place.needStreetOrLandmark'),
        variant: "destructive"
      });
      return;
    }
    const place = placeForSaving(formData);

    // A field agent's new capture: without a connection it waits on the phone
    const capture: CaptureInput = {
      country: formData.country, region: formData.region, city: formData.city,
      street: place.street ?? null, neighbourhood: place.neighbourhood ?? null, landmark: place.landmark ?? null,
      building: formData.building || null, address_type: formData.address_type,
      latitude: parseFloat(formData.latitude) || null, longitude: parseFloat(formData.longitude) || null,
      description: formData.description || null,
    };
    const keepOnPhone = async () => {
      if (!user) return;
      await queueCapture(user.id, capture, photo);
      toast({ title: t('phoneQueue.savedTitle'), description: t('phoneQueue.savedBody') });
      onSave?.();
      onSuccess?.();
    };
    if (isFieldAgent && !initialData?.id && user && !navigator.onLine) {
      setLoading(true);
      try { await keepOnPhone(); } catch (error) {
        console.error('Could not keep the capture on the phone:', error);
        toast({ title: t('toasts.error'), description: t('phoneQueue.notSaved'), variant: "destructive" });
      } finally { setLoading(false); }
      return;
    }

    // Upload photo if selected
    let photoUrl: string | null = photoPreview;
    if (photo) {
      photoUrl = await uploadPhoto();
      if (!photoUrl) {
        if (isFieldAgent && !initialData?.id && user && isNetworkError(photoError.current)) {
          setLoading(true);
          try { await keepOnPhone(); } catch {
            toast({ title: t('toasts.error'), description: t('phoneQueue.notSaved'), variant: "destructive" });
          } finally { setLoading(false); }
        }
        return; // Upload failed
      }
    }

    const baseAddressData = {
      ...formData,
      ...place,
      latitude: parseFloat(formData.latitude),
      longitude: parseFloat(formData.longitude),
      photo_url: photoUrl || null
    };

    if (initialData?.id) {
      // Update existing address
      const { error } = await supabase
        .from('addresses')
        .update(baseAddressData)
        .eq('id', initialData.id);
      
      if (!error) {
        toast({
          title: t('toasts.addressUpdated'),
          description: t('toasts.draftUpdatedSuccessfully')
        });
        onSave?.();
      } else {
        toast({
          title: t('toasts.error'),
          description: t('toasts.failedToUpdateAddress'),
          variant: "destructive"
        });
      }
    } else {
      setLoading(true);
      try {
        if (!user) throw new Error('You must be signed in');
        if (isFieldAgent) {
          // Field agents submit address requests for review
          const { error } = await supabase
            .from('address_requests')
            .insert({
              requester_id: user.id,
              country: formData.country,
              region: formData.region,
              city: formData.city,
              ...place,
              building: formData.building || null,
              address_type: formData.address_type,
              latitude: parseFloat(formData.latitude) || null,
              longitude: parseFloat(formData.longitude) || null,
              photo_url: photoUrl || null,
              description: formData.description || null,
              status: 'pending',
              justification: 'Field agent address capture',
              request_type: 'create_address',
              claimant_type: 'field_agent'
            });
          
          if (!error) {
            toast({
              title: t('toasts.requestSubmitted'),
              description: t('toasts.addressSubmittedForReview')
            });
            onSave?.();
            onSuccess?.();
          } else {
            throw error;
          }
        } else {
          // Registrars create addresses directly. addresses.uac is required
          // and nothing fills it in the database, so generate it the same way
          // approve_address_request does.
          const { data: uac, error: uacError } = await supabase.rpc('generate_uac', {
            p_country: formData.country,
            p_region: formData.region,
            p_city: formData.city,
            p_latitude: baseAddressData.latitude,
            p_longitude: baseAddressData.longitude,
          });
          if (uacError || !uac) throw uacError ?? new Error('Could not generate a UAC');

          const { error } = await supabase
            .from('addresses')
            .insert({
              ...baseAddressData,
              uac,
              verified: true, // Registrars create verified addresses
              public: false, // Start as private, can be published by registrars
              created_by_authority: user?.id,
              authority_type: 'nar_authority',
              creation_source: 'direct_creation'
            });
          
          if (!error) {
            toast({
              title: t('toasts.addressCreated'),
              description: t('toasts.addressCreatedInNAR')
            });
            onSave?.();
            onSuccess?.();
          } else {
            throw error;
          }
        }
      } catch (error) {
        console.error('Error creating address:', error);
        // The connection dropped while sending: keep it on the phone instead
        if (isFieldAgent && user && isNetworkError(error)) {
          try { await keepOnPhone(); return; } catch { /* fall through to the error */ }
        }
        toast({
          title: t('toasts.error'),
          description: isFieldAgent ? t('toasts.failedToSubmitRequest') : t('toasts.failedToCreateAddress'),
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {initialData ? t('editAddress') : t('captureNewAddress')}
        </CardTitle>
        <CardDescription>
          {initialData ? t('updateAddressDetails') : t('fillAddressDetailsAndCapture')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="country">{t('country')}</Label>
              <Input
                id="country"
                value={formData.country}
                disabled
                className="bg-muted"
              />
            </div>
            <div>
              <Label htmlFor="region">{t('provinceRegion')} *</Label>
              <Select 
                value={formData.region} 
                onValueChange={(value) => {
                  setFormData(prev => ({ ...prev, region: value, city: '' }));
                }}
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder={t('selectProvince')} />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-lg z-50">
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="city">{t('city')} *</Label>
              <Select 
                value={formData.city} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, city: value }))}
                disabled={!formData.region}
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder={formData.region ? t('selectCity') : t('selectProvinceFirst')} />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-lg z-50">
                  {availableCities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <AddressPlaceFields
            value={formData}
            onChange={(field, value) => setFormData(prev => ({ ...prev, [field]: value }))}
            showMissing={triedToSave}
          />

          <div>
            <Label htmlFor="building">{t('buildingApartmentOptional')}</Label>
            <Input
              id="building"
              value={formData.building}
              onChange={(e) => setFormData(prev => ({ ...prev, building: e.target.value }))}
              placeholder={t('buildingPlaceholder')}
            />
          </div>

          <div>
            <Label htmlFor="address_type">{t('common:addressType')}</Label>
            <Select value={formData.address_type} onValueChange={(value) => setFormData(prev => ({ ...prev, address_type: value }))}>
              <SelectTrigger className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-lg z-50">
                <SelectItem value="residential">{t('residential')}</SelectItem>
                <SelectItem value="commercial">{t('commercial')}</SelectItem>
                <SelectItem value="industrial">{t('industrial')}</SelectItem>
                <SelectItem value="government">{t('government')}</SelectItem>
                <SelectItem value="educational">{t('educational')}</SelectItem>
                <SelectItem value="healthcare">{t('healthcare')}</SelectItem>
                <SelectItem value="other">{t('other')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="latitude">{t('latitudeOptional')}</Label>
              <Input
                id="latitude"
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => setFormData(prev => ({ ...prev, latitude: e.target.value }))}
                placeholder={t('latitudePlaceholder')}
              />
            </div>
            <div>
              <Label htmlFor="longitude">{t('longitudeOptional')}</Label>
              <Input
                id="longitude"
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => setFormData(prev => ({ ...prev, longitude: e.target.value }))}
                placeholder={t('longitudePlaceholder')}
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                onClick={getCurrentLocation}
                variant="outline"
                className="w-full text-[10px] px-1 py-2 h-auto leading-tight"
              >
                <MapPin className="mr-1 h-3 w-3 flex-shrink-0" />
                <span className="truncate">{t('captureCurrentLocation')}</span>
              </Button>
            </div>
          </div>

          {/* Photo Upload Section */}
          <div className="space-y-4">
            <Label>{t('addressPhotoOptional')}</Label>
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              {photoPreview ? (
                <div className="space-y-4">
                  <div className="relative">
                    <img
                      src={photoPreview}
                      alt={t('addressPreview')}
                      className="w-full max-h-64 object-cover rounded-lg"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={removePhoto}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground text-center">
                    {t('photoReadyToUpload')}
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <Image className="h-12 w-12 text-muted-foreground mx-auto" />
                  <p className="text-muted-foreground">
                    {t('addPhotoOfAddress')}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCameraOpen(true)}
                    >
                      <Camera className="mr-2 h-4 w-4" />
                      {t('takePhoto')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {t('uploadPhoto')}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t('photoUploadInfo')}
                  </p>
                </div>
              )}
            </div>
            
            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          <div>
            <Label htmlFor="description">{t('descriptionNotes')}</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder={t('additionalDetailsPlaceholder')}
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {isFieldAgent ? <SendHorizonal className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
              {loading ? t('saving') : (isFieldAgent ? t('submitForReview') : t('saveAddress'))}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                {t('cancel')}
              </Button>
            )}
          </div>
        </form>
        <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('takePhoto')}</DialogTitle>
            </DialogHeader>
            <CameraCapture
              onCapture={(file, dataUrl) => {
                setPhoto(file);
                setPhotoPreview(dataUrl);
                setCameraOpen(false);
              }}
              onClose={() => setCameraOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};