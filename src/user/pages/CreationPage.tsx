import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { 
  Plus, Trash2, Mic, MicOff, Globe, Lock, Users, Share2, Star, Heart, 
  Bookmark, ChevronRight, X, Search, Send, BookOpen, Sparkles, 
  Play, Filter, RefreshCw, MoreVertical, Edit, Eye, GlobeLock, Inbox, Check, User,
  Layers, HelpCircle, ArrowLeftRight, Headphones, Type, CheckCircle2, ToggleLeft
} from 'lucide-react';
import ExerciseTypeInput from '@/user/components/ExerciseTypeInput';
import { useFriends, useReceivedCourses, useAcceptShare, useDeclineShare } from '@/hooks/useFriends';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CourseDetailModal } from '@/user/components/CourseDetailModal';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';

// Exercise types available for lessons
const EXERCISE_TYPES = [
  { code: 'flashcard', name: 'Flashcard', icon: Layers, description: 'Voir un mot et sa traduction' },
  { code: 'multiple_choice', name: 'QCM', icon: CheckCircle2, description: 'Choisir la bonne réponse' },
  { code: 'sentence_reconstruction', name: 'Reconstruction', icon: Layers, description: 'Réorganiser les mots' },
  { code: 'listen_write', name: 'Écoute & Écris', icon: Headphones, description: 'Écouter et écrire' },
  { code: 'matching_pairs', name: 'Paires', icon: ArrowLeftRight, description: 'Associer les mots' },
  { code: 'fill_blank', name: 'Texte à trous', icon: Type, description: 'Compléter la phrase' },
  { code: 'true_false', name: 'Vrai/Faux', icon: HelpCircle, description: 'Déterminer si vrai ou faux' },
];

interface Lesson {
  id: string;
  source_text: string;
  target_text: string;
  audio_url?: string;
  exercise_type: string;
  options?: string[];
  correct_answer?: boolean;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  source_language: string;
  target_language: string;
  color: string;
  is_public: boolean;
  likes_count: number;
  favorites_count: number;
  average_rating: number;
  user_id: string;
  created_at: string;
  plays_count?: number;
}

const LANGUAGES = [
  { code: 'fr', name: 'Français', icon: 'FR' },
  { code: 'en', name: 'English', icon: 'EN' },
  { code: 'ar', name: 'العربية', icon: 'AR' },
  { code: 'ha', name: 'Haoussa', icon: 'HA' },
  { code: 'za', name: 'Zarma', icon: 'ZA' },
  { code: 'ta', name: 'Tamashek', icon: 'TA' },
];

const COLORS = [
  '#10b981', '#f97316', '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#14b8a6', '#f59e0b'
];

export default function CreationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showMyCourses, setShowMyCourses] = useState(false);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [publicCourses, setPublicCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);

  // Course detail modal
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCourseDetail, setShowCourseDetail] = useState(false);

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('fr');
  const [targetLanguage, setTargetLanguage] = useState('ta');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [isPublic, setIsPublic] = useState(false);
