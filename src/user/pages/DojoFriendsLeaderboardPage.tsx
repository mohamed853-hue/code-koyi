import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Crown, Medal, Zap, Users, Target, BookOpen, Sparkles, Gift, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useFriends } from '@/hooks/useFriends';
import confetti from 'canvas-confetti';

interface FriendDojoScore {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  dojo_points: number;
  challenges_completed: number;
  friend_courses_played: number;
  rank: number;
}

const TOP_3_REWARDS = [
  { rank: 1, points: 500, icon: Crown, color: 'from-yellow-400 to-amber-500', label: 'Champion' },
  { rank: 2, points: 300, icon: Medal, color: 'from-gray-300 to-gray-400', label: 'Vice-Champion' },
  { rank: 3, points: 150, icon: Medal, color: 'from-amber-500 to-orange-500', label: 'Podium' },
];

export default function DojoFriendsLeaderboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: friends } = useFriends();
  const [showCelebration, setShowCelebration] = useState(false);
  const [rankImproved, setRankImproved] = useState(0);
  const [previousRank, setPreviousRank] = useState<number | null>(null);

  // Get current week start
  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    return weekStart.toISOString().split('T')[0];
  };

  // Get days until week reset
  const getDaysUntilReset = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    return daysUntilMonday;
  };

  // Fetch friends dojo scores
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['dojo-friends-leaderboard', user?.id, friends?.length],
    queryFn: async () => {
      if (!user || !friends) return [];
      
      const weekStart = getWeekStart();
      const friendIds = friends.map(f => f.user_id);
      const allUserIds = [user.id, ...friendIds];
      
      // Get dojo scores for friends
      const { data: dojoScores } = await supabase
        .from('dojo_scores')
        .select('*')
        .eq('week_start', weekStart)
        .in('user_id', allUserIds);
      
      // Get completed challenges count
      const { data: challenges } = await supabase
        .from('dojo_challenges')
        .select('user_id')
        .eq('is_completed', true)
        .gte('challenge_date', weekStart)
        .in('user_id', allUserIds);
      
      // Get friend courses played count
      const { data: coursePlays } = await supabase
        .from('course_plays')
        .select('user_id, course_id')
        .gte('created_at', weekStart)
        .in('user_id', allUserIds);
      
      // Get user profiles
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', allUserIds);
      
      // Calculate Dojo points for each user
      const userScores: FriendDojoScore[] = allUserIds.map(userId => {
        const profile = profiles?.find(p => p.user_id === userId);
        const dojoScore = dojoScores?.find(s => s.user_id === userId);
        const userChallenges = challenges?.filter(c => c.user_id === userId) || [];
        const userCoursePlays = coursePlays?.filter(p => p.user_id === userId) || [];
        
        // Dojo Points calculation:
        // - Exercises completed: 10 points each
        // - Challenge completed: 50 points
        // - Friend course played: 25 points
        const dojoPoints = ((dojoScore?.exercises_completed || 0) * 10) + 
                          (userChallenges.length * 50) + 
                          (userCoursePlays.length * 25);
        
        return {
          user_id: userId,
          display_name: profile?.display_name || 'Anonyme',
          avatar_url: profile?.avatar_url || null,
          dojo_points: dojoPoints,
          challenges_completed: userChallenges.length,
          friend_courses_played: userCoursePlays.length,
          rank: 0
        };
      });
      
      // Sort by points and assign ranks
      userScores.sort((a, b) => b.dojo_points - a.dojo_points);
      userScores.forEach((score, index) => {
        score.rank = index + 1;
      });
      
      return userScores;
    },
    enabled: !!user && !!friends
  });

  const currentUserScore = leaderboard?.find(l => l.user_id === user?.id);

  // Check for rank improvement and trigger celebration
  useEffect(() => {
    if (currentUserScore && previousRank !== null) {
      const improvement = previousRank - currentUserScore.rank;
      if (improvement > 0) {
        setRankImproved(improvement);
        setShowCelebration(true);
        
        // Trigger confetti
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
        
        setTimeout(() => setShowCelebration(false), 3000);
      }
    }
    if (currentUserScore) {
      setPreviousRank(currentUserScore.rank);
    }
  }, [currentUserScore?.rank]);

  // Store rank in localStorage to detect improvement on next visit
  useEffect(() => {
    if (currentUserScore) {
      const storedRank = localStorage.getItem(`dojo-rank-${user?.id}`);
      if (storedRank) {
        const stored = parseInt(storedRank);
        if (stored > currentUserScore.rank) {
          setRankImproved(stored - currentUserScore.rank);
          setShowCelebration(true);
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.5 }
          });
          setTimeout(() => setShowCelebration(false), 4000);
        }
      }
      localStorage.setItem(`dojo-rank-${user?.id}`, currentUserScore.rank.toString());
    }
  }, [currentUserScore?.rank, user?.id]);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2: return <Medal className="w-6 h-6 text-gray-400" />;
      case 3: return <Medal className="w-6 h-6 text-amber-600" />;
      default: return <span className="w-6 h-6 flex items-center justify-center font-bold text-muted-foreground">{rank}</span>;
    }
  };

  const userReward = currentUserScore && currentUserScore.rank <= 3 
    ? TOP_3_REWARDS.find(r => r.rank === currentUserScore.rank) 
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-background pb-24">
      {/* Celebration Overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowCelebration(false)}
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 180 }}
              transition={{ type: 'spring', damping: 15 }}
              className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-8 text-white text-center max-w-sm mx-4"
            >
              <motion.div
                animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Sparkles className="w-16 h-16 mx-auto mb-4 text-yellow-300" />
              </motion.div>
              <h2 className="text-2xl font-bold mb-2">Tu montes!</h2>
              <p className="text-4xl font-black mb-2">+{rankImproved} place{rankImproved > 1 ? 's' : ''}</p>
              <p className="opacity-80">Continue comme ça!</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b px-4 py-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Classement Amis
            </h1>
            <p className="text-sm text-muted-foreground">Points Dojo cette semaine</p>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Weekly Rewards Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-4 mb-4 text-white"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold flex items-center gap-2">
              <Gift className="w-5 h-5" />
              Récompenses Top 3
            </h3>
            <span className="text-sm bg-white/20 px-2 py-1 rounded-full">
              {getDaysUntilReset()}j restants
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {TOP_3_REWARDS.map((reward) => (
              <motion.div
                key={reward.rank}
                whileHover={{ scale: 1.05 }}
                className={`bg-gradient-to-br ${reward.color} rounded-xl p-3 text-center ${
                  userReward?.rank === reward.rank ? 'ring-2 ring-white ring-offset-2 ring-offset-purple-500' : ''
                }`}
              >
                <reward.icon className="w-6 h-6 mx-auto mb-1" />
                <p className="text-xs font-medium">{reward.label}</p>
                <p className="font-bold">+{reward.points}</p>
                <p className="text-xs opacity-80">pts Dojo</p>
              </motion.div>
            ))}
          </div>
          {userReward && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 bg-white/20 rounded-lg p-2 text-center text-sm"
            >
              <Star className="w-4 h-4 inline mr-1" />
              Tu gagnes <span className="font-bold">+{userReward.points} pts</span> à la fin de la semaine!
            </motion.div>
          )}
        </motion.div>

        {/* Points Explanation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-gradient-to-r from-indigo-100 to-purple-100 rounded-2xl p-4 mb-6"
        >
          <h3 className="font-bold mb-2 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-indigo-600" />
            Comment gagner des points Dojo
          </h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <Zap className="w-3 h-3" /> Exercice Dojo = 10 pts
            </p>
            <p className="flex items-center gap-2">
              <Target className="w-3 h-3" /> Défi complété = 50 pts
            </p>
            <p className="flex items-center gap-2">
              <BookOpen className="w-3 h-3" /> Cours d'ami joué = 25 pts
            </p>
          </div>
        </motion.div>

        {/* Current User Position */}
        {currentUserScore && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl p-4 mb-6 text-white"
          >
            <div className="flex items-center gap-4">
              <motion.div 
                className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center"
                animate={currentUserScore.rank <= 3 ? { scale: [1, 1.05, 1] } : {}}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <span className="text-2xl font-bold">#{currentUserScore.rank}</span>
              </motion.div>
              <div className="flex-1">
                <p className="font-bold">Ta position</p>
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1">
                    <Zap className="w-4 h-4" />
                    {currentUserScore.dojo_points} pts
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    {currentUserScore.challenges_completed}
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    {currentUserScore.friend_courses_played}
                  </span>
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
                <AvatarImage src={leaderboard[1]?.avatar_url || undefined} />
                <AvatarFallback>{leaderboard[1]?.display_name?.[0] || '2'}</AvatarFallback>
              </Avatar>
              <div className="bg-gray-400 w-20 h-20 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Medal className="w-6 h-6" />
                <span className="font-bold">2</span>
              </div>
              <p className="text-xs mt-1 text-center truncate w-20">{leaderboard[1]?.display_name}</p>
              <p className="text-xs text-indigo-600 font-bold">{leaderboard[1]?.dojo_points} pts</p>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="flex flex-col items-center"
            >
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Avatar className="h-20 w-20 mb-2 border-4 border-yellow-500">
                  <AvatarImage src={leaderboard[0]?.avatar_url || undefined} />
                  <AvatarFallback>{leaderboard[0]?.display_name?.[0] || '1'}</AvatarFallback>
                </Avatar>
              </motion.div>
              <div className="bg-gradient-to-br from-yellow-400 to-amber-500 w-24 h-28 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Crown className="w-8 h-8" />
                <span className="font-bold text-xl">1</span>
              </div>
              <p className="text-sm font-bold mt-1 text-center truncate w-24">{leaderboard[0]?.display_name}</p>
              <p className="text-xs text-indigo-600 font-bold">{leaderboard[0]?.dojo_points} pts</p>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <Avatar className="h-14 w-14 mb-2 border-4 border-amber-600">
                <AvatarImage src={leaderboard[2]?.avatar_url || undefined} />
                <AvatarFallback>{leaderboard[2]?.display_name?.[0] || '3'}</AvatarFallback>
              </Avatar>
              <div className="bg-amber-600 w-16 h-16 rounded-t-xl flex flex-col items-center justify-center text-white">
                <Medal className="w-5 h-5" />
                <span className="font-bold">3</span>
              </div>
              <p className="text-xs mt-1 text-center truncate w-16">{leaderboard[2]?.display_name}</p>
              <p className="text-xs text-indigo-600 font-bold">{leaderboard[2]?.dojo_points} pts</p>
            </motion.div>
          </motion.div>
        )}

        {/* Full Leaderboard */}
        <div className="space-y-2">
          {leaderboard?.slice(3).map((entry, index) => (
            <motion.div
              key={entry.user_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`rounded-xl p-3 flex items-center gap-3 ${
                entry.user_id === user?.id 
                  ? 'bg-indigo-100 border-indigo-300 border' 
                  : 'bg-card border'
              }`}
            >
              {getRankIcon(entry.rank)}
              <Avatar className="h-10 w-10">
                <AvatarImage src={entry.avatar_url || undefined} />
                <AvatarFallback>{entry.display_name?.[0] || '?'}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-medium">{entry.display_name}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    {entry.challenges_completed}
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    {entry.friend_courses_played}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 font-bold text-indigo-600">
                <Zap className="w-4 h-4" />
                {entry.dojo_points}
              </div>
            </motion.div>
          ))}

          {(!leaderboard || leaderboard.length === 0) && !isLoading && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Aucun ami</h3>
              <p className="text-muted-foreground mb-4">Ajoute des amis pour comparer tes scores!</p>
              <Button onClick={() => navigate('/app/profile')}>
                Ajouter des amis
              </Button>
            </div>
          )}

          {leaderboard && leaderboard.length === 1 && (
            <div className="text-center py-8 bg-card rounded-xl border">
              <p className="text-muted-foreground">Tu es seul pour l'instant!</p>
              <p className="text-sm">Invite des amis pour rivaliser</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
