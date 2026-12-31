-- Allow users to delete their own lesson progress (for reset functionality)
CREATE POLICY "Users can delete their own progress" 
ON public.user_lesson_progress 
FOR DELETE 
USING (auth.uid() = user_id);