import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Crown, Medal, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export default function DojoLeaderboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Get current week start
  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    return weekStart.toISOString().split('T')[0];
  };

  // Fetch weekly leaderboard
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['dojo-leaderboard', getWeekStart()],
    queryFn: async () => {
      const weekStart = getWeekStart();
      
      const { data: scores, error } = await supabase
        .from('dojo_scores')
        .select('*')
        .eq('week_start', weekStart)
        .order('xp_earned', { ascending: false })
        .limit(50);

      if (error) throw error;
      if (!scores || scores.length === 0) return [];

      // Get user profiles
      const userIds = scores.map(s => s.user_id);
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('*')
        .in('user_id', userIds);

      return scores.map((score, index) => ({
        ...score,
        rank: index + 1,
        profile: profiles?.find(p => p.user_id === score.user_id)
      }));
    }
  });

  const currentUserRank = leaderboard?.find(l => l.user_id === user?.id);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2: return <Medal className="w-6 h-6 text-gray-400" />;
      case 3: return <Medal className="w-6 h-6 text-amber-600" />;
      default: return <span className="w-6 h-6 flex items-center justify-center font-bold text-muted-foreground">{rank}</span>;
    }
  };

  const getRankBg = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-500 to-amber-500 text-white';
      case 2: return 'bg-gradient-to-r from-gray-400 to-gray-500 text-white';
      case 3: return 'bg-gradient-to-r from-amber-600 to-orange-600 text-white';
      default: return 'bg-card border';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b px-4 py-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-purple-500" />
              Classement Dojo
            </h1>
            <p className="text-sm text-muted-foreground">Cette semaine</p>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Current User Position */}
        {currentUserRank && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl p-4 mb-6 text-white"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <span className="text-2xl font-bold">#{currentUserRank.rank}</span>
              </div>
              <div className="flex-1">
                <p className="font-bold">Ta position</p>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span>{currentUserRank.xp_earned} XP cette semaine</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Top 3 Podium */}
        {leaderboard && leaderboard.length >= 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-end justify-center gap-2 mb-8"
          >
            {/* 2nd Place */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <Avatar className="h-16 w-16 mb-2 border-4 border-gray-400">
                <AvatarImage src={leaderboard[1]?.profile?.avatar_url} />
                <AvatarFallback>{leaderboard[1]?.profile?.display_name?.[0] || '2'}</AvatarFallback>
              </Avatar>
              <div className="bg-gray-400 w-20 h-20 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Medal className="w-6 h-6" />
                <span className="font-bold">2</span>
              </div>
              <p className="text-xs mt-1 text-center truncate w-20">{leaderboard[1]?.profile?.display_name}</p>
              <p className="text-xs text-muted-foreground">{leaderboard[1]?.xp_earned} XP</p>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="flex flex-col items-center"
            >
              <Avatar className="h-20 w-20 mb-2 border-4 border-yellow-500">
                <AvatarImage src={leaderboard[0]?.profile?.avatar_url} />
                <AvatarFallback>{leaderboard[0]?.profile?.display_name?.[0] || '1'}</AvatarFallback>
              </Avatar>
              <div className="bg-gradient-to-br from-yellow-400 to-amber-500 w-24 h-28 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Crown className="w-8 h-8" />
                <span className="font-bold text-xl">1</span>
              </div>
              <p className="text-sm font-bold mt-1 text-center truncate w-24">{leaderboard[0]?.profile?.display_name}</p>
              <p className="text-xs text-muted-foreground">{leaderboard[0]?.xp_earned} XP</p>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <Avatar className="h-14 w-14 mb-2 border-4 border-amber-600">
                <AvatarImage src={leaderboard[2]?.profile?.avatar_url} />
                <AvatarFallback>{leaderboard[2]?.profile?.display_name?.[0] || '3'}</AvatarFallback>
              </Avatar>
              <div className="bg-amber-600 w-16 h-16 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Medal className="w-5 h-5" />
                <span className="font-bold">3</span>
              </div>
              <p className="text-xs mt-1 text-center truncate w-16">{leaderboard[2]?.profile?.display_name}</p>
              <p className="text-xs text-muted-foreground">{leaderboard[2]?.xp_earned} XP</p>
            </motion.div>
          </motion.div>
        )}

        {/* Full Leaderboard */}
        <div className="space-y-2">
          {leaderboard?.slice(3).map((entry, index) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`rounded-xl p-3 flex items-center gap-3 ${
                entry.user_id === user?.id 
                  ? 'bg-purple-100 border-purple-300 border' 
                  : 'bg-card border'
              }`}
            >
              {getRankIcon(entry.rank)}
              <Avatar className="h-10 w-10">
                <AvatarImage src={entry.profile?.avatar_url} />
                <AvatarFallback>{entry.profile?.display_name?.[0] || '?'}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-medium">{entry.profile?.display_name || 'Anonyme'}</p>
              </div>
              <div className="flex items-center gap-1 font-bold text-purple-600">
                <Zap className="w-4 h-4" />
                {entry.xp_earned}
              </div>
            </motion.div>
          ))}

          {(!leaderboard || leaderboard.length === 0) && (
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Aucun participant</h3>
              <p className="text-muted-foreground">Sois le premier à marquer des points!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
