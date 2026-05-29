CREATE POLICY "Allow users to view their own thumbnail objects"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'thumbnails' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
