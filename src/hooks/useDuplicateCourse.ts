import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function useDuplicateCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (courseId: string) => {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      // Fetch the original course
      const { data: originalCourse, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;

      // Create the new course (copy)
      const { data: newCourse, error: newCourseError } = await supabase
        .from('courses')
        .insert({
          title: `${originalCourse.title} (copie)`,
          language_code: originalCourse.language_code,
          source_language: originalCourse.source_language,
          level: originalCourse.level,
          description: originalCourse.description,
          tags: originalCourse.tags,
          user_id: user.id
        })
        .select()
        .single();

      if (newCourseError) throw newCourseError;

      // Fetch all lessons from original course
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (lessonsError) throw lessonsError;

      // Duplicate lessons and exercises
      for (const lesson of lessons || []) {
        // Create new lesson
        const { data: newLesson, error: newLessonError } = await supabase
          .from('lessons')
          .insert({
            course_id: newCourse.id,
            title: lesson.title,
            order_index: lesson.order_index
          })
          .select()
          .single();

        if (newLessonError) throw newLessonError;

        // Fetch exercises from original lesson
        const { data: exercises, error: exercisesError } = await supabase
          .from('exercises')
          .select('*')
          .eq('lesson_id', lesson.id);

        if (exercisesError) throw exercisesError;

        // Create new exercises
        if (exercises && exercises.length > 0) {
          const newExercises = exercises.map(ex => ({
            lesson_id: newLesson.id,
            prompt: ex.prompt,
            correct_answer: ex.correct_answer,
            type: ex.type,
            distractors: ex.distractors,
            audio_url: ex.audio_url
          }));

          const { error: newExError } = await supabase
            .from('exercises')
            .insert(newExercises);

          if (newExError) throw newExError;
        }
      }

      return newCourse;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast({
        title: 'Cours dupliqué',
        description: `"${data.title}" a été créé avec toutes ses leçons et exercices.`,
      });
    },
    onError: (error) => {
      toast({
        title: 'Erreur',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}
