import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface UniqueSighting {
  common_name: string;
  scientific_name: string | null;
  first_seen: string;
  last_seen: string;
  count: number;
}

export default function UniqueSightings() {
  const [sightings, setSightings] = useState<UniqueSighting[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState("");
  const [filterType, setFilterType] = useState<"first" | "last">("first");

  useEffect(() => {
    fetchUniqueSightings();
  }, [filterDate, filterType]);

  const fetchUniqueSightings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("sightings")
        .select("common_name, scientific_name, date_seen")
        .order("date_seen", { ascending: true });

      if (error) throw error;

      // Group by common_name and calculate first/last seen
      const grouped = (data || []).reduce((acc, sighting) => {
        const key = sighting.common_name;
        if (!acc[key]) {
          acc[key] = {
            common_name: sighting.common_name,
            scientific_name: sighting.scientific_name,
            first_seen: sighting.date_seen,
            last_seen: sighting.date_seen,
            count: 1,
          };
        } else {
          acc[key].count++;
          if (sighting.date_seen < acc[key].first_seen) {
            acc[key].first_seen = sighting.date_seen;
          }
          if (sighting.date_seen > acc[key].last_seen) {
            acc[key].last_seen = sighting.date_seen;
          }
          // Keep the scientific name if we don't have one yet
          if (!acc[key].scientific_name && sighting.scientific_name) {
            acc[key].scientific_name = sighting.scientific_name;
          }
        }
        return acc;
      }, {} as Record<string, UniqueSighting>);

      let uniqueList = Object.values(grouped);

      // Apply date filter
      if (filterDate) {
        uniqueList = uniqueList.filter((s) => {
          const dateToCheck = filterType === "first" ? s.first_seen : s.last_seen;
          return dateToCheck >= filterDate;
        });
      }

      // Sort by first seen date
      uniqueList.sort((a, b) => 
        new Date(b.first_seen).getTime() - new Date(a.first_seen).getTime()
      );

      setSightings(uniqueList);
    } catch (error) {
      console.error("Error fetching unique sightings:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8 animate-slide-up">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-foreground mb-2">
            Unique Sightings
          </h1>
          <p className="text-muted-foreground">
            Your life list of unique bird species
          </p>
        </div>

        <Card className="border-0 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-forest" />
              Filter by Date
            </CardTitle>
            <CardDescription>
              Filter species by first or last seen date
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 max-w-md">
              <div className="space-y-2">
                <Label>Filter Type</Label>
                <Select value={filterType} onValueChange={(v: "first" | "last") => setFilterType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first">First Seen After</SelectItem>
                    <SelectItem value="last">Last Seen After</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="filterDate">Date</Label>
                <Input
                  id="filterDate"
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-elevated overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-dawn" />
              Life List
              <span className="ml-2 px-2 py-1 text-xs font-normal bg-dawn/20 text-dawn rounded-full">
                {sightings.length} species
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                Loading unique sightings...
              </div>
            ) : sightings.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No unique sightings found. Start building your life list!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Common Name</TableHead>
                      <TableHead className="font-semibold">Scientific Name</TableHead>
                      <TableHead className="font-semibold">First Seen</TableHead>
                      <TableHead className="font-semibold">Last Seen</TableHead>
                      <TableHead className="font-semibold text-right">Times Seen</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sightings.map((sighting, index) => (
                      <TableRow key={sighting.common_name} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium">
                          <span className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest/10 text-xs font-semibold text-forest">
                              {index + 1}
                            </span>
                            {sighting.common_name}
                          </span>
                        </TableCell>
                        <TableCell className="italic text-muted-foreground">
                          {sighting.scientific_name || "—"}
                        </TableCell>
                        <TableCell>{format(new Date(sighting.first_seen), "MMM d, yyyy")}</TableCell>
                        <TableCell>{format(new Date(sighting.last_seen), "MMM d, yyyy")}</TableCell>
                        <TableCell className="text-right">
                          <span className="px-2 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">
                            {sighting.count}
                          </span>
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
