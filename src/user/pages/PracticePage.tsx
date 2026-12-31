import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Volume2, Check, X, Loader2, Trophy, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface Lesson {
  id: string;
  source_text: string;
  target_text: string;
  audio_url?: string;
  order_index: number;
}

interface Course {
  id: string;
  title: string;
  color: string;
  source_language: string;
  target_language: string;
}

export default function PracticePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      const { data: courseData, error: courseError } = await supabase
        .from('user_created_courses')
        .select('*')
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;
      setCourse(courseData);

      const { data: lessonsData, error: lessonsError } = await supabase
        .from('user_created_lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (lessonsError) throw lessonsError;
      setLessons(lessonsData || []);
    } catch (error) {
      console.error('Error fetching course:', error);
      toast.error('Erreur lors du chargement');
      navigate('/app/creation');
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play();
  };

  const handleAnswer = (correct: boolean) => {
    setIsCorrect(correct);
    if (correct) {
      setScore(score + 1);
    }

    setTimeout(() => {
      if (currentIndex < lessons.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setShowAnswer(false);
        setIsCorrect(null);
      } else {
        finishPractice();
      }
    }, 1500);
  };

  const finishPractice = async () => {
    setCompleted(true);
    
    // Update progress
    if (user && courseId) {
      try {
        const { data: existing } = await supabase
          .from('user_course_progress')
          .select('*')
          .eq('user_id', user.id)
          .eq('course_id', courseId)
          .single();

        if (existing) {
          await supabase
            .from('user_course_progress')
            .update({
              lessons_completed: Math.max(existing.lessons_completed, score),
              total_lessons: lessons.length,
              last_practiced_at: new Date().toISOString()
            })
            .eq('id', existing.id);
        } else {
          await supabase
            .from('user_course_progress')
            .insert({
              user_id: user.id,
              course_id: courseId,
              lessons_completed: score,
              total_lessons: lessons.length,
              last_practiced_at: new Date().toISOString()
            });
        }
      } catch (error) {
        console.error('Error saving progress:', error);
      }
    }
  };

  const progress = lessons.length > 0 ? ((currentIndex + 1) / lessons.length) * 100 : 0;
  const currentLesson = lessons[currentIndex];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/20 to-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card rounded-3xl p-8 text-center max-w-sm w-full shadow-xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full mx-auto mb-6 flex items-center justify-center"
          >
            <Trophy className="w-12 h-12 text-white" />
          </motion.div>
          
          <h1 className="text-2xl font-bold text-foreground mb-2">Bravo!</h1>
          <p className="text-muted-foreground mb-6">Vous avez terminé ce cours</p>
          
          <div className="flex items-center justify-center gap-1 mb-6">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
              >
                <Star 
                  className={`w-8 h-8 ${i < Math.ceil((score / lessons.length) * 5) ? 'text-yellow-500 fill-yellow-500' : 'text-muted'}`}
                />
              </motion.div>
            ))}
          </div>
          
          <p className="text-lg font-semibold text-foreground mb-6">
            {score}/{lessons.length} correct
          </p>
          
          <div className="space-y-3">
            <Button onClick={() => { setCurrentIndex(0); setScore(0); setCompleted(false); setIsCorrect(null); }} className="w-full">
              Recommencer
            </Button>
            <Button variant="outline" onClick={() => navigate('/app/creation')} className="w-full">
              Retour aux cours
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border p-4">
        <div className="flex items-center gap-4 mb-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/app/creation')}
            className="p-2 hover:bg-muted rounded-xl"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <h1 className="font-bold text-foreground flex-1 truncate">{course?.title}</h1>
          <span className="text-sm text-muted-foreground">{currentIndex + 1}/{lessons.length}</span>
        </div>
        <Progress value={progress} className="h-2" style={{ '--progress-color': course?.color } as any} />
      </div>

      {/* Content */}
      <div className="p-4 pt-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="space-y-6"
          >
            {/* Question Card */}
            <motion.div
              className="bg-card border border-border rounded-3xl p-6 text-center shadow-soft"
              style={{ borderTopColor: course?.color, borderTopWidth: 4 }}
            >
              <p className="text-sm text-muted-foreground mb-2">Traduisez en {course?.target_language}</p>
              <h2 className="text-2xl font-bold text-foreground mb-4">{currentLesson?.source_text}</h2>
              
              {currentLesson?.audio_url && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => playAudio(currentLesson.audio_url!)}
                  className="p-3 bg-primary/10 rounded-full mx-auto"
                >
                  <Volume2 className="w-6 h-6 text-primary" />
                </motion.button>
              )}
            </motion.div>

            {/* Answer Section */}
            <AnimatePresence mode="wait">
              {!showAnswer ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Button 
                    onClick={() => setShowAnswer(true)}
                    className="w-full h-14 rounded-2xl text-lg"
                    style={{ backgroundColor: course?.color }}
                  >
                    Voir la réponse
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-muted rounded-2xl p-6 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Réponse</p>
                    <p className="text-xl font-bold text-foreground">{currentLesson?.target_text}</p>
                  </div>

                  <p className="text-center text-muted-foreground">Aviez-vous la bonne réponse?</p>

                  <div className="grid grid-cols-2 gap-4">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleAnswer(false)}
                      disabled={isCorrect !== null}
                      className={`h-14 rounded-2xl font-semibold flex items-center justify-center gap-2 transition-all ${
                        isCorrect === false 
                          ? 'bg-destructive text-white' 
                          : 'bg-destructive/10 text-destructive hover:bg-destructive/20'
                      }`}
                    >
                      <X className="w-5 h-5" />
                      Non
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleAnswer(true)}
                      disabled={isCorrect !== null}
                      className={`h-14 rounded-2xl font-semibold flex items-center justify-center gap-2 transition-all ${
                        isCorrect === true 
                          ? 'bg-primary text-white' 
                          : 'bg-primary/10 text-primary hover:bg-primary/20'
                      }`}
                    >
                      <Check className="w-5 h-5" />
                      Oui
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
