import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { MapPin, Calendar, Bird, FileText, Globe2 } from "lucide-react";
import { z } from "zod";

const sightingSchema = z.object({
  commonName: z.string().min(1, "Common name is required").max(200, "Common name is too long"),
  scientificName: z.string().max(200, "Scientific name is too long").optional(),
  dateSeen: z.string().min(1, "Date is required"),
  location: z.string().max(500, "Location is too long").optional(),
  latitude: z.number().min(-90).max(90, "Latitude must be between -90 and 90"),
  longitude: z.number().min(-180).max(180, "Longitude must be between -180 and 180"),
  comments: z.string().max(2000, "Comments are too long").optional(),
});

export default function EnterSightings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    commonName: "",
    scientificName: "",
    dateSeen: new Date().toISOString().split("T")[0],
    location: "",
    latitude: "",
    longitude: "",
    comments: "",
  });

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
        (error) => {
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
      location: formData.location.trim() || undefined,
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
      const { error } = await supabase.from("sightings").insert({
        user_id: user?.id,
        common_name: formData.commonName.trim(),
        scientific_name: formData.scientificName.trim() || null,
        date_seen: formData.dateSeen,
        location: formData.location.trim() || null,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        comments: formData.comments.trim() || null,
      });

      if (error) throw error;

      toast.success("Sighting recorded successfully!");
      setFormData({
        commonName: "",
        scientificName: "",
        dateSeen: new Date().toISOString().split("T")[0],
        location: "",
        latitude: "",
        longitude: "",
        comments: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Failed to save sighting");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto animate-slide-up">
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl font-bold text-foreground mb-2">
            Enter Sighting
          </h1>
          <p className="text-muted-foreground">
            Record a new bird species to your life list
          </p>
        </div>

        <Card className="border-0 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bird className="h-5 w-5 text-forest" />
              New Sighting
            </CardTitle>
            <CardDescription>
              Fill in the details of your bird sighting
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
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

              <div className="grid gap-6 md:grid-cols-2">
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
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    Location
                  </Label>
                  <Input
                    id="location"
                    name="location"
                    placeholder="e.g., Central Park, NYC"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-muted-foreground" />
                    Coordinates *
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGetLocation}
                  >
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
                  rows={4}
                />
              </div>

              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading}>
                {loading ? "Saving..." : "Record Sighting"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
