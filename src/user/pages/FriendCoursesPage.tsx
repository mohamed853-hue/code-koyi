import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Plus, Users, Play, Trash2, Send, Search, 
  BookOpen, CheckCircle2, Clock, User, Sparkles, X, Mic, MicOff,
  Layers, HelpCircle, ArrowLeftRight, Headphones, Type, CheckCircle, Shuffle, ListChecks, ToggleLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useFriends } from '@/hooks/useFriends';
import { toast } from 'sonner';
import { useRef } from 'react';
import ExerciseTypeInput from '@/user/components/ExerciseTypeInput';

const LANGUAGES = [
  { code: 'fr', name: 'Français', icon: 'FR' },
  { code: 'en', name: 'English', icon: 'EN' },
  { code: 'ha', name: 'Haoussa', icon: 'HA' },
  { code: 'za', name: 'Zarma', icon: 'ZA' },
  { code: 'ta', name: 'Tamashek', icon: 'TA' },
];

const COLORS = ['#10b981', '#f97316', '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444'];

const EXERCISE_TYPES = [
  { code: 'flashcard', name: 'Flashcard', icon: Layers, description: 'Mémorisation par répétition' },
  { code: 'multiple_choice', name: 'Choix multiples', icon: ListChecks, description: 'QCM avec 4 options' },
  { code: 'sentence_reconstruction', name: 'Reconstruction', icon: Shuffle, description: 'Remettre les mots dans l\'ordre' },
  { code: 'listen_write', name: 'Écouter et écrire', icon: Headphones, description: 'Audio + saisie texte' },
  { code: 'matching_pairs', name: 'Paires associées', icon: ArrowLeftRight, description: 'Associer mots et traductions' },
  { code: 'fill_blank', name: 'Texte à trous', icon: Type, description: 'Compléter la phrase' },
  { code: 'true_false', name: 'Vrai ou Faux', icon: ToggleLeft, description: 'Répondre par vrai ou faux' },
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

export default function FriendCoursesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: friends = [] } = useFriends();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Course creation state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('fr');
  const [targetLanguage, setTargetLanguage] = useState('ha');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
