import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface CoursesByLanguage {
  language: string;
  languageCode: string;
  flagEmoji: string;
  count: number;
}

interface CoursesByLevel {
  level: string;
  count: number;
  color: string;
}

export function useCoursesByLanguage() {
  return useQuery({
    queryKey: ['courses-by-language'],
    queryFn: async (): Promise<CoursesByLanguage[]> => {
      // Get all courses
      const { data: courses, error: coursesError } = await supabase
        .from('courses')
        .select('language_code');

      if (coursesError) throw coursesError;

      // Get all languages for names
      const { data: languages, error: langError } = await supabase
        .from('languages')
        .select('code, name, flag_emoji');

      if (langError) throw langError;

      // Count courses per language
      const countMap: Record<string, number> = {};
      courses?.forEach(course => {
        const code = course.language_code;
        countMap[code] = (countMap[code] || 0) + 1;
      });

      // Map to result with language names
      const result: CoursesByLanguage[] = Object.entries(countMap).map(([code, count]) => {
        const lang = languages?.find(l => l.code === code);
        return {
          language: lang?.name || code,
          languageCode: code,
          flagEmoji: lang?.flag_emoji || '🌍',
          count,
        };
      });

      return result.sort((a, b) => b.count - a.count);
    },
  });
}

export function useCoursesByLevel() {
  return useQuery({
    queryKey: ['courses-by-level'],
    queryFn: async (): Promise<CoursesByLevel[]> => {
      const { data: courses, error } = await supabase
        .from('courses')
        .select('level');

      if (error) throw error;

      // Count courses per level
      const countMap: Record<string, number> = {};
      courses?.forEach(course => {
        const level = course.level || 'débutant';
        countMap[level] = (countMap[level] || 0) + 1;
      });

      const levelColors: Record<string, string> = {
        'débutant': 'hsl(142, 76%, 36%)',
        'intermédiaire': 'hsl(45, 93%, 47%)',
        'avancé': 'hsl(0, 84%, 60%)',
      };

      const levelOrder = ['débutant', 'intermédiaire', 'avancé'];

      return levelOrder.map(level => ({
        level,
        count: countMap[level] || 0,
        color: levelColors[level] || 'hsl(215, 20%, 65%)',
      }));
    },
  });
}
