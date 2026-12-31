-- Drop and recreate the leaderboard_profiles view to include friend_code
DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE VIEW public.leaderboard_profiles AS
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