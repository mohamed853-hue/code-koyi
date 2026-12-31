-- Add profile_bg_color column to user_profiles for storing chosen background color
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS profile_bg_color text DEFAULT 'from-primary to-emerald-400';