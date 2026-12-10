ALTER TABLE public.counting_sessions ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.scanned_items ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_counting_sessions_deleted_at ON public.counting_sessions(deleted_at);
CREATE INDEX IF NOT EXISTS idx_scanned_items_deleted_at ON public.scanned_items(session_id, deleted_at);
GRANT UPDATE ON public.scanned_items TO anon, authenticated;
DROP POLICY IF EXISTS "Open update items" ON public.scanned_items;
CREATE POLICY "Open update items" ON public.scanned_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.purge_expired_recycle_bin() RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  DELETE FROM public.counting_sessions WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '60 days';
  DELETE FROM public.scanned_items WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '60 days';
$$;
GRANT EXECUTE ON FUNCTION public.purge_expired_recycle_bin() TO anon, authenticated;