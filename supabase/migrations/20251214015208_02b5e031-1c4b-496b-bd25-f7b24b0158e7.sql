-- Allow all authenticated users to read all courses (for user app)
CREATE POLICY "All authenticated users can view courses" 
ON public.courses 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Allow all authenticated users to read all lessons (for user app)
CREATE POLICY "All authenticated users can view lessons" 
ON public.lessons 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Allow all authenticated users to read all exercises (for user app)
CREATE POLICY "All authenticated users can view exercises" 
ON public.exercises 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Enable realtime for courses, lessons, and exercises
ALTER PUBLICATION supabase_realtime ADD TABLE public.courses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lessons;
ALTER PUBLICATION supabase_realtime ADD TABLE public.exercises;