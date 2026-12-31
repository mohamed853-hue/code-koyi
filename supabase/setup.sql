-- KOYI SUPABASE INSTALLATION
-- AUTH: Supabase Auth stores email/password in auth.users; public.user_profiles stores app profile data only.
-- Safe to rerun against this Koyi schema: existing tables are kept and named policies/triggers are recreated.
-- IF NOT EXISTS does not reconcile an unrelated or structurally incompatible schema; inspect that schema first.
-- Consolidated from the repository migrations. Demo/sample seed rows were intentionally omitted.
-- Create the administrator in Supabase Auth first, then use the role-grant query at the end.

-- Source migration: 20251214000927_da1e7990-78a8-4fc5-9567-4a142218c553.sql
-- Create courses table
-- TABLE PURPOSE: Catalogue des cours standards proposes aux apprenants.
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    language_code TEXT NOT NULL CHECK (language_code IN ('ha', 'za', 'ta')),
    level TEXT NOT NULL DEFAULT 'débutant',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL
);

-- Create lessons table
-- TABLE PURPOSE: Lecons qui composent les cours standards.
CREATE TABLE IF NOT EXISTS public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create exercises table
-- TABLE PURPOSE: Exercices rattaches aux lecons des cours standards.
CREATE TABLE IF NOT EXISTS public.exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL DEFAULT 'multiple_choice',
    prompt TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    distractors TEXT[] DEFAULT '{}',
    audio_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

-- RLS Policies for courses
DROP POLICY IF EXISTS "Users can view their own courses" ON public.courses;
CREATE POLICY "Users can view their own courses"
ON public.courses
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own courses" ON public.courses;
CREATE POLICY "Users can create their own courses"
ON public.courses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own courses" ON public.courses;
CREATE POLICY "Users can update their own courses"
ON public.courses
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own courses" ON public.courses;
CREATE POLICY "Users can delete their own courses"
ON public.courses
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for lessons (via course ownership)
DROP POLICY IF EXISTS "Users can view lessons of their courses" ON public.lessons;
CREATE POLICY "Users can view lessons of their courses"
ON public.lessons
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users can create lessons in their courses" ON public.lessons;
CREATE POLICY "Users can create lessons in their courses"
ON public.lessons
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users can update lessons in their courses" ON public.lessons;
CREATE POLICY "Users can update lessons in their courses"
ON public.lessons
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users can delete lessons in their courses" ON public.lessons;
CREATE POLICY "Users can delete lessons in their courses"
ON public.lessons
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

-- RLS Policies for exercises (via lesson/course ownership)
DROP POLICY IF EXISTS "Users can view exercises of their lessons" ON public.exercises;
CREATE POLICY "Users can view exercises of their lessons"
ON public.exercises
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can create exercises in their lessons" ON public.exercises;
CREATE POLICY "Users can create exercises in their lessons"
ON public.exercises
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update exercises in their lessons" ON public.exercises;
CREATE POLICY "Users can update exercises in their lessons"
ON public.exercises
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete exercises in their lessons" ON public.exercises;
CREATE POLICY "Users can delete exercises in their lessons"
ON public.exercises
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

-- Create storage bucket for audio files
INSERT INTO storage.buckets (id, name, public) VALUES ('audio-files', 'audio-files', true) ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "Authenticated users can upload audio" ON storage.objects;
CREATE POLICY "Authenticated users can upload audio"
ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'audio-files' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Anyone can view audio files" ON storage.objects;
CREATE POLICY "Anyone can view audio files"
ON storage.objects
    FOR SELECT USING (bucket_id = 'audio-files');

DROP POLICY IF EXISTS "Users can delete their audio files" ON storage.objects;
CREATE POLICY "Users can delete their audio files"
ON storage.objects
    FOR DELETE USING (bucket_id = 'audio-files' AND auth.role() = 'authenticated');

-- Update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_courses_updated_at ON public.courses;
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_lessons_updated_at ON public.lessons;
CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_exercises_updated_at ON public.exercises;
CREATE TRIGGER update_exercises_updated_at BEFORE UPDATE ON public.exercises
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Source migration: 20251214000942_92613f57-010a-4519-a4f8-8cf6ff85ae96.sql
-- Fix the function search_path security issue
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public;

