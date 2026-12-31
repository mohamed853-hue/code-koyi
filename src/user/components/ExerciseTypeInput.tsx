import { motion } from 'framer-motion';
import { 
  Layers, ListChecks, Shuffle, Headphones, ArrowLeftRight, 
  Type, ToggleLeft, Check, X, HelpCircle, Mic, MicOff, RefreshCw, Play, Square
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ExerciseInputProps {
  exerciseType: string;
  sourceText: string;
  targetText: string;
  options?: string[];
  correctAnswer?: boolean;
  sentence?: string;
  blankWord?: string;
  onSourceTextChange: (value: string) => void;
  onTargetTextChange: (value: string) => void;
  onOptionsChange?: (options: string[]) => void;
  onCorrectAnswerChange?: (value: boolean) => void;
  onSentenceChange?: (value: string) => void;
  onBlankWordChange?: (value: string) => void;
  sourceLanguage?: string;
  targetLanguage?: string;
  // Audio props for listen_write type
  audioUrl?: string;
  isRecording?: boolean;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  onRemoveAudio?: () => void;
}

const EXERCISE_CONFIG = {
  flashcard: {
    icon: Layers,
    color: 'from-violet-500 to-purple-600',
    bgColor: 'bg-violet-500/10',
    borderColor: 'border-violet-500/30',
    title: 'Flashcard',
    description: 'L\'apprenant verra le mot source et devra se souvenir de la traduction'
  },
  multiple_choice: {
    icon: ListChecks,
    color: 'from-blue-500 to-cyan-600',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    title: 'Choix Multiples (QCM)',
    description: 'L\'apprenant choisira parmi 4 options'
  },
  sentence_reconstruction: {
    icon: Shuffle,
    color: 'from-amber-500 to-orange-600',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    title: 'Reconstruction de phrase',
    description: 'L\'apprenant réorganisera les mots dans le bon ordre'
  },
  listen_write: {
    icon: Headphones,
    color: 'from-pink-500 to-rose-600',
    bgColor: 'bg-pink-500/10',
    borderColor: 'border-pink-500/30',
    title: 'Écouter & Écrire',
    description: 'L\'apprenant écoutera l\'audio et écrira ce qu\'il entend'
  },
  matching_pairs: {
    icon: ArrowLeftRight,
    color: 'from-emerald-500 to-green-600',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    title: 'Paires Associées',
    description: 'L\'apprenant associera les mots avec leurs traductions'
  },
  fill_blank: {
    icon: Type,
    color: 'from-cyan-500 to-teal-600',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    title: 'Texte à Trous',
    description: 'L\'apprenant complétera le mot manquant dans la phrase'
  },
  true_false: {
    icon: ToggleLeft,
    color: 'from-red-500 to-pink-600',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    title: 'Vrai ou Faux',
    description: 'L\'apprenant déterminera si l\'affirmation est vraie ou fausse'
  }
};

export default function ExerciseTypeInput({
  exerciseType,
  sourceText,
  targetText,
  options = ['', '', ''],
  correctAnswer = true,
  sentence = '',
  blankWord = '',
  onSourceTextChange,
  onTargetTextChange,
  onOptionsChange,
  onCorrectAnswerChange,
  onSentenceChange,
  onBlankWordChange,
  sourceLanguage = 'Français',
  targetLanguage = 'Haoussa',
  audioUrl,
  isRecording = false,
  onStartRecording,
  onStopRecording,
  onRemoveAudio
}: ExerciseInputProps) {
  const config = EXERCISE_CONFIG[exerciseType as keyof typeof EXERCISE_CONFIG] || EXERCISE_CONFIG.flashcard;
  const Icon = config.icon;

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    onOptionsChange?.(newOptions);
  };

  const renderFlashcardInput = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-2"
        >
          <Label className="text-sm font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-500"></span>
            Recto (Question)
          </Label>
          <Input
            value={sourceText}
            onChange={(e) => onSourceTextChange(e.target.value)}
            placeholder={`Mot en ${sourceLanguage}`}
            className="bg-violet-500/5 border-violet-500/20 focus:border-violet-500"
          />
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-2"
        >
          <Label className="text-sm font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-500"></span>
            Verso (Réponse)
          </Label>
          <Input
            value={targetText}
            onChange={(e) => onTargetTextChange(e.target.value)}
            placeholder={`Traduction en ${targetLanguage}`}
            className="bg-purple-500/5 border-purple-500/20 focus:border-purple-500"
          />
        </motion.div>
      </div>
      {/* Preview */}
      {sourceText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-violet-500/30"
        >
          <p className="text-xs text-muted-foreground mb-2">Aperçu de la carte</p>
          <div className="text-center py-4">
            <p className="text-lg font-bold">{sourceText}</p>
            <p className="text-sm text-muted-foreground mt-2">↓</p>
            <p className="text-lg text-primary mt-2">{targetText || '???'}</p>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderMultipleChoiceInput = () => (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-500" />
          Question
        </Label>
        <Input
          value={sourceText}
          onChange={(e) => onSourceTextChange(e.target.value)}
          placeholder="Quelle est la traduction de...?"
          className="bg-blue-500/5 border-blue-500/20 focus:border-blue-500"
        />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-green-500" />
          Bonne réponse
        </Label>
        <Input
          value={targetText}
          onChange={(e) => onTargetTextChange(e.target.value)}
          placeholder="La réponse correcte"
          className="bg-green-500/5 border-green-500/20 focus:border-green-500"
        />
      </motion.div>

      <div className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <X className="w-4 h-4 text-red-500" />
          Mauvaises réponses (distracteurs)
        </Label>
        <div className="grid grid-cols-1 gap-2">
          {options.map((opt, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * (idx + 2) }}
            >
              <Input
                value={opt}
                onChange={(e) => updateOption(idx, e.target.value)}
                placeholder={`Option incorrecte ${idx + 1}`}
                className="bg-red-500/5 border-red-500/20 focus:border-red-500"
              />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Preview */}
      {sourceText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30"
        >
          <p className="text-xs text-muted-foreground mb-3">Aperçu du QCM</p>
          <p className="text-center font-semibold mb-4">{sourceText}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-lg bg-green-500/20 border border-green-500/30 text-center text-sm">
              {targetText || 'Bonne réponse'}
            </div>
            {options.slice(0, 3).map((opt, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-muted border border-border text-center text-sm">
                {opt || `Option ${idx + 2}`}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderSentenceReconstructionInput = () => (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Shuffle className="w-4 h-4 text-amber-500" />
          Phrase à reconstruire
        </Label>
        <Textarea
          value={sourceText}
          onChange={(e) => onSourceTextChange(e.target.value)}
          placeholder="La phrase correcte que l'apprenant doit reconstruire"
          className="bg-amber-500/5 border-amber-500/20 focus:border-amber-500"
        />
        <p className="text-xs text-muted-foreground">Les mots seront mélangés automatiquement</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <Label className="text-sm font-medium">Traduction (aide)</Label>
        <Input
          value={targetText}
          onChange={(e) => onTargetTextChange(e.target.value)}
          placeholder="Traduction de la phrase"
          className="bg-orange-500/5 border-orange-500/20 focus:border-orange-500"
        />
      </motion.div>

      {/* Preview */}
      {sourceText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30"
        >
          <p className="text-xs text-muted-foreground mb-3">Aperçu - Mots mélangés</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {sourceText.split(' ').sort(() => Math.random() - 0.5).map((word, idx) => (
              <span key={idx} className="px-3 py-1.5 bg-amber-500/20 rounded-lg text-sm font-medium">
                {word}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderListenWriteInput = () => (
    <div className="space-y-4">
      {/* Audio Recording Section - Highlighted */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }} 
        animate={{ opacity: 1, y: 0 }}
        className="p-4 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 border-2 border-pink-500/40"
      >
        <Label className="text-sm font-bold flex items-center gap-2 mb-3 text-pink-600">
          <Mic className="w-5 h-5" />
          🎙️ Enregistrement Audio (Obligatoire)
        </Label>
        
        {audioUrl ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 bg-background/80 rounded-xl">
              <Play className="w-4 h-4 text-pink-500" />
              <audio src={audioUrl} controls className="flex-1 h-8" />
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onStartRecording}
                className="flex-1 border-pink-500/30 text-pink-500 hover:bg-pink-500/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Remplacer
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            {isRecording ? (
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                <Button
                  type="button"
                  onClick={onStopRecording}
                  className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-full"
                >
                  <Square className="w-5 h-5 mr-2 fill-current" />
                  Arrêter l'enregistrement
                </Button>
                <p className="text-xs text-red-500 mt-2 animate-pulse">🔴 Enregistrement en cours...</p>
              </motion.div>
            ) : (
              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={onStartRecording}
                  className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white px-6 py-3 rounded-full"
                >
                  <Mic className="w-5 h-5 mr-2" />
                  Enregistrer l'audio
                </Button>
                <p className="text-xs text-muted-foreground">
                  Cliquez pour enregistrer le mot/phrase à écouter
                </p>
              </div>
            )}
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Headphones className="w-4 h-4 text-pink-500" />
          Texte à écouter (sera lu en audio)
        </Label>
        <Textarea
          value={sourceText}
          onChange={(e) => onSourceTextChange(e.target.value)}
          placeholder="Le texte que l'apprenant entendra"
          className="bg-pink-500/5 border-pink-500/20 focus:border-pink-500"
        />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-2">
        <Label className="text-sm font-medium">Réponse attendue</Label>
        <Input
          value={targetText}
          onChange={(e) => onTargetTextChange(e.target.value)}
          placeholder="Ce que l'apprenant doit écrire"
          className="bg-rose-500/5 border-rose-500/20 focus:border-rose-500"
        />
      </motion.div>

      {/* Preview */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mt-4 p-4 rounded-xl bg-gradient-to-br from-pink-500/10 to-rose-500/10 border border-pink-500/20"
      >
        <p className="text-xs text-muted-foreground mb-3">Aperçu de l'exercice</p>
        <div className="text-center py-4">
          <div className={cn(
            "w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3",
            audioUrl ? "bg-green-500/20" : "bg-pink-500/20"
          )}>
            {audioUrl ? (
              <Check className="w-8 h-8 text-green-500" />
            ) : (
              <Headphones className="w-8 h-8 text-pink-500" />
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {audioUrl ? "✅ Audio enregistré" : "⚠️ Audio non enregistré"}
          </p>
          {sourceText && (
            <p className="text-xs text-muted-foreground mt-2">
              Texte: "{sourceText}"
            </p>
          )}
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Réponse: {targetText || '_____________'}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );

  const renderMatchingPairsInput = () => (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          Mot source
        </Label>
        <Input
          value={sourceText}
          onChange={(e) => onSourceTextChange(e.target.value)}
          placeholder={`Mot en ${sourceLanguage}`}
          className="bg-emerald-500/5 border-emerald-500/20 focus:border-emerald-500"
        />
      </motion.div>

      <div className="flex justify-center">
        <ArrowLeftRight className="w-6 h-6 text-emerald-500" />
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          Mot cible (paire)
        </Label>
        <Input
          value={targetText}
          onChange={(e) => onTargetTextChange(e.target.value)}
          placeholder={`Traduction en ${targetLanguage}`}
          className="bg-green-500/5 border-green-500/20 focus:border-green-500"
        />
      </motion.div>

      {/* Preview */}
      {sourceText && targetText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/30"
        >
          <p className="text-xs text-muted-foreground mb-3">Aperçu de la paire</p>
          <div className="flex items-center justify-center gap-4">
            <div className="px-4 py-2 bg-emerald-500/20 rounded-lg font-medium">
              {sourceText}
            </div>
            <ArrowLeftRight className="w-5 h-5 text-emerald-500" />
            <div className="px-4 py-2 bg-green-500/20 rounded-lg font-medium">
              {targetText}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderFillBlankInput = () => (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Type className="w-4 h-4 text-cyan-500" />
          Phrase complète
        </Label>
        <Textarea
          value={sentence || sourceText}
          onChange={(e) => {
            onSentenceChange?.(e.target.value);
            onSourceTextChange(e.target.value);
          }}
          placeholder="La phrase avec le mot à trouver. Ex: Je mange une ___"
          className="bg-cyan-500/5 border-cyan-500/20 focus:border-cyan-500"
        />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-teal-500" />
          Mot à trouver (réponse)
        </Label>
        <Input
          value={blankWord || targetText}
          onChange={(e) => {
            onBlankWordChange?.(e.target.value);
            onTargetTextChange(e.target.value);
          }}
          placeholder="Le mot manquant"
          className="bg-teal-500/5 border-teal-500/20 focus:border-teal-500"
        />
      </motion.div>

      {/* Preview */}
      {sourceText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-500/30"
        >
          <p className="text-xs text-muted-foreground mb-3">Aperçu du texte à trous</p>
          <div className="text-center py-4">
            <p className="text-lg">
              {sourceText.includes('___') 
                ? sourceText 
                : sourceText.replace(targetText, '______')
              }
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Réponse:</span>
              <span className="font-bold text-teal-500">{targetText || '???'}</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderTrueFalseInput = () => (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-red-500" />
          Affirmation
        </Label>
        <Textarea
          value={sourceText}
          onChange={(e) => onSourceTextChange(e.target.value)}
          placeholder="L'affirmation que l'apprenant doit juger vraie ou fausse"
          className="bg-red-500/5 border-red-500/20 focus:border-red-500"
        />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <Label className="text-sm font-medium">Cette affirmation est:</Label>
        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant={correctAnswer === true ? 'default' : 'outline'}
            onClick={() => {
              onCorrectAnswerChange?.(true);
              onTargetTextChange('true');
            }}
            className={cn(
              "h-16 text-lg transition-all",
              correctAnswer === true && "bg-green-500 hover:bg-green-600 ring-2 ring-green-500/50"
            )}
          >
            <Check className="w-6 h-6 mr-2" />
            VRAI
          </Button>
          <Button
            type="button"
            variant={correctAnswer === false ? 'default' : 'outline'}
            onClick={() => {
              onCorrectAnswerChange?.(false);
              onTargetTextChange('false');
            }}
            className={cn(
              "h-16 text-lg transition-all",
              correctAnswer === false && "bg-red-500 hover:bg-red-600 ring-2 ring-red-500/50"
            )}
          >
            <X className="w-6 h-6 mr-2" />
            FAUX
          </Button>
        </div>
      </motion.div>

      {/* Preview */}
      {sourceText && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={cn(
            "mt-4 p-4 rounded-xl border",
            correctAnswer 
              ? "bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-green-500/30"
              : "bg-gradient-to-br from-red-500/20 to-pink-500/20 border-red-500/30"
          )}
        >
          <p className="text-xs text-muted-foreground mb-3">Aperçu</p>
          <div className="text-center py-4">
            <p className="text-lg font-medium mb-4">{sourceText}</p>
            <div className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-lg",
              correctAnswer ? "bg-green-500/20" : "bg-red-500/20"
            )}>
              {correctAnswer ? (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="font-bold text-green-500">VRAI</span>
                </>
              ) : (
                <>
                  <X className="w-5 h-5 text-red-500" />
                  <span className="font-bold text-red-500">FAUX</span>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderInput = () => {
    switch (exerciseType) {
      case 'flashcard':
        return renderFlashcardInput();
      case 'multiple_choice':
        return renderMultipleChoiceInput();
      case 'sentence_reconstruction':
        return renderSentenceReconstructionInput();
      case 'listen_write':
        return renderListenWriteInput();
      case 'matching_pairs':
        return renderMatchingPairsInput();
      case 'fill_blank':
        return renderFillBlankInput();
      case 'true_false':
        return renderTrueFalseInput();
      default:
        return renderFlashcardInput();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-2xl border-2 p-4 transition-all",
        config.bgColor,
        config.borderColor
      )}
    >
      {/* Header */}
      <div className={cn(
        "flex items-center gap-3 mb-4 pb-3 border-b",
        config.borderColor
      )}>
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br",
          config.color
        )}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold">{config.title}</h3>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
      </div>

      {/* Dynamic Input */}
      {renderInput()}
    </motion.div>
  );
}
