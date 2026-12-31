import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DailyStat {
  id: string;
  date: string;
  active_users: number;
  new_users: number;
  lessons_completed: number;
  xp_earned: number;
}

export interface Language {
  id: string;
  code: string;
  name: string;
  flag_emoji: string;
  flag_url: string | null;
  learner_count: number;
  is_active: boolean;
}

export interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp_total: number;
  current_streak: number;
  longest_streak: number;
  league: string;
  lessons_completed: number;
  last_activity_at: string | null;
  is_banned: boolean;
}

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  emoji: string;
  color: string;
  condition_type: string;
  condition_value: number;
  is_active: boolean;
}

export function useDailyStats(days: number = 30) {
  return useQuery({
    queryKey: ['daily-stats', days],
    queryFn: async (): Promise<DailyStat[]> => {
      const { data, error } = await supabase
        .from('daily_stats')
        .select('*')
        .order('date', { ascending: true })
        .limit(days);

      if (error) throw error;
      return (data || []) as DailyStat[];
    },
  });
}

export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: async (): Promise<Language[]> => {
      const { data, error } = await supabase
        .from('languages')
        .select('*')
        .order('learner_count', { ascending: false });

      if (error) throw error;
      return (data || []) as Language[];
    },
  });
}

export function useUserProfiles(limit: number = 50) {
  return useQuery({
    queryKey: ['user-profiles', limit],
    queryFn: async (): Promise<UserProfile[]> => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('xp_total', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []) as UserProfile[];
    },
  });
}

export function useBadges() {
  return useQuery({
    queryKey: ['badges'],
    queryFn: async (): Promise<Badge[]> => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .eq('is_active', true)
        .order('condition_value', { ascending: true });

      if (error) throw error;
      return (data || []) as Badge[];
    },
  });
}

export function useStatsOverview() {
  return useQuery({
    queryKey: ['stats-overview'],
    queryFn: async () => {
      const { count: coursesCount } = await supabase
        .from('courses')
        .select('*', { count: 'exact', head: true });
      
      const { count: lessonsCount } = await supabase
        .from('lessons')
        .select('*', { count: 'exact', head: true });
      
      const { count: exercisesCount } = await supabase
        .from('exercises')
        .select('*', { count: 'exact', head: true });

      const { count: profilesCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

      // Compter les leçons complétées (distinctes)
      const { count: completedLessonsCount } = await supabase
        .from('user_lesson_progress')
        .select('*', { count: 'exact', head: true })
        .eq('is_completed', true);

      // Compter les leçons en cours (non complétées)
      const { count: inProgressLessonsCount } = await supabase
        .from('user_lesson_progress')
        .select('*', { count: 'exact', head: true })
        .eq('is_completed', false);

      // Calculer les vraies stats d'aujourd'hui depuis les tables réelles
      const today = new Date().toISOString().split('T')[0];
      
      // Utilisateurs actifs aujourd'hui (ceux qui ont une activité récente)
      const { count: todayActiveUsersCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .gte('last_activity_at', today);

      // Nouveaux utilisateurs aujourd'hui
      const { count: todayNewUsersCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today);

      // Leçons complétées aujourd'hui
      const { count: todayLessonsCount } = await supabase
        .from('user_lesson_progress')
        .select('*', { count: 'exact', head: true })
        .eq('is_completed', true)
        .gte('completed_at', today);

      // XP total gagné aujourd'hui
      const { data: todayXpData } = await supabase
        .from('user_lesson_progress')
        .select('xp_earned')
        .gte('completed_at', today);
      
      const todayXpTotal = todayXpData?.reduce((sum, row) => sum + (row.xp_earned || 0), 0) || 0;

      return {
        totalCourses: coursesCount || 0,
        totalLessons: lessonsCount || 0,
        totalExercises: exercisesCount || 0,
        totalUsers: profilesCount || 0,
        completedLessons: completedLessonsCount || 0,
        inProgressLessons: inProgressLessonsCount || 0,
        todayActiveUsers: todayActiveUsersCount || 0,
        todayNewUsers: todayNewUsersCount || 0,
        todayLessonsCompleted: todayLessonsCount || 0,
        todayXpEarned: todayXpTotal,
      };
    },
  });
}
