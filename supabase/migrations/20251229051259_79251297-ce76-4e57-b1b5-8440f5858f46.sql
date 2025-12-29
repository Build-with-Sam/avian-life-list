-- Create locations table
CREATE TABLE public.locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on locations
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- RLS policies for locations
CREATE POLICY "Users can view their own locations"
ON public.locations
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own locations"
ON public.locations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own locations"
ON public.locations
FOR DELETE
USING (auth.uid() = user_id);

-- Add trigger for updated_at on locations
CREATE TRIGGER update_locations_updated_at
BEFORE UPDATE ON public.locations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add location_id column to sightings (nullable for existing records)
ALTER TABLE public.sightings 
ADD COLUMN location_id UUID REFERENCES public.locations(id) ON DELETE RESTRICT;

-- Create index for better query performance
CREATE INDEX idx_sightings_location_id ON public.sightings(location_id);
CREATE INDEX idx_locations_user_id ON public.locations(user_id);