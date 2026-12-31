import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Brain, Zap, Trophy, Star, Loader2, Volume2, RotateCcw, Check, X, RefreshCw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useGamificationSettings } from '@/admin/hooks/useGamificationSettings';
import { useGame } from '@/contexts/GameContext';
import { getRandomErrorPhrase, formatTrueFalseAnswer, getRandomCompletionPhrase } from '@/user/utils/encouragementPhrases';
import { useSoundEffects } from '@/user/hooks/useSoundEffects';
import confetti from 'canvas-confetti';

interface ErrorExercise {
  id: string;
  exercise_id: string;
  lesson_id: string;
  error_count: number;
  review_interval: number;
  next_review_at: string;
}

interface Exercise {
  id: string;
  prompt: string;
  correct_answer: string;
  distractors: string[] | null;
  audio_url: string | null;
  type: string;
}

export default function HardModePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: gamificationSettings } = useGamificationSettings();
  const { addXP, addGems } = useGame();
  const { playCorrectSound, playErrorSound, playVraiSound, playFauxSound } = useSoundEffects();
  const trueFalseStreak = useRef(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [exercises, setExercises] = useState<(ErrorExercise & { exercise: Exercise })[]>([]);
  const [feedbackExercise, setFeedbackExercise] = useState<(ErrorExercise & { exercise: Exercise }) | null>(null);
  const [currentErrorPhrase, setCurrentErrorPhrase] = useState('');
  const [completionPhrase] = useState(() => getRandomCompletionPhrase());

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch errors to review filtered by user's selected language pair
  const { data: errors, isLoading: loadingErrors } = useQuery({
    queryKey: ['hard-mode-errors', user?.id, sourceLang, targetLang],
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
      
      // Get errors only for exercises from matching lessons
      const { data, error } = await supabase
        .from('user_exercise_errors')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_mastered', false)
        .in('lesson_id', lessonIds)
        .lte('next_review_at', new Date().toISOString())
        .order('error_count', { ascending: false })
        .limit(10);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  // Fetch exercise details for errors
  useEffect(() => {
    const fetchExerciseDetails = async () => {
      if (!errors || errors.length === 0) return;
      
      const exerciseIds = errors.map(e => e.exercise_id);
      const { data: exerciseData, error } = await supabase
        .from('exercises')
        .select('*')
        .in('id', exerciseIds);
      
      if (error) {
        console.error('Error fetching exercises:', error);
        return;
      }
      
      const combined = errors.map(err => ({
        ...err,
        exercise: exerciseData?.find(ex => ex.id === err.exercise_id) || null
      }))
        .filter(e => e.exercise !== null)
        .filter(e => e.exercise?.type !== 'flashcard') as (ErrorExercise & { exercise: Exercise })[]; // Exclude flashcards
      
      setExercises(combined);
    };
    
    fetchExerciseDetails();
  }, [errors]);

  // Update error after answer
  const updateErrorMutation = useMutation({
    mutationFn: async ({ errorId, correct }: { errorId: string; correct: boolean }) => {
      if (!user) return;
      
      const error = exercises.find(e => e.id === errorId);
      if (!error) return;

      if (correct) {
        // Increase interval using spaced repetition (SM-2 like algorithm)
        const newInterval = Math.min(error.review_interval * 2, 30); // Max 30 days
        const nextReview = new Date();
        nextReview.setDate(nextReview.getDate() + newInterval);
        
        // If interval reaches 30 days with no errors, mark as mastered
        const isMastered = newInterval >= 30;
        
        await supabase
          .from('user_exercise_errors')
          .update({
            review_interval: newInterval,
            next_review_at: nextReview.toISOString(),
            is_mastered: isMastered,
            updated_at: new Date().toISOString()
          })
          .eq('id', errorId);
      } else {
        // Reset interval on error
        const nextReview = new Date();
        nextReview.setMinutes(nextReview.getMinutes() + 10); // Review again in 10 minutes
        
        await supabase
          .from('user_exercise_errors')
          .update({
            review_interval: 1,
            error_count: error.error_count + 1,
            last_error_at: new Date().toISOString(),
            next_review_at: nextReview.toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', errorId);
      }
    },
    onSuccess: () => {
      // Keep the current Hard Mode session stable (avoid mid-session list changes)
      queryClient.invalidateQueries({ queryKey: ['user-exercise-errors'] });
    }
  });

  const currentExercise = exercises[currentIndex] ?? feedbackExercise;
  const progress = exercises.length > 0 ? ((Math.min(currentIndex, exercises.length - 1) + 1) / exercises.length) * 100 : 0;

  const getOptions = (exercise: Exercise): string[] => {
    const raw = [exercise.correct_answer, ...(exercise.distractors || [])]
      .map((s) => (s ?? '').toString())
      .map((s) => s.trim())
      .filter(Boolean);

    const unique = Array.from(new Set(raw));
    return unique.sort(() => Math.random() - 0.5);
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

  const handleAnswer = (answer: string) => {
    if (showFeedback || !currentExercise) return;

    // Snapshot the current exercise for the feedback sheet.
    // This prevents "écran blanc" if the list refetches/changes while feedback is open.
    setFeedbackExercise(currentExercise);

    setSelectedAnswer(answer);

    const normalizeText = (s: string) => s.toString().trim();

    let correct: boolean;
    if (isTrueFalseExercise(currentExercise.exercise.type)) {
      const normalizedAnswer = normalizeTrueFalseAnswer(answer);
      const normalizedCorrect = normalizeTrueFalseAnswer(currentExercise.exercise.correct_answer);
      correct = normalizedAnswer === normalizedCorrect;
    } else {
      correct = normalizeText(answer) === normalizeText(currentExercise.exercise.correct_answer);
    }

    setIsCorrect(correct);

    // Get XP from gamification settings
    const xpPerCorrect = gamificationSettings?.xp.errorCorrected || 8;

    if (correct) {
      setCurrentErrorPhrase('');
      
      // Play specific sounds for T/F
      if (isTrueFalseExercise(currentExercise.exercise.type)) {
        const normalizedCorrect = normalizeTrueFalseAnswer(currentExercise.exercise.correct_answer);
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
      
      setScore((prev) => prev + xpPerCorrect);
    } else {
      playErrorSound();
      trueFalseStreak.current = 0;
      setCurrentErrorPhrase(getRandomErrorPhrase());
    }

    // Update error in database
    updateErrorMutation.mutate({
      errorId: currentExercise.id,
      correct,
    });

    setShowFeedback(true);
  };

  const handleContinue = () => {
    if (currentIndex + 1 >= exercises.length) {
      // Add completion bonus XP
      const completionBonus = gamificationSettings?.xp.hardModeComplete || 30;
      const totalXp = score + completionBonus;
      addXP(totalXp);

      // Award gems for completing hard mode
      const gemsReward = gamificationSettings?.gems?.hardModeComplete || 10;
      addGems(gemsReward);

      setCompleted(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setIsCorrect(false);
      setCurrentErrorPhrase('');
      setFeedbackExercise(null);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setCompleted(false);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setIsCorrect(false);
    setCurrentErrorPhrase('');
    setFeedbackExercise(null);
    queryClient.invalidateQueries({ queryKey: ['hard-mode-errors'] });
  };

  if (loadingErrors) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-100 to-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto mb-4" />
          <p className="text-muted-foreground">Chargement du mode difficile...</p>
        </div>
      </div>
    );
  }

  if (!errors || errors.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-100 to-background flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-gradient-to-br from-primary to-emerald-400 rounded-full flex items-center justify-center mb-6"
        >
          <Trophy className="w-12 h-12 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold mb-2 text-foreground">Parfait !</h2>
        <p className="text-muted-foreground text-center mb-6">
          Aucune erreur à réviser pour le moment. Continue tes leçons !
        </p>
        <Button onClick={() => navigate('/app/dojo')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour au Dojo
        </Button>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-100 to-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card rounded-3xl p-8 text-center max-w-sm w-full shadow-xl border"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-24 h-24 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full mx-auto mb-6 flex items-center justify-center"
          >
            <Brain className="w-12 h-12 text-white" />
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-foreground mb-2"
          >
            {completionPhrase.split('!')[0]}!
          </motion.h1>
          <p className="text-muted-foreground mb-6">Tu as révisé {exercises.length} exercices</p>
          
          <div className="flex items-center justify-center gap-1 mb-6">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
              >
                <Star 
                  className={cn(
                    "w-8 h-8",
                    i < Math.ceil((score / (exercises.length * 10)) * 5) 
                      ? 'text-yellow-500 fill-yellow-500' 
                      : 'text-muted'
                  )}
                />
              </motion.div>
            ))}
          </div>
          
          <div className="bg-purple-100 rounded-2xl p-4 mb-6">
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-6 h-6 text-purple-600" />
              <span className="text-2xl font-bold text-purple-600">{score} XP</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <Button onClick={handleRestart} className="w-full bg-purple-500 hover:bg-purple-600">
              <RotateCcw className="w-4 h-4 mr-2" />
              Recommencer
            </Button>
            <Button variant="outline" onClick={() => navigate('/app/dojo')} className="w-full">
              Retour au Dojo
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  const options = getOptions(currentExercise.exercise);
  const exerciseType = currentExercise.exercise.type;

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-100 to-background flex flex-col">
      {/* Header */}
      <header className="flex items-center gap-4 p-4 border-b bg-background/80 backdrop-blur-sm">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/app/dojo')}
          className="rounded-full"
        >
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div className="flex-1">
          <Progress value={progress} className="h-3 bg-purple-100" />
        </div>
        <div className="flex items-center gap-1 bg-purple-100 px-3 py-1 rounded-full">
          <Brain className="w-4 h-4 text-purple-600" />
          <span className="text-sm font-semibold text-purple-600">{exercises.length - currentIndex}</span>
        </div>
      </header>

      {/* Exercise Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentExercise.id}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="w-full max-w-md"
          >
            {/* Error Badge */}
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex justify-center mb-4"
            >
              <div className="bg-purple-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                <X className="w-3 h-3" />
                {currentExercise.error_count} erreur{currentExercise.error_count > 1 ? 's' : ''}
              </div>
            </motion.div>

            {/* Prompt */}
            <div className="text-center mb-8">
              <p className="text-sm text-muted-foreground mb-2">
                {isTrueFalseExercise(exerciseType) ? 'Vrai ou Faux ?' : 'Choisissez la bonne réponse'}
              </p>
              <h2 className="text-2xl font-bold text-foreground">
                {currentExercise.exercise.prompt}
              </h2>
              
              {currentExercise.exercise.audio_url && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-2"
                  onClick={() => {
                    const audio = new Audio(currentExercise.exercise.audio_url!);
                    audio.play();
                  }}
                >
                  <Volume2 className="w-6 h-6 text-purple-500" />
                </Button>
              )}
            </div>

            {/* True/False Options - Enhanced UI */}
            {isTrueFalseExercise(exerciseType) ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: 'VRAI', icon: ThumbsUp, gradient: 'from-green-500 to-emerald-600', hoverGradient: 'from-green-400 to-emerald-500' },
                    { key: 'FAUX', icon: ThumbsDown, gradient: 'from-red-500 to-rose-600', hoverGradient: 'from-red-400 to-rose-500' }
                  ].map(({ key, icon: Icon, gradient, hoverGradient }) => {
                    const isSelected = selectedAnswer === key;
                    const isCorrectOption = normalizeTrueFalseAnswer(key) === normalizeTrueFalseAnswer(currentExercise.exercise.correct_answer);
                    
                    return (
                      <motion.button
                        key={key}
                        onClick={() => handleAnswer(key)}
                        disabled={showFeedback}
                        whileHover={!showFeedback ? { scale: 1.05 } : {}}
                        whileTap={!showFeedback ? { scale: 0.95 } : {}}
                        className={cn(
                          'p-6 rounded-2xl border-2 text-xl font-bold transition-all shadow-lg relative overflow-hidden',
                          !showFeedback && `bg-gradient-to-br ${gradient} border-transparent text-white hover:${hoverGradient}`,
                          isSelected && isCorrect && 'ring-4 ring-green-400/50 bg-gradient-to-br from-green-400 to-emerald-500 border-green-300',
                          isSelected && !isCorrect && 'opacity-50 bg-gradient-to-br from-gray-500 to-gray-600',
                          showFeedback && isCorrectOption && !isSelected && 'ring-4 ring-green-400/50 bg-gradient-to-br from-green-400 to-emerald-500',
                          showFeedback && !isCorrectOption && !isSelected && 'opacity-40'
                        )}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <Icon className="w-10 h-10 text-white" />
                          <span className="text-white">{key}</span>
                        </div>
                        {showFeedback && isCorrectOption && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 bg-white rounded-full p-1 shadow-lg"
                          >
                            <Check className="w-5 h-5 text-green-500" />
                          </motion.div>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* MCQ Options */
              <div className="grid grid-cols-2 gap-3">
                {options.map((option, idx) => (
                  <motion.button
                    key={`${option}-${idx}`}
                    onClick={() => handleAnswer(option)}
                    disabled={showFeedback}
                    whileTap={{ scale: 0.95 }}
                    className={cn(
                      'p-4 rounded-2xl border-2 text-lg font-semibold transition-all',
                      selectedAnswer === option && isCorrect && 'bg-primary border-primary text-primary-foreground',
                      selectedAnswer === option && !isCorrect && 'bg-destructive border-destructive text-destructive-foreground animate-shake',
                      showFeedback && option === currentExercise.exercise.correct_answer && selectedAnswer !== option && 'border-primary bg-primary/10',
                      !showFeedback && 'bg-card border-purple-200 hover:border-purple-400 hover:bg-purple-50'
                    )}
                  >
                    {option}
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Feedback Sheet */}
      <AnimatePresence>
        {showFeedback && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className={cn(
              'p-6 rounded-t-3xl',
              isCorrect ? 'bg-primary/10' : 'bg-destructive/10'
            )}
          >
            <div className="max-w-md mx-auto">
              <div className="flex items-center gap-3 mb-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center",
                    isCorrect ? "bg-primary" : "bg-destructive"
                  )}
                >
                  {isCorrect ? (
                    <Check className="w-6 h-6 text-white" />
                  ) : (
                    <RefreshCw className="w-6 h-6 text-white" />
                  )}
                </motion.div>
                <div>
                  <h3 className={cn(
                    'text-xl font-bold',
                    isCorrect ? 'text-primary' : 'text-destructive'
                  )}>
                    {isCorrect ? 'Excellent !' : 'Continue !'}
                  </h3>
                    {!isCorrect && (
                      <div className="space-y-1">
                        <p className="text-muted-foreground">
                          La bonne réponse était : <strong>
                            {isTrueFalseExercise(exerciseType)
                              ? formatTrueFalseAnswer((feedbackExercise ?? currentExercise).exercise.correct_answer)
                              : (feedbackExercise ?? currentExercise).exercise.correct_answer}
                          </strong>
                        </p>
                        <motion.p
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-sm text-orange-600 font-medium"
                        >
                          {currentErrorPhrase}
                        </motion.p>
                      </div>
                    )}
                    {isCorrect && (
                      <p className="text-muted-foreground text-sm">
                        Prochaine révision dans {(feedbackExercise ?? currentExercise).review_interval * 2} jours
                      </p>
                    )}
                </div>
              </div>

              <Button
                onClick={handleContinue}
                className={cn(
                  'w-full py-6 text-lg font-bold rounded-2xl',
                  isCorrect
                    ? 'bg-primary hover:bg-primary/90'
                    : 'bg-destructive hover:bg-destructive/90'
                )}
              >
                Continuer
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
