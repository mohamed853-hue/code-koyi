-- Add exercise_type column to user_created_lessons table
ALTER TABLE public.user_created_lessons
ADD COLUMN exercise_type text NOT NULL DEFAULT 'flashcard';

-- Add a comment to document the valid exercise types
COMMENT ON COLUMN public.user_created_lessons.exercise_type IS 'Exercise type: flashcard, multiple_choice, sentence_reconstruction, listen_write, matching_pairs, fill_blank, true_false';