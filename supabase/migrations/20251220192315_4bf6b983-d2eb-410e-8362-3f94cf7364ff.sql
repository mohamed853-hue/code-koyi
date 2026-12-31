-- Create course_tags table for organizing courses by themes
CREATE TABLE public.course_tags (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  icon text DEFAULT '📚',
  color text DEFAULT '#10b981',
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add tags column to courses table (array of tag ids)
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';

-- Enable RLS on course_tags
ALTER TABLE public.course_tags ENABLE ROW LEVEL SECURITY;

-- Policies for course_tags
CREATE POLICY "Anyone can view course tags" ON public.course_tags 
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage course tags" ON public.course_tags 
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default tags for course organization
INSERT INTO public.course_tags (name, icon, color, description) VALUES
  ('Voyage', '✈️', '#3b82f6', 'Vocabulaire pour voyager'),
  ('Affaires', '💼', '#8b5cf6', 'Langage professionnel'),
  ('Quotidien', '🏠', '#10b981', 'Expressions du quotidien'),
  ('Cuisine', '🍳', '#f97316', 'Vocabulaire culinaire'),
  ('Famille', '👨‍👩‍👧‍👦', '#ec4899', 'Relations familiales'),
  ('Santé', '🏥', '#ef4444', 'Vocabulaire médical'),
  ('École', '📖', '#eab308', 'Langage scolaire'),
  ('Culture', '🎭', '#14b8a6', 'Traditions et culture');

-- Create trigger for updated_at on course_tags
CREATE TRIGGER update_course_tags_updated_at
  BEFORE UPDATE ON public.course_tags
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();