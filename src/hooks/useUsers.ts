import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  email: string | null;
  xp_total: number;
  current_streak: number;
  longest_streak: number;
  lessons_completed: number;
  league: string;
  is_banned: boolean;
  last_activity_at: string | null;
  created_at: string;
  friend_code: string | null;
}

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('xp_total', { ascending: false });
      
      if (error) throw error;
      return data as UserProfile[];
    },
  });
}

export function useBanUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, banned }: { userId: string; banned: boolean }) => {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_banned: banned })
        .eq('user_id', userId);
      
      if (error) throw error;
    },
    onSuccess: (_, { banned }) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(banned ? 'Utilisateur banni' : 'Utilisateur réactivé');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour');
    },
  });
}
