-- Fix Security Issue 1: Remove SECURITY DEFINER from leaderboard_profiles view
-- Recreate the view without SECURITY DEFINER to use caller's permissions instead

DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE VIEW public.leaderboard_profiles AS
SELECT 
  id,
  user_id,
  display_name,
  avatar_url,
  xp_total,
  current_streak,
  league,
  friend_code
FROM public.user_profiles
WHERE is_banned = false;

-- Fix Security Issue 2: Restrict course_ratings visibility
-- Drop existing policy and create a more restrictive one

DROP POLICY IF EXISTS "Anyone can view ratings" ON public.course_ratings;

-- Only allow users to view ratings for public courses or their own courses
CREATE POLICY "Users can view ratings for accessible courses" 
ON public.course_ratings 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM user_created_courses 
    WHERE user_created_courses.id = course_ratings.course_id 
    AND (user_created_courses.is_public = true OR user_created_courses.user_id = auth.uid())
  )
  OR auth.uid() = user_id
);