-- Source migration: 20251214010108_44cded58-92c2-4634-a905-504e80b7c631.sql
-- Create app_role enum
DO $$
BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Create user_roles table
-- TABLE PURPOSE: Role applicatif de chaque compte Auth; le role admin est attribue manuellement.
CREATE TABLE IF NOT EXISTS public.user_roles (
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
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create languages table
-- TABLE PURPOSE: Catalogue administre des langues disponibles dans l'application.
CREATE TABLE IF NOT EXISTS public.languages (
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
DROP POLICY IF EXISTS "Authenticated users can view languages" ON public.languages;
CREATE POLICY "Authenticated users can view languages"
ON public.languages
FOR SELECT
TO authenticated
USING (true);

-- Only admins can manage languages
DROP POLICY IF EXISTS "Admins can manage languages" ON public.languages;
CREATE POLICY "Admins can manage languages"
ON public.languages
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_languages_updated_at ON public.languages;
CREATE TRIGGER update_languages_updated_at
BEFORE UPDATE ON public.languages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create user_profiles table with gamification data
-- TABLE PURPOSE: Profil public lie a auth.users; les mots de passe restent exclusivement dans Supabase Auth.
CREATE TABLE IF NOT EXISTS public.user_profiles (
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
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.user_profiles;
CREATE POLICY "Authenticated users can view profiles"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (true);

-- Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile"
ON public.user_profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Users can insert their own profile
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile"
ON public.user_profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can manage all profiles
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.user_profiles;
CREATE POLICY "Admins can manage all profiles"
ON public.user_profiles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create daily_stats table for analytics
-- TABLE PURPOSE: Statistiques agreges reelles par jour, alimentees par l'application.
CREATE TABLE IF NOT EXISTS public.daily_stats (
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
DROP POLICY IF EXISTS "Authenticated users can view daily stats" ON public.daily_stats;
CREATE POLICY "Authenticated users can view daily stats"
ON public.daily_stats
FOR SELECT
TO authenticated
USING (true);

-- Admins can manage stats
DROP POLICY IF EXISTS "Admins can manage daily stats" ON public.daily_stats;
CREATE POLICY "Admins can manage daily stats"
ON public.daily_stats
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create badges table
-- TABLE PURPOSE: Definitions des badges disponibles.
CREATE TABLE IF NOT EXISTS public.badges (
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
DROP POLICY IF EXISTS "Authenticated users can view badges" ON public.badges;
CREATE POLICY "Authenticated users can view badges"
ON public.badges
FOR SELECT
TO authenticated
USING (true);

-- Admins can manage badges
DROP POLICY IF EXISTS "Admins can manage badges" ON public.badges;
CREATE POLICY "Admins can manage badges"
ON public.badges
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create user_badges junction table
-- TABLE PURPOSE: Badges obtenus par les utilisateurs.
CREATE TABLE IF NOT EXISTS public.user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    badge_id UUID REFERENCES public.badges(id) ON DELETE CASCADE NOT NULL,
    earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, badge_id)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

-- Users can view all earned badges
DROP POLICY IF EXISTS "Authenticated users can view user badges" ON public.user_badges;
CREATE POLICY "Authenticated users can view user badges"
ON public.user_badges
FOR SELECT
TO authenticated
USING (true);

-- Source migration: 20251214015208_02b5e031-1c4b-496b-bd25-f7b24b0158e7.sql
-- Allow all authenticated users to read all courses (for user app)
DROP POLICY IF EXISTS "All authenticated users can view courses" ON public.courses;
CREATE POLICY "All authenticated users can view courses"
ON public.courses
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Allow all authenticated users to read all lessons (for user app)
DROP POLICY IF EXISTS "All authenticated users can view lessons" ON public.lessons;
CREATE POLICY "All authenticated users can view lessons"
ON public.lessons
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Allow all authenticated users to read all exercises (for user app)
DROP POLICY IF EXISTS "All authenticated users can view exercises" ON public.exercises;
CREATE POLICY "All authenticated users can view exercises"
ON public.exercises
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Enable realtime for courses, lessons, and exercises
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'courses') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.courses;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'lessons') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.lessons;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'exercises') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.exercises;
  END IF;
END $$;

-- Source migration: 20251214021157_03390baa-6dc1-4733-834e-fd3c97a4b71d.sql

-- Table for user language preferences (which language pair they're learning)
-- TABLE PURPOSE: Langues source et cible et niveau choisis par chaque utilisateur.
CREATE TABLE IF NOT EXISTS public.user_language_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, source_language, target_language)
);

-- Enable RLS
ALTER TABLE public.user_language_preferences ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Users can view their own preferences" ON public.user_language_preferences;
CREATE POLICY "Users can view their own preferences"
ON public.user_language_preferences FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own preferences" ON public.user_language_preferences;
CREATE POLICY "Users can insert their own preferences"
ON public.user_language_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own preferences" ON public.user_language_preferences;
CREATE POLICY "Users can update their own preferences"
ON public.user_language_preferences FOR UPDATE
USING (auth.uid() = user_id);

-- Table for user-created courses
-- TABLE PURPOSE: Cours crees par les utilisateurs et regles de partage associees.
CREATE TABLE IF NOT EXISTS public.user_created_courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  color TEXT DEFAULT '#10b981',
  is_public BOOLEAN DEFAULT false,
  likes_count INTEGER DEFAULT 0,
  favorites_count INTEGER DEFAULT 0,
  average_rating DECIMAL(2,1) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_created_courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view public courses" ON public.user_created_courses;
CREATE POLICY "Anyone can view public courses"
ON public.user_created_courses FOR SELECT
USING (is_public = true OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own courses" ON public.user_created_courses;
CREATE POLICY "Users can create their own courses"
ON public.user_created_courses FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own courses" ON public.user_created_courses;
CREATE POLICY "Users can update their own courses"
ON public.user_created_courses FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own courses" ON public.user_created_courses;
CREATE POLICY "Users can delete their own courses"
ON public.user_created_courses FOR DELETE
USING (auth.uid() = user_id);

-- Table for lessons in user-created courses (max 5 per course enforced in app)
-- TABLE PURPOSE: Lecons des cours crees par les utilisateurs.
CREATE TABLE IF NOT EXISTS public.user_created_lessons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  source_text TEXT NOT NULL,
  target_text TEXT NOT NULL,
  audio_url TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_created_lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view lessons of public courses" ON public.user_created_lessons;
CREATE POLICY "Anyone can view lessons of public courses"
ON public.user_created_lessons FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_created_courses
  WHERE id = course_id AND (is_public = true OR user_id = auth.uid())
));

DROP POLICY IF EXISTS "Users can create lessons in their courses" ON public.user_created_lessons;
CREATE POLICY "Users can create lessons in their courses"
ON public.user_created_lessons FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their lessons" ON public.user_created_lessons;
CREATE POLICY "Users can update their lessons"
ON public.user_created_lessons FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their lessons" ON public.user_created_lessons;
CREATE POLICY "Users can delete their lessons"
ON public.user_created_lessons FOR DELETE
USING (auth.uid() = user_id);

