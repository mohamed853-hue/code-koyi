-- Recreate the leaderboard_profiles view with SECURITY DEFINER to bypass RLS
DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE OR REPLACE VIEW public.leaderboard_profiles 
WITH (security_invoker = false)
AS
SELECT 
  id,
  user_id,
  display_name,
  avatar_url,
  xp_total,
  league,
  current_streak,
  friend_code
FROM public.user_profiles
WHERE is_banned = false OR is_banned IS NULL;

-- Grant access to authenticated users
GRANT SELECT ON public.leaderboard_profiles TO authenticated;
GRANT SELECT ON public.leaderboard_profiles TO anon;