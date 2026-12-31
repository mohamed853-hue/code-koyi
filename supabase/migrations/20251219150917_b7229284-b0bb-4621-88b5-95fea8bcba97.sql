-- Add DELETE policy for user_language_preferences
CREATE POLICY "Users can delete their own preferences"
ON public.user_language_preferences
FOR DELETE
USING (auth.uid() = user_id);