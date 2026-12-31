import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useFriends } from '@/hooks/useFriends';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export function useDojoData(userId: string | undefined) {
  const navigate = useNavigate();
  const { data: friends = [] } = useFriends();

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch user's exercise errors for spaced repetition (filtered by language pair)
  const { data: errors, isLoading, refetch } = useQuery({
    queryKey: ['user-exercise-errors', userId, sourceLang, targetLang],
    queryFn: async () => {
      if (!userId) return [];
      
      // First get courses that match the user's language pair
      const { data: matchingCourses, error: coursesError } = await supabase
        .from('courses')
        .select('id')
        .eq('source_language', sourceLang)
        .eq('language_code', targetLang);
      
      if (coursesError) throw coursesError;
      if (!matchingCourses || matchingCourses.length === 0) return [];
      
      const courseIds = matchingCourses.map(c => c.id);
      
      // Get lessons from those courses
      const { data: matchingLessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id')
        .in('course_id', courseIds);
      
      if (lessonsError) throw lessonsError;
      if (!matchingLessons || matchingLessons.length === 0) return [];
      
      const lessonIds = matchingLessons.map(l => l.id);
      
      // Get errors only for exercises from matching lessons
      const { data, error } = await supabase
        .from('user_exercise_errors')
        .select('*')
        .eq('user_id', userId)
        .eq('is_mastered', false)
        .in('lesson_id', lessonIds)
        .order('next_review_at', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch shared courses with friends
  const { data: sharedCourses } = useQuery({
    queryKey: ['shared-courses-dojo', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('course_shares')
        .select('*, user_created_courses(*)')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .eq('status', 'accepted');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch friend progress on shared courses
  const { data: friendProgress } = useQuery({
    queryKey: ['friend-progress-dojo', userId],
    queryFn: async () => {
      if (!userId || friends.length === 0) return [];
      const friendIds = friends.map((f: any) => f.user_id);
      
      const { data, error } = await supabase
        .from('user_course_progress')
        .select('*')
        .in('user_id', friendIds);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId && friends.length > 0,
  });

  const errorsToReview = errors?.filter(e => 
    new Date(e.next_review_at) <= new Date()
  ) || [];

  const handleHardMode = () => {
    if (errorsToReview.length === 0) {
      toast.info('Aucune erreur à réviser. Continuez vos leçons !');
      return;
    }
    navigate('/app/hard-mode');
  };

  const handleQuickReview = () => {
    navigate('/app/quick-review');
  };

  const getFriendCourseProgress = (friendId: string, courseId: string) => {
    const progress = friendProgress?.find(p => p.user_id === friendId && p.course_id === courseId);
    if (!progress) return 0;
    return progress.total_lessons > 0 
      ? Math.round((progress.lessons_completed / progress.total_lessons) * 100) 
      : 0;
  };

  return {
    errors,
    errorsToReview,
    isLoading,
    refetch,
    friends,
    sharedCourses,
    friendProgress,
    handleHardMode,
    handleQuickReview,
    getFriendCourseProgress,
  };
}
