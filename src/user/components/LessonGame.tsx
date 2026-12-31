import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { X, Volume2, Loader2, AlertTriangle, Zap, RefreshCw, AlertCircle, ThumbsUp, ThumbsDown, Check } from 'lucide-react';
import iakoThinking from '@/assets/iako-thinking.png';
import iakoHappy from '@/assets/iako-happy.png';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useUserExercises, useUserLessons } from '@/hooks/useUserCourses';
import { useCompleteLesson, useSaveExerciseError } from '@/hooks/useLessonProgress';
import { useStreak } from '@/hooks/useStreak';
import { ComboAnimation, ComboIndicator } from './ComboAnimation';
import { useGamificationSettings } from '@/admin/hooks/useGamificationSettings';
import { getXPBoostBonus } from '@/user/pages/ShopPage';
import { getRandomErrorPhrase, formatTrueFalseAnswer } from '@/user/utils/encouragementPhrases';
import { useSoundEffects } from '@/user/hooks/useSoundEffects';
import { MotivationToast } from './MotivationToast';
import confetti from 'canvas-confetti';

interface Exercise {
  id: string;
  type: string;
  prompt: string;
  correct_answer: string;
  distractors: string[] | null;
  audio_url: string | null;
}

export function LessonGame() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { lives, loseLife, gainLife, addXP, addGems, completeLesson: completeLocalLesson, maxLives } = useGame();
  const { updateStreakOnLessonComplete } = useStreak();
  const completeLessonMutation = useCompleteLesson();
  const saveErrorMutation = useSaveExerciseError();
  const { playCorrectSound, playErrorSound, playVraiSound, playFauxSound } = useSoundEffects();
  
  // Load gamification settings from admin
  const { data: gamificationSettings } = useGamificationSettings();

  const { data: exercises, isLoading } = useUserExercises(lessonId || '');
  const { data: lessons } = useUserLessons();
  
  // Track mistakes, correct answers and combos
  const mistakesCount = useRef(0);
  const correctCount = useRef(0);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showErrorSaved, setShowErrorSaved] = useState(false);
  
  // Listen & Write input state
  const [listenWriteInput, setListenWriteInput] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Track failed exercises to repeat at the end
  const [failedExercises, setFailedExercises] = useState<Exercise[]>([]);
  const [reviewExercises, setReviewExercises] = useState<Exercise[]>([]); // Current round of exercises to review
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [currentErrorPhrase, setCurrentErrorPhrase] = useState('');
  const [showMotivationToast, setShowMotivationToast] = useState(false);
  
  // Combo system state
  const [comboCount, setComboCount] = useState(0);
  const [showCombo, setShowCombo] = useState(false);
  const [lastXpGain, setLastXpGain] = useState(0);
  const [showXpGain, setShowXpGain] = useState(false);
  
  // Track consecutive True/False correct answers for confetti
  const trueFalseStreak = useRef(0);

  // Get current exercise list (original or review exercises in review mode)
  const currentExerciseList = isReviewMode ? reviewExercises : (exercises || []);
  const exercise = currentExerciseList?.[currentIndex];
  
  // Calculate remaining errors to review (current round + accumulated)
  const remainingErrorsCount = isReviewMode 
    ? Math.max(0, reviewExercises.length - currentIndex - 1) + failedExercises.length 
    : failedExercises.length;
  
  // Progress calculation  
  const totalOriginalExercises = exercises?.length || 0;
  const progress = totalOriginalExercises > 0 ? ((Math.min(currentIndex + 1, totalOriginalExercises)) / totalOriginalExercises) * 100 : 0;
  
  // Find course_id for the current lesson
  const currentLesson = lessons?.find(l => l.id === lessonId);
  const courseId = currentLesson?.course_id || '';

  // Build options from correct answer and distractors
  const getOptions = (ex: Exercise): string[] => {
    const options = [ex.correct_answer, ...(ex.distractors || [])];
    // Shuffle options
    return options.sort(() => Math.random() - 0.5);
  };

  // XP calculation based on exercise type from gamification settings
  const getXpForExercise = (exerciseType: string): number => {
    if (!gamificationSettings) return 10; // Default fallback
    
    const typeMap: Record<string, keyof typeof gamificationSettings.xp.byExerciseType> = {
      flashcard: 'flashcard',
      true_false: 'true_false',
      'Vrai ou Faux': 'true_false',
      multiple_choice: 'multiple_choice',
      mcq: 'multiple_choice',
      QCM: 'multiple_choice',
      fill_blank: 'fill_blank',
      'Texte à trous': 'fill_blank',
      listen_write: 'listen_write',
      'Écouter & Écrire': 'listen_write',
      sentence_reconstruction: 'sentence_reconstruction',
      'Reconstruction de phrase': 'sentence_reconstruction',
      matching_pairs: 'matching_pairs',
      'Paires correspondantes': 'matching_pairs',
    };
    
    const mappedType = typeMap[exerciseType];
    if (mappedType && gamificationSettings.xp.byExerciseType[mappedType]) {
      return gamificationSettings.xp.byExerciseType[mappedType];
    }
    
    return gamificationSettings.xp.exerciseCorrect || 10;
  };

  // Calculate combo bonus (additive) from gamification settings
  const getComboBonus = (combo: number): number => {
    if (!gamificationSettings || !gamificationSettings.xp.comboLevels) return 0;
    
    // Find the highest threshold that's been reached
    let bonus = 0;
    for (const level of gamificationSettings.xp.comboLevels) {
      if (combo >= level.threshold) {
        bonus = level.bonusXp; // Use the bonus from this level
      }
    }
    return bonus;
  };

  // Get combo label from settings
  const getComboLabel = (combo: number): string | null => {
    if (!gamificationSettings || !gamificationSettings.xp.comboLevels) return null;
    
    let label: string | null = null;
    for (const level of gamificationSettings.xp.comboLevels) {
      if (combo >= level.threshold) {
        label = level.label;
      }
    }
    return label;
  };

  // Normalize true/false answers for comparison
  const normalizeTrueFalseAnswer = (answer: string): string => {
    const lowerAnswer = answer.toLowerCase().trim();
    if (lowerAnswer === 'vrai' || lowerAnswer === 'true') return 'true';
    if (lowerAnswer === 'faux' || lowerAnswer === 'false') return 'false';
    return answer;
  };

  const isTrueFalseExercise = (type: string): boolean => {
    return type === 'true_false' || type === 'Vrai ou Faux';
  };

  const isListenWriteExercise = (type: string): boolean => {
    return type === 'listen_write' || type === 'Écouter & Écrire';
  };

  const handleAnswer = (answer: string) => {
    if (showFeedback || !exercise) return;

    setSelectedAnswer(answer);
    
    // Determine if answer is correct based on exercise type
    let correct: boolean;
    if (isTrueFalseExercise(exercise.type)) {
      const normalizedAnswer = normalizeTrueFalseAnswer(answer);
      const normalizedCorrect = normalizeTrueFalseAnswer(exercise.correct_answer);
      correct = normalizedAnswer === normalizedCorrect;
    } else if (isListenWriteExercise(exercise.type)) {
      // Case-insensitive comparison for listen & write
      correct = answer.toLowerCase().trim() === exercise.correct_answer.toLowerCase().trim();
    } else {
      correct = answer === exercise.correct_answer;
    }
    setIsCorrect(correct);

    if (correct) {
      // For True/False exercises, play specific sounds and track streak
      if (isTrueFalseExercise(exercise.type)) {
        const normalizedCorrect = normalizeTrueFalseAnswer(exercise.correct_answer);
        if (normalizedCorrect === 'true') {
          playVraiSound();
        } else {
          playFauxSound();
        }
        
        // Track consecutive T/F correct answers
        trueFalseStreak.current += 1;
        
        // Trigger confetti at 4 consecutive T/F correct
        if (trueFalseStreak.current === 4) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10b981', '#f97316', '#3b82f6', '#fbbf24']
          });
          trueFalseStreak.current = 0; // Reset after celebration
        }
      } else {
        // Play regular correct sound for other types
        playCorrectSound();
        // Reset T/F streak if doing other exercise types
        trueFalseStreak.current = 0;
      }
      
      const baseXp = getXpForExercise(exercise.type);
      const newCombo = comboCount + 1;
      setComboCount(newCombo);
      
      const comboBonus = getComboBonus(newCombo);
      const xpBoostBonus = getXPBoostBonus(); // Get shop XP boost
      const totalXp = baseXp + comboBonus + xpBoostBonus;
      
      setScore(prev => prev + totalXp);
      correctCount.current += 1;
      
      // Show XP gain animation
      setLastXpGain(totalXp);
      setShowXpGain(true);
      setTimeout(() => setShowXpGain(false), 1500);
      
      // Show combo animation at thresholds (3, 5, 7, 10+)
      if (newCombo >= 3 && (newCombo === 3 || newCombo === 5 || newCombo === 7 || newCombo === 10)) {
        setShowCombo(true);
        setTimeout(() => setShowCombo(false), 2000);
      }
    } else {
      // Play error sound
      playErrorSound();
      
      // Reset combos
      setComboCount(0);
      trueFalseStreak.current = 0;
      
      // Set encouraging phrase and show toast
      const phrase = getRandomErrorPhrase();
      setCurrentErrorPhrase(phrase);
      setShowMotivationToast(true);
      
      // Add this exercise to failed exercises to repeat later
      setFailedExercises(prev => [...prev, exercise]);
      
      // Lose life only during lesson (not practice/dojo)
      loseLife();
      mistakesCount.current += 1;
      
      // Save the error to user_exercise_errors table for spaced repetition
      if (lessonId && exercise.id) {
        saveErrorMutation.mutate({
          exerciseId: exercise.id,
          lessonId,
        }, {
          onSuccess: () => {
            // Show error saved notification for Dojo
            setShowErrorSaved(true);
            setTimeout(() => setShowErrorSaved(false), 2000);
          }
        });
      }
    }

    setShowFeedback(true);
  };

  const handleContinue = () => {
    // Hide motivation toast when continuing
    setShowMotivationToast(false);
    
    const exerciseList = isReviewMode ? reviewExercises : (exercises || []);
    
    if (currentIndex + 1 >= exerciseList.length) {
      // Check if we need to switch to review mode OR continue review with new failed exercises
      if (!isReviewMode && failedExercises.length > 0) {
        // Switch to review mode - copy failed exercises to reviewExercises
        setReviewExercises([...failedExercises]);
        setFailedExercises([]); // Clear for next round
        setIsReviewMode(true);
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setShowFeedback(false);
        setIsFlipped(false);
        setListenWriteInput('');
        return;
      }
      
      // In review mode, check if we have new failed exercises from this round
      if (isReviewMode && failedExercises.length > 0) {
        // Continue reviewing with the newly failed exercises
        setReviewExercises([...failedExercises]);
        setFailedExercises([]); // Clear for next round
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setShowFeedback(false);
        setIsFlipped(false);
        setListenWriteInput('');
        return;
      }
      
      // All exercises completed correctly - Lesson complete!
      addXP(score);
      completeLocalLesson(lessonId || '');
      
      // Award gems for completing a lesson
      const gemsReward = gamificationSettings?.gems?.lessonComplete || 5;
      addGems(gemsReward);
      
      // Gain a life when lesson is completed (not on each correct answer)
      if (lives < maxLives) {
        gainLife();
      }
      
      // Update streak ONLY when lesson is completed
      updateStreakOnLessonComplete();
      
      // Save progress to Supabase
      if (lessonId && courseId) {
        completeLessonMutation.mutate({
          lessonId,
          courseId,
          xpEarned: score,
          mistakesCount: mistakesCount.current,
        });
      }
      
      navigate('/app/lesson-complete', { state: { score, xp: score, gemsEarned: gemsReward, heartGained: lives < maxLives } });
    } else {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setIsFlipped(false);
      setListenWriteInput(''); // Reset listen & write input for next exercise
    }
  };

  const handleFlipCard = () => {
    setIsFlipped(true);
    setTimeout(() => {
      setShowFeedback(true);
      setIsCorrect(true);
    }, 500);
  };

  // Check if no lives left
  useEffect(() => {
    if (lives === 0) {
      navigate('/app/no-lives');
    }
  }, [lives, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Chargement des exercices...</p>
        </div>
      </div>
    );
  }

  if (!exercises || exercises.length === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <span className="text-6xl mb-4">📝</span>
        <h2 className="text-xl font-bold mb-2">Aucun exercice</h2>
        <p className="text-muted-foreground text-center mb-6">
          Cette leçon n'a pas encore d'exercices.
        </p>
        <Button onClick={() => navigate('/app')}>Retour</Button>
      </div>
    );
  }

  if (!exercise) {
    return null;
  }

  const options = getOptions(exercise);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Error Saved Animation for Dojo */}
      <AnimatePresence>
        {showErrorSaved && (
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="fixed top-20 right-4 z-[100] pointer-events-none"
          >
            <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2 rounded-full shadow-lg">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Erreur enregistrée pour le Dojo</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Combo Animation */}
      <ComboAnimation 
        comboCount={comboCount} 
        showCombo={showCombo} 
        bonusXp={getComboBonus(comboCount)} 
      />

      {/* XP Gain Animation */}
      <AnimatePresence>
        {showXpGain && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.5 }}
            className="fixed top-16 right-4 z-[90] pointer-events-none"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-1 bg-gradient-to-r from-primary to-emerald-400 text-white px-3 py-1.5 rounded-full shadow-lg"
            >
              <Zap className="w-4 h-4" fill="currentColor" />
              <span className="font-bold">+{lastXpGain} XP</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Motivation Toast */}
      <MotivationToast 
        message={currentErrorPhrase}
        isVisible={showMotivationToast && !isCorrect}
        type="error"
      />

      {/* Header */}
      <header className="flex items-center gap-4 p-4 border-b">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/app')}
          className="rounded-full"
        >
          <X className="w-6 h-6" />
        </Button>
        <Progress value={progress} className="flex-1 h-3" />
        
        {/* Error counter - shows remaining exercises to review */}
        <AnimatePresence>
          {(remainingErrorsCount > 0 || isReviewMode) && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="flex items-center gap-1 bg-orange-100 px-3 py-1 rounded-full"
            >
              <AlertCircle className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-semibold text-orange-600">
                {remainingErrorsCount > 0 ? remainingErrorsCount : '✓'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Combo Indicator in header */}
        <ComboIndicator comboCount={comboCount} />
      </header>

      {/* Review Mode Banner */}
      <AnimatePresence>
        {isReviewMode && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2 text-center"
          >
            <div className="flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span className="font-medium text-sm">
                Mode Révision - Trouve la bonne réponse pour terminer !
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exercise Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={exercise.id}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="w-full max-w-md"
          >
            {/* Question Card with Iako - Improved layout */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-6 sm:mb-8">
              {/* Iako mascot - Reacts to answers */}
              <div className="flex-shrink-0">
                <div className="relative">
                  <img 
                    src={showFeedback ? (isCorrect ? iakoHappy : iakoThinking) : iakoThinking} 
                    alt="Iako" 
                    className={cn(
                      "w-24 h-24 sm:w-36 sm:h-36 object-contain drop-shadow-2xl transition-all duration-300",
                      showFeedback && isCorrect && "scale-110",
                      showFeedback && !isCorrect && "grayscale opacity-70"
                    )}
                  />
                  {/* Glow effect - changes color based on feedback */}
                  <div className={cn(
                    "absolute inset-0 blur-2xl rounded-full -z-10 transition-all duration-300",
                    showFeedback && isCorrect && "bg-green-500/30",
                    showFeedback && !isCorrect && "bg-red-500/20",
                    !showFeedback && "bg-primary/20"
                  )} />
                  {/* Success indicator */}
                  {showFeedback && isCorrect && (
                    <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1.5 shadow-lg">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              </div>
              
              {/* Styled question bubble - Enhanced design */}
              <div className="flex-1 relative w-full">
                <div className="bg-gradient-to-br from-card via-card to-primary/5 border-2 border-primary/30 rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
                  {/* Decorative corner */}
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full" />
                  
                  {/* Speech bubble pointer - Hidden on mobile, shown on tablet+ */}
                  <div className="hidden sm:block absolute -left-3 top-8 w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-r-[12px] border-r-primary/30" />
                  <div className="hidden sm:block absolute -left-[10px] top-8 w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-r-[12px] border-r-card" />
                  
                  {/* Exercise type badge */}
                  <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold mb-3 uppercase tracking-wide">
                    <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                    {exercise.type === 'flashcard' ? 'Retournez la carte' : 
                     (exercise.type === 'true_false' || exercise.type === 'Vrai ou Faux') ? 'Vrai ou Faux ?' : 
                     'Choisissez la bonne réponse'}
                  </div>
                  
                  <h2 className="text-lg sm:text-2xl font-bold text-foreground leading-relaxed">{exercise.prompt}</h2>
                  
                  {exercise.audio_url && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-4 gap-2 bg-primary/5 hover:bg-primary/10"
                      onClick={() => {
                        const audio = new Audio(exercise.audio_url!);
                        audio.play();
                      }}
                    >
                      <Volume2 className="w-5 h-5 text-primary" />
                      <span className="text-sm text-primary font-medium">Écouter</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Flashcard */}
            {exercise.type === 'flashcard' && (
              <motion.div
                onClick={!isFlipped ? handleFlipCard : undefined}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.5 }}
                className="relative w-full h-48 cursor-pointer perspective-1000"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div
                  className={cn(
                    'absolute inset-0 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-lg',
                    isFlipped
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border-2 border-primary'
                  )}
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {isFlipped ? exercise.correct_answer : '👆 Touchez pour retourner'}
                </div>
              </motion.div>
            )}

            {/* MCQ Options - Support multiple_choice, mcq, and QCM types */}
            {(exercise.type === 'multiple_choice' || exercise.type === 'mcq' || exercise.type === 'QCM') && (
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
                      showFeedback && option === exercise.correct_answer && selectedAnswer !== option && 'border-primary bg-primary/10',
                      !showFeedback && 'bg-card border-border hover:border-primary hover:bg-primary/5'
                    )}
                  >
                    {option}
                  </motion.button>
                ))}
              </div>
            )}

            {/* True/False Options - Enhanced UI */}
            {(exercise.type === 'true_false' || exercise.type === 'Vrai ou Faux') && (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'VRAI', icon: ThumbsUp, gradient: 'from-green-500 to-emerald-600', hoverGradient: 'hover:from-green-400 hover:to-emerald-500' },
                  { key: 'FAUX', icon: ThumbsDown, gradient: 'from-red-500 to-rose-600', hoverGradient: 'hover:from-red-400 hover:to-rose-500' }
                ].map(({ key, icon: Icon, gradient, hoverGradient }) => {
                  const isSelected = selectedAnswer === key;
                  const isCorrectOption = normalizeTrueFalseAnswer(key) === normalizeTrueFalseAnswer(exercise.correct_answer);
                  
                  return (
                    <motion.button
                      key={key}
                      onClick={() => handleAnswer(key)}
                      disabled={showFeedback}
                      whileHover={!showFeedback ? { scale: 1.05 } : {}}
                      whileTap={!showFeedback ? { scale: 0.95 } : {}}
                      className={cn(
                        'p-6 rounded-2xl border-2 text-xl font-bold transition-all shadow-lg relative overflow-hidden',
                        !showFeedback && `bg-gradient-to-br ${gradient} border-transparent text-white ${hoverGradient}`,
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
            )}

            {/* Listen & Write Exercise */}
            {(exercise.type === 'listen_write' || exercise.type === 'Écouter & Écrire') && (
              <div className="space-y-6">
                {/* Prominent Audio Player */}
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-gradient-to-br from-primary to-accent p-6 rounded-2xl shadow-lg"
                >
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-20 h-20 bg-background/20 rounded-full flex items-center justify-center">
                      <Volume2 className="w-10 h-10 text-primary-foreground" />
                    </div>
                    <p className="text-primary-foreground/90 text-sm font-medium text-center">
                      Écoutez et écrivez ce que vous entendez
                    </p>
                    
                    {exercise.audio_url ? (
                      <div className="w-full space-y-3">
                        <audio 
                          ref={audioRef}
                          src={exercise.audio_url} 
                          className="hidden"
                        />
                        <div className="flex gap-3 justify-center">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              if (audioRef.current) {
                                audioRef.current.currentTime = 0;
                                audioRef.current.play();
                              }
                            }}
                            className="flex items-center gap-2 bg-background text-primary px-6 py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all"
                          >
                            <Volume2 className="w-5 h-5" />
                            Écouter
                          </motion.button>
                        </div>
                        {/* Fallback audio controls */}
                        <audio 
                          src={exercise.audio_url} 
                          controls 
                          className="w-full h-10 opacity-80"
                        />
                      </div>
                    ) : (
                      <div className="bg-background/20 px-4 py-2 rounded-lg">
                        <p className="text-primary-foreground text-sm">Aucun audio disponible</p>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Text Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Écrivez ce que vous avez entendu :
                  </label>
                  <input
                    type="text"
                    value={listenWriteInput}
                    onChange={(e) => setListenWriteInput(e.target.value)}
                    disabled={showFeedback}
                    placeholder="Tapez votre réponse ici..."
                    className="w-full p-4 text-lg border-2 border-border rounded-xl bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && listenWriteInput.trim()) {
                        handleAnswer(listenWriteInput.trim());
                      }
                    }}
                  />
                </div>

                {/* Submit Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    if (listenWriteInput.trim()) {
                      handleAnswer(listenWriteInput.trim());
                    }
                  }}
                  disabled={showFeedback || !listenWriteInput.trim()}
                  className={cn(
                    'w-full py-4 rounded-xl font-bold text-lg transition-all',
                    listenWriteInput.trim() 
                      ? 'bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-lg hover:shadow-xl' 
                      : 'bg-muted text-muted-foreground cursor-not-allowed'
                  )}
                >
                  Valider ma réponse
                </motion.button>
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
                <span className="text-3xl">{isCorrect ? '🎉' : '💪'}</span>
                <div>
                  <h3 className={cn(
                    'text-xl font-bold',
                    isCorrect ? 'text-primary' : 'text-destructive'
                  )}>
                    {isCorrect ? 'Excellent !' : 'Continue !'}
                  </h3>
                  {!isCorrect && (
                    <p className="text-muted-foreground">
                      La bonne réponse était : <strong>
                        {isTrueFalseExercise(exercise.type) 
                          ? formatTrueFalseAnswer(exercise.correct_answer)
                          : exercise.correct_answer}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Review mode indicator */}
              {isReviewMode && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2 mb-4 p-2 bg-orange-100 rounded-lg"
                >
                  <RefreshCw className="w-4 h-4 text-orange-600" />
                  <span className="text-sm text-orange-700 font-medium">
                    Mode révision - Tu dois trouver la bonne réponse !
                  </span>
                </motion.div>
              )}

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