-- Table for course ratings
-- TABLE PURPOSE: Notes donnees par les utilisateurs aux cours communautaires.
CREATE TABLE IF NOT EXISTS public.course_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view ratings" ON public.course_ratings;
CREATE POLICY "Anyone can view ratings"
ON public.course_ratings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can rate courses" ON public.course_ratings;
CREATE POLICY "Users can rate courses"
ON public.course_ratings FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their ratings" ON public.course_ratings;
CREATE POLICY "Users can update their ratings"
ON public.course_ratings FOR UPDATE
USING (auth.uid() = user_id);

-- Table for likes
-- TABLE PURPOSE: Mentions J'aime donnees aux cours communautaires.
CREATE TABLE IF NOT EXISTS public.course_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view likes" ON public.course_likes;
CREATE POLICY "Anyone can view likes"
ON public.course_likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can like courses" ON public.course_likes;
CREATE POLICY "Users can like courses"
ON public.course_likes FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike courses" ON public.course_likes;
CREATE POLICY "Users can unlike courses"
ON public.course_likes FOR DELETE
USING (auth.uid() = user_id);

-- Table for favorites
-- TABLE PURPOSE: Cours communautaires enregistres dans les favoris des utilisateurs.
CREATE TABLE IF NOT EXISTS public.course_favorites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their favorites" ON public.course_favorites;
CREATE POLICY "Users can view their favorites"
ON public.course_favorites FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add favorites" ON public.course_favorites;
CREATE POLICY "Users can add favorites"
ON public.course_favorites FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove favorites" ON public.course_favorites;
CREATE POLICY "Users can remove favorites"
ON public.course_favorites FOR DELETE
USING (auth.uid() = user_id);

-- Table for course shares
-- TABLE PURPOSE: Invitations de partage de cours entre utilisateurs.
CREATE TABLE IF NOT EXISTS public.course_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.course_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view shares they sent or received" ON public.course_shares;
CREATE POLICY "Users can view shares they sent or received"
ON public.course_shares FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can send shares" ON public.course_shares;
CREATE POLICY "Users can send shares"
ON public.course_shares FOR INSERT
WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Receivers can update share status" ON public.course_shares;
CREATE POLICY "Receivers can update share status"
ON public.course_shares FOR UPDATE
USING (auth.uid() = receiver_id);

-- Enable realtime
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'user_created_courses') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_created_courses;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'course_shares') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.course_shares;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'user_profiles') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_profiles;
  END IF;
END $$;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_user_language_preferences_updated_at ON public.user_language_preferences;
CREATE TRIGGER update_user_language_preferences_updated_at
BEFORE UPDATE ON public.user_language_preferences
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_created_courses_updated_at ON public.user_created_courses;
CREATE TRIGGER update_user_created_courses_updated_at
BEFORE UPDATE ON public.user_created_courses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Source migration: 20251214023925_2b6bd7c1-661c-45dc-ac48-5281c742c24f.sql
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.user_profiles;

-- Create a policy so users can only view their own full profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile"
ON public.user_profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Create a view for public leaderboard data (only non-sensitive fields)
-- Grant access to the view for authenticated users
-- Source migration: 20251214024004_92474f81-a2f0-4265-9903-0f7446394127.sql
-- Drop and recreate the view with SECURITY INVOKER (default, safer)
-- Grant access to the view for authenticated users
-- Add RLS policy for admins to view all profiles (needed for admin dashboard)
DROP POLICY IF EXISTS "Admins can view all profiles for leaderboard" ON public.user_profiles;
CREATE POLICY "Admins can view all profiles for leaderboard"
ON public.user_profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Source migration: 20251214025517_e9199209-134d-405a-854f-dee59744001c.sql
-- Table pour suivre la progression des leçons par utilisateur
-- TABLE PURPOSE: Progression detaillee de chaque utilisateur dans les lecons.
CREATE TABLE IF NOT EXISTS public.user_lesson_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  lesson_id UUID NOT NULL,
  course_id UUID NOT NULL,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  xp_earned INTEGER DEFAULT 0,
  mistakes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- Enable RLS
ALTER TABLE public.user_lesson_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own progress" ON public.user_lesson_progress;
CREATE POLICY "Users can view their own progress"
ON public.user_lesson_progress
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own progress" ON public.user_lesson_progress;
CREATE POLICY "Users can insert their own progress"
ON public.user_lesson_progress
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own progress" ON public.user_lesson_progress;
CREATE POLICY "Users can update their own progress"
ON public.user_lesson_progress
FOR UPDATE
USING (auth.uid() = user_id);

-- Table pour stocker les erreurs d'exercices (répétition espacée / Hard Mode)
-- TABLE PURPOSE: Erreurs d'exercices conservees pour la revision espacee.
CREATE TABLE IF NOT EXISTS public.user_exercise_errors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  exercise_id UUID NOT NULL,
  lesson_id UUID NOT NULL,
  error_count INTEGER DEFAULT 1,
  last_error_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  next_review_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  review_interval INTEGER DEFAULT 1, -- en jours
  is_mastered BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, exercise_id)
);

