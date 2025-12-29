import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const locationSchema = z.object({
  name: z.string().min(1, "Location name is required").max(200, "Location name is too long"),
});

interface Location {
  id: string;
  name: string;
  created_at: string;
}

export default function Locations() {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("locations")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      setLocations(data || []);
    } catch (error: any) {
      toast.error("Failed to load locations");
    } finally {
      setLoading(false);
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = locationSchema.safeParse({ name: newLocationName.trim() });
    if (!validation.success) {
      toast.error(validation.error.errors[0].message);
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("locations").insert({
        user_id: user?.id,
        name: newLocationName.trim(),
      });

      if (error) throw error;

      toast.success("Location added successfully!");
      setNewLocationName("");
      fetchLocations();
    } catch (error: any) {
      toast.error(error.message || "Failed to add location");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLocation = async (locationId: string, locationName: string) => {
    try {
      const { error } = await supabase.from("locations").delete().eq("id", locationId);

      if (error) {
        if (error.code === "23503") {
          toast.error(`Cannot delete "${locationName}" - it is being used by one or more sightings.`);
        } else {
          throw error;
        }
        return;
      }

      toast.success("Location deleted successfully!");
      fetchLocations();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete location");
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8 animate-slide-up">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-foreground mb-2">
            Locations
          </h1>
          <p className="text-muted-foreground">
            Manage your birding locations
          </p>
        </div>

        <Card className="border-0 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-forest" />
              Add New Location
            </CardTitle>
            <CardDescription>
              Create a new location for your sightings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddLocation} className="flex gap-4">
              <div className="flex-1 space-y-2">
                <Label htmlFor="locationName" className="sr-only">Location Name</Label>
                <Input
                  id="locationName"
                  placeholder="e.g., Central Park, NYC"
                  value={newLocationName}
                  onChange={(e) => setNewLocationName(e.target.value)}
                />
              </div>
              <Button type="submit" variant="hero" disabled={saving}>
                {saving ? "Adding..." : "Add Location"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-forest" />
              Your Locations
              <span className="ml-2 px-2 py-1 text-xs font-normal bg-secondary text-secondary-foreground rounded-full">
                {locations.length} total
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-muted-foreground">
                Loading locations...
              </div>
            ) : locations.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No locations yet. Add your first location above!
              </div>
            ) : (
              <ul className="space-y-2">
                {locations.map((location) => (
                  <li
                    key={location.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-forest" />
                      <span className="font-medium">{location.name}</span>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Location</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{location.name}"? This action cannot be undone.
                            Note: You can only delete locations that are not used by any sightings.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteLocation(location.id, location.name)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
