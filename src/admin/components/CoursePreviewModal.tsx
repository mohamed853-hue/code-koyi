import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  Layers,
  FlipHorizontal,
  ListChecks,
  ToggleLeft,
  Shuffle,
  Headphones,
  Link2,
  PenLine
} from 'lucide-react';

interface Exercise {
  type: string;
  prompt: string;
  correct_answer: string;
  distractors: string[];
}

interface Lesson {
  title: string;
  exercises: Exercise[];
}

interface GeneratedContent {
  description: string;
  lessons: Lesson[];
}

interface CoursePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isConfirming: boolean;
  content: GeneratedContent | null;
  courseTitle: string;
  exerciseTypes: Record<string, number>;
}

const EXERCISE_TYPE_INFO: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  flashcard: { label: 'Flashcard', icon: <FlipHorizontal className="w-4 h-4" />, color: 'bg-blue-500' },
  multiple_choice: { label: 'QCM', icon: <ListChecks className="w-4 h-4" />, color: 'bg-purple-500' },
  true_false: { label: 'Vrai/Faux', icon: <ToggleLeft className="w-4 h-4" />, color: 'bg-green-500' },
  sentence_reconstruction: { label: 'Reconstruction', icon: <Shuffle className="w-4 h-4" />, color: 'bg-orange-500' },
  listen_write: { label: 'Écoute', icon: <Headphones className="w-4 h-4" />, color: 'bg-pink-500' },
  matching_pairs: { label: 'Paires', icon: <Link2 className="w-4 h-4" />, color: 'bg-cyan-500' },
  fill_blank: { label: 'Texte à trous', icon: <PenLine className="w-4 h-4" />, color: 'bg-amber-500' },
};

export default function CoursePreviewModal({
  isOpen,
  onClose,
  onConfirm,
  isConfirming,
  content,
  courseTitle,
  exerciseTypes,
}: CoursePreviewModalProps) {
  if (!content) return null;

  const totalExercises = content.lessons.reduce((sum, l) => sum + l.exercises.length, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Aperçu du cours généré
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Course Info */}
          <div className="bg-muted/50 rounded-xl p-4">
            <h3 className="font-semibold text-lg">{courseTitle}</h3>
            <p className="text-sm text-muted-foreground mt-1">{content.description}</p>
            <div className="flex gap-4 mt-3 text-sm">
              <span className="flex items-center gap-1">
                <Layers className="w-4 h-4 text-primary" />
                {content.lessons.length} leçons
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                {totalExercises} exercices
              </span>
            </div>
          </div>

          {/* Exercise Types Distribution */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(exerciseTypes).map(([type, count]) => {
              const info = EXERCISE_TYPE_INFO[type];
              return (
                <Badge key={type} variant="secondary" className="flex items-center gap-1.5 px-3 py-1">
                  <span className={`w-2 h-2 rounded-full ${info?.color || 'bg-gray-500'}`} />
                  {info?.icon}
                  {info?.label || type}: {count}
                </Badge>
              );
            })}
          </div>

          {/* Lessons Preview */}
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-4">
              <AnimatePresence>
                {content.lessons.map((lesson, lessonIndex) => (
                  <motion.div
                    key={lessonIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: lessonIndex * 0.1 }}
                    className="border rounded-xl p-4 bg-card"
                  >
                    <h4 className="font-medium flex items-center gap-2 mb-3">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">
                        {lessonIndex + 1}
                      </span>
                      {lesson.title}
                    </h4>
                    
                    <div className="space-y-2">
                      {lesson.exercises.map((exercise, exIndex) => {
                        const info = EXERCISE_TYPE_INFO[exercise.type];
                        return (
                          <motion.div
                            key={exIndex}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: lessonIndex * 0.1 + exIndex * 0.05 }}
                            className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg text-sm"
                          >
                            <div className={`p-1.5 rounded-lg ${info?.color || 'bg-gray-500'} text-white shrink-0`}>
                              {info?.icon || <CheckCircle2 className="w-4 h-4" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-xs">
                                  {info?.label || exercise.type}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground truncate">{exercise.prompt}</p>
                              <p className="text-primary font-medium mt-1 truncate">
                                → {exercise.correct_answer}
                              </p>
                              {exercise.distractors?.length > 0 && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Options: {exercise.distractors.join(', ')}
                                </p>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex gap-2 mt-4">
          <Button variant="outline" onClick={onClose} disabled={isConfirming}>
            <XCircle className="w-4 h-4 mr-2" />
            Annuler
          </Button>
          <Button onClick={onConfirm} disabled={isConfirming} variant="gradient">
            {isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Création en cours...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Créer le cours
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