-- Enable RLS
ALTER TABLE public.user_exercise_errors ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own errors" ON public.user_exercise_errors;
CREATE POLICY "Users can view their own errors"
ON public.user_exercise_errors
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own errors" ON public.user_exercise_errors;
CREATE POLICY "Users can insert their own errors"
ON public.user_exercise_errors
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own errors" ON public.user_exercise_errors;
CREATE POLICY "Users can update their own errors"
ON public.user_exercise_errors
FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own errors" ON public.user_exercise_errors;
CREATE POLICY "Users can delete their own errors"
ON public.user_exercise_errors
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS update_user_lesson_progress_updated_at ON public.user_lesson_progress;
CREATE TRIGGER update_user_lesson_progress_updated_at
BEFORE UPDATE ON public.user_lesson_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_exercise_errors_updated_at ON public.user_exercise_errors;
CREATE TRIGGER update_user_exercise_errors_updated_at
BEFORE UPDATE ON public.user_exercise_errors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Source migration: 20251214041515_74f64cd4-5b4e-4539-bea7-bab7605dbd74.sql
-- Create friend_invitations table for friend system
-- TABLE PURPOSE: Invitations d'amitie entre utilisateurs.
CREATE TABLE IF NOT EXISTS public.friend_invitations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, rejected
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(sender_id, receiver_id)
);

-- Create friends table (accepted friendships)
-- TABLE PURPOSE: Relations d'amitie confirmees entre utilisateurs.
CREATE TABLE IF NOT EXISTS public.friends (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  friend_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, friend_id)
);

-- Create course_progress table for tracking progress on user courses
-- TABLE PURPOSE: Progression des utilisateurs dans les cours.
CREATE TABLE IF NOT EXISTS public.user_course_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES user_created_courses(id) ON DELETE CASCADE,
  lessons_completed INTEGER DEFAULT 0,
  total_lessons INTEGER DEFAULT 0,
  last_practiced_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);

-- Enable RLS
ALTER TABLE public.friend_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;

-- RLS policies for friend_invitations
DROP POLICY IF EXISTS "Users can view their invitations" ON public.friend_invitations;
CREATE POLICY "Users can view their invitations"
ON public.friend_invitations
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can send invitations" ON public.friend_invitations;
CREATE POLICY "Users can send invitations"
ON public.friend_invitations
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can update invitations they received" ON public.friend_invitations;
CREATE POLICY "Users can update invitations they received"
ON public.friend_invitations
  FOR UPDATE USING (auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can delete their invitations" ON public.friend_invitations;
CREATE POLICY "Users can delete their invitations"
ON public.friend_invitations
  FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- RLS policies for friends
DROP POLICY IF EXISTS "Users can view their friends" ON public.friends;
CREATE POLICY "Users can view their friends"
ON public.friends
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_id);

DROP POLICY IF EXISTS "Users can add friends" ON public.friends;
CREATE POLICY "Users can add friends"
ON public.friends
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove friends" ON public.friends;
CREATE POLICY "Users can remove friends"
ON public.friends
  FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for user_course_progress
DROP POLICY IF EXISTS "Users can view their progress" ON public.user_course_progress;
CREATE POLICY "Users can view their progress"
ON public.user_course_progress
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their progress" ON public.user_course_progress;
CREATE POLICY "Users can insert their progress"
ON public.user_course_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their progress" ON public.user_course_progress;
CREATE POLICY "Users can update their progress"
ON public.user_course_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- Add trigger for updated_at
DROP TRIGGER IF EXISTS update_friend_invitations_updated_at ON public.friend_invitations;
CREATE TRIGGER update_friend_invitations_updated_at
  BEFORE UPDATE ON public.friend_invitations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_course_progress_updated_at ON public.user_course_progress;
CREATE TRIGGER update_user_course_progress_updated_at
  BEFORE UPDATE ON public.user_course_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Source migration: 20251214043159_d18cc1c8-3cbd-4a75-8689-81e076190de7.sql
-- Add friend_code column to user_profiles for easy friend sharing
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS friend_code text UNIQUE;

-- Create function to generate unique friend codes
CREATE OR REPLACE FUNCTION generate_friend_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_code text;
  code_exists boolean;
BEGIN
  LOOP
    -- Generate 8 character alphanumeric code
    new_code := upper(substring(md5(random()::text) from 1 for 8));

    SELECT EXISTS(SELECT 1 FROM user_profiles WHERE friend_code = new_code) INTO code_exists;

    EXIT WHEN NOT code_exists;
  END LOOP;

  RETURN new_code;
END;
$$;

-- Create trigger to auto-generate friend code on insert
CREATE OR REPLACE FUNCTION set_friend_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.friend_code IS NULL THEN
    NEW.friend_code := generate_friend_code();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_friend_code ON user_profiles;
CREATE TRIGGER trigger_set_friend_code
BEFORE INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION set_friend_code();

-- Update existing profiles with friend codes
UPDATE user_profiles SET friend_code = generate_friend_code() WHERE friend_code IS NULL;

-- Source migration: 20251214043218_b059b028-3191-4843-9c08-6c4c20955111.sql
-- Fix function search_path for security
CREATE OR REPLACE FUNCTION generate_friend_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code text;
  code_exists boolean;
BEGIN
  LOOP
    new_code := upper(substring(md5(random()::text) from 1 for 8));
    SELECT EXISTS(SELECT 1 FROM user_profiles WHERE friend_code = new_code) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;
  RETURN new_code;
END;
$$;

CREATE OR REPLACE FUNCTION set_friend_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.friend_code IS NULL THEN
    NEW.friend_code := generate_friend_code();
  END IF;
  RETURN NEW;
END;
$$;

