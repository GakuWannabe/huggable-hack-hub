-- Recycle bin: deleting a session or a scanned tag now only stamps deleted_at.
-- Rows stay recoverable for 60 days, then purge_expired_recycle_bin() removes them for good.
ALTER TABLE public.counting_sessions ADD COLUMN IF NOT EXISTS deleted_at timestamp with time zone;--> statement-breakpoint
ALTER TABLE public.scanned_items ADD COLUMN IF NOT EXISTS deleted_at timestamp with time zone;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_counting_sessions_deleted_at ON public.counting_sessions(deleted_at);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_scanned_items_deleted_at ON public.scanned_items(session_id, deleted_at);--> statement-breakpoint
GRANT UPDATE ON public.scanned_items TO anon, authenticated;--> statement-breakpoint
DROP POLICY IF EXISTS "Open update items" ON public.scanned_items;--> statement-breakpoint
CREATE POLICY "Open update items" ON public.scanned_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.purge_expired_recycle_bin()
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  -- Uses the database clock, so a PC with a wrong date can't purge early.
  DELETE FROM public.counting_sessions WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '60 days';
  DELETE FROM public.scanned_items WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '60 days';
$$;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.purge_expired_recycle_bin() TO anon, authenticated;
