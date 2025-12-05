import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Bird, PlusCircle, List, Sparkles, Map, ArrowRight } from "lucide-react";

const features = [
  {
    icon: PlusCircle,
    title: "Record Sightings",
    description: "Log every bird you spot with location and details",
    to: "/enter",
  },
  {
    icon: List,
    title: "View All Sightings",
    description: "Browse and filter your complete sighting history",
    to: "/all",
  },
  {
    icon: Sparkles,
    title: "Life List",
    description: "See your unique species count grow over time",
    to: "/unique",
  },
  {
    icon: Map,
    title: "Map Explorer",
    description: "Visualize your sightings around the world",
    to: "/map",
  },
];

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-sky">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-hero shadow-elevated">
            <Bird className="h-8 w-8 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen gradient-sky">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-forest/5 to-transparent" />
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="flex flex-col items-center text-center animate-slide-up">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl gradient-hero shadow-elevated mb-6">
              <Bird className="h-10 w-10 text-primary-foreground" />
            </div>
            <h1 className="font-display text-5xl md:text-6xl font-bold text-foreground mb-4">
              Avian Diary
            </h1>
            <p className="text-xl text-muted-foreground max-w-lg mb-8">
              Track your bird watching journey, build your life list, and explore your sightings across the globe.
            </p>
            <Button variant="hero" size="xl" onClick={() => navigate("/enter")}>
              <PlusCircle className="h-5 w-5 mr-2" />
              Record a Sighting
            </Button>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="container mx-auto px-4 pb-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <button
              key={feature.title}
              onClick={() => navigate(feature.to)}
              className="group relative p-6 rounded-2xl bg-card border shadow-soft hover:shadow-elevated transition-all duration-300 text-left animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest/10 group-hover:bg-forest/20 transition-colors mb-4">
                <feature.icon className="h-6 w-6 text-forest" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-muted-foreground text-sm mb-4">
                {feature.description}
              </p>
              <span className="inline-flex items-center text-sm font-medium text-forest group-hover:text-forest-dark transition-colors">
                Get Started
                <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
