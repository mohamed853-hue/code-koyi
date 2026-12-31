import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LeaderboardProfile {
  id: string | null;
  user_id: string | null;
  display_name: string | null;
  avatar_url: string | null;
  xp_total: number | null;
  league: string | null;
  current_streak: number | null;
  friend_code: string | null;
}

export function useLeaderboard() {
  return useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      // Use the secure view that only exposes public leaderboard data
      const { data, error } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .order('xp_total', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return (data || []) as LeaderboardProfile[];
    },
  });
}