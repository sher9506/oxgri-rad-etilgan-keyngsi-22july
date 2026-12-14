/*
# Create the oq-materiallar storage bucket

1. Purpose
- The teacher material uploader stores Word, HTML, PDF, audio and video files
  in the `oq-materiallar` Supabase Storage bucket.
- The bucket was missing, so uploads failed immediately with `Bucket not found`
  before the file or material row could be saved.

2. Storage bucket
- Create `oq-materiallar` if it does not exist.
- Keep it public because students read the material URLs stored in
  `om_materiallar.fayl_url` without a separate Supabase Auth session.
- Limit each file to 50 MB.
- Accept only the file types already supported by the teacher panel:
  HTML, Word, PDF, audio and video.

3. Storage security
- Add separate SELECT, INSERT, UPDATE and DELETE policies for `anon` and
  `authenticated`, matching the existing application's custom login model.
- Restrict object names to the existing material path shape:
  `<bolim_id>/<bob_id>/<filename>`.
- For writes, require the first path segment to reference an existing
  `public.om_bolimlar` row, preventing uploads into arbitrary unrelated paths.
- The application's custom teacher login is stored outside Supabase Auth, so
  `auth.uid()` cannot identify the teacher in a Storage policy. Teacher access
  is therefore still enforced by the existing `om_bolimlar` table policies;
  this migration only restores the Storage layer required by the current flow.

4. Data safety
- No existing bucket, file, table, row, column or policy outside this bucket
  is deleted or modified.
- The statements are idempotent and safe to apply again.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'oq-materiallar',
  'oq-materiallar',
  true,
  52428800,
  ARRAY[
    'text/html',
    'text/plain',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'audio/mp4',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "oq_materiallar_read" ON storage.objects;
CREATE POLICY "oq_materiallar_read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'oq-materiallar');

DROP POLICY IF EXISTS "oq_materiallar_upload" ON storage.objects;
CREATE POLICY "oq_materiallar_upload"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'oq-materiallar'
  AND (storage.foldername(name))[1] <> ''
  AND (storage.foldername(name))[2] <> ''
  AND EXISTS (
    SELECT 1
    FROM public.om_bolimlar
    WHERE public.om_bolimlar.id::text = (storage.foldername(name))[1]
  )
);

DROP POLICY IF EXISTS "oq_materiallar_update" ON storage.objects;
CREATE POLICY "oq_materiallar_update"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'oq-materiallar')
WITH CHECK (
  bucket_id = 'oq-materiallar'
  AND (storage.foldername(name))[1] <> ''
  AND (storage.foldername(name))[2] <> ''
  AND EXISTS (
    SELECT 1
    FROM public.om_bolimlar
    WHERE public.om_bolimlar.id::text = (storage.foldername(name))[1]
  )
);

DROP POLICY IF EXISTS "oq_materiallar_delete" ON storage.objects;
CREATE POLICY "oq_materiallar_delete"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'oq-materiallar');
