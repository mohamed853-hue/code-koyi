-- Add columns to friend_challenges for custom challenges
ALTER TABLE public.friend_challenges 
ADD COLUMN IF NOT EXISTS duration_seconds integer DEFAULT 60,
ADD COLUMN IF NOT EXISTS exercise_type text DEFAULT 'matching_pairs',
ADD COLUMN IF NOT EXISTS challenger_time_ms integer DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenged_time_ms integer DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenger_accuracy numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenged_accuracy numeric DEFAULT NULL;

-- Create table for custom challenge pairs
CREATE TABLE IF NOT EXISTS public.challenge_pairs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  challenge_id uuid NOT NULL REFERENCES public.friend_challenges(id) ON DELETE CASCADE,
  source_text text NOT NULL,
  target_text text NOT NULL,
  order_index integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.challenge_pairs ENABLE ROW LEVEL SECURITY;

-- RLS policies for challenge_pairs
CREATE POLICY "Participants can view challenge pairs"
ON public.challenge_pairs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.friend_challenges fc
    WHERE fc.id = challenge_pairs.challenge_id
    AND (fc.challenger_id = auth.uid() OR fc.challenged_id = auth.uid())
  )
);

CREATE POLICY "Challengers can create pairs"
ON public.challenge_pairs
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.friend_challenges fc
    WHERE fc.id = challenge_pairs.challenge_id
    AND fc.challenger_id = auth.uid()
  )
);

-- Add comment
COMMENT ON TABLE public.challenge_pairs IS 'Custom pairs created for friend challenges';