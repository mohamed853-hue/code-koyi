-- Add new columns to user_created_courses for draft mode and statistics
ALTER TABLE public.user_created_courses 
ADD COLUMN IF NOT EXISTS is_draft boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS plays_count integer DEFAULT 0;

-- Create table to track who played a course
CREATE TABLE IF NOT EXISTS public.course_plays (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid NOT NULL,
  user_id uuid NOT NULL,
  completed_at timestamp with time zone,
  exercises_total integer DEFAULT 0,
  exercises_correct integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on course_plays
ALTER TABLE public.course_plays ENABLE ROW LEVEL SECURITY;

-- RLS policies for course_plays
CREATE POLICY "Anyone can insert plays" ON public.course_plays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Course owners can view plays on their courses" ON public.course_plays
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_created_courses 
      WHERE user_created_courses.id = course_plays.course_id 
      AND user_created_courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view their own plays" ON public.course_plays
  FOR SELECT USING (auth.uid() = user_id);

-- Create table for daily challenges in Dojo
CREATE TABLE IF NOT EXISTS public.dojo_challenges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  challenge_date date NOT NULL DEFAULT CURRENT_DATE,
  challenge_type text NOT NULL DEFAULT 'daily',
  exercises_completed integer DEFAULT 0,
  exercises_required integer DEFAULT 10,
  xp_reward integer DEFAULT 50,
  is_completed boolean DEFAULT false,
  completed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, challenge_date, challenge_type)
);

-- Enable RLS on dojo_challenges
ALTER TABLE public.dojo_challenges ENABLE ROW LEVEL SECURITY;

-- RLS policies for dojo_challenges
CREATE POLICY "Users can view their own challenges" ON public.dojo_challenges
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own challenges" ON public.dojo_challenges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own challenges" ON public.dojo_challenges
  FOR UPDATE USING (auth.uid() = user_id);

-- Create table for Dojo leaderboard (weekly XP)
CREATE TABLE IF NOT EXISTS public.dojo_scores (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  week_start date NOT NULL,
  xp_earned integer DEFAULT 0,
  exercises_completed integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- Enable RLS on dojo_scores
ALTER TABLE public.dojo_scores ENABLE ROW LEVEL SECURITY;

-- RLS policies for dojo_scores
CREATE POLICY "Anyone can view dojo scores" ON public.dojo_scores
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own scores" ON public.dojo_scores
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scores" ON public.dojo_scores
  FOR UPDATE USING (auth.uid() = user_id);

-- Create table for friend challenges
CREATE TABLE IF NOT EXISTS public.friend_challenges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  challenger_id uuid NOT NULL,
  challenged_id uuid NOT NULL,
  exercises_count integer DEFAULT 5,
  challenger_score integer DEFAULT 0,
  challenged_score integer DEFAULT 0,
  status text DEFAULT 'pending',
  winner_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone
);

-- Enable RLS on friend_challenges
ALTER TABLE public.friend_challenges ENABLE ROW LEVEL SECURITY;

-- RLS policies for friend_challenges
CREATE POLICY "Users can view their challenges" ON public.friend_challenges
  FOR SELECT USING (auth.uid() = challenger_id OR auth.uid() = challenged_id);

CREATE POLICY "Users can create challenges" ON public.friend_challenges
  FOR INSERT WITH CHECK (auth.uid() = challenger_id);

CREATE POLICY "Participants can update challenges" ON public.friend_challenges
  FOR UPDATE USING (auth.uid() = challenger_id OR auth.uid() = challenged_id);

-- Create table for Dojo badges
CREATE TABLE IF NOT EXISTS public.dojo_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  emoji text DEFAULT '🎖️',
  color text DEFAULT '#8b5cf6',
  condition_type text NOT NULL,
  condition_value integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on dojo_badges
ALTER TABLE public.dojo_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view dojo badges" ON public.dojo_badges
  FOR SELECT USING (true);

-- Insert default Dojo badges
INSERT INTO public.dojo_badges (name, description, emoji, color, condition_type, condition_value) VALUES
  ('Premier combat', 'Complète ton premier défi quotidien', '⚔️', '#8b5cf6', 'daily_challenges', 1),
  ('Guerrier', 'Complète 7 défis quotidiens', '🗡️', '#f97316', 'daily_challenges', 7),
  ('Champion', 'Complète 30 défis quotidiens', '🏆', '#eab308', 'daily_challenges', 30),
  ('Éclair', 'Complète un mode chrono', '⚡', '#3b82f6', 'timed_mode', 1),
  ('Maître du temps', 'Complète 10 modes chrono', '⏱️', '#10b981', 'timed_mode', 10),
  ('Rival', 'Défie un ami', '🤝', '#ec4899', 'friend_challenges', 1),
  ('Boss Slayer', 'Bats un boss', '👹', '#ef4444', 'boss_battles', 1)
ON CONFLICT DO NOTHING;

-- Create table for user dojo badges
CREATE TABLE IF NOT EXISTS public.user_dojo_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  badge_id uuid NOT NULL REFERENCES dojo_badges(id),
  earned_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- Enable RLS on user_dojo_badges
ALTER TABLE public.user_dojo_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view user dojo badges" ON public.user_dojo_badges
  FOR SELECT USING (true);

CREATE POLICY "System can insert badges" ON public.user_dojo_badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);