const [lessons, setLessons] = useState<Lesson[]>([
    { id: '1', source_text: '', target_text: '', exercise_type: 'flashcard', options: ['', '', ''], correct_answer: true }
  ]);
  const [isRecording, setIsRecording] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Fetch my friend courses (courses I created for friends)
  const { data: myFriendCourses = [], refetch: refetchCourses } = useQuery({
    queryKey: ['my-friend-courses', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // Get courses that have been shared
      const { data: shares } = await supabase
        .from('course_shares')
        .select('course_id')
        .eq('sender_id', user.id);
      
      const courseIds = shares?.map(s => s.course_id) || [];
      if (courseIds.length === 0) {
        // Also get my private courses
        const { data: myCourses } = await supabase
          .from('user_created_courses')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_public', false);
        return myCourses || [];
      }
      
      const { data: courses } = await supabase
        .from('user_created_courses')
        .select('*')
        .in('id', courseIds);
      
      return courses || [];
    },
    enabled: !!user,
  });

  // Fetch courses shared with me
  const { data: sharedWithMe = [] } = useQuery({
    queryKey: ['courses-shared-with-me', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data: shares } = await supabase
        .from('course_shares')
        .select('*, user_created_courses(*)')
        .eq('receiver_id', user.id)
        .eq('status', 'accepted');
      
      // Get sender profiles
      const senderIds = shares?.map(s => s.sender_id) || [];
      if (senderIds.length === 0) return shares || [];
      
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', senderIds);
      
      return (shares || []).map(share => ({
        ...share,
        sender_profile: profiles?.find(p => p.user_id === share.sender_id)
      }));
    },
    enabled: !!user,
  });

  // Fetch friend progress on my courses - real-time
  const { data: friendProgress = [] } = useQuery({
    queryKey: ['friend-course-progress', user?.id],
    queryFn: async () => {
      if (!user || myFriendCourses.length === 0) return [];
      
      const courseIds = myFriendCourses.map(c => c.id);
      
      const { data } = await supabase
        .from('user_course_progress')
        .select('*')
        .in('course_id', courseIds);
      
      // Get user profiles for progress
      const userIds = data?.map(p => p.user_id).filter(id => id !== user.id) || [];
      if (userIds.length === 0) return data || [];
      
      const { data: profiles } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .in('user_id', userIds);
      
      return (data || []).map(progress => ({
        ...progress,
        profile: profiles?.find(p => p.user_id === progress.user_id)
      }));
    },
    enabled: !!user && myFriendCourses.length > 0,
  });

  // Real-time subscription for progress updates
  useEffect(() => {
    if (!user || myFriendCourses.length === 0) return;
    
    const courseIds = myFriendCourses.map(c => c.id);
    
    const channel = supabase
      .channel('friend-progress-realtime')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'user_course_progress' },
        (payload: any) => {
          if (courseIds.includes(payload.new?.course_id)) {
            queryClient.invalidateQueries({ queryKey: ['friend-course-progress'] });
          }
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, myFriendCourses, queryClient]);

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
    if (lessons.length === 1) return;
    setLessons(lessons.filter(l => l.id !== id));
  };

  const updateLesson = (id: string, field: keyof Lesson, value: any) => {
    setLessons(lessons.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const startRecording = async (lessonId: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await uploadAudio(lessonId, audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(lessonId);
    } catch (error) {
      toast.error('Erreur microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(null);
    }
  };

  const uploadAudio = async (lessonId: string, audioBlob: Blob) => {
    try {
      if (!user) throw new Error('Vous devez être connecté pour envoyer un audio.');

      const fileName = `${user.id}/friend-courses/${Date.now()}.webm`;
      const { error } = await supabase.storage
        .from('audio-files')
        .upload(fileName, audioBlob);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('audio-files')
        .getPublicUrl(fileName);

      setLessons(lessons.map(l => l.id === lessonId ? { ...l, audio_url: publicUrl } : l));
      toast.success('Audio enregistré');
    } catch (error) {
      toast.error('Erreur upload audio');
    }
  };

  const saveCourse = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');
      if (!title.trim()) throw new Error('Titre requis');
      if (lessons.some(l => !l.source_text.trim() || !l.target_text.trim())) {
        throw new Error('Remplissez toutes les leçons');
      }

      // Create course (private by default for friend sharing)
      const { data: course, error: courseError } = await supabase
        .from('user_created_courses')
        .insert({
          user_id: user.id,
          title,
          description,
          source_language: sourceLanguage,
          target_language: targetLanguage,
          color: selectedColor,
          is_public: false
        })
        .select()
        .single();

      if (courseError) throw courseError;

      // Create lessons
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
      
      return course;
    },
    onSuccess: (course) => {
      toast.success('Cours créé!');
      setShowCreateModal(false);
      resetForm();
      refetchCourses();
      // Open share modal
      setSelectedCourseId(course.id);
      setShowShareModal(true);
    },
    onError: (error: any) => {
      toast.error(error.message);
    }
  });

  const shareWithFriend = useMutation({
    mutationFn: async (friendId: string) => {
      if (!user || !selectedCourseId) throw new Error('Missing data');
      
      await supabase.from('course_shares').insert({
        course_id: selectedCourseId,
        sender_id: user.id,
        receiver_id: friendId,
        status: 'accepted' // Auto-accept for friend courses
      });
    },
    onSuccess: () => {
      toast.success('Cours partagé avec ton ami!');
      queryClient.invalidateQueries({ queryKey: ['my-friend-courses'] });
    },
    onError: () => {
      toast.error('Erreur lors du partage');
    }
  });

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setLessons([{ id: '1', source_text: '', target_text: '', exercise_type: 'flashcard' }]);
    setSelectedColor(COLORS[0]);
  };

  const getProgressForCourse = (courseId: string) => {
    return friendProgress.filter(p => p.course_id === courseId);
  };

  const filteredFriends = friends.filter(f =>
    f.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.friend_code?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-900 via-blue-900 to-gray-900 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-gradient-to-b from-cyan-900 to-transparent p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/dojo')} className="text-white">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-white">Cours avec amis</h1>
            <p className="text-sm text-white/70">Créez et partagez des cours</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Create Course Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowCreateModal(true)}
          className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-2xl p-5 text-left"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
              <Plus className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Créer un cours pour amis</h3>
              <p className="text-white/70">Partagez vos connaissances</p>
            </div>
          </div>
        </motion.button>

        {/* My Friend Courses */}
        <div>
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            Mes cours partagés
          </h2>
          
          {myFriendCourses.length === 0 ? (
            <div className="bg-white/10 rounded-2xl p-8 text-center">
              <Sparkles className="w-12 h-12 mx-auto text-white/50 mb-3" />
              <p className="text-white/70">Aucun cours créé pour tes amis</p>
              <p className="text-sm text-white/50">Crée ton premier cours!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myFriendCourses.map((course: any) => {
                const progress = getProgressForCourse(course.id);
                
                return (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/10 backdrop-blur rounded-2xl overflow-hidden"
                  >
                    <div 
                      className="h-2" 
                      style={{ backgroundColor: course.color }}
                    />
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-white">{course.title}</h3>
                          <p className="text-sm text-white/60">
                            {LANGUAGES.find(l => l.code === course.source_language)?.icon} → {LANGUAGES.find(l => l.code === course.target_language)?.icon}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedCourseId(course.id);
                            setShowShareModal(true);
                          }}
                          className="text-white hover:bg-white/20"
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Partager
                        </Button>
                      </div>
                      
                      {/* Friend Progress */}
                      {progress.length > 0 && (
                        <div className="space-y-2 mt-3 pt-3 border-t border-white/10">
                          <p className="text-xs text-white/60 uppercase">Progression des amis</p>
                          {progress.map((p: any) => (
                            <motion.div
                              key={p.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="flex items-center gap-3"
                            >
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={p.profile?.avatar_url} />
                                <AvatarFallback className="bg-cyan-600 text-white text-xs">
                                  {p.profile?.display_name?.[0] || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center justify-between text-sm mb-1">
                                  <span className="text-white/80">{p.profile?.display_name || 'Ami'}</span>
                                  <span className="text-cyan-400 font-medium">
                                    {p.total_lessons > 0 
                                      ? Math.round((p.lessons_completed / p.total_lessons) * 100) 
                                      : 0}%
                                  </span>
                                </div>
                                <Progress 
                                  value={p.total_lessons > 0 ? (p.lessons_completed / p.total_lessons) * 100 : 0}
                                  className="h-2 bg-white/20 [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:to-blue-400"
                                />
                              </div>
                              {p.lessons_completed === p.total_lessons && p.total_lessons > 0 && (
                                <CheckCircle2 className="w-5 h-5 text-green-400" />
                              )}
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Courses shared with me */}
        <div>
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            Cours de mes amis
          </h2>
          
          {sharedWithMe.length === 0 ? (
            <div className="bg-white/10 rounded-2xl p-8 text-center">
              <Users className="w-12 h-12 mx-auto text-white/50 mb-3" />
              <p className="text-white/70">Aucun cours reçu</p>
              <p className="text-sm text-white/50">Tes amis peuvent te partager des cours</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sharedWithMe.map((share: any) => (
                <motion.div
                  key={share.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/10 backdrop-blur rounded-xl p-4"
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-3 h-12 rounded-full"
                      style={{ backgroundColor: share.user_created_courses?.color || '#10b981' }}
                    />
                    <div className="flex-1">
                      <h4 className="font-semibold text-white">{share.user_created_courses?.title}</h4>
                      <p className="text-sm text-white/60 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {share.sender_profile?.display_name || 'Ami'}
                      </p>
                    </div>
                    <Button 
                      size="sm"
                      onClick={() => navigate(`/app/practice/${share.course_id}`)}
                      className="bg-gradient-to-r from-cyan-500 to-blue-500"
                    >
                      <Play className="w-4 h-4 mr-1" />
                      Pratiquer
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Course Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              Créer un cours
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label className="text-white/80">Titre</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Les salutations"
                className="bg-gray-800 border-gray-700 mt-1"
              />
            </div>

            <div>
              <Label className="text-white/80">Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description du cours..."
                className="bg-gray-800 border-gray-700 mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-white/80">Langue source</Label>
                <select
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  className="w-full p-2 mt-1 rounded-lg bg-gray-800 border border-gray-700 text-sm"
                >
                  {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>{l.icon} {l.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-white/80">Langue cible</Label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="w-full p-2 mt-1 rounded-lg bg-gray-800 border border-gray-700 text-sm"
                >
                  {LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>{l.icon} {l.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label className="text-white/80">Couleur</Label>
              <div className="flex gap-2 mt-1">
                {COLORS.map(color => (
                  <motion.button
                    key={color}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedColor(color)}
                    className={`w-8 h-8 rounded-full ${selectedColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-900' : ''}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-white/80">Exercices ({lessons.length}/12)</Label>
                {lessons.length < 12 && (
                  <Button size="sm" variant="ghost" onClick={addLesson} className="text-cyan-400">
                    <Plus className="w-4 h-4 mr-1" />
                    Ajouter
                  </Button>
                )}
              </div>
              
              <div className="space-y-4">
                {lessons.map((lesson, idx) => (
                  <div key={lesson.id} className="bg-gray-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-white flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center text-xs">
                          {idx + 1}
                        </span>
                        Exercice {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant={isRecording === lesson.id ? 'destructive' : 'outline'}
                          onClick={() => isRecording === lesson.id ? stopRecording() : startRecording(lesson.id)}
                          className="h-8"
                        >
                          {isRecording === lesson.id ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </Button>
                        {lessons.length > 1 && (
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => removeLesson(lesson.id)}
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    {/* Type selector */}
                    <div>
                      <Label className="text-xs text-white/60 mb-1 block">Type d'exercice</Label>
                      <select
                        value={lesson.exercise_type}
                        onChange={(e) => updateLesson(lesson.id, 'exercise_type', e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-gray-700 border border-gray-600 text-sm text-white font-medium"
                      >
                        {EXERCISE_TYPES.map(type => (
                          <option key={type.code} value={type.code}>{type.name}</option>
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
                      sourceLanguage={LANGUAGES.find(l => l.code === sourceLanguage)?.name}
                      targetLanguage={LANGUAGES.find(l => l.code === targetLanguage)?.name}
                    />
                    
                    {lesson.audio_url && (
                      <Badge variant="secondary" className="bg-green-900 text-green-300">
                        Audio ✓
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button 
              onClick={() => saveCourse.mutate()}
              disabled={saveCourse.isPending}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {saveCourse.isPending ? 'Création...' : 'Créer et partager'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      <Dialog open={showShareModal} onOpenChange={setShowShareModal}>
        <DialogContent className="bg-gray-900 border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-5 h-5 text-cyan-400" />
              Partager avec un ami
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un ami..."
                className="pl-9 bg-gray-800 border-gray-700"
              />
            </div>
            
            {friends.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto text-gray-500 mb-3" />
                <p className="text-gray-400">Aucun ami</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {filteredFriends.map(friend => (
                  <motion.button
                    key={friend.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => shareWithFriend.mutate(friend.user_id)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={friend.avatar_url || undefined} />
                      <AvatarFallback className="bg-cyan-600 text-white">
                        {friend.display_name?.[0] || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-left flex-1">
                      <p className="font-medium">{friend.display_name || 'Ami'}</p>
                      <p className="text-xs text-gray-400">{friend.friend_code}</p>
                    </div>
                    <Send className="w-4 h-4 text-cyan-400" />
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}