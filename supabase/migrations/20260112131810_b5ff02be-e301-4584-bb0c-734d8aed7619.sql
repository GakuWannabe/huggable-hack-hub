-- Create counting_sessions table
CREATE TABLE public.counting_sessions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create scanned_items table
CREATE TABLE public.scanned_items (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES public.counting_sessions(id) ON DELETE CASCADE,
    tag_number TEXT NOT NULL,
    gross_weight DECIMAL(10, 2) NOT NULL,
    net_weight DECIMAL(10, 2) NOT NULL,
    pieces INTEGER NOT NULL DEFAULT 1,
    scanned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.counting_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scanned_items ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no auth required for this inventory app)
CREATE POLICY "Allow public read access to sessions" 
ON public.counting_sessions 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access to sessions" 
ON public.counting_sessions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update access to sessions" 
ON public.counting_sessions 
FOR UPDATE 
USING (true);

CREATE POLICY "Allow public delete access to sessions" 
ON public.counting_sessions 
FOR DELETE 
USING (true);

CREATE POLICY "Allow public read access to items" 
ON public.scanned_items 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access to items" 
ON public.scanned_items 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public delete access to items" 
ON public.scanned_items 
FOR DELETE 
USING (true);

-- Create index for faster lookups
CREATE INDEX idx_scanned_items_session_id ON public.scanned_items(session_id);
CREATE INDEX idx_scanned_items_tag_number ON public.scanned_items(tag_number);