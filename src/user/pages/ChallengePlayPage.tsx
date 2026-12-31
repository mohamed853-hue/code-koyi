import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Timer, Trophy, Target, Zap, Crown, X, Check, Clock, Medal, Award, BarChart3, RotateCw, Shuffle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { useNotificationSounds } from '@/hooks/useNotificationSounds';

interface ChallengePair {
  id: string;
  source_text: string;
  target_text: string;
  order_index: number;
}

interface MatchingState {
  selectedSource: string | null;
  selectedTarget: string | null;
  matched: string[];
  shuffledTargets: ChallengePair[];
}

export default function ChallengePlayPage() {
  const { challengeId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { playSound, vibrate } = useNotificationSounds();
  
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showFeedback, setShowFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  
  const [matchingState, setMatchingState] = useState<MatchingState>({
    selectedSource: null,
    selectedTarget: null,
    matched: [],
    shuffledTargets: []
  });
  
  // Fetch challenge data
  const { data: challenge, isLoading } = useQuery({
    queryKey: ['challenge-play', challengeId],
    queryFn: async () => {
      if (!challengeId) return null;
      
      const { data, error } = await supabase
        .from('friend_challenges')
        .select('*')
        .eq('id', challengeId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!challengeId
  });
  
  // Fetch challenge pairs
  const { data: pairs = [] } = useQuery({
    queryKey: ['challenge-pairs', challengeId],
    queryFn: async () => {
      if (!challengeId) return [];
      
      const { data, error } = await supabase
        .from('challenge_pairs')
        .select('*')
        .eq('challenge_id', challengeId)
        .order('order_index');
      
      if (error) throw error;
      return data as ChallengePair[];
    },
    enabled: !!challengeId
  });
  
  // Fetch opponent profile
  const { data: opponentProfile } = useQuery({
    queryKey: ['opponent-profile', challenge?.challenger_id, challenge?.challenged_id, user?.id],
    queryFn: async () => {
      if (!challenge || !user) return null;
      
      const opponentId = challenge.challenger_id === user.id 
        ? challenge.challenged_id 
        : challenge.challenger_id;
      
      const { data } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .eq('user_id', opponentId)
        .single();
      
      return data;
    },
    enabled: !!challenge && !!user
  });
  
  // Initialize game
  useEffect(() => {
    if (challenge && pairs.length > 0) {
      setTimeRemaining(challenge.duration_seconds || 60);
      const shuffled = [...pairs].sort(() => Math.random() - 0.5);
      setMatchingState(prev => ({
        ...prev,
        shuffledTargets: shuffled
      }));
      generateOptions(0);
    }
  }, [challenge, pairs]);
  
  // Generate multiple choice options
  const generateOptions = (index: number) => {
    if (pairs.length === 0) return;
    const currentPair = pairs[index % pairs.length];
    const otherTargets = pairs
      .filter(p => p.id !== currentPair.id)
      .map(p => p.target_text)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [...otherTargets, currentPair.target_text].sort(() => Math.random() - 0.5);
    setShuffledOptions(options);
  };
  
  // Timer countdown
  useEffect(() => {
    if (!isPlaying || timeRemaining <= 0) return;
    
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          setIsPlaying(false);
          finishGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [isPlaying, timeRemaining]);
  
  // Check if all exercises done
  useEffect(() => {
    if (isPlaying && challenge?.exercise_type !== 'matching_pairs') {
      if (currentIndex >= pairs.length && pairs.length > 0) {
        setIsPlaying(false);
        finishGame();
      }
    }
  }, [currentIndex, pairs.length, isPlaying, challenge?.exercise_type]);
  
  // Check if all pairs matched
  useEffect(() => {
    if (isPlaying && challenge?.exercise_type === 'matching_pairs' && matchingState.matched.length === pairs.length && pairs.length > 0) {
      setIsPlaying(false);
      finishGame();
    }
  }, [matchingState.matched, pairs.length, isPlaying, challenge?.exercise_type]);
  
  const startGame = useCallback(() => {
    setIsPlaying(true);
    setStartTime(Date.now());
    setScore(0);
    setCorrectAnswers(0);
    setTotalAttempts(0);
    setCurrentIndex(0);
    setUserAnswer('');
    setIsFlipped(false);
    generateOptions(0);
    setMatchingState(prev => ({
      ...prev,
      matched: [],
      selectedSource: null,
      selectedTarget: null
    }));
    playSound('challenge');
  }, [pairs, playSound]);
  
  const finishGame = useCallback(async () => {
    if (!challenge || !user) return;
    
    const endTime = Date.now();
    const totalTimeMs = endTime - (startTime || endTime);
    const accuracy = totalAttempts > 0 ? (correctAnswers / totalAttempts) * 100 : 0;
    const finalScore = score + (challenge.exercise_type === 'matching_pairs' ? matchingState.matched.length * 10 : correctAnswers * 10);
    
    setShowResults(true);
    
    const isChallenger = challenge.challenger_id === user.id;
    const updateData: any = {};
    
    if (isChallenger) {
      updateData.challenger_score = finalScore;
      updateData.challenger_time_ms = totalTimeMs;
      updateData.challenger_accuracy = accuracy;
    } else {
      updateData.challenged_score = finalScore;
      updateData.challenged_time_ms = totalTimeMs;
      updateData.challenged_accuracy = accuracy;
    }
    
    const opponentScoreField = isChallenger ? 'challenged_score' : 'challenger_score';
    if (challenge[opponentScoreField] !== null && challenge[opponentScoreField] !== undefined) {
      const myScore = finalScore;
      const opponentScore = challenge[opponentScoreField];
      
      if (myScore > opponentScore) {
        updateData.winner_id = user.id;
      } else if (opponentScore > myScore) {
        updateData.winner_id = isChallenger ? challenge.challenged_id : challenge.challenger_id;
      }
      updateData.status = 'completed';
      updateData.completed_at = new Date().toISOString();
    }
    
    await supabase
      .from('friend_challenges')
      .update(updateData)
      .eq('id', challengeId);
    
    if (correctAnswers > 0) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      playSound('accept');
    }
    
    queryClient.invalidateQueries({ queryKey: ['completed-challenges'] });
    queryClient.invalidateQueries({ queryKey: ['active-challenges'] });
  }, [challenge, user, startTime, score, correctAnswers, totalAttempts, matchingState.matched, challengeId, queryClient, playSound]);
  
  const handleAnswer = (answer: string, isCorrect: boolean) => {
    setTotalAttempts(prev => prev + 1);
    
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
      setScore(prev => prev + Math.ceil(timeRemaining / 5));
      setShowFeedback('correct');
      playSound('accept');
      vibrate([100, 50, 100]);
    } else {
      setScore(prev => Math.max(0, prev - 5));
      setShowFeedback('wrong');
      playSound('error');
      vibrate([300, 100, 300]);
    }
    
    setTimeout(() => {
      setShowFeedback(null);
      setUserAnswer('');
      setIsFlipped(false);
      setCurrentIndex(prev => prev + 1);
      generateOptions(currentIndex + 1);
    }, 1000);
  };
  
  const handleSourceSelect = (pairId: string) => {
    if (matchingState.matched.includes(pairId)) return;
    
    setMatchingState(prev => ({
      ...prev,
      selectedSource: prev.selectedSource === pairId ? null : pairId
    }));
  };
  
  const handleTargetSelect = (pairId: string) => {
    if (matchingState.matched.includes(pairId)) return;
    
    if (matchingState.selectedSource) {
      setTotalAttempts(prev => prev + 1);
      
      if (matchingState.selectedSource === pairId) {
        setCorrectAnswers(prev => prev + 1);
        setScore(prev => prev + Math.ceil(timeRemaining / 5));
        setMatchingState(prev => ({
          ...prev,
          matched: [...prev.matched, pairId],
          selectedSource: null,
          selectedTarget: null
        }));
        playSound('accept');
        vibrate([100, 50, 100]);
      } else {
        setScore(prev => Math.max(0, prev - 5));
        setMatchingState(prev => ({
          ...prev,
          selectedSource: null,
          selectedTarget: null
        }));
        playSound('error');
        vibrate([300, 100, 300]);
      }
    } else {
      setMatchingState(prev => ({
        ...prev,
        selectedTarget: prev.selectedTarget === pairId ? null : pairId
      }));
    }
  };
  
  const getExerciseTypeName = (type: string) => {
    const types: Record<string, string> = {
      'matching_pairs': 'Paires associées',
      'multiple_choice': 'Choix multiples',
      'flashcard': 'Flashcard',
      'fill_blank': 'Texte à trous',
      'true_false': 'Vrai ou Faux'
    };
    return types[type] || type;
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 to-background flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }
  
  if (!challenge) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 to-background flex flex-col items-center justify-center p-4">
        <X className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-white mb-2">Défi introuvable</h1>
        <Button onClick={() => navigate('/app/friend-challenge')}>
          Retour aux défis
        </Button>
      </div>
    );
  }
  
  // Results screen
  if (showResults) {
    const finalScore = score + (challenge.exercise_type === 'matching_pairs' ? matchingState.matched.length * 10 : correctAnswers * 10);
    const accuracy = totalAttempts > 0 ? Math.round((correctAnswers / totalAttempts) * 100) : 0;
    const timeMs = Date.now() - (startTime || Date.now());
    const opponentStats = {
      score: challenge.challenger_id === user?.id ? challenge.challenged_score : challenge.challenger_score,
      time: challenge.challenger_id === user?.id ? challenge.challenged_time_ms : challenge.challenger_time_ms,
      accuracy: challenge.challenger_id === user?.id ? challenge.challenged_accuracy : challenge.challenger_accuracy
    };
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <div className="p-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/friend-challenge')} className="text-white">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="px-4 space-y-6">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring" }}
            >
              <Trophy className="w-20 h-20 mx-auto text-yellow-400 mb-4" />
            </motion.div>
            <h1 className="text-3xl font-black text-white mb-2">Défi Terminé!</h1>
            <p className="text-white/70">Voici tes statistiques</p>
          </motion.div>
          
          {/* My Stats */}
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-white/10 backdrop-blur rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-pink-400" />
              Tes résultats
            </h2>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-2xl p-4 text-center">
                <Target className="w-8 h-8 mx-auto text-yellow-400 mb-2" />
                <p className="text-3xl font-black text-white">{finalScore}</p>
                <p className="text-xs text-white/60">Score</p>
              </div>
              
              <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-2xl p-4 text-center">
                <Clock className="w-8 h-8 mx-auto text-blue-400 mb-2" />
                <p className="text-3xl font-black text-white">{Math.round(timeMs / 1000)}s</p>
                <p className="text-xs text-white/60">Temps</p>
              </div>
              
              <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-2xl p-4 text-center">
                <Zap className="w-8 h-8 mx-auto text-green-400 mb-2" />
                <p className="text-3xl font-black text-white">{accuracy}%</p>
                <p className="text-xs text-white/60">Précision</p>
              </div>
            </div>
            
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/60">Bonnes réponses</span>
                <span className="font-bold text-white">{correctAnswers}/{totalAttempts}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-white/60">Type d'exercice</span>
                <span className="font-bold text-white">{getExerciseTypeName(challenge.exercise_type || 'matching_pairs')}</span>
              </div>
            </div>
          </motion.div>
          
          {/* Opponent Stats */}
          {opponentStats && opponentStats.score !== null && (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="bg-white/10 backdrop-blur rounded-3xl p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <Avatar className="h-12 w-12 border-2 border-white/20">
                  <AvatarImage src={opponentProfile?.avatar_url || undefined} />
                  <AvatarFallback>{opponentProfile?.display_name?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-white">{opponentProfile?.display_name || 'Adversaire'}</h3>
                  <p className="text-sm text-white/60">Score: {opponentStats.score}</p>
                </div>
                {finalScore > (opponentStats.score || 0) ? (
                  <Crown className="w-8 h-8 text-yellow-400 ml-auto" />
                ) : finalScore < (opponentStats.score || 0) ? (
                  <Medal className="w-8 h-8 text-gray-400 ml-auto" />
                ) : (
                  <Award className="w-8 h-8 text-blue-400 ml-auto" />
                )}
              </div>
              
              <div className="text-center py-4">
                {finalScore > (opponentStats.score || 0) ? (
                  <p className="text-2xl font-black text-green-400">Tu as gagné! 🎉</p>
                ) : finalScore < (opponentStats.score || 0) ? (
                  <p className="text-2xl font-black text-red-400">Défaite 😔</p>
                ) : (
                  <p className="text-2xl font-black text-blue-400">Égalité! 🤝</p>
                )}
              </div>
            </motion.div>
          )}
          
          {!opponentStats?.score && opponentStats?.score !== 0 && (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-2xl p-4 text-center"
            >
              <Clock className="w-8 h-8 mx-auto text-amber-400 mb-2" />
              <p className="text-white font-medium">En attente de ton adversaire...</p>
              <p className="text-sm text-white/60">Tu seras notifié quand il aura joué</p>
            </motion.div>
          )}
          
          <Button 
            onClick={() => navigate('/app/friend-challenge')}
            className="w-full bg-gradient-to-r from-pink-500 to-rose-500"
            size="lg"
          >
            Retour aux défis
          </Button>
        </div>
      </div>
    );
  }
  
  // Pre-game screen
  if (!isPlaying && pairs.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 to-background flex flex-col items-center justify-center p-4">
        <X className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-white mb-2">Aucun exercice dans ce défi</h1>
        <p className="text-white/60 mb-4">Le créateur doit ajouter des exercices</p>
        <Button onClick={() => navigate('/app/friend-challenge')}>
          Retour aux défis
        </Button>
      </div>
    );
  }
  
  if (!isPlaying) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6"
        >
          <div className="w-24 h-24 bg-gradient-to-br from-pink-500 to-rose-500 rounded-full flex items-center justify-center mx-auto">
            <Target className="w-12 h-12 text-white" />
          </div>
          
          <div>
            <h1 className="text-2xl font-black text-white mb-2">Prêt pour le défi?</h1>
            <p className="text-white/70">{pairs.length} exercices</p>
            <p className="text-white/70">Type: {getExerciseTypeName(challenge.exercise_type || 'matching_pairs')}</p>
            <p className="text-white/70">Temps: {challenge.duration_seconds || 60} secondes</p>
          </div>
          
          {opponentProfile && (
            <div className="flex items-center justify-center gap-4 bg-white/10 rounded-2xl p-4">
              <div className="text-center">
                <Avatar className="h-12 w-12 mx-auto mb-2">
                  <AvatarFallback>Toi</AvatarFallback>
                </Avatar>
                <p className="text-sm text-white/80">Toi</p>
              </div>
              <span className="text-2xl font-bold text-white">VS</span>
              <div className="text-center">
                <Avatar className="h-12 w-12 mx-auto mb-2">
                  <AvatarImage src={opponentProfile.avatar_url || undefined} />
                  <AvatarFallback>{opponentProfile.display_name?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <p className="text-sm text-white/80">{opponentProfile.display_name || 'Adversaire'}</p>
              </div>
            </div>
          )}
          
          <Button
            onClick={startGame}
            size="lg"
            className="bg-gradient-to-r from-pink-500 to-rose-500 text-xl px-12 py-6"
          >
            <Zap className="w-6 h-6 mr-2" />
            JOUER
          </Button>
          
          <Button
            variant="ghost"
            onClick={() => navigate('/app/friend-challenge')}
            className="text-white/60"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </motion.div>
      </div>
    );
  }
  
  const currentPair = pairs[currentIndex % pairs.length];
  const exerciseType = challenge.exercise_type || 'matching_pairs';
  
  // Game screen - Header
  const GameHeader = () => (
    <div className="sticky top-0 z-20 bg-gradient-to-b from-pink-900 to-transparent p-4">
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/app/friend-challenge')} className="text-white">
          <X className="w-5 h-5" />
        </Button>
        
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ scale: timeRemaining <= 10 ? [1, 1.2, 1] : 1 }}
            transition={{ repeat: timeRemaining <= 10 ? Infinity : 0, duration: 0.5 }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              timeRemaining <= 10 ? 'bg-red-500' : 'bg-white/20'
            }`}
          >
            <Timer className="w-5 h-5 text-white" />
            <span className="text-xl font-black text-white">{timeRemaining}s</span>
          </motion.div>
        </div>
        
        <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <span className="font-bold text-white">{score}</span>
        </div>
      </div>
      
      <Progress 
        value={exerciseType === 'matching_pairs' 
          ? (matchingState.matched.length / pairs.length) * 100 
          : (currentIndex / pairs.length) * 100}
        className="h-2 bg-white/20 [&>div]:bg-gradient-to-r [&>div]:from-pink-400 [&>div]:to-rose-400"
      />
      <p className="text-center text-white/60 text-sm mt-2">
        {exerciseType === 'matching_pairs' 
          ? `${matchingState.matched.length}/${pairs.length} paires`
          : `${currentIndex}/${pairs.length} exercices`}
      </p>
    </div>
  );
  
  // Matching Pairs Game
  if (exerciseType === 'matching_pairs') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <GameHeader />
        
        <div className="p-4 space-y-6">
          <div>
            <p className="text-sm text-white/60 mb-2">Choisir le mot source:</p>
            <div className="grid grid-cols-2 gap-3">
              {pairs.map(pair => {
                const isMatched = matchingState.matched.includes(pair.id);
                const isSelected = matchingState.selectedSource === pair.id;
                
                return (
                  <motion.button
                    key={`source-${pair.id}`}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSourceSelect(pair.id)}
                    disabled={isMatched}
                    className={`p-4 rounded-2xl text-center font-medium transition-all ${
                      isMatched 
                        ? 'bg-green-500/30 text-green-300 border-2 border-green-500/50'
                        : isSelected
                          ? 'bg-pink-500 text-white ring-4 ring-pink-300'
                          : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {pair.source_text}
                    {isMatched && <Check className="w-4 h-4 inline ml-2" />}
                  </motion.button>
                );
              })}
            </div>
          </div>
          
          <div>
            <p className="text-sm text-white/60 mb-2">Associer avec:</p>
            <div className="grid grid-cols-2 gap-3">
              {matchingState.shuffledTargets.map(pair => {
                const isMatched = matchingState.matched.includes(pair.id);
                const isSelected = matchingState.selectedTarget === pair.id;
                
                return (
                  <motion.button
                    key={`target-${pair.id}`}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleTargetSelect(pair.id)}
                    disabled={isMatched}
                    className={`p-4 rounded-2xl text-center font-medium transition-all ${
                      isMatched 
                        ? 'bg-green-500/30 text-green-300 border-2 border-green-500/50'
                        : isSelected
                          ? 'bg-blue-500 text-white ring-4 ring-blue-300'
                          : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {pair.target_text}
                    {isMatched && <Check className="w-4 h-4 inline ml-2" />}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // True/False Game
  if (exerciseType === 'true_false') {
    const isCorrectAnswer = currentPair?.target_text === 'true';
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <GameHeader />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="p-4 space-y-6"
          >
            <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur rounded-3xl p-8 text-center min-h-[200px] flex flex-col items-center justify-center">
              <p className="text-white/60 text-sm mb-4">Cette affirmation est-elle vraie ou fausse?</p>
              <h2 className="text-2xl font-bold text-white">{currentPair?.source_text}</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAnswer('true', isCorrectAnswer)}
                disabled={showFeedback !== null}
                className={`p-6 rounded-2xl flex flex-col items-center gap-3 transition-all ${
                  showFeedback !== null && isCorrectAnswer
                    ? 'bg-green-500 text-white'
                    : showFeedback === 'wrong' && !isCorrectAnswer
                      ? 'bg-white/5 text-white/50'
                      : 'bg-gradient-to-br from-green-500/20 to-emerald-500/20 text-white hover:from-green-500/30 hover:to-emerald-500/30 border border-green-500/30'
                }`}
              >
                <CheckCircle className="w-12 h-12" />
                <span className="text-xl font-bold">VRAI</span>
              </motion.button>
              
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAnswer('false', !isCorrectAnswer)}
                disabled={showFeedback !== null}
                className={`p-6 rounded-2xl flex flex-col items-center gap-3 transition-all ${
                  showFeedback !== null && !isCorrectAnswer
                    ? 'bg-green-500 text-white'
                    : showFeedback === 'wrong' && isCorrectAnswer
                      ? 'bg-white/5 text-white/50'
                      : 'bg-gradient-to-br from-red-500/20 to-rose-500/20 text-white hover:from-red-500/30 hover:to-rose-500/30 border border-red-500/30'
                }`}
              >
                <XCircle className="w-12 h-12" />
                <span className="text-xl font-bold">FAUX</span>
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>
        
        {/* Feedback Overlay */}
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className={`fixed bottom-0 left-0 right-0 p-6 ${
                showFeedback === 'correct' ? 'bg-green-500' : 'bg-red-500'
              }`}
            >
              <div className="flex items-center gap-3">
                {showFeedback === 'correct' ? (
                  <>
                    <Check className="w-8 h-8 text-white" />
                    <span className="text-xl font-bold text-white">Excellent!</span>
                  </>
                ) : (
                  <>
                    <X className="w-8 h-8 text-white" />
                    <div>
                      <span className="text-xl font-bold text-white">Raté!</span>
                      <p className="text-white/80 text-sm">
                        Réponse correcte: {isCorrectAnswer ? 'Vrai' : 'Faux'}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  
  // Multiple Choice Game
  if (exerciseType === 'multiple_choice') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <GameHeader />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="p-4 space-y-6"
          >
            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur rounded-3xl p-6 text-center border border-blue-500/30">
              <p className="text-white/60 text-sm mb-2">Traduire:</p>
              <h2 className="text-3xl font-black text-white">{currentPair?.source_text}</h2>
            </div>
            
            <div className="space-y-3">
              {shuffledOptions.map((option, idx) => (
                <motion.button
                  key={idx}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleAnswer(option, option === currentPair?.target_text)}
                  disabled={showFeedback !== null}
                  className={`w-full p-4 rounded-2xl text-left font-medium transition-all ${
                    showFeedback !== null && option === currentPair?.target_text
                      ? 'bg-green-500 text-white'
                      : showFeedback === 'wrong' && option !== currentPair?.target_text
                        ? 'bg-white/5 text-white/50'
                        : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <span className="text-white/60 mr-3 font-bold">{String.fromCharCode(65 + idx)}.</span>
                  {option}
                </motion.button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        
        {/* Feedback Overlay */}
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className={`fixed bottom-0 left-0 right-0 p-6 ${
                showFeedback === 'correct' ? 'bg-green-500' : 'bg-red-500'
              }`}
            >
              <div className="flex items-center gap-3">
                {showFeedback === 'correct' ? (
                  <>
                    <Check className="w-8 h-8 text-white" />
                    <span className="text-xl font-bold text-white">Excellent!</span>
                  </>
                ) : (
                  <>
                    <X className="w-8 h-8 text-white" />
                    <div>
                      <span className="text-xl font-bold text-white">Raté!</span>
                      <p className="text-white/80 text-sm">Bonne réponse: {currentPair?.target_text}</p>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  
  // Flashcard Game
  if (exerciseType === 'flashcard') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <GameHeader />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="p-4 space-y-6"
          >
            <motion.div
              onClick={() => setIsFlipped(!isFlipped)}
              className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 backdrop-blur rounded-3xl p-8 min-h-[250px] flex items-center justify-center cursor-pointer border border-amber-500/30"
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.5 }}
              style={{ perspective: 1000 }}
            >
              <div style={{ transform: isFlipped ? 'rotateY(180deg)' : 'none' }}>
                <p className="text-white/60 text-sm mb-2 text-center">
                  {isFlipped ? 'Traduction' : 'Touche pour retourner'}
                </p>
                <h2 className="text-3xl font-black text-white text-center">
                  {isFlipped ? currentPair?.target_text : currentPair?.source_text}
                </h2>
              </div>
            </motion.div>
            
            {isFlipped && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex gap-4"
              >
                <Button
                  onClick={() => handleAnswer('wrong', false)}
                  className="flex-1 bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30"
                  size="lg"
                >
                  <X className="w-5 h-5 mr-2" />
                  Je ne savais pas
                </Button>
                <Button
                  onClick={() => handleAnswer('correct', true)}
                  className="flex-1 bg-green-500/20 text-green-400 border border-green-500/50 hover:bg-green-500/30"
                  size="lg"
                >
                  <Check className="w-5 h-5 mr-2" />
                  Je savais!
                </Button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }
  
  // Fill in the blank Game
  if (exerciseType === 'fill_blank') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pink-900 via-purple-900 to-background pb-24">
        <GameHeader />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="p-4 space-y-6"
          >
            <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur rounded-3xl p-6 text-center border border-green-500/30">
              <p className="text-white/60 text-sm mb-2">Complète la traduction:</p>
              <h2 className="text-2xl font-bold text-white mb-4">{currentPair?.source_text}</h2>
              <p className="text-white/60">= ?</p>
            </div>
            
            <div>
              <Input
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Écris ta réponse..."
                className="w-full bg-white/10 border-white/20 text-white text-lg p-6 rounded-2xl placeholder:text-white/40"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && userAnswer.trim()) {
                    const isCorrect = userAnswer.trim().toLowerCase() === currentPair?.target_text.toLowerCase();
                    handleAnswer(userAnswer, isCorrect);
                  }
                }}
              />
            </div>
            
            <Button
              onClick={() => {
                if (userAnswer.trim()) {
                  const isCorrect = userAnswer.trim().toLowerCase() === currentPair?.target_text.toLowerCase();
                  handleAnswer(userAnswer, isCorrect);
                }
              }}
              disabled={!userAnswer.trim()}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-500"
              size="lg"
            >
              Valider
            </Button>
          </motion.div>
        </AnimatePresence>
        
        {/* Feedback Overlay */}
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className={`fixed bottom-0 left-0 right-0 p-6 ${
                showFeedback === 'correct' ? 'bg-green-500' : 'bg-red-500'
              }`}
            >
              <div className="flex items-center gap-3">
                {showFeedback === 'correct' ? (
                  <>
                    <Check className="w-8 h-8 text-white" />
                    <span className="text-xl font-bold text-white">Excellent!</span>
                  </>
                ) : (
                  <>
                    <X className="w-8 h-8 text-white" />
                    <div>
                      <span className="text-xl font-bold text-white">Raté!</span>
                      <p className="text-white/80 text-sm">Bonne réponse: {currentPair?.target_text}</p>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  
  // Default fallback
  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-900 to-background flex items-center justify-center">
      <p className="text-white">Type d'exercice non supporté</p>
    </div>
  );
}
