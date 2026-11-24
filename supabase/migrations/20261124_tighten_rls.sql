-- =========================================================================
-- Phase 1: tighten Row Level Security
--
-- Before: policies on public.compliance_logs and the 'roster-compliance-archives' bucket used USING (true), so
-- anyone holding the (public) anon key could read, write and overwrite roster archives and the audit log.
--
-- After: only signed-in users whose role is an ingestion authority can read or add records. Nobody can update or
-- delete through the API, which keeps the audit trail append-only. The service role (used only by the server)
-- bypasses RLS as usual.
--
-- The role is read from the JWT's app_metadata.role. Only the service role can write app_metadata, so users cannot
-- grant themselves a role. Run scripts/provisionSupabaseUsers.ts so every staff account has it.
-- Roles mirror DATA_INGESTION_AUTHORIZED_ROLES in server/authVisibilityMiddleware.ts.
-- =========================================================================

CREATE OR REPLACE FUNCTION public.jtis_is_roster_authority()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT lower(trim(coalesce(auth.jwt() -> 'app_metadata' ->> 'role', ''))) = ANY (ARRAY[
    'admin', 'administrator', 'admin officer',
    'executive director', 'executive director (ed)',
    'chairman', 'proprietress'
  ]);
$$;

-- ---- public.compliance_logs ------------------------------------------------
ALTER TABLE public.compliance_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select on compliance_logs" ON public.compliance_logs;
DROP POLICY IF EXISTS "Allow insert on compliance_logs" ON public.compliance_logs;
DROP POLICY IF EXISTS "Allow update on compliance_logs" ON public.compliance_logs;
DROP POLICY IF EXISTS "compliance_logs_select_authority" ON public.compliance_logs;
DROP POLICY IF EXISTS "compliance_logs_insert_authority" ON public.compliance_logs;

CREATE POLICY "compliance_logs_select_authority" ON public.compliance_logs
    FOR SELECT TO authenticated
    USING (public.jtis_is_roster_authority());

CREATE POLICY "compliance_logs_insert_authority" ON public.compliance_logs
    FOR INSERT TO authenticated
    WITH CHECK (public.jtis_is_roster_authority());

-- No UPDATE or DELETE policy on purpose: the audit log is append-only.
REVOKE ALL ON public.compliance_logs FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE ON public.compliance_logs FROM authenticated;
GRANT SELECT, INSERT ON public.compliance_logs TO authenticated;

-- ---- storage.objects: bucket 'roster-compliance-archives' ------------------
DROP POLICY IF EXISTS "Allow select on roster-compliance-archives" ON storage.objects;
DROP POLICY IF EXISTS "Allow insert on roster-compliance-archives" ON storage.objects;
DROP POLICY IF EXISTS "Allow update on roster-compliance-archives" ON storage.objects;
DROP POLICY IF EXISTS "roster_archives_select_authority" ON storage.objects;
DROP POLICY IF EXISTS "roster_archives_insert_authority" ON storage.objects;

CREATE POLICY "roster_archives_select_authority" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'roster-compliance-archives' AND public.jtis_is_roster_authority());

CREATE POLICY "roster_archives_insert_authority" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'roster-compliance-archives' AND public.jtis_is_roster_authority());

-- No UPDATE or DELETE policy: archived rosters cannot be overwritten or removed through the API.

-- ---- Roll back (only if you must) -----------------------------------------
-- Re-create the permissive policies from 20261009_roster_compliance_archives.sql. That reopens the data to anyone with the anon key.
