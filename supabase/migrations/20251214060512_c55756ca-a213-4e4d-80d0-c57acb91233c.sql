-- Fix security definer view by using SECURITY INVOKER
DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE VIEW public.leaderboard_profiles 
WITH (security_invoker = true) AS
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

-- Grant SELECT to authenticated users
GRANT SELECT ON public.leaderboard_profiles TO authenticated;