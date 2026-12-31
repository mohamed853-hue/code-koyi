import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const DB_NAME = 'koyi_offline';
const DB_VERSION = 1;

interface OfflineCourse {
  id: string;
  title: string;
  language_code: string;
  level: string;
  downloadedAt: string;
  lessons: OfflineLesson[];
}

interface OfflineLesson {
  id: string;
  title: string;
  order_index: number;
  exercises: OfflineExercise[];
}

interface OfflineExercise {
  id: string;
  prompt: string;
  correct_answer: string;
  type: string;
  distractors: string[];
}

// Initialize IndexedDB
const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains('courses')) {
        db.createObjectStore('courses', { keyPath: 'id' });
      }
    };
  });
};

export function useOfflineMode() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [downloadedCourses, setDownloadedCourses] = useState<OfflineCourse[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load downloaded courses from IndexedDB
  const loadDownloadedCourses = useCallback(async () => {
    try {
      const db = await initDB();
      const transaction = db.transaction(['courses'], 'readonly');
      const store = transaction.objectStore('courses');
      const request = store.getAll();

      request.onsuccess = () => {
        setDownloadedCourses(request.result || []);
      };
    } catch (error) {
      console.error('Error loading offline courses:', error);
    }
  }, []);

  useEffect(() => {
    loadDownloadedCourses();
  }, [loadDownloadedCourses]);

  // Download a course for offline use
  const downloadCourse = useCallback(async (courseId: string) => {
    setIsDownloading(true);
    try {
      // Fetch course
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;

      // Fetch lessons
      const { data: lessons, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (lessonsError) throw lessonsError;

      // Fetch exercises for each lesson
      const lessonsWithExercises: OfflineLesson[] = [];
      for (const lesson of lessons || []) {
        const { data: exercises } = await supabase
          .from('exercises')
          .select('*')
          .eq('lesson_id', lesson.id);

        lessonsWithExercises.push({
          id: lesson.id,
          title: lesson.title,
          order_index: lesson.order_index,
          exercises: (exercises || []).map(ex => ({
            id: ex.id,
            prompt: ex.prompt,
            correct_answer: ex.correct_answer,
            type: ex.type,
            distractors: ex.distractors || []
          }))
        });
      }

      const offlineCourse: OfflineCourse = {
        id: course.id,
        title: course.title,
        language_code: course.language_code,
        level: course.level,
        downloadedAt: new Date().toISOString(),
        lessons: lessonsWithExercises
      };

      // Save to IndexedDB
      const db = await initDB();
      const transaction = db.transaction(['courses'], 'readwrite');
      const store = transaction.objectStore('courses');
      store.put(offlineCourse);

      await loadDownloadedCourses();

      toast({
        title: 'Cours téléchargé',
        description: `"${course.title}" est maintenant disponible hors-ligne`,
      });
    } catch (error: any) {
      toast({
        title: 'Erreur de téléchargement',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsDownloading(false);
    }
  }, [loadDownloadedCourses, toast]);

  // Delete a downloaded course
  const deleteCourse = useCallback(async (courseId: string) => {
    try {
      const db = await initDB();
      const transaction = db.transaction(['courses'], 'readwrite');
      const store = transaction.objectStore('courses');
      store.delete(courseId);

      await loadDownloadedCourses();

      toast({
        title: 'Cours supprimé',
        description: 'Le cours a été supprimé du stockage hors-ligne',
      });
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message,
        variant: 'destructive',
      });
    }
  }, [loadDownloadedCourses, toast]);

  // Get a course from offline storage
  const getOfflineCourse = useCallback(async (courseId: string): Promise<OfflineCourse | null> => {
    try {
      const db = await initDB();
      const transaction = db.transaction(['courses'], 'readonly');
      const store = transaction.objectStore('courses');
      
      return new Promise((resolve) => {
        const request = store.get(courseId);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }, []);

  // Check if a course is downloaded
  const isCourseDownloaded = useCallback((courseId: string): boolean => {
    return downloadedCourses.some(c => c.id === courseId);
  }, [downloadedCourses]);

  return {
    isOnline,
    isDownloading,
    downloadedCourses,
    downloadCourse,
    deleteCourse,
    getOfflineCourse,
    isCourseDownloaded
  };
}
