
-- Table for user language preferences (which language pair they're learning)
CREATE TABLE public.user_language_preferences (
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
CREATE POLICY "Users can view their own preferences" 
ON public.user_language_preferences FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences" 
ON public.user_language_preferences FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" 
ON public.user_language_preferences FOR UPDATE 
USING (auth.uid() = user_id);

-- Table for user-created courses
CREATE TABLE public.user_created_courses (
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

CREATE POLICY "Anyone can view public courses" 
ON public.user_created_courses FOR SELECT 
USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can create their own courses" 
ON public.user_created_courses FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own courses" 
ON public.user_created_courses FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own courses" 
ON public.user_created_courses FOR DELETE 
USING (auth.uid() = user_id);

-- Table for lessons in user-created courses (max 5 per course enforced in app)
CREATE TABLE public.user_created_lessons (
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

CREATE POLICY "Anyone can view lessons of public courses" 
ON public.user_created_lessons FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.user_created_courses 
  WHERE id = course_id AND (is_public = true OR user_id = auth.uid())
));

CREATE POLICY "Users can create lessons in their courses" 
ON public.user_created_lessons FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their lessons" 
ON public.user_created_lessons FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their lessons" 
ON public.user_created_lessons FOR DELETE 
USING (auth.uid() = user_id);

-- Table for course ratings
CREATE TABLE public.course_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view ratings" 
ON public.course_ratings FOR SELECT USING (true);

CREATE POLICY "Users can rate courses" 
ON public.course_ratings FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their ratings" 
ON public.course_ratings FOR UPDATE 
USING (auth.uid() = user_id);

-- Table for likes
CREATE TABLE public.course_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view likes" 
ON public.course_likes FOR SELECT USING (true);

CREATE POLICY "Users can like courses" 
ON public.course_likes FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike courses" 
ON public.course_likes FOR DELETE 
USING (auth.uid() = user_id);

-- Table for favorites
CREATE TABLE public.course_favorites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

ALTER TABLE public.course_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their favorites" 
ON public.course_favorites FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can add favorites" 
ON public.course_favorites FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove favorites" 
ON public.course_favorites FOR DELETE 
USING (auth.uid() = user_id);

-- Table for course shares
CREATE TABLE public.course_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.user_created_courses(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.course_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view shares they sent or received" 
ON public.course_shares FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can send shares" 
ON public.course_shares FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Receivers can update share status" 
ON public.course_shares FOR UPDATE 
USING (auth.uid() = receiver_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_created_courses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_shares;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_profiles;

-- Trigger for updated_at
CREATE TRIGGER update_user_language_preferences_updated_at
BEFORE UPDATE ON public.user_language_preferences
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_created_courses_updated_at
BEFORE UPDATE ON public.user_created_courses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
