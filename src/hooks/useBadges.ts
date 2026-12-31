import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  emoji: string;
  color: string;
  condition_type: string;
  condition_value: number;
  is_active: boolean;
  created_at: string;
}

export function useBadges() {
  return useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as Badge[];
    },
  });
}

export function useCreateBadge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (badge: Omit<Badge, 'id' | 'created_at'>) => {
      const { error } = await supabase
        .from('badges')
        .insert([badge]);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badges'] });
      toast.success('Badge créé avec succès');
    },
    onError: () => {
      toast.error('Erreur lors de la création');
    },
  });
}

export function useUpdateBadge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...badge }: Partial<Badge> & { id: string }) => {
      const { error } = await supabase
        .from('badges')
        .update(badge)
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badges'] });
      toast.success('Badge mis à jour');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour');
    },
  });
}

export function useDeleteBadge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('badges')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badges'] });
      toast.success('Badge supprimé');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression');
    },
  });
}
