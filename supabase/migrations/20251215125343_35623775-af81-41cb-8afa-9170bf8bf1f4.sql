-- Create storage bucket for language flags
INSERT INTO storage.buckets (id, name, public)
VALUES ('language-flags', 'language-flags', true)
ON CONFLICT (id) DO NOTHING;

-- Create policies for language flags bucket
CREATE POLICY "Anyone can view language flags"
ON storage.objects FOR SELECT
USING (bucket_id = 'language-flags');

CREATE POLICY "Admins can upload language flags"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update language flags"
ON storage.objects FOR UPDATE
USING (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete language flags"
ON storage.objects FOR DELETE
USING (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));