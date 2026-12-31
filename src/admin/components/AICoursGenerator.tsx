import { useState } from 'react';
import { useGenerateCourse } from '@/hooks/useGenerateCourse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LANGUAGES, LEVELS, LanguageCode } from '@/types/database';
import { Loader2, Sparkles, Wand2, Eye } from 'lucide-react';
import CoursePreviewModal from './CoursePreviewModal';

type LevelType = typeof LEVELS[number];

interface AICoursGeneratorProps {
  onSuccess: () => void;
}

interface GeneratedContent {
  description: string;
  lessons: {
    title: string;
    exercises: {
      type: string;
      prompt: string;
      correct_answer: string;
      distractors: string[];
    }[];
  }[];
}

export default function AICoursGenerator({ onSuccess }: AICoursGeneratorProps) {
  const [title, setTitle] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState<LanguageCode>('fr');
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>('ha');
  const [level, setLevel] = useState<LevelType>(LEVELS[0]);
  const [contentText, setContentText] = useState('');
  
  // Preview state
  const [showPreview, setShowPreview] = useState(false);
  const [previewContent, setPreviewContent] = useState<GeneratedContent | null>(null);
  const [exerciseTypes, setExerciseTypes] = useState<Record<string, number>>({});

  const { previewCourse, saveCourse, isGenerating, isSaving } = useGenerateCourse();

  const handlePreview = async () => {
    if (!title.trim() || !contentText.trim()) return;

    const result = await previewCourse({
      courseTitle: title,
      sourceLanguage,
      targetLanguage,
      level,
      contentText,
    });

    if (result) {
      setPreviewContent(result.content);
      setExerciseTypes(result.exerciseTypes);
      setShowPreview(true);
    }
  };

  const handleConfirmSave = async () => {
    const success = await saveCourse({
      courseTitle: title,
      sourceLanguage,
      targetLanguage,
      level,
      contentText,
    });

    if (success) {
      setTitle('');
      setContentText('');
      setShowPreview(false);
      setPreviewContent(null);
      onSuccess();
    }
  };

  const handleClosePreview = () => {
    setShowPreview(false);
  };

  return (
    <>
      <Card className="max-w-2xl mx-auto animate-fade-in border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="w-6 h-6 text-primary" />
            Génération IA de Cours Complet
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Collez un texte et l'IA créera automatiquement les leçons et exercices (7 types variés)
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Titre du cours</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Les salutations en Hausa"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Langue source (je parle)</label>
                <select
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value as LanguageCode)}
                  className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
                >
                  {Object.entries(LANGUAGES).map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Langue cible (j'apprends)</label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value as LanguageCode)}
                  className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
                >
                  {Object.entries(LANGUAGES).map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Niveau</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as LevelType)}
                className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Contenu source (vocabulaire, phrases, dialogues...)
              </label>
              <Textarea
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Collez ici le texte que l'IA analysera pour créer le cours...

Exemple:
Sannu = Bonjour
Yauwa = Oui
A'a = Non
Nagode = Merci
Ina kwana? = Comment vas-tu?
Lafiya lau = Je vais bien"
                rows={8}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                L'IA créera 3-5 leçons avec des exercices variés : Flashcards, QCM, Vrai/Faux, Reconstruction, Écoute, Paires, Texte à trous
              </p>
            </div>

            <Button 
              onClick={handlePreview} 
              className="w-full" 
              variant="gradient" 
              disabled={isGenerating || !title.trim() || !contentText.trim() || sourceLanguage === targetLanguage}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin mr-2" />
                  Génération en cours...
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 mr-2" />
                  Générer et prévisualiser
                </>
              )}
            </Button>
            
            {sourceLanguage === targetLanguage && (
              <p className="text-xs text-destructive text-center">
                La langue source et cible doivent être différentes
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <CoursePreviewModal
        isOpen={showPreview}
        onClose={handleClosePreview}
        onConfirm={handleConfirmSave}
        isConfirming={isSaving}
        content={previewContent}
        courseTitle={title}
        exerciseTypes={exerciseTypes}
      />
    </>
  );
}
