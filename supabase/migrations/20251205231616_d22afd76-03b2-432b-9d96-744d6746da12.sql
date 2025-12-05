-- Create sightings table for bird watching records
CREATE TABLE public.sightings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  common_name TEXT NOT NULL,
  scientific_name TEXT,
  date_seen DATE NOT NULL,
  location TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  comments TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.sightings ENABLE ROW LEVEL SECURITY;

-- Users can only view their own sightings
CREATE POLICY "Users can view their own sightings"
ON public.sightings
FOR SELECT
USING (auth.uid() = user_id);

-- Users can only create their own sightings
CREATE POLICY "Users can create their own sightings"
ON public.sightings
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can only update their own sightings
CREATE POLICY "Users can update their own sightings"
ON public.sightings
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can only delete their own sightings
CREATE POLICY "Users can delete their own sightings"
ON public.sightings
FOR DELETE
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_sightings_updated_at
BEFORE UPDATE ON public.sightings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();