const [lessons, setLessons] = useState<Lesson[]>([
    { id: '1', source_text: '', target_text: '', exercise_type: 'flashcard', options: ['', '', ''], correct_answer: true }
  ]);
  const [isRecording, setIsRecording] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Share dialog
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [selectedCourseToShare, setSelectedCourseToShare] = useState<Course | null>(null);
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  
  // Received courses modal
  const [showReceivedCourses, setShowReceivedCourses] = useState(false);
  
  // Use the friends hook for sharing
  const { data: friends = [] } = useFriends();
  const { data: receivedCourses = [] } = useReceivedCourses();
  const acceptShare = useAcceptShare();
  const declineShare = useDeclineShare();
  const queryClient = useQueryClient();

  // User stats
  const [userStats, setUserStats] = useState({ likes: 0, courses: 0, stars: 0 });
  
  // Course exercise types cache
  const [courseExerciseTypes, setCourseExerciseTypes] = useState<Record<string, string[]>>({});

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    fetchCourses();
    fetchUserStats();
    fetchCourseExerciseTypes();

    const channel = supabase
      .channel('user_courses_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_created_courses' }, () => {
        fetchCourses();
        fetchUserStats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'course_likes' }, () => {
        fetchCourses();
        fetchUserStats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'course_favorites' }, () => {
        fetchCourses();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchUserStats = async () => {
    if (!user) return;
    try {
      // Get total likes on user's courses
      const { data: likesData } = await supabase
        .from('user_created_courses')
        .select('likes_count')
        .eq('user_id', user.id);
      
      const totalLikes = likesData?.reduce((sum, c) => sum + (c.likes_count || 0), 0) || 0;

      // Get total courses
      const { count: coursesCount } = await supabase
        .from('user_created_courses')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Get average stars
      const { data: starsData } = await supabase
        .from('user_created_courses')
        .select('average_rating')
        .eq('user_id', user.id);
      
      const avgStars = starsData && starsData.length > 0 
        ? starsData.reduce((sum, c) => sum + (c.average_rating || 0), 0) / starsData.length 
        : 0;

      setUserStats({ 
        likes: totalLikes, 
        courses: coursesCount || 0, 
        stars: Math.round(avgStars * 10) / 10 
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchCourses = async () => {
    if (!user) return;
    try {
      const { data: myData } = await supabase
        .from('user_created_courses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      setMyCourses(myData || []);

      const { data: publicData } = await supabase
        .from('user_created_courses')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });

      // Shuffle for random order
      const shuffled = (publicData || []).sort(() => Math.random() - 0.5);
      setPublicCourses(shuffled);
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCourseExerciseTypes = async () => {
    try {
      const { data: lessons } = await supabase
        .from('user_created_lessons')
        .select('course_id, exercise_type');
      
      if (lessons) {
        const typesByCourse: Record<string, string[]> = {};
        lessons.forEach(lesson => {
          if (!typesByCourse[lesson.course_id]) {
            typesByCourse[lesson.course_id] = [];
          }
          if (lesson.exercise_type && !typesByCourse[lesson.course_id].includes(lesson.exercise_type)) {
            typesByCourse[lesson.course_id].push(lesson.exercise_type);
          }
        });
        setCourseExerciseTypes(typesByCourse);
      }
    } catch (error) {
      console.error('Error fetching exercise types:', error);
    }
  };

  // No longer needed - using useFriends hook instead

const addLesson = () => {
    if (lessons.length >= 12) {
      toast.error('Maximum 12 exercices par cours');
      return;
    }
    setLessons([...lessons, { 
      id: Date.now().toString(), 
      source_text: '', 
      target_text: '', 
      exercise_type: 'flashcard',
      options: ['', '', ''],
      correct_answer: true
    }]);
  };

  const removeLesson = (id: string) => {
    if (lessons.length === 1) {
      toast.error('Un cours doit avoir au moins un exercice');
      return;
    }
    setLessons(lessons.filter(l => l.id !== id));
  };

  const updateLesson = (id: string, field: keyof Lesson, value: any) => {
    setLessons(lessons.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const removeAudio = (lessonId: string) => {
    setLessons(lessons.map(l => l.id === lessonId ? { ...l, audio_url: undefined } : l));
    toast.success('Audio supprimé');
  };

  const startRecording = async (lessonId: string) => {
    try {
      // Check browser support first
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error('Votre navigateur ne supporte pas l\'enregistrement audio');
        return;
      }

      // Check MediaRecorder support
      if (!window.MediaRecorder) {
        toast.error('MediaRecorder non supporté par ce navigateur');
        return;
      }

      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });

      // Determine best supported mimeType
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/mp4';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = ''; // Let browser choose
          }
        }
      }

      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await uploadAudio(lessonId, audioBlob);
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        toast.error('Erreur pendant l\'enregistrement');
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(null);
      };

      // Start recording with timeslice for continuous data
      mediaRecorder.start(1000);
      setIsRecording(lessonId);
      toast.success('🎤 Enregistrement en cours...');
    } catch (error: any) {
      console.error('Error starting recording:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error('Permission microphone refusée. Veuillez autoriser l\'accès au microphone.');
      } else if (error.name === 'NotFoundError') {
        toast.error('Aucun microphone détecté.');
      } else if (error.name === 'NotReadableError') {
        toast.error('Microphone déjà utilisé par une autre application.');
      } else {
        toast.error('Erreur lors de l\'accès au microphone: ' + error.message);
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(null);
      toast.info('⏹️ Traitement de l\'audio...');
    }
  };

  const uploadAudio = async (lessonId: string, audioBlob: Blob) => {
    try {
      // Check if blob has data
      if (audioBlob.size === 0) {
        toast.error('Aucun audio enregistré');
        return;
      }
      if (!user) throw new Error('Vous devez être connecté pour envoyer un audio.');
      
      console.log('Uploading audio blob:', audioBlob.size, 'bytes, type:', audioBlob.type);
      
      const fileName = `${user.id}/user-audio/${Date.now()}.webm`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('audio-files')
        .upload(fileName, audioBlob, {
          contentType: 'audio/webm',
          upsert: true
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }
      
      console.log('Upload successful:', uploadData);

      const { data: { publicUrl } } = supabase.storage
        .from('audio-files')
        .getPublicUrl(fileName);

      console.log('Public URL:', publicUrl);

      setLessons(prev => prev.map(l => l.id === lessonId ? { ...l, audio_url: publicUrl } : l));
      toast.success('Audio enregistré');
    } catch (error) {
      console.error('Error uploading audio:', error);
      toast.error('Erreur lors de l\'upload de l\'audio');
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setLessons([{ id: '1', source_text: '', target_text: '', exercise_type: 'flashcard' }]);
    setIsPublic(false);
    setSelectedColor(COLORS[0]);
    setEditingCourse(null);
  };

  const saveCourse = async () => {
    if (!user) return;
    if (!title.trim()) {
      toast.error('Veuillez donner un titre à votre cours');
      return;
    }
    if (lessons.some(l => !l.source_text.trim() || !l.target_text.trim())) {
      toast.error('Veuillez remplir toutes les leçons');
      return;
    }

    setIsSaving(true);
    try {
      if (editingCourse) {
        // Update existing course
        const { error: courseError } = await supabase
          .from('user_created_courses')
          .update({
            title,
            description,
            source_language: sourceLanguage,
            target_language: targetLanguage,
            color: selectedColor,
            is_public: isPublic
          })
          .eq('id', editingCourse.id);

        if (courseError) throw courseError;

        // Delete old lessons and insert new ones
        await supabase.from('user_created_lessons').delete().eq('course_id', editingCourse.id);
        
        const lessonsData = lessons.map((l, index) => ({
          course_id: editingCourse.id,
          user_id: user.id,
          source_text: l.source_text,
          target_text: l.target_text,
          audio_url: l.audio_url,
          order_index: index,
          exercise_type: l.exercise_type
        }));

        await supabase.from('user_created_lessons').insert(lessonsData);
        toast.success('Cours modifié avec succès!');
      } else {
        // Create new course
        const { data: course, error: courseError } = await supabase
          .from('user_created_courses')
          .insert({
            user_id: user.id,
            title,
            description,
            source_language: sourceLanguage,
            target_language: targetLanguage,
            color: selectedColor,
            is_public: isPublic
          })
          .select()
          .single();

        if (courseError) throw courseError;

        const lessonsData = lessons.map((l, index) => ({
          course_id: course.id,
          user_id: user.id,
          source_text: l.source_text,
          target_text: l.target_text,
          audio_url: l.audio_url,
          order_index: index,
          exercise_type: l.exercise_type
        }));

        await supabase.from('user_created_lessons').insert(lessonsData);
        toast.success('Cours créé avec succès!');
      }
      
      resetForm();
      setShowCreateModal(false);
      fetchCourses();
      fetchCourseExerciseTypes();
    } catch (error) {
      console.error('Error saving course:', error);
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const editCourse = async (course: Course) => {
    setEditingCourse(course);
    setTitle(course.title);
    setDescription(course.description || '');
    setSourceLanguage(course.source_language);
    setTargetLanguage(course.target_language);
    setSelectedColor(course.color);
    setIsPublic(course.is_public);

    // Fetch lessons
    const { data: lessonsData } = await supabase
      .from('user_created_lessons')
      .select('*')
      .eq('course_id', course.id)
      .order('order_index');

    if (lessonsData) {
      setLessons(lessonsData.map(l => ({
        id: l.id,
        source_text: l.source_text,
        target_text: l.target_text,
        audio_url: l.audio_url || undefined,
        exercise_type: l.exercise_type || 'flashcard'
      })));
    }

    setShowCreateModal(true);
  };

  const deleteCourse = async (courseId: string) => {
    try {
      await supabase.from('user_created_courses').delete().eq('id', courseId);
      toast.success('Cours supprimé');
      fetchCourses();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const toggleCourseVisibility = async (course: Course) => {
    try {
      const newVisibility = !course.is_public;
      await supabase
        .from('user_created_courses')
        .update({ is_public: newVisibility })
        .eq('id', course.id);
      
      toast.success(newVisibility ? 'Cours rendu public' : 'Cours rendu privé');
      fetchCourses();
    } catch (error) {
      toast.error('Erreur lors de la modification');
    }
  };

  const handleLike = async (courseId: string) => {
    if (!user) return;
    try {
      const { data: existing } = await supabase
        .from('course_likes')
        .select()
        .eq('course_id', courseId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await supabase.from('course_likes').delete().eq('id', existing.id);
        // Decrement likes_count
        const course = [...myCourses, ...publicCourses].find(c => c.id === courseId);
        if (course) {
          await supabase.from('user_created_courses').update({ 
            likes_count: Math.max(0, (course.likes_count || 1) - 1)
          }).eq('id', courseId);
        }
        toast.success('Like retiré');
      } else {
        await supabase.from('course_likes').insert({ course_id: courseId, user_id: user.id });
        // Increment likes_count
        const course = [...myCourses, ...publicCourses].find(c => c.id === courseId);
        if (course) {
          await supabase.from('user_created_courses').update({ 
            likes_count: (course.likes_count || 0) + 1
          }).eq('id', courseId);
        }
        toast.success('Cours aimé!');
      }
      // Refresh courses and invalidate cache
      await fetchCourses();
      queryClient.invalidateQueries({ queryKey: ['user-created-courses'] });
    } catch (error) {
      console.error('Error liking:', error);
      toast.error('Erreur lors du like');
    }
  };

  const handleFavorite = async (courseId: string) => {
    if (!user) return;
    try {
      const { data: existing } = await supabase
        .from('course_favorites')
        .select()
        .eq('course_id', courseId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await supabase.from('course_favorites').delete().eq('id', existing.id);
        // Decrement favorites_count
        const course = [...myCourses, ...publicCourses].find(c => c.id === courseId);
        if (course) {
          await supabase.from('user_created_courses').update({ 
            favorites_count: Math.max(0, (course.favorites_count || 1) - 1)
          }).eq('id', courseId);
        }
        toast.success('Retiré des favoris');
      } else {
        await supabase.from('course_favorites').insert({ course_id: courseId, user_id: user.id });
        // Increment favorites_count
        const course = [...myCourses, ...publicCourses].find(c => c.id === courseId);
        if (course) {
          await supabase.from('user_created_courses').update({ 
            favorites_count: (course.favorites_count || 0) + 1
          }).eq('id', courseId);
        }
        toast.success('Ajouté aux favoris!');
      }
      // Refresh courses and invalidate cache
      await fetchCourses();
      queryClient.invalidateQueries({ queryKey: ['user-created-courses'] });
    } catch (error) {
      console.error('Error favoriting:', error);
      toast.error('Erreur lors de l\'ajout aux favoris');
    }
  };

  const handleRate = async (courseId: string, rating: number) => {
    if (!user) return;
    try {
      const { data: existing } = await supabase
        .from('course_ratings')
        .select()
        .eq('course_id', courseId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await supabase.from('course_ratings').update({ rating }).eq('id', existing.id);
      } else {
        await supabase.from('course_ratings').insert({ course_id: courseId, user_id: user.id, rating });
      }
      
      // Recalculate and update average rating
      const { data: allRatings } = await supabase
        .from('course_ratings')
        .select('rating')
        .eq('course_id', courseId);
      
      if (allRatings && allRatings.length > 0) {
        const avgRating = allRatings.reduce((sum, r) => sum + r.rating, 0) / allRatings.length;
        await supabase
          .from('user_created_courses')
          .update({ average_rating: avgRating })
          .eq('id', courseId);
      }
      
      toast.success('Note enregistrée!');
      await fetchCourses();
      queryClient.invalidateQueries({ queryKey: ['user-created-courses'] });
    } catch (error) {
      console.error('Error rating:', error);
      toast.error('Erreur lors de la notation');
    }
  };

  const shareToWhatsApp = (course: Course) => {
    const text = `Découvrez mon cours "${course.title}" sur Koyi!\n\nApprenez ${LANGUAGES.find(l => l.code === course.target_language)?.name} avec moi!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareToUser = async (receiverId: string) => {
    if (!user || !selectedCourseToShare) return;
    try {
      await supabase.from('course_shares').insert({
        course_id: selectedCourseToShare.id,
        sender_id: user.id,
        receiver_id: receiverId
      });
      toast.success('Cours partagé!');
      setShareDialogOpen(false);
    } catch (error) {
      console.error('Error sharing:', error);
      toast.error('Erreur lors du partage');
    }
  };

  const startCourse = (course: Course) => {
    // Navigate to practice this course
    navigate(`/app/practice/${course.id}`);
  };

  const getLanguage = (code: string) => LANGUAGES.find(l => l.code === code);

  const filteredPublicCourses = publicCourses.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLanguage = languageFilter === 'all' || 
      c.target_language === languageFilter || 
      c.source_language === languageFilter;
    return matchesSearch && matchesLanguage;
  });

  const filteredFriends = friends.filter(f =>
    f.display_name?.toLowerCase().includes(friendSearchQuery.toLowerCase()) ||
    f.friend_code?.toLowerCase().includes(friendSearchQuery.toLowerCase())
  );

  const openCourseDetail = (course: Course) => {
    setSelectedCourse(course);
    setShowCourseDetail(true);
  };

  const renderCourseCard = (course: Course, isOwner = false) => (
    <motion.div
      key={course.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft cursor-pointer group"
      onClick={() => isOwner ? startCourse(course) : openCourseDetail(course)}
    >
      {/* Color header with gradient effect */}
      <div 
        className="h-2 transition-all group-hover:h-3"
        style={{ 
          background: `linear-gradient(90deg, ${course.color}, ${course.color}cc)`
        }} 
      />
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {course.title}
            </h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
              <span className="bg-muted px-1.5 py-0.5 rounded text-xs font-bold">
                {getLanguage(course.source_language)?.icon}
              </span>
              <ChevronRight className="h-3 w-3" />
              <span className="bg-muted px-1.5 py-0.5 rounded text-xs font-bold">
                {getLanguage(course.target_language)?.icon}
              </span>
            </p>
          </div>
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); editCourse(course); }}>
                  <Edit className="h-4 w-4 mr-2" />
                  Modifier
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); startCourse(course); }}>
                  <Play className="h-4 w-4 mr-2" />
                  Pratiquer
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { 
                  e.stopPropagation(); 
                  setSelectedCourseToShare(course);
                  setShareDialogOpen(true);
                }}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Partager
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); toggleCourseVisibility(course); }}>
                  {course.is_public ? (
                    <>
                      <Lock className="h-4 w-4 mr-2" />
                      Rendre privé
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4 mr-2" />
                      Rendre public
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={(e) => { e.stopPropagation(); deleteCourse(course.id); }}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {!isOwner && (
            <Badge 
              variant={course.is_public ? 'default' : 'secondary'} 
              className="text-xs opacity-0 group-hover:opacity-100 transition-opacity"
            >
              {course.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            </Badge>
          )}
        </div>

        {/* Exercise Types Badges */}
        {courseExerciseTypes[course.id] && courseExerciseTypes[course.id].length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {courseExerciseTypes[course.id].slice(0, 3).map(typeCode => {
              const type = EXERCISE_TYPES.find(t => t.code === typeCode);
              if (!type) return null;
              const TypeIcon = type.icon;
              return (
                <Badge key={typeCode} variant="outline" className="text-xs py-0.5 px-1.5 gap-1">
                  <TypeIcon className="h-3 w-3" />
                  {type.name}
                </Badge>
              );
            })}
            {courseExerciseTypes[course.id].length > 3 && (
              <Badge variant="outline" className="text-xs py-0.5 px-1.5">
                +{courseExerciseTypes[course.id].length - 3}
              </Badge>
            )}
          </div>
        )}

        {course.description && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{course.description}</p>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-3">
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="flex items-center gap-1 text-muted-foreground"
            >
              <Heart className="h-4 w-4 text-red-400" />
              <span className="text-sm font-medium">{course.likes_count || 0}</span>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="flex items-center gap-1"
            >
              <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
              <span className="text-sm font-medium text-muted-foreground">
                {(course.average_rating || 0).toFixed(1)}
              </span>
            </motion.div>
          </div>
          
          {/* Quick action on hover */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-1 text-primary font-medium text-sm"
          >
            <Play className="h-4 w-4" />
            <span className="hidden group-hover:inline">Voir</span>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );

  const headerOffset = bannerVisible ? 90 : 54;

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)] pb-24">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />

      {/* Header with Add Button */}
      <div
        className="sticky z-20 bg-[#F6F2EA]/92 backdrop-blur-md border-b border-[#0F4D37]/12 px-4 py-3 transition-[top,margin] duration-300"
        style={{ top: headerOffset, marginTop: headerOffset }}
      >
        <div className="flex items-center justify-between mb-3">
          <h1
            className="text-xl font-semibold text-stone-900"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Création
          </h1>
          <motion.button
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => { resetForm(); setShowCreateModal(true); }}
            className="w-12 h-12 bg-gradient-to-br from-primary to-emerald-400 rounded-full flex items-center justify-center shadow-lg"
          >
            <Plus className="h-6 w-6 text-white" />
          </motion.button>
        </div>

        {/* My Courses Toggle & Stats */}
        <div className="flex items-center gap-2 flex-wrap">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowMyCourses(!showMyCourses)}
            className={`px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-2 transition-all ${
              showMyCourses 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Mes Cours
          </motion.button>

          {/* Received Courses Button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => setShowReceivedCourses(true)}
            className="px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-2 bg-accent/50 text-accent-foreground hover:bg-accent transition-all relative"
          >
            <Inbox className="h-4 w-4" />
            Cours reçus
            {receivedCourses.filter((s: any) => s.status === 'pending').length > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center"
              >
                {receivedCourses.filter((s: any) => s.status === 'pending').length}
              </motion.span>
            )}
          </motion.button>

          {/* Stats Badges */}
          <div className="flex items-center gap-2 ml-auto">
            <Badge variant="secondary" className="flex items-center gap-1">
              <Heart className="h-3 w-3 text-red-500" />
              {userStats.likes}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-1">
              <BookOpen className="h-3 w-3 text-primary" />
              {userStats.courses}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Star className="h-3 w-3 text-yellow-500" />
              {userStats.stars}
            </Badge>
          </div>
        </div>
      </div>

      <div className="p-4">
        <AnimatePresence mode="wait">
          {/* My Courses Section */}
          {showMyCourses ? (
            <motion.div
              key="my-courses"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-foreground">Mes cours créés</h2>
                <span className="text-sm text-muted-foreground">{myCourses.length} cours</span>
              </div>

              {myCourses.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12"
                >
                  <Sparkles className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Aucun cours créé</h3>
                  <p className="text-muted-foreground mb-4">Créez votre premier cours!</p>
                  <Button onClick={() => { resetForm(); setShowCreateModal(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Créer un cours
                  </Button>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {myCourses.map(course => renderCourseCard(course, true))}
                </div>
              )}
            </motion.div>
          ) : (
            /* Global Public Courses */
            <motion.div
              key="public-courses"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              {/* Search and Filter */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher des cours..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 rounded-xl"
                  />
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowFilterModal(true)}
                  className="p-3 bg-muted rounded-xl"
                >
                  <Filter className="h-5 w-5 text-muted-foreground" />
                </motion.button>
              </div>

              {/* Active Language Filter Badge */}
              {languageFilter !== 'all' && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2"
                >
                  <Badge variant="secondary" className="px-3 py-1 text-sm">
                    {LANGUAGES.find(l => l.code === languageFilter)?.icon} {LANGUAGES.find(l => l.code === languageFilter)?.name}
                  </Badge>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 w-6 p-0"
                    onClick={() => setLanguageFilter('all')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </motion.div>
              )}

              {filteredPublicCourses.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12"
                >
                  <Globe className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Aucun cours trouvé</h3>
                  <p className="text-muted-foreground">Les cours de la communauté apparaîtront ici</p>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {filteredPublicCourses.map(course => renderCourseCard(course, course.user_id === user?.id))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Create/Edit Course Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCourse ? 'Modifier le cours' : 'Créer un cours'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Titre du cours</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Les salutations en Tamashek"
                className="mt-1"
              />
            </div>

            <div>
              <Label>Description (optionnel)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez votre cours..."
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Langue source</Label>
                <select
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-sm"
                >
                  {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>{l.icon} {l.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Langue cible</Label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="w-full mt-1 p-2 rounded-lg border border-border bg-background text-sm"
                >
                  {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>{l.icon} {l.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label>Couleur</Label>
              <div className="flex gap-2 mt-2">
                {COLORS.map(color => (
                  <motion.button
                    key={color}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedColor(color)}
                    className={`w-8 h-8 rounded-full transition-all ${
                      selectedColor === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-muted rounded-xl">
              <div>
                <p className="font-medium">Cours public</p>
                <p className="text-sm text-muted-foreground">Visible par tout le monde</p>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

            {/* Exercices */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label>Exercices ({lessons.length}/12)</Label>
                <Button size="sm" variant="outline" onClick={addLesson} disabled={lessons.length >= 12}>
                  <Plus className="h-4 w-4 mr-1" />
                  Ajouter
                </Button>
              </div>

              <div className="space-y-4">
                {lessons.map((lesson, index) => (
                  <motion.div
                    key={lesson.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative"
                  >
                    {/* Header avec actions */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">
                          {index + 1}
                        </span>
                        Exercice {index + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => isRecording === lesson.id ? stopRecording() : startRecording(lesson.id)}
                          className={`p-1.5 rounded-lg transition-all ${isRecording === lesson.id ? 'bg-red-500 text-white animate-pulse' : 'bg-muted hover:bg-muted/80'}`}
                        >
                          {isRecording === lesson.id ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => removeLesson(lesson.id)}
                          className="p-1.5 rounded-lg bg-muted hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </motion.button>
                      </div>
                    </div>
                    
                    {/* Type selector */}
                    <div className="mb-3">
                      <Label className="text-xs text-muted-foreground mb-1 block">Type d'exercice</Label>
                      <select
                        value={lesson.exercise_type}
                        onChange={(e) => updateLesson(lesson.id, 'exercise_type', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-border bg-background text-sm font-medium"
                      >
                        {EXERCISE_TYPES.map(type => (
                          <option key={type.code} value={type.code}>
                            {type.name} - {type.description}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    {/* Modal personnalisé pour chaque type */}
                    <ExerciseTypeInput
                      exerciseType={lesson.exercise_type}
                      sourceText={lesson.source_text}
                      targetText={lesson.target_text}
                      options={lesson.options || ['', '', '']}
                      correctAnswer={lesson.correct_answer ?? true}
                      onSourceTextChange={(value) => updateLesson(lesson.id, 'source_text', value)}
                      onTargetTextChange={(value) => updateLesson(lesson.id, 'target_text', value)}
                      onOptionsChange={(options) => updateLesson(lesson.id, 'options', options)}
                      onCorrectAnswerChange={(value) => updateLesson(lesson.id, 'correct_answer', value)}
                      sourceLanguage={getLanguage(sourceLanguage)?.name}
                      targetLanguage={getLanguage(targetLanguage)?.name}
                      // Audio props for listen_write
                      audioUrl={lesson.audio_url}
                      isRecording={isRecording === lesson.id}
                      onStartRecording={() => startRecording(lesson.id)}
                      onStopRecording={stopRecording}
                      onRemoveAudio={() => removeAudio(lesson.id)}
                    />

                    {/* Audio for non-listen_write types */}
                    {lesson.exercise_type !== 'listen_write' && lesson.audio_url && (
                      <div className="flex items-center gap-2 mt-3 p-3 bg-muted rounded-xl">
                        <audio src={lesson.audio_url} controls className="flex-1 h-8" />
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => removeAudio(lesson.id)}
                          className="p-1.5 rounded-lg bg-background hover:bg-destructive/10"
                        >
                          <X className="h-4 w-4 text-destructive" />
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => startRecording(lesson.id)}
                          className="p-1.5 rounded-lg bg-background"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </motion.button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            <Button onClick={saveCourse} disabled={isSaving} className="w-full">
              {isSaving ? 'Sauvegarde...' : editingCourse ? 'Enregistrer' : 'Créer le cours'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Partager à un ami</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {friends.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Vous n'avez pas encore d'amis</p>
                <p className="text-sm text-muted-foreground">Ajoutez des amis depuis votre profil</p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher un ami..."
                    value={friendSearchQuery}
                    onChange={(e) => setFriendSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {filteredFriends.map(friend => (
                    <motion.button
                      key={friend.id}
                      whileTap={{ scale: 0.98 }}
                      whileHover={{ scale: 1.02, x: 5 }}
                      onClick={() => shareToUser(friend.user_id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors border border-transparent hover:border-primary/20"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={friend.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="text-left flex-1">
                        <span className="font-medium block">{friend.display_name || 'Anonyme'}</span>
                        <span className="text-xs text-muted-foreground">{friend.friend_code}</span>
                      </div>
                      <Send className="h-4 w-4 text-primary" />
                    </motion.button>
                  ))}
                  {filteredFriends.length === 0 && friendSearchQuery && (
                    <p className="text-center text-muted-foreground py-4">Aucun ami trouvé</p>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Received Courses Modal */}
      <Dialog open={showReceivedCourses} onOpenChange={setShowReceivedCourses}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-primary" />
              Cours reçus ({receivedCourses.length})
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {receivedCourses.length === 0 ? (
              <div className="text-center py-8">
                <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Aucun cours reçu</p>
                <p className="text-sm text-muted-foreground">Les cours partagés par vos amis apparaîtront ici</p>
              </div>
            ) : (
              receivedCourses.map((share: any) => (
                <motion.div
                  key={share.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-muted/50 rounded-xl border border-border"
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className="w-3 h-12 rounded-full"
                      style={{ backgroundColor: share.user_created_courses?.color || '#10b981' }}
                    />
                    <div className="flex-1">
                      <h4 className="font-semibold text-foreground">{share.user_created_courses?.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        De: {share.sender_profile?.display_name || 'Anonyme'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {share.user_created_courses?.source_language} → {share.user_created_courses?.target_language}
                      </p>
                    </div>
                  </div>
                  {share.status === 'pending' ? (
                    <div className="flex gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => declineShare.mutate(share.id)}
                        className="flex-1"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Refuser
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => acceptShare.mutate(share.id)}
                        className="flex-1"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Accepter
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between">
                      <Badge variant={share.status === 'accepted' ? 'default' : 'secondary'}>
                        {share.status === 'accepted' ? 'Accepté' : 'Refusé'}
                      </Badge>
                      {share.status === 'accepted' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setShowReceivedCourses(false);
                            navigate(`/app/practice/${share.course_id}`);
                          }}
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Pratiquer
                        </Button>
                      )}
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Create Course FAB */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1, rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => { resetForm(); setShowCreateModal(true); }}
        className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-emerald-400 text-white shadow-lg flex items-center justify-center z-40"
        style={{
          boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4)'
        }}
      >
        <Plus className="h-7 w-7" />
      </motion.button>

      {/* Language Filter Modal */}
      <Dialog open={showFilterModal} onOpenChange={setShowFilterModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Filtrer par langue</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setLanguageFilter('all');
                setShowFilterModal(false);
              }}
              className={`w-full p-3 rounded-xl text-left flex items-center gap-3 ${
                languageFilter === 'all' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              <Globe className="h-5 w-5" />
              <span className="font-medium">Toutes les langues</span>
            </motion.button>
            {LANGUAGES.map(lang => (
              <motion.button
                key={lang.code}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setLanguageFilter(lang.code);
                  setShowFilterModal(false);
                }}
                className={`w-full p-3 rounded-xl text-left flex items-center gap-3 ${
                  languageFilter === lang.code 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted hover:bg-muted/80'
                }`}
              >
                <span className="text-lg font-bold w-8">{lang.icon}</span>
                <span className="font-medium">{lang.name}</span>
              </motion.button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Course Detail Modal */}
      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          isOpen={showCourseDetail}
          onClose={() => setShowCourseDetail(false)}
          onStartCourse={() => {
            setShowCourseDetail(false);
            startCourse(selectedCourse);
          }}
          onShare={() => {
            setSelectedCourseToShare(selectedCourse);
            setShareDialogOpen(true);
          }}
          onLike={() => handleLike(selectedCourse.id)}
          onFavorite={() => handleFavorite(selectedCourse.id)}
          onRate={(rating) => handleRate(selectedCourse.id, rating)}
        />
      )}

      <BottomTabBar />
    </div>
  );
}
