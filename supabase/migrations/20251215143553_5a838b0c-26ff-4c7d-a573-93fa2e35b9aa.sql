-- Add source_language to courses table for "Learn X from Y" feature
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS source_language text DEFAULT 'fr';

-- Add level preference to user_language_preferences for personalized course filtering
ALTER TABLE public.user_language_preferences 
ADD COLUMN IF NOT EXISTS level text DEFAULT 'débutant';

-- Update courses: rename language_code conceptually to target_language (keep column name for compatibility)
-- We'll use language_code as target_language and add source_language

-- Add comment for clarity
COMMENT ON COLUMN public.courses.language_code IS 'Target language - the language being learned';
COMMENT ON COLUMN public.courses.source_language IS 'Source language - the language the user speaks';