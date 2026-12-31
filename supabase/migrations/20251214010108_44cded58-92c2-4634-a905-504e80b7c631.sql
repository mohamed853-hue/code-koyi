-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS for user_roles (admins can manage, users can read their own)
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create languages table
CREATE TABLE public.languages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    flag_emoji TEXT DEFAULT '🏳️',
    flag_url TEXT,
    learner_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;

-- Languages are readable by all authenticated users
CREATE POLICY "Authenticated users can view languages"
ON public.languages
FOR SELECT
TO authenticated
USING (true);

-- Only admins can manage languages
CREATE POLICY "Admins can manage languages"
ON public.languages
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_languages_updated_at
BEFORE UPDATE ON public.languages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create user_profiles table with gamification data
CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    display_name TEXT,
    avatar_url TEXT,
    xp_total INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    league TEXT DEFAULT 'bronze',
    lessons_completed INTEGER DEFAULT 0,
    last_activity_at TIMESTAMP WITH TIME ZONE,
    is_banned BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Users can view all profiles (for leaderboard)
CREATE POLICY "Authenticated users can view profiles"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON public.user_profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile"
ON public.user_profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can manage all profiles
CREATE POLICY "Admins can manage all profiles"
ON public.user_profiles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create daily_stats table for analytics
CREATE TABLE public.daily_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL UNIQUE,
    active_users INTEGER DEFAULT 0,
    new_users INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    xp_earned INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view stats
CREATE POLICY "Authenticated users can view daily stats"
ON public.daily_stats
FOR SELECT
TO authenticated
USING (true);

-- Admins can manage stats
CREATE POLICY "Admins can manage daily stats"
ON public.daily_stats
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create badges table
CREATE TABLE public.badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    emoji TEXT DEFAULT '🏆',
    color TEXT DEFAULT '#10b981',
    condition_type TEXT NOT NULL,
    condition_value INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view badges
CREATE POLICY "Authenticated users can view badges"
ON public.badges
FOR SELECT
TO authenticated
USING (true);

-- Admins can manage badges
CREATE POLICY "Admins can manage badges"
ON public.badges
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create user_badges junction table
CREATE TABLE public.user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    badge_id UUID REFERENCES public.badges(id) ON DELETE CASCADE NOT NULL,
    earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, badge_id)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

-- Users can view all earned badges
CREATE POLICY "Authenticated users can view user badges"
ON public.user_badges
FOR SELECT
TO authenticated
USING (true);

-- Insert default languages
INSERT INTO public.languages (code, name, flag_emoji) VALUES
('ha', 'Haoussa', '🇳🇪'),
('za', 'Zarma', '🇳🇪'),
('ta', 'Tamashek', '🇳🇪');

-- Insert sample daily stats for the last 30 days
INSERT INTO public.daily_stats (date, active_users, new_users, lessons_completed, xp_earned)
SELECT 
    (CURRENT_DATE - (n || ' days')::interval)::date,
    floor(random() * 500 + 100)::int,
    floor(random() * 50 + 10)::int,
    floor(random() * 300 + 50)::int,
    floor(random() * 10000 + 2000)::int
FROM generate_series(0, 29) n;

-- Insert sample badges
INSERT INTO public.badges (name, description, emoji, color, condition_type, condition_value) VALUES
('Premier Pas', 'Complète ta première leçon', '👣', '#10b981', 'lessons_completed', 1),
('Étudiant Assidu', 'Complète 10 leçons', '📚', '#3b82f6', 'lessons_completed', 10),
('Maître des Langues', 'Complète 50 leçons', '🎓', '#f59e0b', 'lessons_completed', 50),
('Série de 7 jours', 'Maintiens une série de 7 jours', '🔥', '#ef4444', 'streak', 7),
('Série de 30 jours', 'Maintiens une série de 30 jours', '💎', '#8b5cf6', 'streak', 30),
('1000 XP', 'Gagne 1000 points d''expérience', '⭐', '#eab308', 'xp', 1000),
('10000 XP', 'Gagne 10000 points d''expérience', '🌟', '#f97316', 'xp', 10000);