-- Lak: the app is used without sign-in on the showroom PCs, so reopen the
-- counting tables to the public (anon) key. Replaces the staff-only policies.
DROP POLICY IF EXISTS "Staff read sessions" ON public.counting_sessions;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff insert sessions" ON public.counting_sessions;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff update sessions" ON public.counting_sessions;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff delete sessions" ON public.counting_sessions;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff read items" ON public.scanned_items;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff insert items" ON public.scanned_items;--> statement-breakpoint
DROP POLICY IF EXISTS "Staff delete items" ON public.scanned_items;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.counting_sessions TO anon, authenticated;--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON public.scanned_items TO anon, authenticated;--> statement-breakpoint
CREATE POLICY "Open read sessions" ON public.counting_sessions FOR SELECT TO anon, authenticated USING (true);--> statement-breakpoint
CREATE POLICY "Open insert sessions" ON public.counting_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Open update sessions" ON public.counting_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Open delete sessions" ON public.counting_sessions FOR DELETE TO anon, authenticated USING (true);--> statement-breakpoint
CREATE POLICY "Open read items" ON public.scanned_items FOR SELECT TO anon, authenticated USING (true);--> statement-breakpoint
CREATE POLICY "Open insert items" ON public.scanned_items FOR INSERT TO anon, authenticated WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "Open delete items" ON public.scanned_items FOR DELETE TO anon, authenticated USING (true);