-- Source migration: 20251214051616_70c393ef-3213-4c8d-ae18-0751b807bef8.sql
-- Add new columns to user_created_courses for draft mode and statistics
ALTER TABLE public.user_created_courses
ADD COLUMN IF NOT EXISTS is_draft boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS plays_count integer DEFAULT 0;

-- Create table to track who played a course
-- TABLE PURPOSE: Ouvertures et lectures des cours communautaires.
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
DROP POLICY IF EXISTS "Anyone can insert plays" ON public.course_plays;
CREATE POLICY "Anyone can insert plays"
ON public.course_plays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Course owners can view plays on their courses" ON public.course_plays;
CREATE POLICY "Course owners can view plays on their courses"
ON public.course_plays
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_created_courses
      WHERE user_created_courses.id = course_plays.course_id
      AND user_created_courses.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view their own plays" ON public.course_plays;
CREATE POLICY "Users can view their own plays"
ON public.course_plays
  FOR SELECT USING (auth.uid() = user_id);

-- Create table for daily challenges in Dojo
-- TABLE PURPOSE: Defis Dojo auxquels les utilisateurs participent.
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
DROP POLICY IF EXISTS "Users can view their own challenges" ON public.dojo_challenges;
CREATE POLICY "Users can view their own challenges"
ON public.dojo_challenges
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own challenges" ON public.dojo_challenges;
CREATE POLICY "Users can insert their own challenges"
ON public.dojo_challenges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own challenges" ON public.dojo_challenges;
CREATE POLICY "Users can update their own challenges"
ON public.dojo_challenges
  FOR UPDATE USING (auth.uid() = user_id);

-- Create table for Dojo leaderboard (weekly XP)
-- TABLE PURPOSE: Scores obtenus dans les activites Dojo.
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
DROP POLICY IF EXISTS "Anyone can view dojo scores" ON public.dojo_scores;
CREATE POLICY "Anyone can view dojo scores"
ON public.dojo_scores
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own scores" ON public.dojo_scores;
CREATE POLICY "Users can insert their own scores"
ON public.dojo_scores
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own scores" ON public.dojo_scores;
CREATE POLICY "Users can update their own scores"
ON public.dojo_scores
  FOR UPDATE USING (auth.uid() = user_id);

-- Create table for friend challenges
-- TABLE PURPOSE: Defis envoyes entre amis et resultats associes.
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
DROP POLICY IF EXISTS "Users can view their challenges" ON public.friend_challenges;
CREATE POLICY "Users can view their challenges"
ON public.friend_challenges
  FOR SELECT USING (auth.uid() = challenger_id OR auth.uid() = challenged_id);

DROP POLICY IF EXISTS "Users can create challenges" ON public.friend_challenges;
CREATE POLICY "Users can create challenges"
ON public.friend_challenges
  FOR INSERT WITH CHECK (auth.uid() = challenger_id);

DROP POLICY IF EXISTS "Participants can update challenges" ON public.friend_challenges;
CREATE POLICY "Participants can update challenges"
ON public.friend_challenges
  FOR UPDATE USING (auth.uid() = challenger_id OR auth.uid() = challenged_id);

-- Create table for Dojo badges
-- TABLE PURPOSE: Definitions des badges specifiques au Dojo.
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

DROP POLICY IF EXISTS "Anyone can view dojo badges" ON public.dojo_badges;
CREATE POLICY "Anyone can view dojo badges"
ON public.dojo_badges
  FOR SELECT USING (true);


-- Create table for user dojo badges
-- TABLE PURPOSE: Badges Dojo obtenus par les utilisateurs.
CREATE TABLE IF NOT EXISTS public.user_dojo_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  badge_id uuid NOT NULL REFERENCES dojo_badges(id),
  earned_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- Enable RLS on user_dojo_badges
ALTER TABLE public.user_dojo_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view user dojo badges" ON public.user_dojo_badges;
CREATE POLICY "Anyone can view user dojo badges"
ON public.user_dojo_badges
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "System can insert badges" ON public.user_dojo_badges;
CREATE POLICY "System can insert badges"
ON public.user_dojo_badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Source migration: 20251214060449_cd5e3017-ec8b-40a4-8ef2-c3bb3ac5b012.sql
-- Drop and recreate the leaderboard_profiles view to include friend_code
-- Source migration: 20251214060512_c55756ca-a213-4e4d-80d0-c57acb91233c.sql
-- Fix security definer view by using SECURITY INVOKER
-- Grant SELECT to authenticated users
-- Source migration: 20251214072013_c1e13a51-5bec-4ca8-8428-1b6c389182a2.sql
-- Recreate the leaderboard_profiles view with SECURITY DEFINER to bypass RLS
-- Grant access to authenticated users

