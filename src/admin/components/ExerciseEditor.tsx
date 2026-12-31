import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useExercises, useCreateExercise, useDeleteExercise, useUpdateExercise } from '@/hooks/useExercises';
import { useLessons, useCreateLesson } from '@/hooks/useLessons';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EXERCISE_TYPES, EXERCISE_TYPE_LABELS, EXERCISE_TYPE_ICONS } from '@/types/database';
import { 
  Loader2, 
  Plus, 
  Trash2, 
  GripVertical,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Save,
  X,
  Sparkles,
  Pencil,
  Check,
  Play,
  RefreshCw,
  Headphones,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { MicrophoneTest } from '@/components/MicrophoneTest';

type ExerciseType = typeof EXERCISE_TYPES[number];

interface ExerciseEditorProps {
  courseId: string;
  courseTitle: string;
  onBack: () => void;
}

interface ExerciseFormData {
  type: ExerciseType;
  prompt: string;
  correct_answer: string;
  distractors: string[];
  audio_url: string | null;
}

export default function ExerciseEditor({ courseId, courseTitle, onBack }: ExerciseEditorProps) {
  const { data: lessons, isLoading: lessonsLoading } = useLessons(courseId);
  const createLesson = useCreateLesson();
  const createExercise = useCreateExercise();
  const deleteExercise = useDeleteExercise();
  const updateExercise = useUpdateExercise();
  
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [isAddingLesson, setIsAddingLesson] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [isAddingExercise, setIsAddingExercise] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<string | null>(null);
  const [exerciseForm, setExerciseForm] = useState<ExerciseFormData>({
    type: 'multiple_choice',
    prompt: '',
    correct_answer: '',
    distractors: ['', '', ''],
    audio_url: null,
  });
  
  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedMicDeviceId, setSelectedMicDeviceId] = useState<string>('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioBlobRef = useRef<Blob | null>(null);

  const getSupportedMimeType = () => {
    // Priorité : MP4/AAC (meilleure compatibilité Safari/iOS), puis WebM/Opus (Chrome/Firefox)
    const audioEl = document.createElement('audio');
    
    // Ordre de priorité : MP4 d'abord pour compatibilité universelle
    const candidates = [
      'audio/mp4',           // Meilleur pour Safari/iOS
      'audio/aac',           // Alternative AAC
      'audio/webm;codecs=opus', // Chrome/Firefox/Edge
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
    ];

    const canPlay = (type: string) => {
      const result = audioEl.canPlayType(type);
      return result === 'probably' || result === 'maybe';
    };

    // Chercher un format qui peut être enregistré ET lu
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type) && canPlay(type)) {
        console.log(`🎙️ Format audio sélectionné: ${type}`);
        return type;
      }
    }

    // Fallback : juste enregistrable
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.warn(`⚠️ Format audio (enregistrement seul): ${type} - Lecture Safari non garantie`);
        return type;
      }
    }

    console.warn('⚠️ Utilisation du format par défaut: audio/webm');
    return 'audio/webm';
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error('Votre navigateur ne supporte pas l\'enregistrement audio');
        return;
      }

      // Use selected device if available, otherwise default
      const audioConstraints: MediaStreamConstraints = selectedMicDeviceId
        ? { audio: { deviceId: { exact: selectedMicDeviceId } } }
        : { audio: true };
      
      const stream = await navigator.mediaDevices.getUserMedia(audioConstraints);
      stream.getAudioTracks().forEach(t => (t.enabled = true));
      
      streamRef.current = stream;
      const mimeType = getSupportedMimeType();

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          audioBlobRef.current = blob;
          
          // Upload to storage first, then use public URL for playback
          await uploadAudio(blob, mimeType);
        }
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.onerror = (e) => {
        console.error('MediaRecorder error:', e);
        toast.error('Erreur pendant l\'enregistrement');
      };

      // Start WITHOUT timeslice for better compatibility
      mediaRecorder.start();
      setIsRecording(true);
      toast.success('🎙️ Enregistrement démarré - Parlez maintenant');
    } catch (error: any) {
      console.error('Recording error:', error);
      if (error.name === 'NotAllowedError') {
        toast.error('Permission microphone refusée. Veuillez autoriser l\'accès.');
      } else {
        toast.error('Erreur: ' + error.message);
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      try {
        if (mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.requestData();
        }
      } catch (e) {
        // ignore
      }

      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.info('Traitement de l\'audio...');
    }
  };

  const uploadAudio = async (blob: Blob, mimeType: string) => {
    setIsUploading(true);
    try {
      const extension = mimeType.includes('mp4')
        ? 'mp4'
        : mimeType.includes('ogg')
          ? 'ogg'
          : 'webm';
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Vous devez être connecté pour envoyer un audio.');

      const fileName = `${user.id}/admin_audio_${Date.now()}.${extension}`;
      const { data, error } = await supabase.storage
        .from('audio-files')
        .upload(fileName, blob, { contentType: mimeType, upsert: true });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('audio-files')
        .getPublicUrl(data.path);

      setExerciseForm(prev => ({ ...prev, audio_url: publicUrl }));
      toast.success('✅ Audio enregistré et uploadé avec succès');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error('Erreur upload: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const removeAudio = () => {
    setExerciseForm(prev => ({ ...prev, audio_url: null }));
    toast.info('Audio supprimé');
  };

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const extension = file.name.split('.').pop() || 'mp3';
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Vous devez être connecté pour envoyer un audio.');

      const fileName = `${user.id}/admin_audio_${Date.now()}.${extension}`;
      const { data, error } = await supabase.storage
        .from('audio-files')
        .upload(fileName, file, { contentType: file.type, upsert: true });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('audio-files')
        .getPublicUrl(data.path);

      setExerciseForm(prev => ({ ...prev, audio_url: publicUrl }));
      toast.success('✅ Audio importé avec succès');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error('Erreur upload: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddLesson = async () => {
    if (!newLessonTitle.trim()) return;
    
    await createLesson.mutateAsync({
      course_id: courseId,
      title: newLessonTitle,
      order_index: lessons?.length || 0,
    });
    
    setNewLessonTitle('');
    setIsAddingLesson(false);
  };

  const handleAddExercise = async (lessonId: string) => {
    if (!exerciseForm.prompt.trim() || !exerciseForm.correct_answer.trim()) {
      toast.error('Remplissez tous les champs obligatoires');
      return;
    }

    if (exerciseForm.type === 'listen_write' && !exerciseForm.audio_url) {
      toast.error('Ajoutez un audio (🎙️) pour ce type d\'exercice.');
      return;
    }

    await createExercise.mutateAsync({
      lesson_id: lessonId,
      type: exerciseForm.type,
      prompt: exerciseForm.prompt,
      correct_answer: exerciseForm.correct_answer,
      distractors: exerciseForm.distractors.filter(d => d.trim()),
      audio_url: exerciseForm.audio_url,
    });

    setExerciseForm({
      type: 'multiple_choice',
      prompt: '',
      correct_answer: '',
      distractors: ['', '', ''],
      audio_url: null,
    });
    setIsAddingExercise(null);
  };

  const updateDistractor = (index: number, value: string) => {
    const newDistractors = [...exerciseForm.distractors];
    newDistractors[index] = value;
    setExerciseForm({ ...exerciseForm, distractors: newDistractors });
  };

  const needsDistractors = (type: ExerciseType) => {
    return ['multiple_choice', 'matching_pairs'].includes(type);
  };

  const handleUpdateExercise = async (exerciseId: string, lessonId: string) => {
    if (!exerciseForm.prompt.trim() || !exerciseForm.correct_answer.trim()) {
      toast.error('Remplissez tous les champs obligatoires');
      return;
    }

    if (exerciseForm.type === 'listen_write' && !exerciseForm.audio_url) {
      toast.error('Ajoutez un audio (🎙️) pour ce type d\'exercice.');
      return;
    }

    await updateExercise.mutateAsync({
      id: exerciseId,
      type: exerciseForm.type,
      prompt: exerciseForm.prompt,
      correct_answer: exerciseForm.correct_answer,
      distractors: exerciseForm.distractors.filter(d => d.trim()),
      audio_url: exerciseForm.audio_url,
    });

    setExerciseForm({
      type: 'multiple_choice',
      prompt: '',
      correct_answer: '',
      distractors: ['', '', ''],
      audio_url: null,
    });
    setEditingExercise(null);
  };

  const startEditExercise = (exercise: any) => {
    setExerciseForm({
      type: exercise.type as ExerciseType,
      prompt: exercise.prompt,
      correct_answer: exercise.correct_answer,
      distractors: exercise.distractors || ['', '', ''],
      audio_url: exercise.audio_url || null,
    });
    setEditingExercise(exercise.id);
    setIsAddingExercise(null);
  };

  if (lessonsLoading) {
    return (
      <Card className="max-w-4xl mx-auto">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                {courseTitle}
              </CardTitle>
              <CardDescription>
                Gérez les leçons et exercices de ce cours
              </CardDescription>
            </div>
            <Button variant="outline" onClick={onBack}>
              ← Retour aux cours
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Lessons List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Leçons ({lessons?.length || 0})</h3>
          <Button 
            onClick={() => setIsAddingLesson(true)}
            variant="gradient"
            className="gap-2"
          >
            <Plus className="w-4 h-4" />
            Nouvelle leçon
          </Button>
        </div>

        {/* Add Lesson Form */}
        <AnimatePresence>
          {isAddingLesson && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-primary/50 bg-primary/5">
                <CardContent className="pt-4">
                  <div className="flex gap-3">
                    <Input
                      value={newLessonTitle}
                      onChange={(e) => setNewLessonTitle(e.target.value)}
                      placeholder="Titre de la leçon (ex: Les salutations)"
                      className="flex-1"
                      autoFocus
                    />
                    <Button 
                      onClick={handleAddLesson}
                      disabled={createLesson.isPending || !newLessonTitle.trim()}
                    >
                      {createLesson.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsAddingLesson(false)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lessons */}
        {lessons?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">
                Aucune leçon pour ce cours. Commencez par créer une leçon.
              </p>
              <Button onClick={() => setIsAddingLesson(true)} variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Créer la première leçon
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {lessons?.map((lesson, index) => (
              <LessonCard 
                key={lesson.id}
                lesson={lesson}
                index={index}
                isExpanded={expandedLesson === lesson.id}
                onToggle={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)}
                isAddingExercise={isAddingExercise === lesson.id}
                onStartAddExercise={() => setIsAddingExercise(lesson.id)}
                onCancelAddExercise={() => setIsAddingExercise(null)}
                exerciseForm={exerciseForm}
                setExerciseForm={setExerciseForm}
                onAddExercise={() => handleAddExercise(lesson.id)}
                updateDistractor={updateDistractor}
                needsDistractors={needsDistractors}
                isCreatingExercise={createExercise.isPending}
                onDeleteExercise={(id) => deleteExercise.mutate(id)}
                editingExercise={editingExercise}
                onStartEditExercise={startEditExercise}
                onCancelEditExercise={() => {
                  setEditingExercise(null);
                  setExerciseForm({
                    type: 'multiple_choice',
                    prompt: '',
                    correct_answer: '',
                    distractors: ['', '', ''],
                    audio_url: null,
                  });
                }}
                onUpdateExercise={(id) => handleUpdateExercise(id, lesson.id)}
                isUpdatingExercise={updateExercise.isPending}
                isRecording={isRecording}
                isUploading={isUploading}
                selectedMicDeviceId={selectedMicDeviceId}
                onMicDeviceSelect={setSelectedMicDeviceId}
                onStartRecording={startRecording}
                onStopRecording={stopRecording}
                onRemoveAudio={removeAudio}
                onFileUpload={handleFileUpload}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface LessonCardProps {
  lesson: any;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  isAddingExercise: boolean;
  onStartAddExercise: () => void;
  onCancelAddExercise: () => void;
  exerciseForm: ExerciseFormData;
  setExerciseForm: (form: ExerciseFormData) => void;
  onAddExercise: () => void;
  updateDistractor: (index: number, value: string) => void;
  needsDistractors: (type: ExerciseType) => boolean;
  isCreatingExercise: boolean;
  onDeleteExercise: (id: string) => void;
  editingExercise: string | null;
  onStartEditExercise: (exercise: any) => void;
  onCancelEditExercise: () => void;
  onUpdateExercise: (id: string) => void;
  isUpdatingExercise: boolean;
  // Audio props
  isRecording: boolean;
  isUploading: boolean;
  selectedMicDeviceId: string;
  onMicDeviceSelect: (deviceId: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onRemoveAudio: () => void;
  onFileUpload: (file: File) => Promise<void>;
}

function LessonCard({
  lesson,
  index,
  isExpanded,
  onToggle,
  isAddingExercise,
  onStartAddExercise,
  onCancelAddExercise,
  exerciseForm,
  setExerciseForm,
  onAddExercise,
  updateDistractor,
  needsDistractors,
  isCreatingExercise,
  onDeleteExercise,
  editingExercise,
  onStartEditExercise,
  onCancelEditExercise,
  onUpdateExercise,
  isUpdatingExercise,
  isRecording,
  isUploading,
  selectedMicDeviceId,
  onMicDeviceSelect,
  onStartRecording,
  onStopRecording,
  onRemoveAudio,
  onFileUpload,
}: LessonCardProps) {
  const { data: exercises, isLoading: exercisesLoading } = useExercises(lesson.id);

  return (
    <Card className={`transition-all ${isExpanded ? 'ring-2 ring-primary/50' : ''}`}>
      <CardHeader 
        className="cursor-pointer hover:bg-accent/50 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
              {index + 1}
            </div>
            <div>
              <CardTitle className="text-base">{lesson.title}</CardTitle>
              <CardDescription>
                {exercisesLoading ? 'Chargement...' : `${exercises?.length || 0} exercices`}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <GripVertical className="w-5 h-5 text-muted-foreground" />
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </div>
        </div>
      </CardHeader>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <CardContent className="border-t pt-4">
              {/* Exercises List */}
              <div className="space-y-3 mb-4">
                {exercises?.map((exercise, exIndex) => (
                  editingExercise === exercise.id ? (
                    <div key={exercise.id} className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-4">
                      <h4 className="font-semibold flex items-center gap-2">
                        <Pencil className="w-4 h-4" />
                        Modifier l'exercice
                      </h4>

                      {/* Exercise Type */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Type d'exercice</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {EXERCISE_TYPES.map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setExerciseForm({ ...exerciseForm, type })}
                              className={`p-2 rounded-lg border-2 transition-all text-center ${
                                exerciseForm.type === type
                                  ? 'border-primary bg-primary/10'
                                  : 'border-border hover:border-primary/50'
                              }`}
                            >
                              <span className="text-lg block">{EXERCISE_TYPE_ICONS[type]}</span>
                              <span className="text-xs">{EXERCISE_TYPE_LABELS[type]}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Prompt */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Question / Prompt *</label>
                        <Textarea
                          value={exerciseForm.prompt}
                          onChange={(e) => setExerciseForm({ ...exerciseForm, prompt: e.target.value })}
                          placeholder="Ex: Comment dit-on 'Bonjour' en Hausa ?"
                          className="min-h-[80px]"
                        />
                      </div>

                      {/* Correct Answer - adapté pour Vrai/Faux */}
                      {exerciseForm.type === 'true_false' ? (
                        <div>
                          <label className="block text-sm font-medium mb-2">Cette affirmation est:</label>
                          <div className="grid grid-cols-2 gap-3">
                            <Button
                              type="button"
                              variant={exerciseForm.correct_answer === 'true' ? 'default' : 'outline'}
                              onClick={() => setExerciseForm({ ...exerciseForm, correct_answer: 'true' })}
                              className={`h-14 text-lg ${exerciseForm.correct_answer === 'true' ? 'bg-green-500 hover:bg-green-600' : ''}`}
                            >
                              <Check className="w-5 h-5 mr-2" />
                              VRAI
                            </Button>
                            <Button
                              type="button"
                              variant={exerciseForm.correct_answer === 'false' ? 'default' : 'outline'}
                              onClick={() => setExerciseForm({ ...exerciseForm, correct_answer: 'false' })}
                              className={`h-14 text-lg ${exerciseForm.correct_answer === 'false' ? 'bg-red-500 hover:bg-red-600' : ''}`}
                            >
                              <X className="w-5 h-5 mr-2" />
                              FAUX
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-sm font-medium mb-2">Réponse correcte *</label>
                          <Input
                            value={exerciseForm.correct_answer}
                            onChange={(e) => setExerciseForm({ ...exerciseForm, correct_answer: e.target.value })}
                            placeholder="Ex: Sannu"
                          />
                        </div>
                      )}

                      {/* Audio Import Section for Listen & Write (Edit mode) */}
                      {exerciseForm.type === 'listen_write' && (
                        <motion.div 
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 border-2 border-pink-500/40"
                        >
                          <label className="text-sm font-bold flex items-center gap-2 mb-3 text-pink-600">
                            <Headphones className="w-5 h-5" />
                            📁 Importer un Audio (Obligatoire)
                          </label>
                          
                          {exerciseForm.audio_url ? (
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 p-3 bg-background/80 rounded-xl">
                                <Play className="w-4 h-4 text-pink-500" />
                                <audio src={exerciseForm.audio_url} controls className="flex-1 h-8" />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={onRemoveAudio}
                                  className="flex-1 border-red-500/30 text-red-500 hover:bg-red-500/10"
                                >
                                  <X className="w-4 h-4 mr-2" />
                                  Supprimer
                                </Button>
                                <label className="flex-1">
                                  <input
                                    type="file"
                                    accept="audio/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        await onFileUpload(file);
                                      }
                                    }}
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isUploading}
                                    className="w-full border-pink-500/30 text-pink-500 hover:bg-pink-500/10"
                                    asChild
                                  >
                                    <span>
                                      <RefreshCw className="w-4 h-4 mr-2" />
                                      Remplacer
                                    </span>
                                  </Button>
                                </label>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-4">
                              {isUploading ? (
                                <div className="flex items-center justify-center gap-2">
                                  <Loader2 className="w-5 h-5 animate-spin text-pink-500" />
                                  <span className="text-sm text-muted-foreground">Upload en cours...</span>
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  <label className="cursor-pointer">
                                    <input
                                      type="file"
                                      accept="audio/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          await onFileUpload(file);
                                        }
                                      }}
                                    />
                                    <div className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white px-6 py-3 rounded-full w-full flex items-center justify-center gap-2 transition-all">
                                      <Upload className="w-5 h-5" />
                                      📁 Importer un fichier audio
                                    </div>
                                  </label>
                                  <p className="text-xs text-muted-foreground text-center">
                                    Formats supportés : MP3, WAV, OGG, M4A, AAC
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </motion.div>
                      )}
                      {needsDistractors(exerciseForm.type) && (
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Options incorrectes (distracteurs)
                          </label>
                          <div className="space-y-2">
                            {exerciseForm.distractors.map((distractor, i) => (
                              <Input
                                key={i}
                                value={distractor}
                                onChange={(e) => updateDistractor(i, e.target.value)}
                                placeholder={`Option ${i + 1}`}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex justify-end gap-2 pt-2">
                        <Button variant="outline" onClick={onCancelEditExercise}>
                          Annuler
                        </Button>
                        <Button 
                          onClick={() => onUpdateExercise(exercise.id)}
                          disabled={isUpdatingExercise}
                          className="bg-amber-500 hover:bg-amber-600"
                        >
                          {isUpdatingExercise ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Save className="w-4 h-4 mr-2" />
                              Enregistrer
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div 
                      key={exercise.id}
                      className="p-3 bg-muted/50 rounded-xl flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg">{EXERCISE_TYPE_ICONS[exercise.type as ExerciseType] || '📝'}</span>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            {EXERCISE_TYPE_LABELS[exercise.type as ExerciseType] || exercise.type}
                          </p>
                          <p className="font-medium text-sm">{exercise.prompt}</p>
                          <p className="text-xs text-primary mt-1">
                            Réponse: {exercise.type === 'true_false' 
                              ? (exercise.correct_answer === 'true' ? '✅ VRAI' : '❌ FAUX')
                              : exercise.correct_answer}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-amber-600 hover:text-amber-700 hover:bg-amber-100"
                          onClick={() => onStartEditExercise(exercise)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => onDeleteExercise(exercise.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )
                ))}

                {exercises?.length === 0 && !isAddingExercise && !editingExercise && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Aucun exercice. Cliquez sur "Ajouter un exercice" pour commencer.
                  </p>
                )}
              </div>

              {/* Add Exercise Form */}
              {isAddingExercise ? (
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-4">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Nouvel exercice
                  </h4>

                  {/* Exercise Type */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Type d'exercice</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {EXERCISE_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setExerciseForm({ ...exerciseForm, type })}
                          className={`p-2 rounded-lg border-2 transition-all text-center ${
                            exerciseForm.type === type
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <span className="text-lg block">{EXERCISE_TYPE_ICONS[type]}</span>
                          <span className="text-xs">{EXERCISE_TYPE_LABELS[type]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Prompt */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Question / Prompt *</label>
                    <Textarea
                      value={exerciseForm.prompt}
                      onChange={(e) => setExerciseForm({ ...exerciseForm, prompt: e.target.value })}
                      placeholder="Ex: Comment dit-on 'Bonjour' en Hausa ?"
                      className="min-h-[80px]"
                    />
                  </div>

                  {/* Correct Answer - adapté pour Vrai/Faux */}
                  {exerciseForm.type === 'true_false' ? (
                    <div>
                      <label className="block text-sm font-medium mb-2">Cette affirmation est:</label>
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          type="button"
                          variant={exerciseForm.correct_answer === 'true' ? 'default' : 'outline'}
                          onClick={() => setExerciseForm({ ...exerciseForm, correct_answer: 'true' })}
                          className={`h-14 text-lg ${exerciseForm.correct_answer === 'true' ? 'bg-green-500 hover:bg-green-600' : ''}`}
                        >
                          <Check className="w-5 h-5 mr-2" />
                          VRAI
                        </Button>
                        <Button
                          type="button"
                          variant={exerciseForm.correct_answer === 'false' ? 'default' : 'outline'}
                          onClick={() => setExerciseForm({ ...exerciseForm, correct_answer: 'false' })}
                          className={`h-14 text-lg ${exerciseForm.correct_answer === 'false' ? 'bg-red-500 hover:bg-red-600' : ''}`}
                        >
                          <X className="w-5 h-5 mr-2" />
                          FAUX
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium mb-2">Réponse correcte *</label>
                      <Input
                        value={exerciseForm.correct_answer}
                        onChange={(e) => setExerciseForm({ ...exerciseForm, correct_answer: e.target.value })}
                        placeholder="Ex: Sannu"
                      />
                    </div>
                  )}

                  {/* Audio Import Section for Listen & Write */}
                  {exerciseForm.type === 'listen_write' && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 border-2 border-pink-500/40"
                    >
                      <label className="text-sm font-bold flex items-center gap-2 mb-3 text-pink-600">
                        <Headphones className="w-5 h-5" />
                        📁 Importer un Audio (Obligatoire)
                      </label>
                      
                      {exerciseForm.audio_url ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 p-3 bg-background/80 rounded-xl">
                            <Play className="w-4 h-4 text-pink-500" />
                            <audio src={exerciseForm.audio_url} controls className="flex-1 h-8" />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={onRemoveAudio}
                              className="flex-1 border-red-500/30 text-red-500 hover:bg-red-500/10"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Supprimer
                            </Button>
                            <label className="flex-1">
                              <input
                                type="file"
                                accept="audio/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    await onFileUpload(file);
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isUploading}
                                className="w-full border-pink-500/30 text-pink-500 hover:bg-pink-500/10"
                                asChild
                              >
                                <span>
                                  <RefreshCw className="w-4 h-4 mr-2" />
                                  Remplacer
                                </span>
                              </Button>
                            </label>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          {isUploading ? (
                            <div className="flex items-center justify-center gap-2">
                              <Loader2 className="w-5 h-5 animate-spin text-pink-500" />
                              <span className="text-sm text-muted-foreground">Upload en cours...</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <label className="cursor-pointer">
                                <input
                                  type="file"
                                  accept="audio/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      await onFileUpload(file);
                                    }
                                  }}
                                />
                                <div className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white px-6 py-3 rounded-full w-full flex items-center justify-center gap-2 transition-all">
                                  <Upload className="w-5 h-5" />
                                  📁 Importer un fichier audio
                                </div>
                              </label>
                              <p className="text-xs text-muted-foreground text-center">
                                Formats supportés : MP3, WAV, OGG, M4A, AAC
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Distractors (for MCQ) */}
                  {needsDistractors(exerciseForm.type) && (
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Options incorrectes (distracteurs)
                      </label>
                      <div className="space-y-2">
                        {exerciseForm.distractors.map((distractor, i) => (
                          <Input
                            key={i}
                            value={distractor}
                            onChange={(e) => updateDistractor(i, e.target.value)}
                            placeholder={`Option ${i + 1}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={onCancelAddExercise}>
                      Annuler
                    </Button>
                    <Button 
                      onClick={onAddExercise}
                      disabled={isCreatingExercise}
                    >
                      {isCreatingExercise ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Enregistrer
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button 
                  onClick={onStartAddExercise}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter un exercice
                </Button>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
