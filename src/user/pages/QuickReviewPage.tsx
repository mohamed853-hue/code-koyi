import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, Trophy, Star, Loader2, Volume2, RotateCcw, Check, X, Sparkles, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useGame } from '@/contexts/GameContext';
import { useGamificationSettings } from '@/admin/hooks/useGamificationSettings';
import { getRandomErrorPhrase, formatTrueFalseAnswer, getRandomCompletionPhrase } from '@/user/utils/encouragementPhrases';
import { useSoundEffects } from '@/user/hooks/useSoundEffects';

interface Exercise {
  id: string;
  prompt: string;
  correct_answer: string;
  distractors: string[] | null;
  audio_url: string | null;
  type: string;
  lesson_id: string;
}

export default function QuickReviewPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addXP, addGems, loseLife, lives } = useGame();
  const { playCorrectSound, playErrorSound } = useSoundEffects();
  const { data: gamificationSettings } = useGamificationSettings();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentErrorPhrase, setCurrentErrorPhrase] = useState('');
  const [completionPhrase] = useState(() => getRandomCompletionPhrase());

  // Get selected language pair from localStorage
  const sourceLang = localStorage.getItem('koyi_source_lang') || 'fr';
  const targetLang = localStorage.getItem('koyi_target_lang') || 'en';

  // Fetch completed lesson IDs filtered by user's selected language pair
  const { data: completedLessons, isLoading: loadingProgress } = useQuery({
    queryKey: ['completed-lessons-review', user?.id, sourceLang, targetLang],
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
      const { data, error } = await supabase
        .from('user_lesson_progress')
        .select('lesson_id')
        .eq('user_id', user.id)
        .eq('is_completed', true)
        .in('lesson_id', lessonIds);
      
      if (error) throw error;
      return data?.map(p => p.lesson_id) || [];
    },
    enabled: !!user,
  });

  // Fetch random exercises from completed lessons (already filtered by language)
  const { data: allExercises, isLoading: loadingExercises } = useQuery({
    queryKey: ['quick-review-exercises', completedLessons, sourceLang, targetLang],
    queryFn: async () => {
      if (!completedLessons || completedLessons.length === 0) return [];
      
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .in('lesson_id', completedLessons)
        .neq('type', 'flashcard'); // Exclude flashcards
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!completedLessons && completedLessons.length > 0,
  });

  // Select 5 random exercises when data is loaded
  useEffect(() => {
    if (allExercises && allExercises.length > 0) {
      const shuffled = [...allExercises].sort(() => Math.random() - 0.5);
      setExercises(shuffled.slice(0, 5));
    }
  }, [allExercises]);

  const currentExercise = exercises[currentIndex];
  const progress = exercises.length > 0 ? ((currentIndex + 1) / exercises.length) * 100 : 0;

  const getOptions = (exercise: Exercise): string[] => {
    const options = [exercise.correct_answer, ...(exercise.distractors || [])];
    return options.sort(() => Math.random() - 0.5);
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

    setSelectedAnswer(answer);
    
    let correct: boolean;
    if (isTrueFalseExercise(currentExercise.type)) {
      const normalizedAnswer = normalizeTrueFalseAnswer(answer);
      const normalizedCorrect = normalizeTrueFalseAnswer(currentExercise.correct_answer);
      correct = normalizedAnswer === normalizedCorrect;
    } else {
      correct = answer === currentExercise.correct_answer;
    }
    setIsCorrect(correct);

    // Get XP from gamification settings
    const xpPerCorrect = gamificationSettings?.xp.exerciseCorrect || 10;

    if (correct) {
      playCorrectSound();
      setScore(prev => prev + xpPerCorrect);
    } else {
      playErrorSound();
      setCurrentErrorPhrase(getRandomErrorPhrase());
      loseLife();
    }

    setShowFeedback(true);
  };

  const handleContinue = () => {
    if (currentIndex + 1 >= exercises.length) {
      // Add completion bonus from gamification settings
      const completionBonus = gamificationSettings?.xp.quickReviewComplete || 15;
      const totalXp = score + completionBonus;
      addXP(totalXp);
      
      // Award gems for completing quick review
      const gemsReward = gamificationSettings?.gems?.quickReviewComplete || 5;
      addGems(gemsReward);
      
      setCompleted(true);
    } else {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    }
  };

  const handleRestart = () => {
    if (allExercises && allExercises.length > 0) {
      const shuffled = [...allExercises].sort(() => Math.random() - 0.5);
      setExercises(shuffled.slice(0, 5));
    }
    setCurrentIndex(0);
    setScore(0);
    setCompleted(false);
    setSelectedAnswer(null);
    setShowFeedback(false);
  };

  // Check if no lives left
  useEffect(() => {
    if (lives === 0) {
      navigate('/app/no-lives');
    }
  }, [lives, navigate]);

  const isLoading = loadingProgress || loadingExercises;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-100 to-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Préparation de la révision...</p>
        </div>
      </div>
    );
  }

  if (!completedLessons || completedLessons.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-100 to-background flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-gradient-to-br from-primary to-emerald-400 rounded-full flex items-center justify-center mb-6"
        >
          <Sparkles className="w-12 h-12 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold mb-2 text-foreground">Commence tes leçons !</h2>
        <p className="text-muted-foreground text-center mb-6">
          Tu pourras réviser une fois que tu auras complété des leçons.
        </p>
        <Button onClick={() => navigate('/app/home')}>
          Aller aux leçons
        </Button>
      </div>
    );
  }

  if (exercises.length === 0 && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-100 to-background flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center mb-6"
        >
          <Zap className="w-12 h-12 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold mb-2 text-foreground">Pas d'exercices disponibles</h2>
        <p className="text-muted-foreground text-center mb-6">
          Les leçons complétées n'ont pas encore d'exercices.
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
      <div className="min-h-screen bg-gradient-to-b from-emerald-100 to-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card rounded-3xl p-8 text-center max-w-sm w-full shadow-xl border"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-24 h-24 bg-gradient-to-br from-primary to-emerald-600 rounded-full mx-auto mb-6 flex items-center justify-center"
          >
            <Trophy className="w-12 h-12 text-white" />
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-foreground mb-2"
          >
            {completionPhrase.split('!')[0]}!
          </motion.h1>
          <p className="text-muted-foreground mb-6">5 questions éclair complétées</p>
          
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
                    i < Math.ceil((score / 50) * 5) 
                      ? 'text-yellow-500 fill-yellow-500' 
                      : 'text-muted'
                  )}
                />
              </motion.div>
            ))}
          </div>
          
          <div className="bg-primary/10 rounded-2xl p-4 mb-6">
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-6 h-6 text-primary" />
              <span className="text-2xl font-bold text-primary">+{score} XP</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <Button onClick={handleRestart} className="w-full">
              <RotateCcw className="w-4 h-4 mr-2" />
              Nouvelle révision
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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const options = getOptions(currentExercise);
  const exerciseType = currentExercise.type;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-100 to-background flex flex-col">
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
          <Progress value={progress} className="h-3" />
        </div>
        <div className="flex items-center gap-1 bg-primary/10 px-3 py-1 rounded-full">
          <Zap className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-primary">{5 - currentIndex}</span>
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
            {/* Quick Review Badge */}
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex justify-center mb-4"
            >
              <div className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Révision Rapide
              </div>
            </motion.div>

            {/* Prompt */}
            <div className="text-center mb-8">
              <p className="text-sm text-muted-foreground mb-2">
                {isTrueFalseExercise(exerciseType) ? 'Vrai ou Faux ?' : 'Choisissez la bonne réponse'}
              </p>
              <h2 className="text-2xl font-bold text-foreground">
                {currentExercise.prompt}
              </h2>
              
              {currentExercise.audio_url && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-2"
                  onClick={() => {
                    const audio = new Audio(currentExercise.audio_url!);
                    audio.play();
                  }}
                >
                  <Volume2 className="w-6 h-6 text-primary" />
                </Button>
              )}
            </div>

            {/* True/False Options */}
            {isTrueFalseExercise(exerciseType) ? (
              <div className="space-y-4">
                <div className="bg-card border-2 border-border rounded-2xl p-6 text-center">
                  <p className="text-lg text-foreground">{currentExercise.prompt}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {['VRAI', 'FAUX'].map((option) => (
                    <motion.button
                      key={option}
                      onClick={() => handleAnswer(option)}
                      disabled={showFeedback}
                      whileTap={{ scale: 0.95 }}
                      className={cn(
                        'p-6 rounded-2xl border-2 text-xl font-bold transition-all',
                        option === 'VRAI' && 'hover:bg-green-500/10 hover:border-green-500',
                        option === 'FAUX' && 'hover:bg-red-500/10 hover:border-red-500',
                        selectedAnswer === option && isCorrect && 'bg-primary border-primary text-primary-foreground',
                        selectedAnswer === option && !isCorrect && 'bg-destructive border-destructive text-destructive-foreground animate-shake',
                        showFeedback && normalizeTrueFalseAnswer(option) === normalizeTrueFalseAnswer(currentExercise.correct_answer) && selectedAnswer !== option && 'border-primary bg-primary/10',
                        !showFeedback && 'bg-card border-border'
                      )}
                    >
                      {option === 'VRAI' ? '✓ VRAI' : '✗ FAUX'}
                    </motion.button>
                  ))}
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
                      showFeedback && option === currentExercise.correct_answer && selectedAnswer !== option && 'border-primary bg-primary/10',
                      !showFeedback && 'bg-card border-border hover:border-primary hover:bg-primary/5'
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
                            ? formatTrueFalseAnswer(currentExercise.correct_answer)
                            : currentExercise.correct_answer}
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