-- Source migration: 20251214080723_7e359bb9-7c51-46c8-957e-44987d10df0a.sql
-- Table for cooperative boss battles
-- TABLE PURPOSE: Sessions de combat Boss en cooperation.
CREATE TABLE IF NOT EXISTS public.coop_boss_battles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  partner_id UUID,
  boss_name TEXT NOT NULL DEFAULT 'Le Boss',
  boss_max_health INTEGER NOT NULL DEFAULT 100,
  boss_current_health INTEGER NOT NULL DEFAULT 100,
  course_id UUID REFERENCES public.user_created_courses(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, active, completed
  creator_health INTEGER NOT NULL DEFAULT 5,
  partner_health INTEGER NOT NULL DEFAULT 5,
  max_player_health INTEGER NOT NULL DEFAULT 5,
  winner TEXT, -- 'players', 'boss', null
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.coop_boss_battles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view battles they participate in" ON public.coop_boss_battles;
CREATE POLICY "Users can view battles they participate in"
ON public.coop_boss_battles FOR SELECT
USING (auth.uid() = creator_id OR auth.uid() = partner_id);

DROP POLICY IF EXISTS "Users can create battles" ON public.coop_boss_battles;
CREATE POLICY "Users can create battles"
ON public.coop_boss_battles FOR INSERT
WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Participants can update battles" ON public.coop_boss_battles;
CREATE POLICY "Participants can update battles"
ON public.coop_boss_battles FOR UPDATE
USING (auth.uid() = creator_id OR auth.uid() = partner_id);

DROP POLICY IF EXISTS "Creator can delete pending battles" ON public.coop_boss_battles;
CREATE POLICY "Creator can delete pending battles"
ON public.coop_boss_battles FOR DELETE
USING (auth.uid() = creator_id AND status = 'pending');

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_coop_boss_battles_updated_at ON public.coop_boss_battles;
CREATE TRIGGER update_coop_boss_battles_updated_at
BEFORE UPDATE ON public.coop_boss_battles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for cooperative battles
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'coop_boss_battles') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.coop_boss_battles;
  END IF;
END $$;

-- Source migration: 20251214084519_32ebbaf5-45dd-4585-aa94-234a8acd55d2.sql
-- Fix friends table RLS policy to allow creating bidirectional friendships
-- When user A accepts invitation from user B, they need to create TWO records

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can add friends" ON public.friends;

-- Create a new policy that allows inserting where EITHER user_id OR friend_id is the current user
-- This enables creating the bidirectional friendship
DROP POLICY IF EXISTS "Users can add friends bidirectionally" ON public.friends;
CREATE POLICY "Users can add friends bidirectionally"
ON public.friends
FOR INSERT
WITH CHECK (
  auth.uid() = user_id OR auth.uid() = friend_id
);

-- Source migration: 20251214092238_0b4f52cc-d3b0-4ad5-9313-45a336229c57.sql
-- Create storage policies for audio-files bucket if not exists
DO $$
BEGIN
  -- Policy for public read access
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND policyname = 'Audio files are publicly accessible'
  ) THEN
    DROP POLICY IF EXISTS "Audio files are publicly accessible" ON storage.objects;
    CREATE POLICY "Audio files are publicly accessible"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'audio-files');
  END IF;

  -- Policy for authenticated users to upload
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND policyname = 'Users can upload audio files'
  ) THEN
    DROP POLICY IF EXISTS "Users can upload audio files" ON storage.objects;
    CREATE POLICY "Users can upload audio files"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;

  -- Policy for authenticated users to update their own files
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND policyname = 'Users can update audio files'
  ) THEN
    DROP POLICY IF EXISTS "Users can update audio files" ON storage.objects;
    CREATE POLICY "Users can update audio files"
    ON storage.objects FOR UPDATE
    USING (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;

  -- Policy for authenticated users to delete their own files
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND policyname = 'Users can delete audio files'
  ) THEN
    DROP POLICY IF EXISTS "Users can delete audio files" ON storage.objects;
    CREATE POLICY "Users can delete audio files"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'audio-files' AND auth.role() = 'authenticated');
  END IF;
END $$;

-- Source migration: 20251214095535_e88d1889-e4c1-472e-84ca-8cf788019d61.sql
-- Add exercise_type column to user_created_lessons table
ALTER TABLE public.user_created_lessons
ADD COLUMN IF NOT EXISTS exercise_type text NOT NULL DEFAULT 'flashcard';

-- Add a comment to document the valid exercise types
COMMENT ON COLUMN public.user_created_lessons.exercise_type IS 'Exercise type: flashcard, multiple_choice, sentence_reconstruction, listen_write, matching_pairs, fill_blank, true_false';

-- Source migration: 20251214101221_b5e07b49-eb9e-4d65-8002-b81002cf955a.sql
-- Add columns to friend_challenges for custom challenges
ALTER TABLE public.friend_challenges
ADD COLUMN IF NOT EXISTS duration_seconds integer DEFAULT 60,
ADD COLUMN IF NOT EXISTS exercise_type text DEFAULT 'matching_pairs',
ADD COLUMN IF NOT EXISTS challenger_time_ms integer DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenged_time_ms integer DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenger_accuracy numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS challenged_accuracy numeric DEFAULT NULL;

-- Create table for custom challenge pairs
-- TABLE PURPOSE: Paires de participants et parametres des defis.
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
DROP POLICY IF EXISTS "Participants can view challenge pairs" ON public.challenge_pairs;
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

DROP POLICY IF EXISTS "Challengers can create pairs" ON public.challenge_pairs;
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

-- Source migration: 20251214191655_a90dbef0-7b9d-41a4-9381-3df9322c24c1.sql
-- Enable pg_cron and pg_net extensions for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Source migration: 20251215125343_35623775-af81-41cb-8afa-9170bf8bf1f4.sql
-- Create storage bucket for language flags
INSERT INTO storage.buckets (id, name, public)
VALUES ('language-flags', 'language-flags', true)
ON CONFLICT (id) DO NOTHING;

-- Create policies for language flags bucket
DROP POLICY IF EXISTS "Anyone can view language flags" ON storage.objects;
CREATE POLICY "Anyone can view language flags"
ON storage.objects FOR SELECT
USING (bucket_id = 'language-flags');

