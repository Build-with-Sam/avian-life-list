import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Map as MapIcon, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface Sighting {
  id: string;
  common_name: string;
  scientific_name: string | null;
  date_seen: string;
  location: string | null;
  latitude: number;
  longitude: number;
}

export default function MapView() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [mapboxToken, setMapboxToken] = useState("");
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    fetchSightings();
  }, [startDate, endDate]);

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken || map.current) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [0, 20],
      zoom: 1.5,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    map.current.on("load", () => {
      setMapReady(true);
    });

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [mapboxToken]);

  useEffect(() => {
    if (!mapReady || !map.current) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Add markers for each sighting
    sightings.forEach((sighting) => {
      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: 'Source Sans 3', sans-serif;">
          <h3 style="margin: 0 0 4px; font-weight: 600; font-size: 14px;">${sighting.common_name}</h3>
          ${sighting.scientific_name ? `<p style="margin: 0 0 8px; font-style: italic; color: #666; font-size: 12px;">${sighting.scientific_name}</p>` : ""}
          <p style="margin: 0 0 4px; font-size: 12px; color: #444;">📅 ${format(new Date(sighting.date_seen), "MMM d, yyyy")}</p>
          ${sighting.location ? `<p style="margin: 0; font-size: 12px; color: #444;">📍 ${sighting.location}</p>` : ""}
        </div>
      `);

      const marker = new mapboxgl.Marker({
        color: "#2d5a3d",
      })
        .setLngLat([sighting.longitude, sighting.latitude])
        .setPopup(popup)
        .addTo(map.current!);

      markersRef.current.push(marker);
    });

    // Fit bounds to show all markers
    if (sightings.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      sightings.forEach((s) => bounds.extend([s.longitude, s.latitude]));
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 10 });
    }
  }, [sightings, mapReady]);

  const fetchSightings = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("sightings")
        .select("id, common_name, scientific_name, date_seen, location, latitude, longitude")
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
      <div className="space-y-6 animate-slide-up">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-foreground mb-2">
            Map View
          </h1>
          <p className="text-muted-foreground">
            Explore your sightings around the world
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          <Card className="border-0 shadow-elevated lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5 text-forest" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Showing {sightings.length} sighting{sightings.length !== 1 ? "s" : ""}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-elevated lg:col-span-3 overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapIcon className="h-5 w-5 text-forest" />
                Sightings Map
              </CardTitle>
              <CardDescription>
                Click on markers to see sighting details
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!mapboxToken ? (
                <div className="p-6 space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-dawn/10 rounded-lg border border-dawn/20">
                    <AlertCircle className="h-5 w-5 text-dawn mt-0.5" />
                    <div>
                      <h4 className="font-medium text-foreground">Mapbox Token Required</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        To view the map, please enter your Mapbox public token. You can get one for free at{" "}
                        <a
                          href="https://mapbox.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-forest underline hover:text-forest-dark"
                        >
                          mapbox.com
                        </a>
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mapboxToken">Mapbox Public Token</Label>
                    <Input
                      id="mapboxToken"
                      type="text"
                      placeholder="pk.eyJ1Ijoi..."
                      value={mapboxToken}
                      onChange={(e) => setMapboxToken(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div ref={mapContainer} className="h-[500px] w-full" />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
