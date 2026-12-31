import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Target, Zap, CheckCircle2, Lock, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface Challenge {
  id: string;
  type: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
  icon: React.ReactNode;
}

export default function DailyChallengesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch daily challenge
  const { data: dailyChallenge, isLoading } = useQuery({
    queryKey: ['daily-challenge', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const today = new Date().toISOString().split('T')[0];
      
      // Check if challenge exists for today
      const { data: existing, error } = await supabase
        .from('dojo_challenges')
        .select('*')
        .eq('user_id', user.id)
        .eq('challenge_date', today)
        .eq('challenge_type', 'daily')
        .single();

      if (existing) return existing;

      // Create new daily challenge
      const { data: newChallenge, error: insertError } = await supabase
        .from('dojo_challenges')
        .insert({
          user_id: user.id,
          challenge_date: today,
          challenge_type: 'daily',
          exercises_required: 10,
          xp_reward: 50
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return newChallenge;
    },
    enabled: !!user,
  });

  // Fetch user's exercise count today (filtered by language pair)
  const { data: todayProgress } = useQuery({
    queryKey: ['today-exercises', user?.id, sourceLang, targetLang],
    queryFn: async () => {
      if (!user) return 0;
      
      // First get courses that match the user's language pair
      const { data: matchingCourses, error: coursesError } = await supabase
        .from('courses')
        .select('id')
        .eq('source_language', sourceLang)
        .eq('language_code', targetLang);
      
      if (coursesError) throw coursesError;
      if (!matchingCourses || matchingCourses.length === 0) return 0;
      
      const courseIds = matchingCourses.map(c => c.id);
      
      // Get lessons from those courses
      const { data: matchingLessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id')
        .in('course_id', courseIds);
      
      if (lessonsError) throw lessonsError;
      if (!matchingLessons || matchingLessons.length === 0) return 0;
      
      const lessonIds = matchingLessons.map(l => l.id);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data } = await supabase
        .from('user_lesson_progress')
        .select('*')
        .eq('user_id', user.id)
        .in('lesson_id', lessonIds)
        .gte('completed_at', today.toISOString());

      return data?.length || 0;
    },
    enabled: !!user,
  });

  // Fetch Dojo badges
  const { data: userBadges } = useQuery({
    queryKey: ['user-dojo-badges', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from('user_dojo_badges')
        .select('*, dojo_badges(*)')
        .eq('user_id', user.id);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: allBadges } = useQuery({
    queryKey: ['dojo-badges'],
    queryFn: async () => {
      const { data } = await supabase.from('dojo_badges').select('*');
      return data || [];
    },
  });

  // Complete challenge
  const completeChallenge = useMutation({
    mutationFn: async () => {
      if (!user || !dailyChallenge) return;
      
      await supabase
        .from('dojo_challenges')
        .update({
          is_completed: true,
          completed_at: new Date().toISOString(),
          exercises_completed: dailyChallenge.exercises_required
        })
        .eq('id', dailyChallenge.id);

      // Update user XP
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('xp_total')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        await supabase
          .from('user_profiles')
          .update({ xp_total: (profile.xp_total || 0) + dailyChallenge.xp_reward })
          .eq('user_id', user.id);
      }
    },
    onSuccess: () => {
      toast.success(`+${dailyChallenge?.xp_reward} XP gagnés!`);
      queryClient.invalidateQueries({ queryKey: ['daily-challenge'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    }
  });

  const challenges: Challenge[] = [
    {
      id: 'daily',
      type: 'daily',
      title: 'Défi du jour',
      description: 'Complète 10 exercices',
      target: dailyChallenge?.exercises_required || 10,
      progress: Math.min(todayProgress || 0, dailyChallenge?.exercises_required || 10),
      xpReward: dailyChallenge?.xp_reward || 50,
      completed: dailyChallenge?.is_completed || false,
      icon: <Target className="w-6 h-6" />
    },
    {
      id: 'quick',
      type: 'quick',
      title: 'Révision rapide',
      description: 'Fais une révision rapide',
      target: 1,
      progress: 0,
      xpReward: 20,
      completed: false,
      icon: <Zap className="w-6 h-6" />
    },
    {
      id: 'timed',
      type: 'timed',
      title: 'Contre la montre',
      description: 'Complète un mode chrono',
      target: 1,
      progress: 0,
      xpReward: 30,
      completed: false,
      icon: <Trophy className="w-6 h-6" />
    }
  ];

  const canClaimReward = (dailyChallenge?.exercises_completed || 0) >= (dailyChallenge?.exercises_required || 10) 
    && !dailyChallenge?.is_completed;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b px-4 py-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">Défis quotidiens</h1>
            <p className="text-sm text-muted-foreground">Gagne des XP supplémentaires</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Today's Progress */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold">Progression du jour</h2>
              <p className="text-white/80 text-sm">Exercices complétés</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold">{todayProgress || 0}</p>
              <p className="text-white/80 text-sm">/ {dailyChallenge?.exercises_required || 10}</p>
            </div>
          </div>
          <Progress 
            value={((todayProgress || 0) / (dailyChallenge?.exercises_required || 10)) * 100} 
            className="h-3 bg-white/30 [&>div]:bg-white"
          />
        </motion.div>

        {/* Challenges List */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground">DÉFIS DISPONIBLES</h3>
          
          {challenges.map((challenge, index) => (
            <motion.div
              key={challenge.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`bg-card border rounded-2xl p-4 ${
                challenge.completed ? 'border-green-500 bg-green-50' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                  challenge.completed 
                    ? 'bg-green-500 text-white' 
                    : 'bg-orange-100 text-orange-600'
                }`}>
                  {challenge.completed ? <CheckCircle2 className="w-7 h-7" /> : challenge.icon}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold">{challenge.title}</h4>
                    <div className="flex items-center gap-1 text-sm font-bold text-orange-600">
                      <Zap className="w-4 h-4" />
                      +{challenge.xpReward} XP
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{challenge.description}</p>
                  
                  {!challenge.completed && (
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={(challenge.progress / challenge.target) * 100} 
                        className="flex-1 h-2"
                      />
                      <span className="text-xs font-medium text-muted-foreground">
                        {challenge.progress}/{challenge.target}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              {challenge.id === 'daily' && canClaimReward && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4"
                >
                  <Button 
                    className="w-full bg-gradient-to-r from-orange-500 to-amber-500"
                    onClick={() => completeChallenge.mutate()}
                  >
                    <Gift className="w-4 h-4 mr-2" />
                    Récupérer la récompense
                  </Button>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Dojo Badges */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground">BADGES DU DOJO</h3>
          
          <div className="grid grid-cols-4 gap-3">
            {allBadges?.map((badge) => {
              const earned = userBadges?.some(ub => ub.badge_id === badge.id);
              
              return (
                <motion.div
                  key={badge.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`aspect-square rounded-2xl flex flex-col items-center justify-center p-2 ${
                    earned 
                      ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white' 
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <span className="text-2xl mb-1">{badge.emoji}</span>
                  <p className="text-[10px] text-center font-medium line-clamp-2">{badge.name}</p>
                  {!earned && <Lock className="w-3 h-3 mt-1 opacity-50" />}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
