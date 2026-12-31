-- Fix friends table RLS policy to allow creating bidirectional friendships
-- When user A accepts invitation from user B, they need to create TWO records

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can add friends" ON public.friends;

-- Create a new policy that allows inserting where EITHER user_id OR friend_id is the current user
-- This enables creating the bidirectional friendship
CREATE POLICY "Users can add friends bidirectionally" 
ON public.friends 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id OR auth.uid() = friend_id
);