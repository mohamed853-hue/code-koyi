import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export interface Friend {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp_total: number | null;
  league: string | null;
  friend_code: string | null;
}

export function useFriends() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['friends', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // Get all friend relationships
      const { data: friendships, error: friendsError } = await supabase
        .from('friends')
        .select('*')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);
      
      if (friendsError) throw friendsError;
      
      // Get the friend IDs (the other person in each relationship)
      const friendIds = friendships?.map(f => 
        f.user_id === user.id ? f.friend_id : f.user_id
      ) || [];
      
      if (friendIds.length === 0) return [];
      
      // Fetch friend profiles from leaderboard_profiles (publicly accessible)
      const { data: profiles, error: profilesError } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', friendIds);
      
      if (profilesError) throw profilesError;
      
      return (profiles || []).map(p => ({
        id: p.id || '',
        user_id: p.user_id || '',
        display_name: p.display_name,
        avatar_url: p.avatar_url,
        xp_total: p.xp_total,
        league: p.league,
        friend_code: p.friend_code
      })) as Friend[];
    },
    enabled: !!user,
  });
}

export function useReceivedCourses() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['received-courses', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('course_shares')
        .select('*, user_created_courses(*)')
        .eq('receiver_id', user.id);
      
      if (error) throw error;
      
      // Get sender profiles
      const senderIds = data?.map(s => s.sender_id) || [];
      if (senderIds.length === 0) return data || [];
      
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', senderIds);
      
      return (data || []).map(share => ({
        ...share,
        sender_profile: profiles?.find(p => p.user_id === share.sender_id)
      }));
    },
    enabled: !!user,
  });
}

export function useAcceptShare() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase
        .from('course_shares')
        .update({ status: 'accepted' })
        .eq('id', shareId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Cours accepté!');
      queryClient.invalidateQueries({ queryKey: ['received-courses'] });
    },
    onError: () => {
      toast.error('Erreur');
    }
  });
}

export function useDeclineShare() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase
        .from('course_shares')
        .update({ status: 'declined' })
        .eq('id', shareId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Cours refusé');
      queryClient.invalidateQueries({ queryKey: ['received-courses'] });
    },
    onError: () => {
      toast.error('Erreur');
    }
  });
}