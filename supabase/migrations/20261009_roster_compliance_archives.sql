-- =========================================================================
-- Juli-Tola International School - Supabase Roster Compliance Architecture
-- 1. Private Storage Bucket: 'roster-compliance-archives' (Max 50MB, .csv, .xls, .xlsx)
-- 2. Audit Table: 'compliance_logs'
-- =========================================================================

-- 1. Create audit table 'compliance_logs'
CREATE TABLE IF NOT EXISTS public.compliance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_path TEXT NOT NULL,
    upload_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    admin_user_id TEXT NOT NULL,
    file_name TEXT,
    file_size BIGINT,
    mime_type TEXT,
    bucket_name TEXT DEFAULT 'roster-compliance-archives',
    record_count INT,
    import_type TEXT,
    status TEXT DEFAULT 'ARCHIVED',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.compliance_logs ENABLE ROW LEVEL SECURITY;

-- Allow read/write access for application users
DROP POLICY IF EXISTS "Allow select on compliance_logs" ON public.compliance_logs;
CREATE POLICY "Allow select on compliance_logs" ON public.compliance_logs
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert on compliance_logs" ON public.compliance_logs;
CREATE POLICY "Allow insert on compliance_logs" ON public.compliance_logs
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update on compliance_logs" ON public.compliance_logs;
CREATE POLICY "Allow update on compliance_logs" ON public.compliance_logs
    FOR UPDATE USING (true);

-- Index on compliance_logs for fast lookups
CREATE INDEX IF NOT EXISTS idx_compliance_logs_date ON public.compliance_logs (upload_date DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_logs_admin ON public.compliance_logs (admin_user_id);
CREATE INDEX IF NOT EXISTS idx_compliance_logs_file ON public.compliance_logs (file_path);

-- 2. Create private storage bucket 'roster-compliance-archives' with 50MB limit & strict MIME types
-- Storage limits: 52428800 bytes = 50MB
-- Allowed MIME types strictly:
--  - text/csv (.csv)
--  - application/vnd.ms-excel (.xls)
--  - application/vnd.openxmlformats-officedocument.spreadsheetml.sheet (.xlsx)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'roster-compliance-archives',
    'roster-compliance-archives',
    false,
    52428800,
    ARRAY[
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]::text[]
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]::text[];

-- 3. Storage Policies for 'roster-compliance-archives'
DROP POLICY IF EXISTS "Allow select on roster-compliance-archives" ON storage.objects;
CREATE POLICY "Allow select on roster-compliance-archives" ON storage.objects
    FOR SELECT USING (bucket_id = 'roster-compliance-archives');

DROP POLICY IF EXISTS "Allow insert on roster-compliance-archives" ON storage.objects;
CREATE POLICY "Allow insert on roster-compliance-archives" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'roster-compliance-archives');

DROP POLICY IF EXISTS "Allow update on roster-compliance-archives" ON storage.objects;
CREATE POLICY "Allow update on roster-compliance-archives" ON storage.objects
    FOR UPDATE USING (bucket_id = 'roster-compliance-archives');
