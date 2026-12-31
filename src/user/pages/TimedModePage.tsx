import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Timer, ArrowLeft, CheckCircle2, XCircle, Zap, Trophy, Sparkles, Flame, Star, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useSoundEffects } from '@/user/hooks/useSoundEffects';
import confetti from 'canvas-confetti';

const TIME_LIMIT = 60; // 60 seconds

export default function TimedModePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { playCorrectSound, playErrorSound, playVraiSound, playFauxSound } = useSoundEffects();
  const trueFalseStreak = useRef(0);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [shuffledAnswers, setShuffledAnswers] = useState<string[]>([]);
  const [showComboEffect, setShowComboEffect] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch random exercises filtered by language pair
  const { data: exercises, isLoading } = useQuery({
    queryKey: ['timed-mode-exercises', user?.id, sourceLang, targetLang],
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
      
      const { data: exercisesData, error } = await supabase
        .from('exercises')
        .select('*')
        .in('lesson_id', completedLessonIds)
        .neq('type', 'flashcard'); // Exclude flashcards - they're not real exercises

      if (error) throw error;
      
      // Shuffle and return ALL exercises for the selected language pair (excluding flashcards)
      return (exercisesData || []).sort(() => Math.random() - 0.5);
    },
    enabled: !!user,
  });

  // Timer countdown with urgency effects
  useEffect(() => {
    if (isFinished || !exercises || exercises.length === 0) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFinished, exercises]);

  // Save score
  const saveScore = useMutation({
    mutationFn: async () => {
      if (!user) return;
      
      const weekStart = getWeekStart();
      
      // Upsert dojo score
      const { data: existing } = await supabase
        .from('dojo_scores')
        .select('*')
        .eq('user_id', user.id)
        .eq('week_start', weekStart)
        .single();

      if (existing) {
        await supabase
          .from('dojo_scores')
          .update({
            xp_earned: (existing.xp_earned || 0) + score * 5,
            exercises_completed: (existing.exercises_completed || 0) + score,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
      } else {
        await supabase.from('dojo_scores').insert({
          user_id: user.id,
          week_start: weekStart,
          xp_earned: score * 5,
          exercises_completed: score
        });
      }

      // Update user XP
      try {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('xp_total')
          .eq('user_id', user.id)
          .single();
        
        if (profile) {
          await supabase
            .from('user_profiles')
            .update({ xp_total: (profile.xp_total || 0) + score * 5 })
            .eq('user_id', user.id);
        }
      } catch {
        console.error('Error updating XP');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dojo-scores'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    }
  });

  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    return weekStart.toISOString().split('T')[0];
  };

  const isTrueFalseExercise = (type: string): boolean => {
    return type === 'true_false' || type === 'Vrai ou Faux';
  };

  const normalizeTrueFalseAnswer = (answer: string): string => {
    const lowerAnswer = answer.toLowerCase().trim();
    if (lowerAnswer === 'vrai' || lowerAnswer === 'true') return 'true';
    if (lowerAnswer === 'faux' || lowerAnswer === 'false') return 'false';
    return answer;
  };

  const handleAnswer = useCallback((answer: string) => {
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
      
      setScore(prev => prev + 1);
      setCombo(prev => {
        const newCombo = prev + 1;
        if (newCombo > maxCombo) setMaxCombo(newCombo);
        if (newCombo >= 3) {
          setShowComboEffect(true);
          setTimeout(() => setShowComboEffect(false), 800);
        }
        return newCombo;
      });
    } else {
      playErrorSound();
      trueFalseStreak.current = 0;
      setCombo(0);
      setShakeScreen(true);
      setTimeout(() => setShakeScreen(false), 300);
    }

    setTimeout(() => {
      if (currentIndex < exercises.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
      } else {
        setIsFinished(true);
      }
    }, 400);
  }, [selectedAnswer, exercises, currentIndex, maxCombo, playCorrectSound, playErrorSound, playVraiSound, playFauxSound]);

  useEffect(() => {
    if (isFinished && score > 0) {
      saveScore.mutate();
    }
  }, [isFinished]);

  // Shuffle answers only when question changes
  useEffect(() => {
    if (exercises && exercises.length > 0 && currentIndex < exercises.length) {
      const currentExercise = exercises[currentIndex];
      if (currentExercise) {
        const answers = [currentExercise.correct_answer, ...(currentExercise.distractors || [])];
        setShuffledAnswers(answers.sort(() => Math.random() - 0.5));
      }
    }
  }, [currentIndex, exercises]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-600 to-indigo-900 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Timer className="w-16 h-16 text-white" />
        </motion.div>
      </div>
    );
  }

  if (!exercises || exercises.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-600 to-indigo-900 p-4">
        <Button variant="ghost" onClick={() => navigate('/app/dojo')} className="mb-4 text-white hover:bg-white/20">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour
        </Button>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-20"
        >
          <Timer className="w-20 h-20 mx-auto text-white/50 mb-4" />
          <h2 className="text-2xl font-bold mb-2 text-white">Pas d'exercices disponibles</h2>
          <p className="text-white/70">Complète d'abord quelques leçons!</p>
        </motion.div>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-600 via-indigo-700 to-purple-900 flex items-center justify-center p-4 overflow-hidden">
        {/* Background confetti */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: -50, x: Math.random() * 400 - 200 }}
            animate={{ 
              opacity: [0, 1, 1, 0], 
              y: [0, window.innerHeight + 100],
              rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)]
            }}
            transition={{ duration: 3 + Math.random() * 2, delay: i * 0.1, repeat: Infinity }}
            className="absolute w-3 h-3 rounded-sm"
            style={{ 
              left: `${Math.random() * 100}%`,
              backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#A855F7', '#10B981'][i % 5]
            }}
          />
        ))}

        <motion.div
          initial={{ scale: 0.5, opacity: 0, rotateY: -90 }}
          animate={{ scale: 1, opacity: 1, rotateY: 0 }}
          transition={{ type: 'spring', damping: 15 }}
          className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl"
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.3, type: 'spring', damping: 10 }}
            className="relative"
          >
            <motion.div
              animate={{ 
                boxShadow: ['0 0 30px rgba(59, 130, 246, 0.5)', '0 0 60px rgba(139, 92, 246, 0.5)', '0 0 30px rgba(59, 130, 246, 0.5)']
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-28 h-28 mx-auto mb-6 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-full flex items-center justify-center"
            >
              <Trophy className="w-14 h-14 text-white drop-shadow-lg" />
            </motion.div>
            
            {/* Sparkles around trophy */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ 
                  scale: [0, 1, 0],
                  opacity: [0, 1, 0],
                  rotate: [0, 180]
                }}
                transition={{ duration: 1.5, delay: i * 0.2, repeat: Infinity }}
                className="absolute"
                style={{
                  top: `${30 + Math.sin(i * Math.PI / 3) * 50}%`,
                  left: `${50 + Math.cos(i * Math.PI / 3) * 50}%`,
                }}
              >
                <Sparkles className="w-5 h-5 text-yellow-300" />
              </motion.div>
            ))}
          </motion.div>
          
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-3xl font-bold mb-2 text-white"
          >
            Temps écoulé!
          </motion.h2>
          
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, type: 'spring' }}
            className="my-6"
          >
            <motion.p 
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.5, repeat: 3, delay: 0.8 }}
              className="text-7xl font-bold bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent"
            >
              {score}
            </motion.p>
            <p className="text-white/70">bonnes réponses</p>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="flex items-center justify-center gap-6 mb-6"
          >
            <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span className="font-bold text-white">+{score * 5} XP</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
              <Flame className="w-5 h-5 text-orange-400" />
              <span className="font-bold text-white">x{maxCombo} max</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="space-y-3"
          >
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                className="w-full py-6 text-lg font-bold rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 border-0"
                onClick={() => window.location.reload()}
              >
                <Timer className="w-5 h-5 mr-2" />
                Rejouer
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                variant="outline" 
                className="w-full py-6 text-lg font-bold rounded-2xl bg-white/10 border-white/20 text-white hover:bg-white/20"
                onClick={() => navigate('/app/dojo')}
              >
                Retour au Dojo
              </Button>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  const currentExercise = exercises[currentIndex];
  const timeProgress = (timeLeft / TIME_LIMIT) * 100;
  const isUrgent = timeLeft <= 10;
  const isCritical = timeLeft <= 5;

  // Helper to display true/false in French
  const formatAnswer = (answer: string) => {
    if (answer.toLowerCase() === 'true') return 'Vrai';
    if (answer.toLowerCase() === 'false') return 'Faux';
    return answer;
  };

  return (
    <motion.div 
      animate={shakeScreen ? { x: [-10, 10, -10, 10, 0] } : {}}
      transition={{ duration: 0.3 }}
      className={`min-h-screen p-4 transition-all duration-500 ${
        isCritical 
          ? 'bg-gradient-to-b from-red-600 to-red-900' 
          : isUrgent 
            ? 'bg-gradient-to-b from-orange-500 to-red-700'
            : 'bg-gradient-to-b from-blue-600 to-indigo-900'
      }`}
    >
      {/* Combo Effect Overlay */}
      <AnimatePresence>
        {showComboEffect && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center"
          >
            <motion.div
              animate={{ scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] }}
              transition={{ duration: 0.5 }}
              className="bg-gradient-to-r from-yellow-400 to-orange-500 px-8 py-4 rounded-2xl shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <Flame className="w-10 h-10 text-white" />
                <span className="text-4xl font-bold text-white">COMBO x{combo}!</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')} className="text-white hover:bg-white/20">
            <ArrowLeft className="w-6 h-6" />
          </Button>
        </motion.div>
        
        <div className="flex items-center gap-3">
          {/* Combo indicator */}
          {combo >= 2 && (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500"
            >
              <Flame className="w-4 h-4 text-white" />
              <span className="font-bold text-white text-sm">x{combo}</span>
            </motion.div>
          )}
          
          {/* Timer */}
          <motion.div 
            animate={isUrgent ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 0.5, repeat: isUrgent ? Infinity : 0 }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold ${
              isCritical 
                ? 'bg-red-100 text-red-600' 
                : isUrgent 
                  ? 'bg-orange-100 text-orange-600' 
                  : 'bg-white/20 text-white'
            }`}
          >
            <Timer className={`w-5 h-5 ${isUrgent ? 'animate-pulse' : ''}`} />
            <span className="text-lg tabular-nums">{timeLeft}s</span>
          </motion.div>
          
          {/* Score */}
          <motion.div
            key={score}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 text-white font-bold"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-lg">{score}</span>
          </motion.div>
        </div>
      </div>

      {/* Progress Bar with pulse effect */}
      <div className="relative mb-8">
        <Progress 
          value={timeProgress} 
          className={`h-3 ${isCritical ? '[&>div]:bg-red-500' : isUrgent ? '[&>div]:bg-orange-500' : '[&>div]:bg-white'}`} 
        />
        {isUrgent && (
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="absolute inset-0 bg-red-500/30 rounded-full"
          />
        )}
      </div>

      {/* Question Card */}
      <motion.div
        key={currentIndex}
        initial={{ opacity: 0, x: 100, rotateY: -30 }}
        animate={{ opacity: 1, x: 0, rotateY: 0 }}
        exit={{ opacity: 0, x: -100, rotateY: 30 }}
        transition={{ type: 'spring', damping: 20 }}
        className="mb-8"
      >
        <motion.div 
          className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-6"
          whileHover={{ scale: 1.01 }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/60 text-sm font-medium">Question {currentIndex + 1}/{exercises.length}</span>
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            >
              <Star className="w-5 h-5 text-yellow-400" />
            </motion.div>
          </div>
          <h2 className="text-2xl font-bold text-white text-center">{currentExercise.prompt}</h2>
        </motion.div>
      </motion.div>

      {/* Answer Options - Special layout for True/False */}
      {currentExercise.type === 'true_false' ? (
        <div className="grid grid-cols-2 gap-4">
          {['true', 'false'].map((answer) => {
            const isSelected = selectedAnswer === answer;
            const isCorrectAnswer = answer === currentExercise.correct_answer.toLowerCase();
            const isVrai = answer === 'true';
            
            let bgClass = isVrai 
              ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-400'
              : 'bg-gradient-to-br from-red-500 to-rose-600 border-red-400';
            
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
                </motion.div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="wait">
            {shuffledAnswers.map((answer, idx) => {
              const isSelected = selectedAnswer === answer;
              const isCorrectAnswer = answer === currentExercise.correct_answer;
              
              let buttonClass = 'bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20 hover:border-white/50';
              if (selectedAnswer !== null) {
                if (isCorrectAnswer) {
                  buttonClass = 'bg-gradient-to-r from-green-400 to-emerald-500 border-green-300 text-white shadow-lg shadow-green-500/30';
                } else if (isSelected) {
                  buttonClass = 'bg-gradient-to-r from-red-400 to-red-600 border-red-300 text-white shadow-lg shadow-red-500/30';
                }
              }

              return (
                <motion.button
                  key={`${currentIndex}-${idx}`}
                  initial={{ opacity: 0, y: 30, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -30, scale: 0.9 }}
                  transition={{ delay: idx * 0.08, type: 'spring', damping: 15 }}
                  whileHover={{ scale: selectedAnswer === null ? 1.02 : 1, x: selectedAnswer === null ? 5 : 0 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleAnswer(answer)}
                  disabled={selectedAnswer !== null}
                  className={`w-full p-5 rounded-2xl border-2 text-left font-semibold text-lg transition-all ${buttonClass}`}
                >
                  <div className="flex items-center justify-between">
                    <span>{formatAnswer(answer)}</span>
                    <AnimatePresence>
                      {selectedAnswer !== null && isCorrectAnswer && (
                        <motion.div
                          initial={{ scale: 0, rotate: -180 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', damping: 10 }}
                        >
                          <CheckCircle2 className="w-6 h-6" />
                        </motion.div>
                      )}
                      {selectedAnswer !== null && isSelected && !isCorrectAnswer && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 0.3 }}
                        >
                          <XCircle className="w-6 h-6" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
