import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CourseTag {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string | null;
  created_at: string;
}

export function useTags() {
  return useQuery({
    queryKey: ['course-tags'],
    queryFn: async (): Promise<CourseTag[]> => {
      const { data, error } = await supabase
        .from('course_tags')
        .select('*')
        .order('name');

      if (error) throw error;
      return data as CourseTag[];
    },
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (tag: Omit<CourseTag, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('course_tags')
        .insert(tag)
        .select()
        .single();

      if (error) throw error;
      return data as CourseTag;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-tags'] });
      toast({
        title: 'Tag créé',
        description: 'Le tag a été créé avec succès.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Erreur',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteTag() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('course_tags')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-tags'] });
      toast({
        title: 'Tag supprimé',
        description: 'Le tag a été supprimé.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Erreur',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}
