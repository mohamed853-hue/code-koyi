import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface LeaderboardProfile {
  id: string | null;
  user_id: string | null;
  display_name: string | null;
  avatar_url: string | null;
  xp_total: number | null;
  league: string | null;
  current_streak: number | null;
  friend_code?: string | null;
}

export function useProfileData(userId: string | undefined) {
  const queryClient = useQueryClient();

  // Fetch user profile
  const { data: profile, isLoading } = useQuery({
    queryKey: ['user-profile', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!userId,
  });

  // Fetch user badges
  const { data: userBadges } = useQuery({
    queryKey: ['user-badges', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('user_badges')
        .select('*, badges(*)')
        .eq('user_id', userId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch all badges
  const { data: allBadges } = useQuery({
    queryKey: ['all-badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .eq('is_active', true);
      
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch favorite courses
  const { data: favoriteCourses } = useQuery({
    queryKey: ['favorite-courses', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('course_favorites')
        .select('*, user_created_courses(*)')
        .eq('user_id', userId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch friend invitations
  const { data: invitations } = useQuery({
    queryKey: ['friend-invitations', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('friend_invitations')
        .select('*')
        .eq('receiver_id', userId)
        .eq('status', 'pending');
      
      if (error) throw error;
      
      const senderIds = data?.map(i => i.sender_id) || [];
      if (senderIds.length === 0) return [];
      
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', senderIds);
      
      return data?.map(inv => ({
        ...inv,
        sender_profile: profiles?.find(p => p.user_id === inv.sender_id)
      })) || [];
    },
    enabled: !!userId,
  });

  // Fetch shared courses
  const { data: sharedCourses } = useQuery({
    queryKey: ['shared-courses', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('course_shares')
        .select('*, user_created_courses(*)')
        .eq('receiver_id', userId)
        .eq('status', 'accepted');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch course progress
  const { data: courseProgress } = useQuery({
    queryKey: ['course-progress', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('user_course_progress')
        .select('*')
        .eq('user_id', userId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  // Fetch all users for search
  const { data: allUsers } = useQuery({
    queryKey: ['all-users-search'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .limit(100);
      
      if (error) throw error;
      return (data || []) as LeaderboardProfile[];
    },
  });

  // Fetch friends
  const { data: friends } = useQuery({
    queryKey: ['friends', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('friends')
        .select('*')
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
      
      if (error) throw error;
      
      const friendIds = data?.map(f => f.user_id === userId ? f.friend_id : f.user_id) || [];
      if (friendIds.length === 0) return [];
      
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', friendIds);
      
      return profiles || [];
    },
    enabled: !!userId,
  });

  // Send friend invitation
  const sendInvitation = useMutation({
    mutationFn: async (receiverId: string) => {
      if (!userId) throw new Error('Not authenticated');
      
      const { data: existingFriend } = await supabase
        .from('friends')
        .select('id')
        .or(`and(user_id.eq.${userId},friend_id.eq.${receiverId}),and(user_id.eq.${receiverId},friend_id.eq.${userId})`)
        .maybeSingle();
      
      if (existingFriend) {
        throw new Error('Vous êtes déjà amis!');
      }
      
      const { data: existingInvitation } = await supabase
        .from('friend_invitations')
        .select('id, status')
        .or(`and(sender_id.eq.${userId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${userId})`)
        .in('status', ['pending', 'accepted'])
        .maybeSingle();
      
      if (existingInvitation) {
        throw new Error('Une invitation existe déjà');
      }
      
      const { error } = await supabase
        .from('friend_invitations')
        .insert({
          sender_id: userId,
          receiver_id: receiverId
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Invitation envoyée!');
      queryClient.invalidateQueries({ queryKey: ['friend-invitations'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erreur lors de l\'envoi');
    }
  });

  // Accept invitation
  const acceptInvitation = useMutation({
    mutationFn: async (invitationId: string) => {
      if (!userId) throw new Error('Not authenticated');
      
      const { data: invitation } = await supabase
        .from('friend_invitations')
        .select('*')
        .eq('id', invitationId)
        .single();
      
      if (!invitation) throw new Error('Invitation not found');
      
      await supabase
        .from('friend_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitationId);
      
      await supabase.from('friends').insert([
        { user_id: userId, friend_id: invitation.sender_id },
        { user_id: invitation.sender_id, friend_id: userId }
      ]);
    },
    onSuccess: () => {
      toast.success('Ami ajouté!');
      queryClient.invalidateQueries({ queryKey: ['friend-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
    onError: () => {
      toast.error('Erreur');
    }
  });

  // Reject invitation
  const rejectInvitation = useMutation({
    mutationFn: async (invitationId: string) => {
      await supabase
        .from('friend_invitations')
        .update({ status: 'rejected' })
        .eq('id', invitationId);
    },
    onSuccess: () => {
      toast.success('Invitation refusée');
      queryClient.invalidateQueries({ queryKey: ['friend-invitations'] });
    }
  });

  const getCourseProgress = (courseId: string) => {
    const progress = courseProgress?.find(p => p.course_id === courseId);
    if (!progress) return 0;
    return progress.total_lessons > 0 
      ? Math.round((progress.lessons_completed / progress.total_lessons) * 100) 
      : 0;
  };

  return {
    profile,
    isLoading,
    userBadges,
    allBadges,
    favoriteCourses,
    invitations,
    sharedCourses,
    courseProgress,
    allUsers,
    friends,
    sendInvitation,
    acceptInvitation,
    rejectInvitation,
    getCourseProgress,
    queryClient,
  };
}
