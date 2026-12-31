import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export interface LessonProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  course_id: string;
  is_completed: boolean;
  completed_at: string | null;
  xp_earned: number;
  mistakes_count: number;
}

// Fetch user's lesson progress
export function useLessonProgress() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('user-progress-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_lesson_progress',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['lesson-progress'],
    queryFn: async (): Promise<LessonProgress[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('user_lesson_progress')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      return data || [];
    },
  });
}

// Get completed lesson IDs
export function useCompletedLessons() {
  const { data: progress } = useLessonProgress();
  
  const completedLessonIds = progress
    ?.filter(p => p.is_completed)
    .map(p => p.lesson_id) || [];

  return completedLessonIds;
}

// Mutation to complete a lesson
export function useCompleteLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      lessonId, 
      courseId, 
      xpEarned, 
      mistakesCount 
    }: { 
      lessonId: string; 
      courseId: string;
      xpEarned: number;
      mistakesCount: number;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Check if progress already exists
      const { data: existing } = await supabase
        .from('user_lesson_progress')
        .select('id')
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId)
        .single();

      if (existing) {
        // Update existing progress
        const { error } = await supabase
          .from('user_lesson_progress')
          .update({
            is_completed: true,
            completed_at: new Date().toISOString(),
            xp_earned: xpEarned,
            mistakes_count: mistakesCount,
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Insert new progress
        const { error } = await supabase
          .from('user_lesson_progress')
          .insert({
            user_id: user.id,
            lesson_id: lessonId,
            course_id: courseId,
            is_completed: true,
            completed_at: new Date().toISOString(),
            xp_earned: xpEarned,
            mistakes_count: mistakesCount,
          });

        if (error) throw error;
      }

      // Update user profile XP
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('xp_total, lessons_completed')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        await supabase
          .from('user_profiles')
          .update({
            xp_total: (profile.xp_total || 0) + xpEarned,
            lessons_completed: (profile.lessons_completed || 0) + 1,
            last_activity_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

// Mutation to save exercise error for spaced repetition
export function useSaveExerciseError() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      exerciseId, 
      lessonId 
    }: { 
      exerciseId: string; 
      lessonId: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Check if error already exists for this exercise
      const { data: existing } = await supabase
        .from('user_exercise_errors')
        .select('id, error_count')
        .eq('user_id', user.id)
        .eq('exercise_id', exerciseId)
        .maybeSingle();

      if (existing) {
        // Update existing error - increment count and reset review
        const { error } = await supabase
          .from('user_exercise_errors')
          .update({
            error_count: (existing.error_count || 1) + 1,
            last_error_at: new Date().toISOString(),
            next_review_at: new Date().toISOString(), // Available for review immediately
            review_interval: 1, // Reset interval
            is_mastered: false,
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Insert new error
        const { error } = await supabase
          .from('user_exercise_errors')
          .insert({
            user_id: user.id,
            exercise_id: exerciseId,
            lesson_id: lessonId,
            error_count: 1,
            last_error_at: new Date().toISOString(),
            next_review_at: new Date().toISOString(),
            review_interval: 1,
            is_mastered: false,
          });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-exercise-errors'] });
    },
  });
}
