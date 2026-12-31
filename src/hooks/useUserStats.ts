import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface UsersByLanguage {
  language_code: string;
  language_name: string;
  flag_emoji: string;
  count: number;
}

export interface UsersByLevel {
  level: string;
  count: number;
}

// Fetch user registrations grouped by target language
export function useUsersByLanguage() {
  return useQuery({
    queryKey: ['users-by-language'],
    queryFn: async (): Promise<UsersByLanguage[]> => {
      // Get user language preferences
      const { data: preferences, error } = await supabase
        .from('user_language_preferences')
        .select('target_language');

      if (error) throw error;

      // Get languages for names and emojis
      const { data: languages } = await supabase
        .from('languages')
        .select('code, name, flag_emoji');

      // Count users per language
      const languageCounts: Record<string, number> = {};
      (preferences || []).forEach((pref) => {
        const lang = pref.target_language;
        languageCounts[lang] = (languageCounts[lang] || 0) + 1;
      });

      // Map to result format
      const result: UsersByLanguage[] = Object.entries(languageCounts).map(([code, count]) => {
        const lang = languages?.find(l => l.code === code);
        return {
          language_code: code,
          language_name: lang?.name || code,
          flag_emoji: lang?.flag_emoji || '🏳️',
          count,
        };
      }).sort((a, b) => b.count - a.count);

      return result;
    },
  });
}

// Fetch user registrations grouped by level
export function useUsersByLevel() {
  return useQuery({
    queryKey: ['users-by-level'],
    queryFn: async (): Promise<UsersByLevel[]> => {
      const { data, error } = await supabase
        .from('user_language_preferences')
        .select('level');

      if (error) throw error;

      // Count users per level
      const levelCounts: Record<string, number> = {};
      (data || []).forEach((pref) => {
        const level = pref.level || 'débutant';
        levelCounts[level] = (levelCounts[level] || 0) + 1;
      });

      // Define level order
      const levelOrder = ['débutant', 'intermédiaire', 'avancé', 'expert'];
      
      // Map to result format with proper ordering
      const result: UsersByLevel[] = levelOrder
        .filter(level => levelCounts[level])
        .map(level => ({
          level,
          count: levelCounts[level],
        }));

      return result;
    },
  });
}
