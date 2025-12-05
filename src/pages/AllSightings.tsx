import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, List, MapPin } from "lucide-react";
import { format } from "date-fns";

interface Sighting {
  id: string;
  common_name: string;
  scientific_name: string | null;
  date_seen: string;
  location: string | null;
  latitude: number;
  longitude: number;
  comments: string | null;
  created_at: string;
}

export default function AllSightings() {
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    fetchSightings();
  }, [startDate, endDate]);

  const fetchSightings = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("sightings")
        .select("*")
        .order("date_seen", { ascending: false });

      if (startDate) {
        query = query.gte("date_seen", startDate);
      }
      if (endDate) {
        query = query.lte("date_seen", endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSightings(data || []);
    } catch (error) {
      console.error("Error fetching sightings:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8 animate-slide-up">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-foreground mb-2">
            All Sightings
          </h1>
          <p className="text-muted-foreground">
            View and filter all your recorded bird sightings
          </p>
        </div>

        <Card className="border-0 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-forest" />
              Filter by Date
            </CardTitle>
            <CardDescription>
              Narrow down your sightings by date range
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="startDate">From</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">To</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-elevated overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <List className="h-5 w-5 text-forest" />
              Sightings
              <span className="ml-2 px-2 py-1 text-xs font-normal bg-secondary text-secondary-foreground rounded-full">
                {sightings.length} total
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                Loading sightings...
              </div>
            ) : sightings.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No sightings found. Start recording your observations!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Common Name</TableHead>
                      <TableHead className="font-semibold">Scientific Name</TableHead>
                      <TableHead className="font-semibold">Date Seen</TableHead>
                      <TableHead className="font-semibold">Location</TableHead>
                      <TableHead className="font-semibold">Coordinates</TableHead>
                      <TableHead className="font-semibold">Comments</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sightings.map((sighting) => (
                      <TableRow key={sighting.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium">{sighting.common_name}</TableCell>
                        <TableCell className="italic text-muted-foreground">
                          {sighting.scientific_name || "—"}
                        </TableCell>
                        <TableCell>{format(new Date(sighting.date_seen), "MMM d, yyyy")}</TableCell>
                        <TableCell>
                          {sighting.location ? (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-forest" />
                              {sighting.location}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {sighting.latitude.toFixed(4)}, {sighting.longitude.toFixed(4)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-muted-foreground">
                          {sighting.comments || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
