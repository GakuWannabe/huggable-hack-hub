-- Add missing fields to scanned_items for full QR data export
ALTER TABLE public.scanned_items
ADD COLUMN purity text DEFAULT '',
ADD COLUMN making_charges numeric DEFAULT 0,
ADD COLUMN charge_type text DEFAULT '',
ADD COLUMN vendor text DEFAULT '';