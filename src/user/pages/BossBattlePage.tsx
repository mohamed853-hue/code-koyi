import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Skull, Heart, Zap, CheckCircle2, XCircle, Trophy, Swords, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useSoundEffects } from '@/user/hooks/useSoundEffects';
import confetti from 'canvas-confetti';

const BOSS_HEALTH = 100;
const PLAYER_MAX_HEALTH = 3;

export default function BossBattlePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { playCorrectSound, playErrorSound, playVraiSound, playFauxSound } = useSoundEffects();
  const trueFalseStreak = useRef(0);
  const [bossHealth, setBossHealth] = useState(BOSS_HEALTH);
  const [playerHealth, setPlayerHealth] = useState(PLAYER_MAX_HEALTH);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [bossShaking, setBossShaking] = useState(false);
  const [playerShaking, setPlayerShaking] = useState(false);

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch exercises for boss battle filtered by language pair
  const { data: exercises, isLoading } = useQuery({
    queryKey: ['boss-battle-exercises', user?.id, sourceLang, targetLang],
    queryFn: async () => {
      if (!user) return [];
      
      // First get courses that match the user's language pair
      const { data: matchingCourses, error: coursesError } = await supabase
        .from('courses')
        .select('id')
        .eq('source_language', sourceLang)
        .eq('language_code', targetLang);
      
      if (coursesError) throw coursesError;
      if (!matchingCourses || matchingCourses.length === 0) return [];
      
      const courseIds = matchingCourses.map(c => c.id);
      
      // Get lessons from those courses
      const { data: matchingLessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id')
        .in('course_id', courseIds);
      
      if (lessonsError) throw lessonsError;
      if (!matchingLessons || matchingLessons.length === 0) return [];
      
      const lessonIds = matchingLessons.map(l => l.id);
      
      // Get completed lessons that match the language pair
      const { data: completedLessons } = await supabase
        .from('user_lesson_progress')
        .select('lesson_id')
        .eq('user_id', user.id)
        .eq('is_completed', true)
        .in('lesson_id', lessonIds);

      if (!completedLessons || completedLessons.length === 0) return [];

      const completedLessonIds = completedLessons.map(l => l.lesson_id);
      
      const { data: exercisesData } = await supabase
        .from('exercises')
        .select('*')
        .in('lesson_id', completedLessonIds)
        .neq('type', 'flashcard'); // Exclude flashcards - they're not real exercises

      // Return ALL exercises for the selected language pair (excluding flashcards)
      return (exercisesData || []).sort(() => Math.random() - 0.5);
    },
    enabled: !!user,
  });

  // Calculate damage per correct answer based on total exercises
  const damagePerCorrect = exercises ? Math.ceil(BOSS_HEALTH / exercises.length) : 20;

  const isTrueFalseExercise = (type: string): boolean => {
    return type === 'true_false' || type === 'Vrai ou Faux';
  };

  const normalizeTrueFalseAnswer = (answer: string): string => {
    const lowerAnswer = answer.toLowerCase().trim();
    if (lowerAnswer === 'vrai' || lowerAnswer === 'true') return 'true';
    if (lowerAnswer === 'faux' || lowerAnswer === 'false') return 'false';
    return answer;
  };

  const handleAnswer = (answer: string) => {
    if (selectedAnswer !== null || !exercises) return;

    const currentExercise = exercises[currentIndex];
    
    // Check correctness with T/F normalization
    let correct: boolean;
    if (isTrueFalseExercise(currentExercise.type)) {
      const normalizedAnswer = normalizeTrueFalseAnswer(answer);
      const normalizedCorrect = normalizeTrueFalseAnswer(currentExercise.correct_answer);
      correct = normalizedAnswer === normalizedCorrect;
    } else {
      correct = answer === currentExercise.correct_answer;
    }
    
    setSelectedAnswer(answer);
    setIsCorrect(correct);

    if (correct) {
      // Play specific sounds for T/F
      if (isTrueFalseExercise(currentExercise.type)) {
        const normalizedCorrect = normalizeTrueFalseAnswer(currentExercise.correct_answer);
        if (normalizedCorrect === 'true') {
          playVraiSound();
        } else {
          playFauxSound();
        }
        
        trueFalseStreak.current += 1;
        if (trueFalseStreak.current === 4) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10b981', '#f97316', '#3b82f6', '#fbbf24']
          });
          trueFalseStreak.current = 0;
        }
      } else {
        playCorrectSound();
        trueFalseStreak.current = 0;
      }
      
      setBossShaking(true);
      setBossHealth(prev => {
        const newHealth = Math.max(0, prev - damagePerCorrect);
        if (newHealth <= 0) {
          setIsVictory(true);
          setIsFinished(true);
        }
        return newHealth;
      });
      setTimeout(() => setBossShaking(false), 500);
    } else {
      playErrorSound();
      trueFalseStreak.current = 0;
      
      setPlayerShaking(true);
      setPlayerHealth(prev => {
        const newHealth = prev - 1;
        if (newHealth <= 0) {
          setIsFinished(true);
        }
        return newHealth;
      });
      setTimeout(() => setPlayerShaking(false), 500);
    }

    setTimeout(() => {
      if (!isFinished && currentIndex < exercises.length - 1 && playerHealth > 1 && bossHealth > damagePerCorrect) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
      } else if (bossHealth <= damagePerCorrect && correct) {
        setIsVictory(true);
        setIsFinished(true);
      } else if (playerHealth <= 1 && !correct) {
        setIsFinished(true);
      }
    }, 1000);
  };

  // Award XP on victory
  useEffect(() => {
    if (isFinished && isVictory && user) {
      const awardXP = async () => {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('xp_total')
          .eq('user_id', user.id)
          .single();

        if (profile) {
          await supabase
            .from('user_profiles')
            .update({ xp_total: (profile.xp_total || 0) + 100 })
            .eq('user_id', user.id);
        }
        queryClient.invalidateQueries({ queryKey: ['user-profile'] });
        toast.success('+100 XP pour avoir vaincu le Boss!');
      };
      awardXP();
    }
  }, [isFinished, isVictory]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-red-900 to-gray-900 flex items-center justify-center">
        <Skull className="w-16 h-16 text-red-500 animate-pulse" />
      </div>
    );
  }

  if (!exercises || exercises.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-red-900 to-gray-900 p-4">
        <Button variant="ghost" onClick={() => navigate('/app/dojo')} className="mb-4 text-white">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour
        </Button>
        <div className="text-center py-20 text-white">
          <Skull className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-bold mb-2">Le Boss attend...</h2>
          <p className="text-white/70">Complète d'abord quelques leçons!</p>
        </div>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-red-900 to-gray-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          {isVictory ? (
            <>
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
                className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center"
              >
                <Trophy className="w-16 h-16 text-white" />
              </motion.div>
              <h2 className="text-3xl font-bold text-white mb-2">Victoire!</h2>
              <p className="text-white/80 mb-6">Tu as vaincu le Boss!</p>
              <div className="flex items-center justify-center gap-2 mb-8 text-yellow-400">
                <Zap className="w-6 h-6" />
                <span className="text-2xl font-bold">+100 XP</span>
              </div>
            </>
          ) : (
            <>
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: [1, 0.9, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-red-600 to-red-800 rounded-full flex items-center justify-center"
              >
                <Skull className="w-16 h-16 text-white" />
              </motion.div>
              <h2 className="text-3xl font-bold text-white mb-2">Défaite...</h2>
              <p className="text-white/80 mb-6">Le Boss a gagné cette fois</p>
            </>
          )}

          <div className="space-y-3">
            <Button 
              className="w-full bg-gradient-to-r from-red-500 to-orange-500"
              onClick={() => window.location.reload()}
            >
              <Swords className="w-4 h-4 mr-2" />
              Réessayer
            </Button>
            <Button 
              variant="outline" 
              className="w-full border-white/20 text-white hover:bg-white/10"
              onClick={() => navigate('/app/dojo')}
            >
              Retour au Dojo
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentExercise = exercises[currentIndex];
  
  // Helper to display true/false in French
  const formatAnswer = (answer: string) => {
    if (answer.toLowerCase() === 'true') return 'Vrai';
    if (answer.toLowerCase() === 'false') return 'Faux';
    return answer;
  };
  
  const allAnswers = [currentExercise.correct_answer, ...(currentExercise.distractors || [])].sort(() => Math.random() - 0.5);

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-900 to-gray-900 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')} className="text-white">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2">
          {Array.from({ length: PLAYER_MAX_HEALTH }).map((_, i) => (
            <Heart
              key={i}
              className={`w-6 h-6 ${i < playerHealth ? 'text-red-500 fill-red-500' : 'text-gray-600'}`}
            />
          ))}
        </div>
      </div>

      {/* Boss */}
      <motion.div
        animate={bossShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
        className="text-center mb-8"
      >
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-32 h-32 mx-auto mb-4 bg-gradient-to-br from-red-600 to-purple-700 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/50"
        >
          <Skull className="w-16 h-16 text-white" />
        </motion.div>
        <h2 className="text-xl font-bold text-white mb-2">Le Boss</h2>
        <div className="max-w-xs mx-auto">
          <div className="flex items-center justify-between text-sm text-white/80 mb-1">
            <span>PV</span>
            <span>{bossHealth}/{BOSS_HEALTH}</span>
          </div>
          <Progress 
            value={(bossHealth / BOSS_HEALTH) * 100} 
            className="h-4 bg-gray-700 [&>div]:bg-gradient-to-r [&>div]:from-red-500 [&>div]:to-orange-500"
          />
        </div>
      </motion.div>

      {/* Question */}
      <motion.div
        key={currentIndex}
        initial={{ opacity: 0, y: 20 }}
        animate={playerShaking ? { opacity: 1, y: 0, x: [-5, 5, -5, 5, 0] } : { opacity: 1, y: 0 }}
        className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 mb-6"
      >
        <p className="text-lg text-white text-center">{currentExercise.prompt}</p>
      </motion.div>

      {/* Answers - Special layout for True/False */}
      {currentExercise.type === 'true_false' ? (
        <div className="grid grid-cols-2 gap-4">
          {['true', 'false'].map((answer) => {
            const isSelected = selectedAnswer === answer;
            const isCorrectAnswer = answer === currentExercise.correct_answer.toLowerCase();
            const isVrai = answer === 'true';
            
            let bgClass = isVrai 
              ? 'bg-gradient-to-br from-green-600 to-emerald-700 border-green-500 hover:from-green-500 hover:to-emerald-600'
              : 'bg-gradient-to-br from-red-600 to-rose-700 border-red-500 hover:from-red-500 hover:to-rose-600';
            
            if (selectedAnswer !== null) {
              if (isCorrectAnswer) {
                bgClass = 'bg-gradient-to-br from-green-400 to-emerald-500 border-green-300 ring-4 ring-green-400/50';
              } else if (isSelected) {
                bgClass = 'bg-gradient-to-br from-gray-600 to-gray-700 border-gray-500 opacity-50';
              } else {
                bgClass += ' opacity-50';
              }
            }

            return (
              <motion.button
                key={answer}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={selectedAnswer === null ? { scale: 1.05 } : {}}
                whileTap={selectedAnswer === null ? { scale: 0.95 } : {}}
                onClick={() => handleAnswer(answer)}
                disabled={selectedAnswer !== null}
                className={`p-8 rounded-2xl border-2 text-center font-bold transition-all shadow-lg ${bgClass}`}
              >
                <motion.div
                  animate={selectedAnswer !== null && isCorrectAnswer ? { scale: [1, 1.2, 1] } : {}}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col items-center gap-3"
                >
                  {isVrai ? (
                    <ThumbsUp className="w-12 h-12 text-white" />
                  ) : (
                    <ThumbsDown className="w-12 h-12 text-white" />
                  )}
                  <span className="text-2xl text-white">{isVrai ? 'Vrai' : 'Faux'}</span>
                  {selectedAnswer !== null && isCorrectAnswer && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2"
                    >
                      <CheckCircle2 className="w-8 h-8 text-white drop-shadow-lg" />
                    </motion.div>
                  )}
                </motion.div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {allAnswers.map((answer, idx) => {
            const isSelected = selectedAnswer === answer;
            const isCorrectAnswer = answer === currentExercise.correct_answer;
            
            let bgClass = 'bg-gray-800 border-gray-700 text-white hover:border-red-500';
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
                  <span>{formatAnswer(answer)}</span>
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
      )}
    </div>
  );
}
