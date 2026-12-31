import { useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { StairwayStep } from './StairwayStep';
import { useUserLessons, useUserCourses } from '@/hooks/useUserCourses';
import { useCompletedLessons } from '@/hooks/useLessonProgress';
import { Loader2 } from 'lucide-react';

export function Stairway() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const currentStepRef = useRef<HTMLDivElement>(null);

  const { data: lessons, isLoading: lessonsLoading } = useUserLessons();
  const { data: courses, isLoading: coursesLoading } = useUserCourses();
  const completedLessonIds = useCompletedLessons();

  // Calculate current step based on completed lessons
  const currentStep = useMemo(() => {
    if (!lessons || lessons.length === 0) return 0;
    
    // Find the first uncompleted lesson
    const firstUncompletedIndex = lessons.findIndex(
      lesson => !completedLessonIds.includes(lesson.id)
    );
    
    // If all lessons are completed, return the last index
    return firstUncompletedIndex === -1 ? lessons.length : firstUncompletedIndex;
  }, [lessons, completedLessonIds]);

  useEffect(() => {
    // Scroll to current step
    if (currentStepRef.current) {
      currentStepRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [currentStep, lessons]);

  const handleStepClick = (lessonId: string, index: number) => {
    const isLocked = index > currentStep;
    if (!isLocked) {
      navigate(`/app/lesson/${lessonId}`);
    }
  };

  // Determine background based on progress
  const getBackgroundStyle = () => {
    const totalLessons = lessons?.length || 10;
    const progress = currentStep / totalLessons;
    
    if (progress < 0.25) return 'from-emerald-50 to-green-100'; // Village
    if (progress < 0.5) return 'from-amber-50 to-orange-100'; // Savane
    if (progress < 0.75) return 'from-slate-50 to-blue-100'; // Ville
    return 'from-indigo-100 to-purple-200'; // Espace
  };

  const getSceneTitle = () => {
    const totalLessons = lessons?.length || 10;
    const progress = currentStep / totalLessons;
    
    if (progress < 0.25) return '🏘️ Le Village';
    if (progress < 0.5) return '🦁 La Savane';
    if (progress < 0.75) return '🏙️ La Ville';
    return "🚀 L'Espace";
  };

  const isLoading = lessonsLoading || coursesLoading;

  if (isLoading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-gradient-to-b from-emerald-50 to-green-100 py-20">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Chargement des leçons...</p>
        </div>
      </div>
    );
  }

  if (!lessons || lessons.length === 0) {
    return (
      <div className="min-h-full flex items-center justify-center bg-gradient-to-b from-emerald-50 to-green-100 py-20">
        <div className="text-center px-6">
          <span className="text-6xl mb-4 block">📚</span>
          <h2 className="text-xl font-bold mb-2">Aucune leçon disponible</h2>
          <p className="text-muted-foreground">
            Les administrateurs n'ont pas encore créé de cours. Revenez bientôt !
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`min-h-full pt-6 pb-12 px-6 bg-gradient-to-b ${getBackgroundStyle()}`}
    >
      {/* Scene Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-2xl font-bold text-foreground">
          {getSceneTitle()}
        </h1>
        <p className="text-muted-foreground mt-1">
          Leçon {Math.min(currentStep + 1, lessons.length)} sur {lessons.length}
        </p>
        <p className="text-sm text-primary font-medium mt-1">
          {completedLessonIds.length} leçon{completedLessonIds.length > 1 ? 's' : ''} terminée{completedLessonIds.length > 1 ? 's' : ''}
        </p>
      </motion.div>

      {/* Stairway */}
      <div className="max-w-md mx-auto space-y-6 pb-8">
        {lessons.map((lesson, index) => {
          const isCompleted = completedLessonIds.includes(lesson.id);
          const isCurrent = index === currentStep;
          const isLocked = index > currentStep;

          return (
            <div
              key={lesson.id}
              ref={isCurrent ? currentStepRef : undefined}
            >
              <StairwayStep
                index={index}
                title={lesson.title}
                isCompleted={isCompleted}
                isCurrent={isCurrent}
                isLocked={isLocked}
                onClick={() => handleStepClick(lesson.id, index)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
