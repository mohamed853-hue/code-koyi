-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.user_profiles;

-- Create a policy so users can only view their own full profile
CREATE POLICY "Users can view own profile"
ON public.user_profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Create a view for public leaderboard data (only non-sensitive fields)
CREATE OR REPLACE VIEW public.leaderboard_profiles AS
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