DROP POLICY IF EXISTS "Admins can upload language flags" ON storage.objects;
CREATE POLICY "Admins can upload language flags"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can update language flags" ON storage.objects;
CREATE POLICY "Admins can update language flags"
ON storage.objects FOR UPDATE
USING (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can delete language flags" ON storage.objects;
CREATE POLICY "Admins can delete language flags"
ON storage.objects FOR DELETE
USING (bucket_id = 'language-flags' AND has_role(auth.uid(), 'admin'::app_role));

-- Source migration: 20251215143553_5a838b0c-26ff-4c7d-a573-93fa2e35b9aa.sql
-- Add source_language to courses table for "Learn X from Y" feature
ALTER TABLE public.courses
ADD COLUMN IF NOT EXISTS source_language text DEFAULT 'fr';

-- Add level preference to user_language_preferences for personalized course filtering
ALTER TABLE public.user_language_preferences
ADD COLUMN IF NOT EXISTS level text DEFAULT 'débutant';

-- Update courses: rename language_code conceptually to target_language (keep column name for compatibility)
-- We'll use language_code as target_language and add source_language

-- Add comment for clarity
COMMENT ON COLUMN public.courses.language_code IS 'Target language - the language being learned';
COMMENT ON COLUMN public.courses.source_language IS 'Source language - the language the user speaks';

-- Source migration: 20251215144856_26caa207-1ede-4d88-baa3-0d09b261a8f5.sql

-- Force drop the constraint if it still exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'courses_language_code_check'
    AND table_name = 'courses'
  ) THEN
    ALTER TABLE courses DROP CONSTRAINT courses_language_code_check;
  END IF;
END $$;

-- Source migration: 20251215231258_3f132d17-7a48-4db0-bcce-5678c4ce89bf.sql
-- Allow users to delete their own lesson progress (for reset functionality)
DROP POLICY IF EXISTS "Users can delete their own progress" ON public.user_lesson_progress;
CREATE POLICY "Users can delete their own progress"
ON public.user_lesson_progress
FOR DELETE
USING (auth.uid() = user_id);

-- Source migration: 20251218014609_e7b7c9c3-a277-4d7a-83dc-c90eab33fc5c.sql
-- Add email column to user_profiles for admin display
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS email text;

-- Create or replace function to handle new user creation with email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (user_id, display_name, email, friend_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    public.generate_friend_code()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update existing profiles with emails (requires service role, will be done via edge function)

-- Source migration: 20251219150917_b7229284-b0bb-4621-88b5-95fea8bcba97.sql
-- Add DELETE policy for user_language_preferences
DROP POLICY IF EXISTS "Users can delete their own preferences" ON public.user_language_preferences;
CREATE POLICY "Users can delete their own preferences"
ON public.user_language_preferences
FOR DELETE
USING (auth.uid() = user_id);

-- Source migration: 20251220192315_4bf6b983-d2eb-410e-8362-3f94cf7364ff.sql
-- Create course_tags table for organizing courses by themes
-- TABLE PURPOSE: Etiquettes gerees par l'admin pour organiser les cours.
CREATE TABLE IF NOT EXISTS public.course_tags (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  icon text DEFAULT '📚',
  color text DEFAULT '#10b981',
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add tags column to courses table (array of tag ids)
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';

-- Enable RLS on course_tags
ALTER TABLE public.course_tags ENABLE ROW LEVEL SECURITY;

-- Policies for course_tags
DROP POLICY IF EXISTS "Anyone can view course tags" ON public.course_tags;
CREATE POLICY "Anyone can view course tags"
ON public.course_tags
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage course tags" ON public.course_tags;
CREATE POLICY "Admins can manage course tags"
ON public.course_tags
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));


-- Create trigger for updated_at on course_tags
DROP TRIGGER IF EXISTS update_course_tags_updated_at ON public.course_tags;
CREATE TRIGGER update_course_tags_updated_at
  BEFORE UPDATE ON public.course_tags
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Source migration: 20251221011231_23cbd305-3d61-44c5-8452-e91c5dc7edbd.sql
-- Add profile_bg_color column to user_profiles for storing chosen background color
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS profile_bg_color text DEFAULT 'from-primary to-emerald-400';

-- Source migration: 20251222023109_8fd656c7-68d8-4601-a461-4ef5bdc861e6.sql
-- Fix Security Issue 1: Remove SECURITY DEFINER from leaderboard_profiles view
-- Recreate the view without SECURITY DEFINER to use caller's permissions instead

-- Fix Security Issue 2: Restrict course_ratings visibility
-- Drop existing policy and create a more restrictive one

DROP POLICY IF EXISTS "Anyone can view ratings" ON public.course_ratings;

-- Only allow users to view ratings for public courses or their own courses
DROP POLICY IF EXISTS "Users can view ratings for accessible courses" ON public.course_ratings;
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

-- Source migration: 20251222023136_c675e762-5814-4a5e-b659-cbea283c45bf.sql
-- Fix the SECURITY DEFINER view issue by explicitly setting SECURITY INVOKER
-- Source migration: 20261231130000_koyi_runtime_support.sql
-- Apply after the existing Supabase migrations.
-- Adds settings, a single append-only activity log, and private learner recordings.

BEGIN;

ALTER TABLE public.user_language_preferences
  ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'débutant';

UPDATE public.user_language_preferences
SET level = 'débutant'
WHERE level IS NULL;

ALTER TABLE public.user_language_preferences
  ALTER COLUMN level SET DEFAULT 'débutant',
  ALTER COLUMN level SET NOT NULL;

