-- Drop and recreate the view with SECURITY INVOKER (default, safer)
DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE VIEW public.leaderboard_profiles 
WITH (security_invoker = true)
AS
SELECT 
  id,
  user_id,
  display_name,
  avatar_url,
  xp_total,
  league,
  current_streak
FROM public.user_profiles
WHERE is_banned = false;

-- Grant access to the view for authenticated users
GRANT SELECT ON public.leaderboard_profiles TO authenticated;

-- Add RLS policy for admins to view all profiles (needed for admin dashboard)
CREATE POLICY "Admins can view all profiles for leaderboard"
ON public.user_profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));