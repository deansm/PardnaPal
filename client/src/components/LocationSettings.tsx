import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { MapPin, Loader2, AlertCircle, Navigation } from "lucide-react";

interface LocationData {
  sharingEnabled: boolean;
  latitude: number | null;
  longitude: number | null;
  country: string | null;
  region: string | null;
}

export function LocationSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");
  const [gettingLocation, setGettingLocation] = useState(false);

  const { data: locationData, isLoading } = useQuery<LocationData>({
    queryKey: ["/api/users/location"],
  });

  // Sync form values when location data loads or changes
  useEffect(() => {
    if (locationData) {
      setLatitude(locationData.latitude?.toString() || "");
      setLongitude(locationData.longitude?.toString() || "");
    }
  }, [locationData]);

  const updateLocationMutation = useMutation({
    mutationFn: async (data: { latitude?: number; longitude?: number; sharingEnabled?: boolean }) => {
      const response = await apiRequest("PATCH", "/api/users/location", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/location"] });
      toast({
        title: "Location updated",
        description: "Your location settings have been saved.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update location settings.",
        variant: "destructive",
      });
    },
  });

  const handleToggleSharing = (enabled: boolean) => {
    updateLocationMutation.mutate({ sharingEnabled: enabled });
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation unavailable",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive",
      });
      return;
    }

    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLatitude(lat.toString());
        setLongitude(lng.toString());
        setGettingLocation(false);
        
        // Auto-save the location
        updateLocationMutation.mutate({
          latitude: lat,
          longitude: lng,
          sharingEnabled: true,
        });
      },
      (error) => {
        setGettingLocation(false);
        toast({
          title: "Location access denied",
          description: error.message || "Please enable location access in your browser settings.",
          variant: "destructive",
        });
      }
    );
  };

  const handleSaveManualLocation = () => {
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      toast({
        title: "Invalid coordinates",
        description: "Please enter valid latitude and longitude values.",
        variant: "destructive",
      });
      return;
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast({
        title: "Invalid coordinates",
        description: "Latitude must be between -90 and 90, longitude between -180 and 180.",
        variant: "destructive",
      });
      return;
    }

    updateLocationMutation.mutate({
      latitude: lat,
      longitude: lng,
      sharingEnabled: true,
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location Settings
          </CardTitle>
          <CardDescription>Loading location settings...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 animate-pulse">
            <div className="h-10 bg-muted rounded"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-location-settings">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Location Settings
        </CardTitle>
        <CardDescription>
          Share your location to help us understand where Pardna is being used and improve our services.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <Label htmlFor="location-sharing" className="text-base" data-testid="label-location-sharing">
              Enable Location Sharing
            </Label>
            <p className="text-sm text-muted-foreground mt-1">
              Allow Pardna to access your approximate location for analytics
            </p>
          </div>
          <Switch
            id="location-sharing"
            checked={locationData?.sharingEnabled || false}
            onCheckedChange={handleToggleSharing}
            disabled={updateLocationMutation.isPending}
            data-testid="switch-location-sharing"
          />
        </div>

        {locationData?.sharingEnabled && (
          <>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your location data is used anonymously for geographic analytics and is never shared with third parties.
              </AlertDescription>
            </Alert>

            {locationData.country && (
              <div className="p-3 bg-muted rounded-md" data-testid="text-current-location">
                <p className="text-sm font-medium">Current Location</p>
                <p className="text-sm text-muted-foreground">
                  {locationData.region && `${locationData.region}, `}
                  {locationData.country}
                </p>
                {locationData.latitude !== null && locationData.longitude !== null && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Coordinates: {locationData.latitude.toFixed(6)}, {locationData.longitude.toFixed(6)}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Update Location</Label>
                <p className="text-xs text-muted-foreground mb-3">
                  Use your device's GPS or enter coordinates manually
                </p>
                <Button
                  onClick={handleGetCurrentLocation}
                  disabled={gettingLocation || updateLocationMutation.isPending}
                  variant="outline"
                  className="w-full"
                  data-testid="button-get-location"
                >
                  {gettingLocation ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Getting location...
                    </>
                  ) : (
                    <>
                      <Navigation className="mr-2 h-4 w-4" />
                      Use Current Location
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="latitude" data-testid="label-latitude">
                      Latitude
                    </Label>
                    <Input
                      id="latitude"
                      type="number"
                      step="0.000001"
                      placeholder="18.0179"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      disabled={updateLocationMutation.isPending}
                      data-testid="input-latitude"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="longitude" data-testid="label-longitude">
                      Longitude
                    </Label>
                    <Input
                      id="longitude"
                      type="number"
                      step="0.000001"
                      placeholder="-76.8099"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      disabled={updateLocationMutation.isPending}
                      data-testid="input-longitude"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleSaveManualLocation}
                  disabled={!latitude || !longitude || updateLocationMutation.isPending}
                  className="w-full"
                  data-testid="button-save-location"
                >
                  {updateLocationMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Manual Location
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
