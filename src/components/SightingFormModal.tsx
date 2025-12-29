import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { MapPin, Calendar, Bird, FileText, Globe2 } from "lucide-react";
import { z } from "zod";

const sightingSchema = z.object({
  commonName: z.string().min(1, "Common name is required").max(200, "Common name is too long"),
  scientificName: z.string().max(200, "Scientific name is too long").optional(),
  dateSeen: z.string().min(1, "Date is required"),
  locationId: z.string().min(1, "Location is required"),
  latitude: z.number().min(-90).max(90, "Latitude must be between -90 and 90"),
  longitude: z.number().min(-180).max(180, "Longitude must be between -180 and 180"),
  comments: z.string().max(2000, "Comments are too long").optional(),
});

interface Location {
  id: string;
  name: string;
}

interface Sighting {
  id: string;
  common_name: string;
  scientific_name: string | null;
  date_seen: string;
  location: string | null;
  location_id: string | null;
  latitude: number;
  longitude: number;
  comments: string | null;
}

interface SightingFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sighting: Sighting | null;
  onSuccess: () => void;
}

export function SightingFormModal({ open, onOpenChange, sighting, onSuccess }: SightingFormModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [formData, setFormData] = useState({
    commonName: "",
    scientificName: "",
    dateSeen: new Date().toISOString().split("T")[0],
    locationId: "",
    latitude: "",
    longitude: "",
    comments: "",
  });

  useEffect(() => {
    if (open) {
      fetchLocations();
      if (sighting) {
        setFormData({
          commonName: sighting.common_name,
          scientificName: sighting.scientific_name || "",
          dateSeen: sighting.date_seen,
          locationId: sighting.location_id || "",
          latitude: sighting.latitude.toString(),
          longitude: sighting.longitude.toString(),
          comments: sighting.comments || "",
        });
      } else {
        setFormData({
          commonName: "",
          scientificName: "",
          dateSeen: new Date().toISOString().split("T")[0],
          locationId: "",
          latitude: "",
          longitude: "",
          comments: "",
        });
      }
    }
  }, [open, sighting]);

  const fetchLocations = async () => {
    const { data, error } = await supabase
      .from("locations")
      .select("id, name")
      .order("name", { ascending: true });

    if (!error && data) {
      setLocations(data);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGetLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            latitude: position.coords.latitude.toFixed(8),
            longitude: position.coords.longitude.toFixed(8),
          }));
          toast.success("Location detected!");
        },
        () => {
          toast.error("Could not get your location. Please enter manually.");
        }
      );
    } else {
      toast.error("Geolocation is not supported by your browser.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = sightingSchema.safeParse({
      commonName: formData.commonName.trim(),
      scientificName: formData.scientificName.trim() || undefined,
      dateSeen: formData.dateSeen,
      locationId: formData.locationId,
      latitude: parseFloat(formData.latitude),
      longitude: parseFloat(formData.longitude),
      comments: formData.comments.trim() || undefined,
    });

    if (!validation.success) {
      toast.error(validation.error.errors[0].message);
      return;
    }

    setLoading(true);

    try {
      const sightingData = {
        common_name: formData.commonName.trim(),
        scientific_name: formData.scientificName.trim() || null,
        date_seen: formData.dateSeen,
        location_id: formData.locationId,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        comments: formData.comments.trim() || null,
      };

      if (sighting) {
        const { error } = await supabase
          .from("sightings")
          .update(sightingData)
          .eq("id", sighting.id);
        if (error) throw error;
        toast.success("Sighting updated successfully!");
      } else {
        const { error } = await supabase.from("sightings").insert({
          ...sightingData,
          user_id: user?.id,
        });
        if (error) throw error;
        toast.success("Sighting recorded successfully!");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to save sighting");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bird className="h-5 w-5 text-forest" />
            {sighting ? "Edit Sighting" : "New Sighting"}
          </DialogTitle>
          <DialogDescription>
            {sighting ? "Update the details of your bird sighting" : "Fill in the details of your bird sighting"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="commonName" className="flex items-center gap-2">
                <Bird className="h-4 w-4 text-muted-foreground" />
                Common Name *
              </Label>
              <Input
                id="commonName"
                name="commonName"
                placeholder="e.g., American Robin"
                value={formData.commonName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="scientificName" className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Scientific Name
              </Label>
              <Input
                id="scientificName"
                name="scientificName"
                placeholder="e.g., Turdus migratorius"
                value={formData.scientificName}
                onChange={handleChange}
                className="italic"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dateSeen" className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Date Seen *
              </Label>
              <Input
                id="dateSeen"
                name="dateSeen"
                type="date"
                value={formData.dateSeen}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="locationId" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                Location *
              </Label>
              <Select
                value={formData.locationId}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, locationId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.length === 0 ? (
                    <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                      No locations yet. Create one in the Locations page.
                    </div>
                  ) : (
                    locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-muted-foreground" />
                Coordinates *
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={handleGetLocation}>
                <MapPin className="h-4 w-4 mr-2" />
                Use My Location
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude *</Label>
                <Input
                  id="latitude"
                  name="latitude"
                  type="number"
                  step="any"
                  placeholder="e.g., 40.785091"
                  value={formData.latitude}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude *</Label>
                <Input
                  id="longitude"
                  name="longitude"
                  type="number"
                  step="any"
                  placeholder="e.g., -73.968285"
                  value={formData.longitude}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comments" className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Comments
            </Label>
            <Textarea
              id="comments"
              name="comments"
              placeholder="Any additional notes about your sighting..."
              value={formData.comments}
              onChange={handleChange}
              rows={3}
            />
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" disabled={loading}>
              {loading ? "Saving..." : sighting ? "Update Sighting" : "Record Sighting"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
