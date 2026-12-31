import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCreateCourse } from '@/hooks/useCourses';
import { useLanguages } from '@/hooks/useLanguages';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LEVELS } from '@/types/database';
import { 
  Loader2, 
  Globe, 
  ArrowRight, 
  ArrowLeft, 
  BookOpen, 
  GraduationCap,
  Check,
  Sparkles
} from 'lucide-react';

type LevelType = typeof LEVELS[number];

interface CourseCreationWizardProps {
  onSuccess: (courseId: string) => void;
  onCancel: () => void;
}

export default function CourseCreationWizard({ onSuccess, onCancel }: CourseCreationWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState<string>('fr');
  const [targetLanguage, setTargetLanguage] = useState<string>('');
  const [level, setLevel] = useState<LevelType>(LEVELS[0]);
  const [description, setDescription] = useState('');

  const { data: languages, isLoading: languagesLoading } = useLanguages();
  const createCourse = useCreateCourse();

  const activeLanguages = languages?.filter(l => l.is_active) || [];

  // Set default target language when languages load
  useEffect(() => {
    if (activeLanguages.length > 0 && !targetLanguage) {
      const firstTarget = activeLanguages.find(l => l.code !== sourceLanguage);
      if (firstTarget) {
        setTargetLanguage(firstTarget.code);
      }
    }
  }, [activeLanguages, sourceLanguage, targetLanguage]);

  const handleSubmit = async () => {
    if (!title.trim() || !targetLanguage || !sourceLanguage) return;

    const course = await createCourse.mutateAsync({
      title,
      language_code: targetLanguage,
      source_language: sourceLanguage,
      level,
      description: description || null,
    });

    if (course) {
      onSuccess(course.id);
    }
  };

  const canProceedStep1 = sourceLanguage && targetLanguage && sourceLanguage !== targetLanguage;
  const canProceedStep2 = level;
  const canProceedStep3 = title.trim().length > 0;

  const getSourceLangName = () => {
    const lang = activeLanguages.find(l => l.code === sourceLanguage);
    return lang ? `${lang.flag_emoji || '🌍'} ${lang.name}` : sourceLanguage;
  };

  const getTargetLangName = () => {
    const lang = activeLanguages.find(l => l.code === targetLanguage);
    return lang ? `${lang.flag_emoji || '🌍'} ${lang.name}` : targetLanguage;
  };

  const filteredTargetLanguages = activeLanguages.filter(l => l.code !== sourceLanguage);

  if (languagesLoading) {
    return (
      <Card className="max-w-2xl mx-auto animate-fade-in">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto animate-fade-in overflow-hidden">
      {/* Progress Bar */}
      <div className="h-2 bg-muted">
        <motion.div 
          className="h-full bg-primary"
          initial={{ width: '33%' }}
          animate={{ width: step === 1 ? '33%' : step === 2 ? '66%' : '100%' }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Créer un nouveau cours
            </CardTitle>
            <CardDescription>
              Étape {step} sur 3
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div 
                key={s}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  s < step 
                    ? 'bg-primary text-primary-foreground' 
                    : s === step 
                      ? 'bg-primary/20 text-primary border-2 border-primary' 
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {s < step ? <Check className="w-4 h-4" /> : s}
              </div>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <AnimatePresence mode="wait">
          {/* Step 1: Language Selection */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center p-6 bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl">
                <Globe className="w-12 h-12 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Configuration linguistique</h3>
                <p className="text-muted-foreground">
                  Définissez les langues source et cible de votre cours
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Source Language */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-foreground">
                    🗣️ Langue de l'apprenant
                  </label>
                  <p className="text-xs text-muted-foreground -mt-2">
                    L'utilisateur parle cette langue
                  </p>
                  <div className="space-y-2">
                    {activeLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setSourceLanguage(lang.code)}
                        className={`w-full p-3 rounded-xl border-2 transition-all text-left flex items-center gap-3 ${
                          sourceLanguage === lang.code
                            ? 'border-primary bg-primary/10 shadow-md'
                            : 'border-border hover:border-primary/50 hover:bg-accent/50'
                        }`}
                      >
                        <span className="text-2xl">{lang.flag_emoji || '🌍'}</span>
                        <div>
                          <p className="font-medium">{lang.name}</p>
                          <p className="text-xs text-muted-foreground">{lang.code.toUpperCase()}</p>
                        </div>
                        {sourceLanguage === lang.code && (
                          <Check className="w-5 h-5 text-primary ml-auto" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Target Language */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-foreground">
                    🎯 Langue à apprendre
                  </label>
                  <p className="text-xs text-muted-foreground -mt-2">
                    L'utilisateur veut apprendre cette langue
                  </p>
                  <div className="space-y-2">
                    {filteredTargetLanguages.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-4 bg-muted rounded-xl text-center">
                        Sélectionnez d'abord la langue source
                      </p>
                    ) : (
                      filteredTargetLanguages.map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => setTargetLanguage(lang.code)}
                          className={`w-full p-3 rounded-xl border-2 transition-all text-left flex items-center gap-3 ${
                            targetLanguage === lang.code
                              ? 'border-primary bg-primary/10 shadow-md'
                              : 'border-border hover:border-primary/50 hover:bg-accent/50'
                          }`}
                        >
                          <span className="text-2xl">{lang.flag_emoji || '🌍'}</span>
                          <div>
                            <p className="font-medium">{lang.name}</p>
                            <p className="text-xs text-muted-foreground">{lang.code.toUpperCase()}</p>
                          </div>
                          {targetLanguage === lang.code && (
                            <Check className="w-5 h-5 text-primary ml-auto" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Summary */}
              {canProceedStep1 && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-primary/5 border border-primary/20 rounded-xl text-center"
                >
                  <p className="text-sm font-medium">
                    <span className="text-muted-foreground">Ce cours permettra d'apprendre</span>{' '}
                    <span className="text-primary font-bold">{getTargetLangName()}</span>{' '}
                    <span className="text-muted-foreground">pour les locuteurs de</span>{' '}
                    <span className="text-primary font-bold">{getSourceLangName()}</span>
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Step 2: Level Selection */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center p-6 bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl">
                <GraduationCap className="w-12 h-12 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Niveau du cours</h3>
                <p className="text-muted-foreground">
                  Sélectionnez le niveau de difficulté adapté
                </p>
              </div>

              <div className="grid gap-4">
                {LEVELS.map((l) => {
                  const levelConfig = {
                    'débutant': { icon: '🌱', desc: 'Pour les personnes qui découvrent la langue', color: 'text-green-500' },
                    'intermédiaire': { icon: '🌿', desc: 'Pour ceux qui connaissent les bases', color: 'text-amber-500' },
                    'avancé': { icon: '🌳', desc: 'Pour les apprenants expérimentés', color: 'text-red-500' },
                  };
                  const config = levelConfig[l] || { icon: '📚', desc: '', color: 'text-primary' };
                  
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLevel(l)}
                      className={`p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4 ${
                        level === l
                          ? 'border-primary bg-primary/10 shadow-md'
                          : 'border-border hover:border-primary/50 hover:bg-accent/50'
                      }`}
                    >
                      <span className="text-3xl">{config.icon}</span>
                      <div className="flex-1">
                        <p className="font-semibold capitalize">{l}</p>
                        <p className="text-sm text-muted-foreground">{config.desc}</p>
                      </div>
                      {level === l && (
                        <Check className="w-6 h-6 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Step 3: Course Details */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center p-6 bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl">
                <Sparkles className="w-12 h-12 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Détails du cours</h3>
                <p className="text-muted-foreground">
                  Donnez un nom et une description à votre cours
                </p>
              </div>

              {/* Summary Badge */}
              <div className="flex flex-wrap gap-2 justify-center">
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                  {getSourceLangName()} → {getTargetLangName()}
                </span>
                <span className="px-3 py-1 bg-accent/20 text-accent-foreground rounded-full text-sm font-medium capitalize">
                  {level}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Titre du cours *
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Introduction au Hausa"
                    className="h-12 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Description (optionnel)
                  </label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Décrivez le contenu et les objectifs du cours..."
                    className="min-h-[100px] rounded-xl resize-none"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => step === 1 ? onCancel() : setStep((step - 1) as 1 | 2 | 3)}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 1 ? 'Annuler' : 'Retour'}
          </Button>

          {step < 3 ? (
            <Button
              type="button"
              onClick={() => setStep((step + 1) as 1 | 2 | 3)}
              disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
              className="gap-2"
            >
              Suivant
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!canProceedStep3 || createCourse.isPending}
              variant="gradient"
              className="gap-2"
            >
              {createCourse.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Créer le cours
                </>
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
