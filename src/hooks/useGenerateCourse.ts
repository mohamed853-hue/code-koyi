import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface GenerateCourseParams {
  courseTitle: string;
  sourceLanguage: string;
  targetLanguage: string;
  level: string;
  contentText: string;
}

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

interface PreviewResult {
  content: GeneratedContent;
  lessonsCount: number;
  exercisesCount: number;
  exerciseTypes: Record<string, number>;
}

export function useGenerateCourse() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const previewCourse = async (params: GenerateCourseParams): Promise<PreviewResult | null> => {
    setIsGenerating(true);

    try {
      const { data, error } = await supabase.functions.invoke('generate-course', {
        body: {
          ...params,
          previewOnly: true,
        },
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'Aperçu généré',
        description: `${data.lessonsCount} leçons et ${data.exercisesCount} exercices créés par l'IA.`,
      });

      return {
        content: data.content,
        lessonsCount: data.lessonsCount,
        exercisesCount: data.exercisesCount,
        exerciseTypes: data.exerciseTypes,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur de génération';
      
      toast({
        title: 'Erreur de génération',
        description: message,
        variant: 'destructive',
      });
      
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const saveCourse = async (params: GenerateCourseParams): Promise<boolean> => {
    setIsSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Vous devez être connecté');
      }

      const { data, error } = await supabase.functions.invoke('generate-course', {
        body: {
          ...params,
          userId: user.id,
          previewOnly: false,
        },
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'Cours créé avec succès !',
        description: `${data.lessonsCount} leçons et ${data.exercisesCount} exercices ont été sauvegardés.`,
      });

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['user-courses'] });
      queryClient.invalidateQueries({ queryKey: ['user-lessons'] });

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur de sauvegarde';
      
      toast({
        title: 'Erreur de sauvegarde',
        description: message,
        variant: 'destructive',
      });
      
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Legacy function for backward compatibility
  const generateCourse = async (params: GenerateCourseParams): Promise<boolean> => {
    return saveCourse(params);
  };

  return {
    previewCourse,
    saveCourse,
    generateCourse,
    isGenerating,
    isSaving,
  };
}
