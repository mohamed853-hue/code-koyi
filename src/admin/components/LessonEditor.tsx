import { useState } from 'react';
import { useLesson } from '@/hooks/useLessons';
import { useCourse } from '@/hooks/useCourses';
import { useExercises, useCreateExercise } from '@/hooks/useExercises';
import { useAIGeneration } from '@/hooks/useAIGeneration';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EXERCISE_TYPES, EXERCISE_TYPE_LABELS } from '@/types/database';
import { Loader2, ArrowLeft, Sparkles, Mic, Square, Play, Upload, Trash2 } from 'lucide-react';

type ExerciseType = typeof EXERCISE_TYPES[number];

interface LessonEditorProps {
  courseId: string;
  lessonId: string;
  onBack: () => void;
}

export default function LessonEditor({ courseId, lessonId, onBack }: LessonEditorProps) {
  const { data: lesson } = useLesson(lessonId);
  const { data: course } = useCourse(courseId);
  const { data: exercises, isLoading } = useExercises(lessonId);
  const createExercise = useCreateExercise();
  const { generateContent, isGenerating } = useAIGeneration();
  const { isRecording, audioUrl, isUploading, startRecording, stopRecording, uploadAudio, clearRecording } = useAudioRecorder();

  const [topic, setTopic] = useState('');
  const [exerciseType, setExerciseType] = useState<ExerciseType>(EXERCISE_TYPES[0]);
  const [prompt, setPrompt] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [distractors, setDistractors] = useState(['', '', '']);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic || !course) return;
    
    const content = await generateContent(topic, course.language_code, exerciseType);
    if (content) {
      setPrompt(content.prompt);
      setCorrectAnswer(content.correct_answer);
      setDistractors(content.distractors.slice(0, 3));
    }
  };

  const handleUploadAudio = async () => {
    const url = await uploadAudio(`lesson_${lessonId}_${Date.now()}.webm`);
    if (url) {
      setUploadedAudioUrl(url);
      clearRecording();
    }
  };

  const handleSaveExercise = async () => {
    if (!prompt || !correctAnswer) return;
    
    await createExercise.mutateAsync({
      lesson_id: lessonId,
      type: exerciseType,
      prompt,
      correct_answer: correctAnswer,
      distractors: distractors.filter(d => d.trim()),
      audio_url: uploadedAudioUrl,
    });

    // Reset form
    setPrompt('');
    setCorrectAnswer('');
    setDistractors(['', '', '']);
    setUploadedAudioUrl(null);
    setTopic('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Retour aux cours
      </Button>

      <div className="flex items-center gap-2 mb-6">
        <h2 className="text-2xl font-bold">{lesson?.title || 'Chargement...'}</h2>
        {course && <span className="text-muted-foreground">({course.title})</span>}
      </div>

      {/* AI Generation Section */}
      <Card className="border-primary/20 bg-gradient-to-r from-koyi-emerald-light to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Génération IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Input
              placeholder="Thème (ex: les salutations)"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="flex-1"
            />
            <select
              value={exerciseType}
              onChange={(e) => setExerciseType(e.target.value as ExerciseType)}
              className="h-11 rounded-2xl border-2 border-input bg-background px-4"
            >
              {EXERCISE_TYPES.map((t) => (
                <option key={t} value={t}>{EXERCISE_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>
          <Button onClick={handleGenerate} disabled={isGenerating || !topic} variant="gradient">
            {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Générer avec Gemini
          </Button>
        </CardContent>
      </Card>

      {/* Exercise Form */}
      <Card>
        <CardHeader>
          <CardTitle>Nouvel Exercice</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Question / Prompt</label>
            <Input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ex: Comment dit-on bonjour ?" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Réponse correcte</label>
            <Input value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} placeholder="La bonne réponse" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Distracteurs</label>
            <div className="space-y-2">
              {distractors.map((d, i) => (
                <Input
                  key={i}
                  value={d}
                  onChange={(e) => {
                    const newD = [...distractors];
                    newD[i] = e.target.value;
                    setDistractors(newD);
                  }}
                  placeholder={`Option ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Audio Recording */}
          <div>
            <label className="block text-sm font-medium mb-2">Audio (optionnel)</label>
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <Button variant="outline" onClick={startRecording}>
                  <Mic className="w-4 h-4" /> Enregistrer
                </Button>
              ) : (
                <Button variant="recording" onClick={stopRecording}>
                  <Square className="w-4 h-4" /> Arrêter
                </Button>
              )}
              
              {audioUrl && (
                <>
                  <audio src={audioUrl} controls className="h-10" />
                  <Button variant="accent" onClick={handleUploadAudio} disabled={isUploading}>
                    {isUploading ? <Loader2 className="animate-spin" /> : <Upload className="w-4 h-4" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={clearRecording}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
              
              {uploadedAudioUrl && <span className="text-sm text-primary">Audio prêt</span>}
            </div>
          </div>

          <Button onClick={handleSaveExercise} disabled={createExercise.isPending || !prompt || !correctAnswer} className="w-full">
            {createExercise.isPending ? <Loader2 className="animate-spin" /> : 'Enregistrer l\'exercice'}
          </Button>
        </CardContent>
      </Card>

      {/* Existing Exercises */}
      <Card>
        <CardHeader>
          <CardTitle>Exercices ({exercises?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : exercises && exercises.length > 0 ? (
            <div className="space-y-2">
              {exercises.map((ex) => (
                <div key={ex.id} className="p-3 bg-muted rounded-xl flex justify-between">
                  <div>
                    <p className="font-medium">{ex.prompt}</p>
                    <p className="text-sm text-muted-foreground">Réponse: {ex.correct_answer}</p>
                  </div>
                  {ex.audio_url && <Play className="w-4 h-4 text-primary" />}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">Aucun exercice</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
