import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useEffect, useState } from 'react';

// Types
export interface AdminAlert {
  id: string;
  type: 'xp_milestone' | 'streak_milestone' | 'suspicious_behavior' | 'new_user';
  user_id: string;
  user_name: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

export interface UserActivity {
  user_id: string;
  user_name: string;
  avatar_url: string | null;
  action: string;
  timestamp: string;
}

export interface UserCourseWithDetails {
  id: string;
  title: string;
  description: string | null;
  is_public: boolean;
  is_draft: boolean;
  created_at: string;
  likes_count: number;
  favorites_count: number;
  plays_count: number;
  average_rating: number;
  user_id: string;
  user_name: string | null;
  source_language: string;
  target_language: string;
  color: string;
  lessons_count: number;
}

export interface UserDetailedProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp_total: number;
  current_streak: number;
  longest_streak: number;
  lessons_completed: number;
  league: string;
  is_banned: boolean;
  last_activity_at: string | null;
  created_at: string;
  friend_code: string | null;
  friends_count: number;
  courses_created: number;
  total_likes_received: number;
  total_stars_received: number;
  challenges_won: number;
  challenges_lost: number;
}

// Real-time connected users simulation (based on recent activity)
export function useConnectedUsers() {
  return useQuery({
    queryKey: ['connected-users'],
    queryFn: async () => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, avatar_url, last_activity_at')
        .gte('last_activity_at', fiveMinutesAgo)
        .order('last_activity_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

// Activity Heatmap data
export function useActivityHeatmap() {
  return useQuery({
    queryKey: ['activity-heatmap'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_lesson_progress')
        .select('completed_at')
        .not('completed_at', 'is', null)
        .gte('completed_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
      
      if (error) throw error;
      
      // Group by hour of day
      const hourCounts: Record<number, number> = {};
      for (let i = 0; i < 24; i++) hourCounts[i] = 0;
      
      data?.forEach((item) => {
        if (item.completed_at) {
          const hour = new Date(item.completed_at).getHours();
          hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        }
      });
      
      return Object.entries(hourCounts).map(([hour, count]) => ({
        hour: parseInt(hour),
        count,
        label: `${hour}h`,
      }));
    },
  });
}

// Alerts system
export function useAdminAlerts() {
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);

  useEffect(() => {
    // Fetch initial alerts based on milestones
    const checkAlerts = async () => {
      const newAlerts: AdminAlert[] = [];
      
      // Check XP milestones (1000, 5000, 10000)
      const { data: xpMilestones } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, xp_total, last_activity_at')
        .or('xp_total.gte.1000,xp_total.gte.5000,xp_total.gte.10000')
        .order('last_activity_at', { ascending: false })
        .limit(10);

      xpMilestones?.forEach((user) => {
        let milestone = 0;
        if (user.xp_total >= 10000) milestone = 10000;
        else if (user.xp_total >= 5000) milestone = 5000;
        else if (user.xp_total >= 1000) milestone = 1000;
        
        if (milestone > 0) {
          newAlerts.push({
            id: `xp-${user.user_id}-${milestone}`,
            type: 'xp_milestone',
            user_id: user.user_id,
            user_name: user.display_name || 'Utilisateur',
            message: `a atteint ${milestone.toLocaleString()} XP!`,
            created_at: user.last_activity_at || new Date().toISOString(),
            is_read: false,
          });
        }
      });

      // Check streak milestones (7, 30, 100 days)
      const { data: streakMilestones } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, current_streak, last_activity_at')
        .or('current_streak.gte.7,current_streak.gte.30,current_streak.gte.100')
        .order('last_activity_at', { ascending: false })
        .limit(10);

      streakMilestones?.forEach((user) => {
        let milestone = 0;
        if (user.current_streak >= 100) milestone = 100;
        else if (user.current_streak >= 30) milestone = 30;
        else if (user.current_streak >= 7) milestone = 7;
        
        if (milestone > 0) {
          newAlerts.push({
            id: `streak-${user.user_id}-${milestone}`,
            type: 'streak_milestone',
            user_id: user.user_id,
            user_name: user.display_name || 'Utilisateur',
            message: `a atteint ${milestone} jours de streak!`,
            created_at: user.last_activity_at || new Date().toISOString(),
            is_read: false,
          });
        }
      });

      setAlerts(newAlerts.slice(0, 20));
    };

    checkAlerts();
    const interval = setInterval(checkAlerts, 60000); // Refresh every minute
    
    return () => clearInterval(interval);
  }, []);

  return { alerts, markAsRead: (id: string) => setAlerts(prev => prev.filter(a => a.id !== id)) };
}

// User courses for moderation
export function useUserCoursesModeration() {
  return useQuery({
    queryKey: ['user-courses-moderation'],
    queryFn: async () => {
      const { data: courses, error } = await supabase
        .from('user_created_courses')
        .select(`
          *,
          user_created_lessons(count)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get user names
      const userIds = [...new Set(courses?.map(c => c.user_id) || [])];
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, display_name')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p.display_name]) || []);

      return courses?.map(course => ({
        ...course,
        user_name: profileMap.get(course.user_id) || 'Inconnu',
        lessons_count: (course.user_created_lessons as any)?.[0]?.count || 0,
      })) as UserCourseWithDetails[];
    },
  });
}

// Delete user course
export function useDeleteUserCourse() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase
        .from('user_created_courses')
        .delete()
        .eq('id', courseId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-courses-moderation'] });
      toast.success('Cours supprimé');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression');
    },
  });
}

// Suspend user course (make it private)
export function useSuspendUserCourse() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase
        .from('user_created_courses')
        .update({ is_public: false })
        .eq('id', courseId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-courses-moderation'] });
      toast.success('Cours suspendu (rendu privé)');
    },
    onError: () => {
      toast.error('Erreur lors de la suspension');
    },
  });
}

// Update user XP/streak/etc manually
export function useUpdateUserStats() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, updates }: { 
      userId: string; 
      updates: Partial<{
        xp_total: number;
        current_streak: number;
        lessons_completed: number;
      }>;
    }) => {
      const { error } = await supabase
        .from('user_profiles')
        .update(updates)
        .eq('user_id', userId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Statistiques mises à jour');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour');
    },
  });
}

// Get detailed user profile with all stats
export function useDetailedUserProfile(userId: string | null) {
  return useQuery({
    queryKey: ['detailed-user-profile', userId],
    queryFn: async (): Promise<UserDetailedProfile | null> => {
      if (!userId) return null;

      // Get basic profile
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      // Get friends count
      const { count: friendsCount } = await supabase
        .from('friends')
        .select('*', { count: 'exact', head: true })
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);

      // Get courses created
      const { count: coursesCreated } = await supabase
        .from('user_created_courses')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Get total likes received on their courses
      const { data: userCourses } = await supabase
        .from('user_created_courses')
        .select('likes_count, average_rating')
        .eq('user_id', userId);

      const totalLikes = userCourses?.reduce((sum, c) => sum + (c.likes_count || 0), 0) || 0;
      const totalStars = userCourses?.reduce((sum, c) => sum + (c.average_rating || 0), 0) || 0;

      // Get challenge stats
      const { count: challengesWon } = await supabase
        .from('friend_challenges')
        .select('*', { count: 'exact', head: true })
        .eq('winner_id', userId);

      const { count: challengesLost } = await supabase
        .from('friend_challenges')
        .select('*', { count: 'exact', head: true })
        .or(`challenger_id.eq.${userId},challenged_id.eq.${userId}`)
        .not('winner_id', 'eq', userId)
        .not('winner_id', 'is', null);

      return {
        ...profile,
        friends_count: friendsCount || 0,
        courses_created: coursesCreated || 0,
        total_likes_received: totalLikes,
        total_stars_received: totalStars,
        challenges_won: challengesWon || 0,
        challenges_lost: challengesLost || 0,
      };
    },
    enabled: !!userId,
  });
}

// Get user activity history
export function useUserActivityHistory(userId: string | null) {
  return useQuery({
    queryKey: ['user-activity-history', userId],
    queryFn: async () => {
      if (!userId) return [];

      // Get lesson progress
      const { data: lessonProgress } = await supabase
        .from('user_lesson_progress')
        .select('lesson_id, completed_at, xp_earned, mistakes_count')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(50);

      // Get challenges
      const { data: challenges } = await supabase
        .from('friend_challenges')
        .select('*')
        .or(`challenger_id.eq.${userId},challenged_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .limit(20);

      // Get courses created
      const { data: courses } = await supabase
        .from('user_created_courses')
        .select('id, title, created_at, is_public')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      const activities = [
        ...(lessonProgress?.map(lp => ({
          type: 'lesson' as const,
          description: `Leçon terminée (+${lp.xp_earned || 0} XP, ${lp.mistakes_count || 0} erreurs)`,
          timestamp: lp.completed_at,
        })) || []),
        ...(challenges?.map(c => ({
          type: 'challenge' as const,
          description: `Défi ${c.winner_id === userId ? 'gagné' : 'perdu'}`,
          timestamp: c.completed_at || c.created_at,
        })) || []),
        ...(courses?.map(c => ({
          type: 'course' as const,
          description: `Cours créé: "${c.title}" (${c.is_public ? 'public' : 'privé'})`,
          timestamp: c.created_at,
        })) || []),
      ].sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

      return activities.slice(0, 50);
    },
    enabled: !!userId,
  });
}

// Get user friends
export function useUserFriends(userId: string | null) {
  return useQuery({
    queryKey: ['user-friends', userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data: friendships } = await supabase
        .from('friends')
        .select('user_id, friend_id')
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);

      if (!friendships?.length) return [];

      const friendIds = friendships.map(f => f.user_id === userId ? f.friend_id : f.user_id);

      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, avatar_url, xp_total')
        .in('user_id', friendIds);

      return profiles || [];
    },
    enabled: !!userId,
  });
}
