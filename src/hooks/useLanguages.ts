import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Language {
  id: string;
  code: string;
  name: string;
  flag_emoji: string | null;
  flag_url: string | null;
  learner_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LanguageStats {
  languageId: string;
  coursesCount: number;
  lessonsCount: number;
  totalXp: number;
  learnersCount: number;
}

export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('languages')
        .select('*')
        .order('learner_count', { ascending: false });
      
      if (error) throw error;
      return data as Language[];
    },
    refetchInterval: 2000,
    refetchOnWindowFocus: true,
  });
}

export function useLanguageStats() {
  return useQuery({
    queryKey: ['language-stats'],
    queryFn: async () => {
      // Fetch all languages
      const { data: languages, error: langError } = await supabase
        .from('languages')
        .select('id, code');
      
      if (langError) throw langError;

      // Fetch all courses grouped by language
      const { data: courses, error: coursesError } = await supabase
        .from('courses')
        .select('id, language_code');
      
      if (coursesError) throw coursesError;

      // Fetch user-created courses too
      const { data: userCourses, error: userCoursesError } = await supabase
        .from('user_created_courses')
        .select('id, target_language');
      
      if (userCoursesError) throw userCoursesError;

      // Fetch user language preferences for learner count
      const { data: preferences, error: prefError } = await supabase
        .from('user_language_preferences')
        .select('target_language');
      
      if (prefError) throw prefError;

      // Fetch lessons count (from courses)
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('id, course_id');
      
      if (lessonsError) throw lessonsError;

      // Fetch user-created lessons
      const { data: userLessons, error: userLessonsError } = await supabase
        .from('user_created_lessons')
        .select('id, course_id');
      
      if (userLessonsError) throw userLessonsError;

      // Fetch XP from user profiles by language preference
      const { data: profiles, error: profilesError } = await supabase
        .from('user_profiles')
        .select('xp_total, user_id');
      
      if (profilesError) throw profilesError;

      // Calculate stats per language
      const stats: Record<string, LanguageStats> = {};
      
      languages?.forEach(lang => {
        const langCourses = courses?.filter(c => c.language_code === lang.code) || [];
        const langUserCourses = userCourses?.filter(c => c.target_language === lang.code) || [];
        const allCourseIds = [...langCourses.map(c => c.id), ...langUserCourses.map(c => c.id)];
        
        const langLessons = lessons?.filter(l => langCourses.some(c => c.id === l.course_id)) || [];
        const langUserLessons = userLessons?.filter(l => langUserCourses.some(c => c.id === l.course_id)) || [];
        
        const learners = preferences?.filter(p => p.target_language === lang.code) || [];
        const learnerUserIds = learners.map(p => p.target_language);
        
        // Get XP for users learning this language
        const learnersProfiles = profiles?.filter(p => 
          preferences?.some(pref => pref.target_language === lang.code)
        ) || [];
        const totalXp = learnersProfiles.reduce((sum, p) => sum + (p.xp_total || 0), 0);

        stats[lang.id] = {
          languageId: lang.id,
          coursesCount: langCourses.length + langUserCourses.length,
          lessonsCount: langLessons.length + langUserLessons.length,
          totalXp,
          learnersCount: learners.length,
        };
      });

      return stats;
    },
  });
}

export function useCreateLanguage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (language: { name: string; code: string; flag_emoji?: string; flag_url?: string }) => {
      const { data, error } = await supabase
        .from('languages')
        .insert([{
          name: language.name,
          code: language.code,
          flag_emoji: language.flag_emoji || '🏳️',
          flag_url: language.flag_url || null,
          is_active: true,
          learner_count: 0,
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Langue ajoutée avec succès');
    },
    onError: (error: any) => {
      console.error('Create language error:', error);
      toast.error(`Erreur: ${error.message || 'Impossible d\'ajouter la langue'}`);
    },
  });
}

export function useUpdateLanguage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Language> & { id: string }) => {
      const { error } = await supabase
        .from('languages')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Langue mise à jour');
    },
    onError: (error: any) => {
      toast.error(`Erreur: ${error.message || 'Impossible de mettre à jour'}`);
    },
  });
}

export function useToggleLanguageActive() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('languages')
        .update({ is_active })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success(variables.is_active ? 'Langue activée' : 'Langue désactivée');
    },
    onError: (error: any) => {
      toast.error(`Erreur: ${error.message}`);
    },
  });
}

export function useDeleteLanguage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('languages')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Langue supprimée');
    },
    onError: (error: any) => {
      toast.error(`Erreur: ${error.message || 'Impossible de supprimer'}`);
    },
  });
}

export function useUploadLanguageFlag() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ languageId, file }: { languageId: string; file: File }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${languageId}-${Date.now()}.${fileExt}`;
      const filePath = `flags/${fileName}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('language-flags')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('language-flags')
        .getPublicUrl(filePath);

      // Update language with new flag_url
      const { error: updateError } = await supabase
        .from('languages')
        .update({ flag_url: publicUrl })
        .eq('id', languageId);

      if (updateError) throw updateError;

      return publicUrl;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Drapeau mis à jour');
    },
    onError: (error: any) => {
      toast.error(`Erreur: ${error.message || 'Impossible d\'uploader le drapeau'}`);
    },
  });
}
