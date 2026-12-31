-- Create storage policies for audio-files bucket if not exists
DO $$
BEGIN
  -- Policy for public read access
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Audio files are publicly accessible'
  ) THEN
    CREATE POLICY "Audio files are publicly accessible" 
    ON storage.objects FOR SELECT 
    USING (bucket_id = 'audio-files');
  END IF;

  -- Policy for authenticated users to upload
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can upload audio files'
  ) THEN
    CREATE POLICY "Users can upload audio files" 
    ON storage.objects FOR INSERT 
    WITH CHECK (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;

  -- Policy for authenticated users to update their own files
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update audio files'
  ) THEN
    CREATE POLICY "Users can update audio files" 
    ON storage.objects FOR UPDATE 
    USING (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;

  -- Policy for authenticated users to delete their own files  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete audio files'
  ) THEN
    CREATE POLICY "Users can delete audio files" 
    ON storage.objects FOR DELETE 
    USING (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;
END $$;