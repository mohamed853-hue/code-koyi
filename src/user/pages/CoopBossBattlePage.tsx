import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, Skull, Heart, Zap, CheckCircle2, XCircle, Trophy, Swords, 
  Users, Plus, Send, User, Crown, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useFriends } from '@/hooks/useFriends';
import { toast } from 'sonner';

const DAMAGE_PER_CORRECT = 15;

interface CoopBattle {
  id: string;
  creator_id: string;
  partner_id: string | null;
  boss_name: string;
  boss_max_health: number;
  boss_current_health: number;
  course_id: string | null;
  status: string;
  creator_health: number;
  partner_health: number;
  max_player_health: number;
  winner: string | null;
}

export default function CoopBossBattlePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { battleId } = useParams();
  const queryClient = useQueryClient();
  const { data: friends = [] } = useFriends();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [bossName, setBossName] = useState('Le Dragon');
  const [bossHealth, setBossHealth] = useState(150);
  const [playerHealth, setPlayerHealth] = useState(5);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  
  // Battle state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [bossShaking, setBossShaking] = useState(false);
  const [playerShaking, setPlayerShaking] = useState(false);
  const [shuffledAnswers, setShuffledAnswers] = useState<string[]>([]);

  // Fetch user's courses for battle
  const { data: myCourses = [] } = useQuery({
    queryKey: ['my-courses-for-battle', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from('user_created_courses')
        .select('*')
        .eq('user_id', user.id);
      return data || [];
    },
    enabled: !!user,
  });

  // Fetch pending battles (invitations)
  const { data: pendingBattles = [] } = useQuery({
    queryKey: ['pending-coop-battles', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from('coop_boss_battles')
        .select('*')
        .eq('partner_id', user.id)
        .eq('status', 'pending');
      return data || [];
    },
    enabled: !!user,
  });

  // Fetch active battle
  const { data: activeBattle, refetch: refetchBattle } = useQuery({
    queryKey: ['active-coop-battle', battleId],
    queryFn: async () => {
      if (!battleId) return null;
      const { data } = await supabase
        .from('coop_boss_battles')
        .select('*')
        .eq('id', battleId)
        .single();
      return data as CoopBattle | null;
    },
    enabled: !!battleId,
  });

  // Fetch exercises for battle
  const { data: exercises = [] } = useQuery({
    queryKey: ['coop-battle-exercises', activeBattle?.course_id],
    queryFn: async () => {
      if (!activeBattle?.course_id) return [];
      
      const { data: lessons } = await supabase
        .from('user_created_lessons')
        .select('*')
        .eq('course_id', activeBattle.course_id);
      
      // Create exercises from lessons
      return (lessons || []).map(l => ({
        id: l.id,
        prompt: l.source_text,
        correct_answer: l.target_text,
        distractors: generateDistractors(l.target_text, lessons || [])
      })).sort(() => Math.random() - 0.5);
    },
    enabled: !!activeBattle?.course_id && activeBattle?.status === 'active',
  });

  // Fetch partner profile
  const { data: partnerProfile } = useQuery({
    queryKey: ['partner-profile', activeBattle?.partner_id || activeBattle?.creator_id],
    queryFn: async () => {
      const partnerId = user?.id === activeBattle?.creator_id 
        ? activeBattle?.partner_id 
        : activeBattle?.creator_id;
      if (!partnerId) return null;
      
      const { data } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .eq('user_id', partnerId)
        .single();
      return data;
    },
    enabled: !!activeBattle && !!activeBattle.partner_id,
  });

  // Real-time subscription for battle updates
  useEffect(() => {
    if (!battleId) return;
    
    const channel = supabase
      .channel(`coop-battle-${battleId}`)
      .on('postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'coop_boss_battles', filter: `id=eq.${battleId}` },
        (payload) => {
          queryClient.setQueryData(['active-coop-battle', battleId], payload.new);
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [battleId, queryClient]);

  // Shuffle answers when exercise changes
  useEffect(() => {
    if (exercises.length > 0 && currentIndex < exercises.length) {
      const currentExercise = exercises[currentIndex];
      const answers = [currentExercise.correct_answer, ...currentExercise.distractors];
      setShuffledAnswers(answers.sort(() => Math.random() - 0.5));
    }
  }, [currentIndex, exercises]);

  const generateDistractors = (correctAnswer: string, lessons: any[]) => {
    const otherAnswers = lessons
      .filter(l => l.target_text !== correctAnswer)
      .map(l => l.target_text)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return otherAnswers;
  };

  // Create battle mutation
  const createBattle = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('coop_boss_battles')
        .insert({
          creator_id: user.id,
          boss_name: bossName,
          boss_max_health: bossHealth,
          boss_current_health: bossHealth,
          max_player_health: playerHealth,
          creator_health: playerHealth,
          partner_health: playerHealth,
          course_id: selectedCourse,
          status: 'pending'
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success('Boss créé! Invite un ami');
      setShowCreateModal(false);
      navigate(`/app/coop-boss/${data.id}`);
    },
    onError: () => {
      toast.error('Erreur lors de la création');
    }
  });

  // Invite friend mutation
  const inviteFriend = useMutation({
    mutationFn: async (friendId: string) => {
      if (!battleId) throw new Error('No battle');
      
      const { error } = await supabase
        .from('coop_boss_battles')
        .update({ partner_id: friendId })
        .eq('id', battleId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Invitation envoyée!');
      setShowInviteModal(false);
      refetchBattle();
    }
  });

  // Accept battle invitation
  const acceptBattle = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('coop_boss_battles')
        .update({ status: 'active' })
        .eq('id', id);
      
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      toast.success('Combat commencé!');
      navigate(`/app/coop-boss/${id}`);
      queryClient.invalidateQueries({ queryKey: ['pending-coop-battles'] });
    }
  });

  // Handle answer
  const handleAnswer = async (answer: string) => {
    if (selectedAnswer !== null || !activeBattle || !user) return;

    const currentExercise = exercises[currentIndex];
    const correct = answer === currentExercise.correct_answer;
    const isCreator = user.id === activeBattle.creator_id;
    
    setSelectedAnswer(answer);
    setIsCorrect(correct);

    const updates: Partial<CoopBattle> = {};
    
    if (correct) {
      setBossShaking(true);
      const newBossHealth = Math.max(0, activeBattle.boss_current_health - DAMAGE_PER_CORRECT);
      updates.boss_current_health = newBossHealth;
      
      if (newBossHealth <= 0) {
        updates.status = 'completed';
        updates.winner = 'players';
      }
      setTimeout(() => setBossShaking(false), 500);
    } else {
      setPlayerShaking(true);
      if (isCreator) {
        updates.creator_health = Math.max(0, activeBattle.creator_health - 1);
      } else {
        updates.partner_health = Math.max(0, activeBattle.partner_health - 1);
      }
      
      // Check if both players are dead
      const newCreatorHealth = isCreator ? (activeBattle.creator_health - 1) : activeBattle.creator_health;
      const newPartnerHealth = !isCreator ? (activeBattle.partner_health - 1) : activeBattle.partner_health;
      
      if (newCreatorHealth <= 0 && newPartnerHealth <= 0) {
        updates.status = 'completed';
        updates.winner = 'boss';
      }
      setTimeout(() => setPlayerShaking(false), 500);
    }

    // Update battle in database
    await supabase
      .from('coop_boss_battles')
      .update(updates)
      .eq('id', activeBattle.id);

    setTimeout(() => {
      if (activeBattle.boss_current_health > DAMAGE_PER_CORRECT && currentIndex < exercises.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
      }
    }, 1000);
  };

  const isCreator = user?.id === activeBattle?.creator_id;
  const myHealth = isCreator ? activeBattle?.creator_health : activeBattle?.partner_health;
  const partnerHealthValue = isCreator ? activeBattle?.partner_health : activeBattle?.creator_health;

  // Show battle list if no battleId
  if (!battleId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-gray-900 p-4 pb-24">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')} className="text-white">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-white">Boss Battle Coop</h1>
        </div>

        {/* Pending invitations */}
        {pendingBattles.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <Swords className="w-5 h-5 text-orange-400" />
              Invitations
            </h2>
            <div className="space-y-3">
              {pendingBattles.map((battle: any) => (
                <motion.div
                  key={battle.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white/10 backdrop-blur rounded-xl p-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white">{battle.boss_name}</h3>
                      <p className="text-sm text-white/70">PV Boss: {battle.boss_max_health}</p>
                    </div>
                    <Button 
                      onClick={() => acceptBattle.mutate(battle.id)}
                      className="bg-gradient-to-r from-green-500 to-emerald-500"
                    >
                      <Swords className="w-4 h-4 mr-2" />
                      Combattre!
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Create new battle */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowCreateModal(true)}
          className="w-full bg-gradient-to-r from-red-600 to-purple-600 rounded-2xl p-6 text-left"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Créer un Boss</h3>
              <p className="text-white/70">Personnalise et invite un ami</p>
            </div>
          </div>
        </motion.button>

        {/* Create Boss Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="bg-gray-900 border-gray-700 text-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Skull className="w-6 h-6 text-red-500" />
                Créer un Boss
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Nom du Boss</label>
                <Input
                  value={bossName}
                  onChange={(e) => setBossName(e.target.value)}
                  placeholder="Le Dragon"
                  className="bg-gray-800 border-gray-700"
                />
              </div>
              
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Points de vie du Boss</label>
                <div className="flex gap-2">
                  {[100, 150, 200, 300].map(hp => (
                    <Button
                      key={hp}
                      variant={bossHealth === hp ? 'default' : 'outline'}
                      onClick={() => setBossHealth(hp)}
                      className={bossHealth === hp ? 'bg-red-600' : 'border-gray-600'}
                    >
                      {hp}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-1 block">Vos cœurs</label>
                <div className="flex gap-2">
                  {[3, 5, 7, 10].map(hearts => (
                    <Button
                      key={hearts}
                      variant={playerHealth === hearts ? 'default' : 'outline'}
                      onClick={() => setPlayerHealth(hearts)}
                      className={playerHealth === hearts ? 'bg-pink-600' : 'border-gray-600'}
                    >
                      {hearts} ❤️
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-1 block">Cours pour le combat</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {myCourses.map((course: any) => (
                    <motion.button
                      key={course.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedCourse(course.id)}
                      className={`w-full p-3 rounded-xl text-left border-2 transition-all ${
                        selectedCourse === course.id 
                          ? 'border-primary bg-primary/20' 
                          : 'border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <span className="font-medium">{course.title}</span>
                    </motion.button>
                  ))}
                  {myCourses.length === 0 && (
                    <p className="text-center text-gray-500 py-4">
                      Crée d'abord un cours dans l'onglet Création
                    </p>
                  )}
                </div>
              </div>

              <Button 
                onClick={() => createBattle.mutate()}
                disabled={!selectedCourse || createBattle.isPending}
                className="w-full bg-gradient-to-r from-red-600 to-purple-600"
              >
                <Skull className="w-4 h-4 mr-2" />
                Créer le Boss
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Waiting for partner
  if (activeBattle?.status === 'pending' && isCreator) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-gray-900 p-4">
        <Button variant="ghost" onClick={() => navigate('/app/dojo')} className="mb-4 text-white">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour
        </Button>
        
        <div className="text-center py-12">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-red-600 to-purple-700 rounded-full flex items-center justify-center"
          >
            <Skull className="w-12 h-12 text-white" />
          </motion.div>
          <h2 className="text-2xl font-bold text-white mb-2">{activeBattle.boss_name}</h2>
          <p className="text-white/70 mb-6">PV: {activeBattle.boss_max_health}</p>
          
          {!activeBattle.partner_id ? (
            <Button 
              onClick={() => setShowInviteModal(true)}
              className="bg-gradient-to-r from-blue-600 to-cyan-600"
            >
              <Users className="w-4 h-4 mr-2" />
              Inviter un ami
            </Button>
          ) : (
            <div className="text-white/70">
              <p>En attente de ton ami...</p>
            </div>
          )}
        </div>

        {/* Invite Friend Modal */}
        <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
          <DialogContent className="bg-gray-900 border-gray-700 text-white">
            <DialogHeader>
              <DialogTitle>Inviter un ami</DialogTitle>
            </DialogHeader>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {friends.map(friend => (
                <motion.button
                  key={friend.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => inviteFriend.mutate(friend.user_id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={friend.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/20">
                      <User className="w-5 h-5 text-primary" />
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{friend.display_name || 'Ami'}</span>
                  <Send className="w-4 h-4 ml-auto text-primary" />
                </motion.button>
              ))}
              {friends.length === 0 && (
                <p className="text-center text-gray-500 py-4">Aucun ami trouvé</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Battle finished
  if (activeBattle?.status === 'completed') {
    const isVictory = activeBattle.winner === 'players';
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-gray-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          {isVictory ? (
            <>
              <motion.div
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center"
              >
                <Trophy className="w-16 h-16 text-white" />
              </motion.div>
              <h2 className="text-3xl font-bold text-white mb-2">Victoire!</h2>
              <p className="text-white/80 mb-6">Vous avez vaincu {activeBattle.boss_name}!</p>
              <div className="flex items-center justify-center gap-2 mb-8 text-yellow-400">
                <Zap className="w-6 h-6" />
                <span className="text-2xl font-bold">+150 XP</span>
              </div>
            </>
          ) : (
            <>
              <motion.div
                animate={{ scale: [1, 0.9, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-red-600 to-red-800 rounded-full flex items-center justify-center"
              >
                <Skull className="w-16 h-16 text-white" />
              </motion.div>
              <h2 className="text-3xl font-bold text-white mb-2">Défaite...</h2>
              <p className="text-white/80 mb-6">{activeBattle.boss_name} a gagné</p>
            </>
          )}
          <Button 
            onClick={() => navigate('/app/dojo')}
            className="bg-gradient-to-r from-purple-600 to-pink-600"
          >
            Retour au Dojo
          </Button>
        </motion.div>
      </div>
    );
  }

  // Active battle
  if (!activeBattle || exercises.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-gray-900 flex items-center justify-center">
        <Skull className="w-16 h-16 text-red-500 animate-pulse" />
      </div>
    );
  }

  const currentExercise = exercises[currentIndex];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-red-900 to-gray-900 p-4">
      {/* Header with both players' hearts */}
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')} className="text-white">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        
        {/* My hearts */}
        <div className="flex flex-col items-center">
          <span className="text-xs text-white/70 mb-1">Moi</span>
          <div className="flex gap-1">
            {Array.from({ length: activeBattle.max_player_health }).map((_, i) => (
              <Heart
                key={i}
                className={`w-5 h-5 ${i < (myHealth || 0) ? 'text-red-500 fill-red-500' : 'text-gray-600'}`}
              />
            ))}
          </div>
        </div>

        {/* Partner hearts */}
        <div className="flex flex-col items-center">
          <span className="text-xs text-white/70 mb-1">{partnerProfile?.display_name || 'Ami'}</span>
          <div className="flex gap-1">
            {Array.from({ length: activeBattle.max_player_health }).map((_, i) => (
              <Heart
                key={i}
                className={`w-5 h-5 ${i < (partnerHealthValue || 0) ? 'text-blue-500 fill-blue-500' : 'text-gray-600'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Boss */}
      <motion.div
        animate={bossShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
        className="text-center mb-6"
      >
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-28 h-28 mx-auto mb-3 bg-gradient-to-br from-red-600 to-purple-700 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/50"
        >
          <Skull className="w-14 h-14 text-white" />
        </motion.div>
        <h2 className="text-lg font-bold text-white mb-2">{activeBattle.boss_name}</h2>
        <div className="max-w-xs mx-auto">
          <div className="flex items-center justify-between text-sm text-white/80 mb-1">
            <span>PV</span>
            <span>{activeBattle.boss_current_health}/{activeBattle.boss_max_health}</span>
          </div>
          <Progress 
            value={(activeBattle.boss_current_health / activeBattle.boss_max_health) * 100} 
            className="h-3 bg-gray-700 [&>div]:bg-gradient-to-r [&>div]:from-red-500 [&>div]:to-orange-500"
          />
        </div>
      </motion.div>

      {/* Players avatars */}
      <div className="flex justify-center gap-4 mb-4">
        <motion.div 
          animate={playerShaking && isCreator ? { x: [-5, 5, -5, 5, 0] } : {}}
          className="flex flex-col items-center"
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
            <Crown className="w-6 h-6 text-white" />
          </div>
          <span className="text-xs text-white/70 mt-1">Toi</span>
        </motion.div>
        <motion.div 
          animate={playerShaking && !isCreator ? { x: [-5, 5, -5, 5, 0] } : {}}
          className="flex flex-col items-center"
        >
          <Avatar className="w-12 h-12 border-2 border-blue-500">
            <AvatarImage src={partnerProfile?.avatar_url || undefined} />
            <AvatarFallback className="bg-blue-600">
              <Shield className="w-6 h-6 text-white" />
            </AvatarFallback>
          </Avatar>
          <span className="text-xs text-white/70 mt-1">{partnerProfile?.display_name || 'Ami'}</span>
        </motion.div>
      </div>

      {/* Question */}
      <motion.div
        key={currentIndex}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800/50 backdrop-blur rounded-2xl p-5 mb-4"
      >
        <p className="text-lg text-white text-center">{currentExercise.prompt}</p>
      </motion.div>

      {/* Answers */}
      <div className="space-y-3">
        {shuffledAnswers.map((answer, idx) => {
          const isSelected = selectedAnswer === answer;
          const isCorrectAnswer = answer === currentExercise.correct_answer;
          
          let bgClass = 'bg-gray-800 border-gray-700 text-white hover:border-purple-500';
          if (selectedAnswer !== null) {
            if (isCorrectAnswer) bgClass = 'bg-green-600 border-green-500 text-white';
            else if (isSelected) bgClass = 'bg-red-600 border-red-500 text-white';
          }

          return (
            <motion.button
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleAnswer(answer)}
              disabled={selectedAnswer !== null}
              className={`w-full p-4 rounded-xl border-2 text-left font-medium transition-all ${bgClass}`}
            >
              <div className="flex items-center justify-between">
                <span>{answer}</span>
                {selectedAnswer !== null && isCorrectAnswer && (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                {selectedAnswer !== null && isSelected && !isCorrectAnswer && (
                  <XCircle className="w-5 h-5" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}