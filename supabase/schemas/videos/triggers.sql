-- Create a trigger function to delete the thumbnail from storage when the video is deleted
CREATE OR REPLACE FUNCTION public.delete_video_thumbnail()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  thumbnail_path text;
BEGIN
  -- Extract the relative path of the thumbnail in the storage bucket
  -- e.g., '9132d673-ea09-429a-953d-8ac8c55d8da4/658a5e50-3c44-48b4-8f00-900fabf2ed5c.jpg'
  thumbnail_path := substring(old.thumbnail_url from '.*/object/public/thumbnails/(.*)');

  IF thumbnail_path IS NOT NULL THEN
    DELETE FROM storage.objects
    WHERE bucket_id = 'thumbnails'
      AND name = thumbnail_path;
  END IF;

  RETURN old;
END;
$$;

-- Create the trigger on the videos table
CREATE TRIGGER delete_video_thumbnail_trigger
BEFORE DELETE ON public.videos
FOR EACH ROW
EXECUTE FUNCTION public.delete_video_thumbnail();
