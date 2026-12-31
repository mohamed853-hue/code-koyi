-- Create courses table
CREATE TABLE public.courses (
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
CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create exercises table
CREATE TABLE public.exercises (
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
CREATE POLICY "Users can view their own courses" ON public.courses
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own courses" ON public.courses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own courses" ON public.courses
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own courses" ON public.courses
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for lessons (via course ownership)
CREATE POLICY "Users can view lessons of their courses" ON public.lessons
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

CREATE POLICY "Users can create lessons in their courses" ON public.lessons
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

CREATE POLICY "Users can update lessons in their courses" ON public.lessons
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

CREATE POLICY "Users can delete lessons in their courses" ON public.lessons
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.courses WHERE courses.id = lessons.course_id AND courses.user_id = auth.uid())
    );

-- RLS Policies for exercises (via lesson/course ownership)
CREATE POLICY "Users can view exercises of their lessons" ON public.exercises
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create exercises in their lessons" ON public.exercises
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update exercises in their lessons" ON public.exercises
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete exercises in their lessons" ON public.exercises
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.lessons l
            JOIN public.courses c ON c.id = l.course_id
            WHERE l.id = exercises.lesson_id AND c.user_id = auth.uid()
        )
    );

-- Create storage bucket for audio files
INSERT INTO storage.buckets (id, name, public) VALUES ('audio-files', 'audio-files', true);

-- Storage policies
CREATE POLICY "Authenticated users can upload audio" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'audio-files' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can view audio files" ON storage.objects
    FOR SELECT USING (bucket_id = 'audio-files');

CREATE POLICY "Users can delete their audio files" ON storage.objects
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
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_exercises_updated_at BEFORE UPDATE ON public.exercises
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();