-- TABLE PURPOSE: Reglages globaux de l'application geres par l'admin.
CREATE TABLE IF NOT EXISTS public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;
CREATE POLICY "Admins can manage app settings"
ON public.app_settings
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- TABLE PURPOSE: Journal unique des evenements d'activite des utilisateurs.
CREATE TABLE IF NOT EXISTS public.activity_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS activity_history_user_created_idx
  ON public.activity_history (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS activity_history_type_created_idx
  ON public.activity_history (event_type, created_at DESC);

ALTER TABLE public.activity_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their activity history" ON public.activity_history;
CREATE POLICY "Users can read their activity history"
ON public.activity_history
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add their activity history" ON public.activity_history;
CREATE POLICY "Users can add their activity history"
ON public.activity_history
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can read all activity history" ON public.activity_history;
CREATE POLICY "Admins can read all activity history"
ON public.activity_history
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage course catalog" ON public.courses;
CREATE POLICY "Admins can manage course catalog"
ON public.courses
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage course lessons" ON public.lessons;
CREATE POLICY "Admins can manage course lessons"
ON public.lessons
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage course exercises" ON public.exercises;
CREATE POLICY "Admins can manage course exercises"
ON public.exercises
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can moderate user courses" ON public.user_created_courses;
CREATE POLICY "Admins can moderate user courses"
ON public.user_created_courses
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can moderate user course lessons" ON public.user_created_lessons;
CREATE POLICY "Admins can moderate user course lessons"
ON public.user_created_lessons
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('audio-files', 'audio-files', true),
  ('language-flags', 'language-flags', true),
  ('user-recordings', 'user-recordings', false)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "Users can read own voice recordings" ON storage.objects;
CREATE POLICY "Users can read own voice recordings"
ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'user-recordings'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin')
    )
  );

DROP POLICY IF EXISTS "Users can upload own voice recordings" ON storage.objects;
CREATE POLICY "Users can upload own voice recordings"
ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'user-recordings'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own voice recordings" ON storage.objects;
CREATE POLICY "Users can update own voice recordings"
ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'user-recordings'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin')
    )
  )
  WITH CHECK (
    bucket_id = 'user-recordings'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin')
    )
  );

DROP POLICY IF EXISTS "Users can delete own voice recordings" ON storage.objects;
CREATE POLICY "Users can delete own voice recordings"
ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'user-recordings'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin')
    )
  );

COMMIT;

-- Tie course and preference language codes to the admin-managed language catalog.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_target_language_fkey' AND conrelid = 'public.courses'::regclass) THEN
    ALTER TABLE public.courses ADD CONSTRAINT courses_target_language_fkey FOREIGN KEY (language_code) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_source_language_fkey' AND conrelid = 'public.courses'::regclass) THEN
    ALTER TABLE public.courses ADD CONSTRAINT courses_source_language_fkey FOREIGN KEY (source_language) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_language_preferences_source_language_fkey' AND conrelid = 'public.user_language_preferences'::regclass) THEN
    ALTER TABLE public.user_language_preferences ADD CONSTRAINT user_language_preferences_source_language_fkey FOREIGN KEY (source_language) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_language_preferences_target_language_fkey' AND conrelid = 'public.user_language_preferences'::regclass) THEN
    ALTER TABLE public.user_language_preferences ADD CONSTRAINT user_language_preferences_target_language_fkey FOREIGN KEY (target_language) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_created_courses_source_language_fkey' AND conrelid = 'public.user_created_courses'::regclass) THEN
    ALTER TABLE public.user_created_courses ADD CONSTRAINT user_created_courses_source_language_fkey FOREIGN KEY (source_language) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_created_courses_target_language_fkey' AND conrelid = 'public.user_created_courses'::regclass) THEN
    ALTER TABLE public.user_created_courses ADD CONSTRAINT user_created_courses_target_language_fkey FOREIGN KEY (target_language) REFERENCES public.languages(code) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
END $$;

-- Replace permissive legacy audio upload policies with per-user folder ownership.
DROP POLICY IF EXISTS "Authenticated users can upload audio" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their audio files" ON storage.objects;
DROP POLICY IF EXISTS "Audio files are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete audio files" ON storage.objects;

DROP POLICY IF EXISTS "Audio course files are publicly readable" ON storage.objects;
CREATE POLICY "Audio course files are publicly readable"
ON storage.objects FOR SELECT
USING (bucket_id = 'audio-files');

DROP POLICY IF EXISTS "Users can upload files to their own audio folder" ON storage.objects;
CREATE POLICY "Users can upload files to their own audio folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'audio-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can update files in their own audio folder" ON storage.objects;
CREATE POLICY "Users can update files in their own audio folder"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'audio-files' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'audio-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can delete files in their own audio folder" ON storage.objects;
CREATE POLICY "Users can delete files in their own audio folder"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'audio-files' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Backfill profiles and the basic role for Auth accounts created before this script.
INSERT INTO public.user_profiles (user_id, display_name, email, friend_code)
SELECT
  users.id,
  COALESCE(users.raw_user_meta_data->>'display_name', split_part(users.email, '@', 1)),
  users.email,
  public.generate_friend_code()
FROM auth.users AS users
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'user'::public.app_role
FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

-- After creating the administrator in Supabase Auth, replace the placeholder email and run:
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin'::public.app_role FROM auth.users WHERE email = lower('ADMIN_EMAIL_HERE')
-- ON CONFLICT (user_id, role) DO NOTHING;

-- VIEW PURPOSE: Exposes non-banned learner profiles for authenticated leaderboards.
CREATE OR REPLACE VIEW public.leaderboard_profiles
WITH (security_invoker = true)
AS
SELECT id, user_id, display_name, avatar_url, xp_total, current_streak, league, friend_code
FROM public.user_profiles
WHERE is_banned = false OR is_banned IS NULL;
GRANT SELECT ON public.leaderboard_profiles TO authenticated;
