import { useState, useEffect } from 'react';
import { useCreateCourse } from '@/hooks/useCourses';
import { useLanguages } from '@/hooks/useLanguages';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LEVELS, EXERCISE_TYPES, EXERCISE_TYPE_LABELS, EXERCISE_TYPE_ICONS } from '@/types/database';
import { Loader2, Globe } from 'lucide-react';

type LevelType = typeof LEVELS[number];
type ExerciseType = typeof EXERCISE_TYPES[number];

interface CourseFormProps {
  onSuccess: () => void;
}

export default function CourseForm({ onSuccess }: CourseFormProps) {
  const [title, setTitle] = useState('');
  const [languageCode, setLanguageCode] = useState<string>('');
  const [sourceLanguage, setSourceLanguage] = useState<string>('');
  const [level, setLevel] = useState<LevelType>(LEVELS[0]);
  const [description, setDescription] = useState('');
  const [exerciseType, setExerciseType] = useState<ExerciseType>('multiple_choice');

  const { data: languages, isLoading: languagesLoading } = useLanguages();
  const createCourse = useCreateCourse();

  const activeLanguages = languages?.filter(l => l.is_active) || [];

  // Set default languages when the admin-managed list loads
  useEffect(() => {
    const firstActiveLanguage = languages?.find(language => language.is_active);
    if (firstActiveLanguage) {
      setLanguageCode(current => current || firstActiveLanguage.code);
      setSourceLanguage(current => current || firstActiveLanguage.code);
    }
  }, [languages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !languageCode || !sourceLanguage) return;

    await createCourse.mutateAsync({
      title,
      language_code: languageCode,
      source_language: sourceLanguage,
      level,
      description: description || null,
    });

    onSuccess();
  };

  return (
    <Card className="max-w-xl mx-auto animate-fade-in">
      <CardHeader>
        <CardTitle>Créer un nouveau cours</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Titre du cours</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Introduction au Hausa"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Langue source
            </label>
            {languagesLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement des langues...
              </div>
            ) : activeLanguages.length === 0 ? (
              <div className="text-sm text-muted-foreground bg-muted p-3 rounded-xl">
                Aucune langue active. Ajoutez des langues dans l'onglet "Langues".
              </div>
            ) : (
              <select
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
                required
              >
                {activeLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag_emoji || '🏳️'} {lang.name} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Langue à apprendre
            </label>
            {languagesLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement des langues...
              </div>
            ) : activeLanguages.length === 0 ? (
              <div className="text-sm text-muted-foreground bg-muted p-3 rounded-xl">
                Aucune langue active. Ajoutez des langues dans l'onglet "Langues".
              </div>
            ) : (
              <select
                value={languageCode}
                onChange={(e) => setLanguageCode(e.target.value)}
                className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
                required
              >
                {activeLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag_emoji || '🏳️'} {lang.name} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
            )}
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
            <label className="block text-sm font-medium mb-2">Type d'exercice par défaut</label>
            <div className="grid grid-cols-2 gap-2">
              {EXERCISE_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setExerciseType(type)}
                  className={`p-3 rounded-xl border-2 transition-all text-left ${
                    exerciseType === type
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{EXERCISE_TYPE_ICONS[type]}</span>
                    <span className="text-sm font-medium">{EXERCISE_TYPE_LABELS[type]}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description (optionnel)</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez le cours..."
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            variant="gradient" 
            disabled={createCourse.isPending || !languageCode}
          >
            {createCourse.isPending ? (
              <>
                <Loader2 className="animate-spin" />
                Création...
              </>
            ) : (
              'Créer le cours'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
