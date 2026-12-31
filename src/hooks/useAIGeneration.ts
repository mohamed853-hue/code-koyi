import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface GeneratedContent {
  prompt: string;
  correct_answer: string;
  distractors: string[];
  explanation?: string;
}

export function useAIGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const generateContent = async (
    topic: string,
    language: string,
    exerciseType: string
  ): Promise<GeneratedContent | null> => {
    setIsGenerating(true);

    try {
      const { data, error } = await supabase.functions.invoke('generate-content', {
        body: { topic, language, exerciseType },
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'Contenu généré',
        description: 'L\'IA a créé du nouveau contenu.',
      });

      return data as GeneratedContent;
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

  return {
    generateContent,
    isGenerating,
  };
}
