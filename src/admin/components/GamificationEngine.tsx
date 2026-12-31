import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { useBadges, useCreateBadge, useDeleteBadge } from '@/hooks/useBadges';
import { useGamificationSettings, useSaveGamificationSettings, GamificationSettings, DayBonus, WeeklySchedule } from '@/admin/hooks/useGamificationSettings';
import { Zap, Flame, Target, Trophy, Plus, Trash2, Star, Heart, Gem, Crown, Shield, Save, Loader2, Calendar, Gift, Swords, Sparkles, Users } from 'lucide-react';
import { toast } from 'sonner';

const EMOJI_OPTIONS = ['🏆', '⭐', '🔥', '💎', '🎯', '🚀', '👑', '💪', '🌟', '🎖️', '🥇', '🥈', '🥉'];
const COLOR_OPTIONS = ['#10b981', '#f97316', '#8b5cf6', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f59e0b'];
const CONDITION_TYPES = [
  { value: 'lessons_completed', label: 'Leçons terminées' },
  { value: 'xp_earned', label: 'XP gagnés' },
  { value: 'streak_days', label: 'Jours de série' },
  { value: 'perfect_lessons', label: 'Leçons parfaites' },
  { value: 'challenges_won', label: 'Défis gagnés' },
  { value: 'friends_count', label: 'Amis ajoutés' },
];

const DAYS_OF_WEEK = [
  { key: 'monday', label: 'Lundi', short: 'Lun' },
  { key: 'tuesday', label: 'Mardi', short: 'Mar' },
  { key: 'wednesday', label: 'Mercredi', short: 'Mer' },
  { key: 'thursday', label: 'Jeudi', short: 'Jeu' },
  { key: 'friday', label: 'Vendredi', short: 'Ven' },
  { key: 'saturday', label: 'Samedi', short: 'Sam' },
  { key: 'sunday', label: 'Dimanche', short: 'Dim' },
] as const;

export default function GamificationEngine() {
  const { data: badges, isLoading: badgesLoading } = useBadges();
  const createBadge = useCreateBadge();
  const deleteBadge = useDeleteBadge();
  
  const { data: settings, isLoading: settingsLoading } = useGamificationSettings();
  const saveSettings = useSaveGamificationSettings();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newBadge, setNewBadge] = useState({
    name: '',
    description: '',
    emoji: '🏆',
    color: '#10b981',
    condition_type: 'lessons_completed',
    condition_value: 10,
    is_active: true,
  });

  // Local state for editing
  const [localSettings, setLocalSettings] = useState<GamificationSettings | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Sync local state with fetched settings
  useEffect(() => {
    if (settings && !localSettings) {
      setLocalSettings(settings);
    }
  }, [settings, localSettings]);

  const updateXp = (key: keyof Omit<GamificationSettings['xp'], 'byExerciseType' | 'combo'>, value: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      xp: { ...localSettings.xp, [key]: value },
    });
    setHasChanges(true);
  };

  const updateXpByType = (key: keyof GamificationSettings['xp']['byExerciseType'], value: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      xp: { 
        ...localSettings.xp, 
        byExerciseType: { ...localSettings.xp.byExerciseType, [key]: value } 
      },
    });
    setHasChanges(true);
  };

  const addComboLevel = () => {
    if (!localSettings) return;
    const newLevel = { 
      threshold: (localSettings.xp.comboLevels.length + 1) * 3, 
      bonusXp: (localSettings.xp.comboLevels.length + 1) * 5, 
      label: 'NOUVEAU!' 
    };
    setLocalSettings({
      ...localSettings,
      xp: { 
        ...localSettings.xp, 
        comboLevels: [...localSettings.xp.comboLevels, newLevel]
      },
    });
    setHasChanges(true);
  };

  const removeComboLevel = (index: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      xp: { 
        ...localSettings.xp, 
        comboLevels: localSettings.xp.comboLevels.filter((_, i) => i !== index)
      },
    });
    setHasChanges(true);
  };

  const updateComboLevel = (index: number, field: 'threshold' | 'bonusXp' | 'label', value: number | string) => {
    if (!localSettings) return;
    const newLevels = [...localSettings.xp.comboLevels];
    newLevels[index] = { ...newLevels[index], [field]: value };
    setLocalSettings({
      ...localSettings,
      xp: { 
        ...localSettings.xp, 
        comboLevels: newLevels
      },
    });
    setHasChanges(true);
  };

  const updateGems = (key: keyof GamificationSettings['gems'], value: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      gems: { ...localSettings.gems, [key]: value },
    });
    setHasChanges(true);
  };

  const updateLives = (key: keyof GamificationSettings['lives'], value: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      lives: { ...localSettings.lives, [key]: value },
    });
    setHasChanges(true);
  };

  const updateLeague = (league: keyof GamificationSettings['leagues'], field: 'minXp' | 'maxXp', value: number) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      leagues: {
        ...localSettings.leagues,
        [league]: { ...localSettings.leagues[league], [field]: value },
      },
    });
    setHasChanges(true);
  };

  const updateDayBonus = (day: keyof WeeklySchedule, field: keyof DayBonus, value: any) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      weeklySchedule: {
        ...localSettings.weeklySchedule,
        [day]: { ...localSettings.weeklySchedule[day], [field]: value },
      },
    });
    setHasChanges(true);
  };

  const handleSaveSettings = async () => {
    if (!localSettings) return;
    await saveSettings.mutateAsync(localSettings);
    setHasChanges(false);
  };

  const handleCreateBadge = async () => {
    if (!newBadge.name) {
      toast.error('Le nom est requis');
      return;
    }
    await createBadge.mutateAsync(newBadge);
    setDialogOpen(false);
    setNewBadge({
      name: '',
      description: '',
      emoji: '🏆',
      color: '#10b981',
      condition_type: 'lessons_completed',
      condition_value: 10,
      is_active: true,
    });
  };

  if (settingsLoading || !localSettings) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Save Button - Fixed when changes */}
      {hasChanges && (
        <div className="fixed bottom-6 right-6 z-50">
          <Button 
            size="lg" 
            onClick={handleSaveSettings}
            disabled={saveSettings.isPending}
            className="shadow-lg gap-2"
          >
            {saveSettings.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Sauvegarder les modifications
          </Button>
        </div>
      )}

      <Tabs defaultValue="xp" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="xp" className="gap-2">
            <Zap className="w-4 h-4" />
            XP
          </TabsTrigger>
          <TabsTrigger value="schedule" className="gap-2">
            <Calendar className="w-4 h-4" />
            Planning
          </TabsTrigger>
          <TabsTrigger value="gems" className="gap-2">
            <Gem className="w-4 h-4" />
            Gems
          </TabsTrigger>
          <TabsTrigger value="lives" className="gap-2">
            <Heart className="w-4 h-4" />
            Vies
          </TabsTrigger>
          <TabsTrigger value="leagues" className="gap-2">
            <Crown className="w-4 h-4" />
            Ligues
          </TabsTrigger>
          <TabsTrigger value="badges" className="gap-2">
            <Trophy className="w-4 h-4" />
            Badges
          </TabsTrigger>
        </TabsList>

        {/* XP Configuration */}
        <TabsContent value="xp" className="space-y-6">
          {/* XP de base */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-accent" />
                XP de base
              </CardTitle>
              <CardDescription>Récompenses générales en points d'expérience</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" />
                    XP par leçon
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.lessonComplete}
                    onChange={(e) => updateXp('lessonComplete', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-accent" />
                    Bonus Streak (par jour)
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.streakBonus}
                    onChange={(e) => updateXp('streakBonus', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-purple-500" />
                    Bonus leçon parfaite
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.perfectLesson}
                    onChange={(e) => updateXp('perfectLesson', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-500" />
                    XP victoire défi
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.challengeWin}
                    onChange={(e) => updateXp('challengeWin', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* XP par type d'exercice */}
          <Card className="shadow-soft border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-500" />
                XP par type d'exercice
              </CardTitle>
              <CardDescription>Définissez les XP gagnés selon le type d'exercice</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { key: 'flashcard', label: 'Flashcard', emoji: '🃏', desc: 'Mémorisation' },
                  { key: 'true_false', label: 'Vrai/Faux', emoji: '✅', desc: 'Jugement' },
                  { key: 'multiple_choice', label: 'QCM', emoji: '📝', desc: 'Choix multiple' },
                  { key: 'fill_blank', label: 'Texte à trous', emoji: '✏️', desc: 'Compléter' },
                  { key: 'listen_write', label: 'Écouter & Écrire', emoji: '🎧', desc: 'Audio' },
                  { key: 'sentence_reconstruction', label: 'Reconstruction', emoji: '🧩', desc: 'Réordonner' },
                  { key: 'matching_pairs', label: 'Paires', emoji: '🔗', desc: 'Association' },
                ].map((type) => (
                  <div 
                    key={type.key}
                    className="p-4 rounded-xl bg-gradient-to-br from-card to-muted/50 border border-border hover:border-primary/30 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-2xl">{type.emoji}</span>
                      <div>
                        <p className="font-semibold text-sm">{type.label}</p>
                        <p className="text-xs text-muted-foreground">{type.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={localSettings.xp.byExerciseType[type.key as keyof GamificationSettings['xp']['byExerciseType']]}
                        onChange={(e) => updateXpByType(type.key as keyof GamificationSettings['xp']['byExerciseType'], parseInt(e.target.value) || 0)}
                        className="text-center font-bold"
                      />
                      <span className="text-sm text-muted-foreground">XP</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Preview */}
              <div className="mt-6 p-4 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl">
                <p className="text-sm text-muted-foreground mb-3">Aperçu - Gain XP par exercice</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(localSettings.xp.byExerciseType).map(([key, value]) => (
                    <Badge key={key} variant="secondary" className="text-sm py-1 px-3">
                      <Zap className="w-3 h-3 mr-1 text-accent" />
                      +{value} XP
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>


          {/* Système de Combo */}
          <Card className="shadow-soft border-2 border-accent/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-accent" />
                Système de Combo
              </CardTitle>
              <CardDescription>
                Bonus XP additifs pour les réponses consécutives correctes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Liste des niveaux de combo */}
              <div className="space-y-3">
                {localSettings.xp.comboLevels.map((level, index) => (
                  <div 
                    key={index} 
                    className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-accent/10 to-primary/10 border border-border"
                  >
                    <div className="flex-1 grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Seuil (réponses)</Label>
                        <Input
                          type="number"
                          value={level.threshold}
                          onChange={(e) => updateComboLevel(index, 'threshold', parseInt(e.target.value) || 0)}
                          className="text-center font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Bonus XP (+)</Label>
                        <Input
                          type="number"
                          value={level.bonusXp}
                          onChange={(e) => updateComboLevel(index, 'bonusXp', parseInt(e.target.value) || 0)}
                          className="text-center font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Label affiché</Label>
                        <Input
                          value={level.label}
                          onChange={(e) => updateComboLevel(index, 'label', e.target.value)}
                          className="text-center font-bold"
                        />
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeComboLevel(index)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Bouton ajouter */}
              <Button
                variant="outline"
                onClick={addComboLevel}
                className="w-full gap-2 border-dashed"
              >
                <Plus className="w-4 h-4" />
                Ajouter un niveau de combo
              </Button>

              {/* Aperçu visuel professionnel */}
              <div className="mt-6 p-6 bg-card border rounded-2xl">
                <p className="text-sm font-medium text-muted-foreground mb-4">Aperçu du système de combo</p>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-4 text-sm font-semibold">Seuil</th>
                        <th className="text-left py-2 px-4 text-sm font-semibold">Bonus XP</th>
                        <th className="text-left py-2 px-4 text-sm font-semibold">Message</th>
                        <th className="text-left py-2 px-4 text-sm font-semibold">Aperçu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {localSettings.xp.comboLevels
                        .sort((a, b) => a.threshold - b.threshold)
                        .map((level, i) => (
                        <tr key={i} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-lg">{level.threshold}x</span>
                            <span className="text-muted-foreground text-xs ml-1">réponses</span>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant="secondary" className="bg-primary/10 text-primary font-bold">
                              +{level.bonusXp} XP
                            </Badge>
                          </td>
                          <td className="py-3 px-4 font-semibold">{level.label}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="px-3 py-1 rounded-full bg-gradient-to-r from-accent to-primary text-white text-sm font-bold animate-pulse">
                                🔥 {level.label}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {localSettings.xp.comboLevels.length === 0 && (
                  <p className="text-center text-muted-foreground py-4">Aucun niveau de combo configuré</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* XP Dojo */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-500" />
                XP Dojo & Révisions
              </CardTitle>
              <CardDescription>XP pour la correction d'erreurs et le mode difficile</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2 p-4 rounded-xl bg-muted/50">
                  <Label className="flex items-center gap-2 text-sm">
                    Erreur corrigée
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.errorCorrected}
                    onChange={(e) => updateXp('errorCorrected', parseInt(e.target.value) || 0)}
                    className="text-center font-bold"
                  />
                </div>
                <div className="space-y-2 p-4 rounded-xl bg-muted/50">
                  <Label className="flex items-center gap-2 text-sm">
                    Erreur maîtrisée
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.errorMastered}
                    onChange={(e) => updateXp('errorMastered', parseInt(e.target.value) || 0)}
                    className="text-center font-bold"
                  />
                </div>
                <div className="space-y-2 p-4 rounded-xl bg-muted/50">
                  <Label className="flex items-center gap-2 text-sm">
                    Mode difficile terminé
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.hardModeComplete}
                    onChange={(e) => updateXp('hardModeComplete', parseInt(e.target.value) || 0)}
                    className="text-center font-bold"
                  />
                </div>
                <div className="space-y-2 p-4 rounded-xl bg-muted/50">
                  <Label className="flex items-center gap-2 text-sm">
                    Révision rapide terminée
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.xp.quickReviewComplete}
                    onChange={(e) => updateXp('quickReviewComplete', parseInt(e.target.value) || 0)}
                    className="text-center font-bold"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gems Configuration */}
        <TabsContent value="gems">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gem className="w-5 h-5 text-blue-500" />
                Configuration Gems
              </CardTitle>
              <CardDescription>Définissez les récompenses en gemmes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" />
                    Gems par leçon
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.lessonComplete}
                    onChange={(e) => updateGems('lessonComplete', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-accent" />
                    Gems streak quotidien
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.dailyStreak}
                    onChange={(e) => updateGems('dailyStreak', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-yellow-500" />
                    Gems streak hebdo
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.weeklyStreak}
                    onChange={(e) => updateGems('weeklyStreak', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-purple-500" />
                    Gems victoire défi
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.challengeWin}
                    onChange={(e) => updateGems('challengeWin', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-green-500" />
                    Gems badge obtenu
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.badgeEarned}
                    onChange={(e) => updateGems('badgeEarned', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-500" />
                    Gems Hard Mode
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.hardModeComplete}
                    onChange={(e) => updateGems('hardModeComplete', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-500" />
                    Gems Quick Review
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.quickReviewComplete}
                    onChange={(e) => updateGems('quickReviewComplete', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-red-500" />
                    Gems Boss vaincu
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.bossDefeated}
                    onChange={(e) => updateGems('bossDefeated', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-pink-500" />
                    Gems ami invité
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.gems.friendInvite}
                    onChange={(e) => updateGems('friendInvite', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Lives Configuration */}
        <TabsContent value="lives">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-500" />
                Configuration Vies
              </CardTitle>
              <CardDescription>Définissez le système de vies</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" />
                    Vies maximum
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.lives.max}
                    onChange={(e) => updateLives('max', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-accent" />
                    Minutes de régénération
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.lives.regenerationMinutes}
                    onChange={(e) => updateLives('regenerationMinutes', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-green-500" />
                    Bonnes réponses pour +1 vie
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.lives.correctAnswersForLife}
                    onChange={(e) => updateLives('correctAnswersForLife', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-red-500" />
                    Vies perdues par erreur
                  </Label>
                  <Input
                    type="number"
                    value={localSettings.lives.lostPerError}
                    onChange={(e) => updateLives('lostPerError', parseInt(e.target.value) || 0)}
                    className="text-lg font-semibold"
                  />
                </div>
              </div>

              {/* Lives Preview */}
              <div className="mt-6 p-4 bg-gradient-to-br from-red-500/10 to-pink-500/10 rounded-2xl">
                <p className="text-sm text-muted-foreground mb-2">Aperçu des vies</p>
                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: localSettings.lives.max }).map((_, i) => (
                    <Heart key={i} className="w-8 h-8 text-red-500 fill-red-500" />
                  ))}
                </div>
                <p className="text-center text-sm text-muted-foreground mt-2">
                  Régénération: 1 vie toutes les {localSettings.lives.regenerationMinutes} minutes
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Leagues Configuration */}
        <TabsContent value="leagues">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                Configuration des Ligues
              </CardTitle>
              <CardDescription>Définissez les seuils XP pour chaque ligue</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { key: 'bronze', label: 'Bronze', color: 'text-amber-700', bgColor: 'bg-amber-100' },
                  { key: 'silver', label: 'Argent', color: 'text-gray-500', bgColor: 'bg-gray-100' },
                  { key: 'gold', label: 'Or', color: 'text-yellow-500', bgColor: 'bg-yellow-100' },
                  { key: 'platinum', label: 'Platine', color: 'text-cyan-500', bgColor: 'bg-cyan-100' },
                  { key: 'diamond', label: 'Diamant', color: 'text-blue-500', bgColor: 'bg-blue-100' },
                ].map((league) => (
                  <div key={league.key} className={`p-4 rounded-xl ${league.bgColor} flex items-center gap-4`}>
                    <div className={`w-12 h-12 rounded-full ${league.bgColor} flex items-center justify-center`}>
                      <Crown className={`w-6 h-6 ${league.color}`} />
                    </div>
                    <div className="flex-1">
                      <p className={`font-semibold ${league.color}`}>{league.label}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="space-y-1">
                        <Label className="text-xs">XP Min</Label>
                        <Input
                          type="number"
                          value={localSettings.leagues[league.key as keyof GamificationSettings['leagues']].minXp}
                          onChange={(e) => updateLeague(league.key as keyof GamificationSettings['leagues'], 'minXp', parseInt(e.target.value) || 0)}
                          className="w-28"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">XP Max</Label>
                        <Input
                          type="number"
                          value={localSettings.leagues[league.key as keyof GamificationSettings['leagues']].maxXp}
                          onChange={(e) => updateLeague(league.key as keyof GamificationSettings['leagues'], 'maxXp', parseInt(e.target.value) || 0)}
                          className="w-28"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Badges Management */}
        <TabsContent value="badges">
          <Card className="shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-accent" />
                  Gestion des Badges
                </CardTitle>
                <CardDescription>Créez et gérez les médailles de réussite</CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Plus className="w-4 h-4" />
                    Nouveau Badge
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Créer un Badge</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Nom</Label>
                      <Input
                        value={newBadge.name}
                        onChange={(e) => setNewBadge({ ...newBadge, name: e.target.value })}
                        placeholder="Ex: Premier pas"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input
                        value={newBadge.description}
                        onChange={(e) => setNewBadge({ ...newBadge, description: e.target.value })}
                        placeholder="Ex: Terminer sa première leçon"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Emoji</Label>
                      <div className="flex flex-wrap gap-2">
                        {EMOJI_OPTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setNewBadge({ ...newBadge, emoji })}
                            className={`w-10 h-10 text-xl rounded-lg transition-all ${
                              newBadge.emoji === emoji ? 'bg-primary/20 ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Couleur</Label>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_OPTIONS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setNewBadge({ ...newBadge, color })}
                            className={`w-8 h-8 rounded-full transition-all ${
                              newBadge.color === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Condition</Label>
                        <Select
                          value={newBadge.condition_type}
                          onValueChange={(value) => setNewBadge({ ...newBadge, condition_type: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CONDITION_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Valeur requise</Label>
                        <Input
                          type="number"
                          value={newBadge.condition_value}
                          onChange={(e) => setNewBadge({ ...newBadge, condition_value: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                    </div>
                    
                    {/* Preview */}
                    <div className="p-4 bg-muted rounded-xl">
                      <p className="text-xs text-muted-foreground mb-2">Aperçu</p>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                          style={{ backgroundColor: newBadge.color + '20' }}
                        >
                          {newBadge.emoji}
                        </div>
                        <div>
                          <p className="font-semibold">{newBadge.name || 'Nom du badge'}</p>
                          <p className="text-xs text-muted-foreground">{newBadge.description || 'Description'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Annuler
                    </Button>
                    <Button onClick={handleCreateBadge} disabled={createBadge.isPending}>
                      {createBadge.isPending ? 'Création...' : 'Créer'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {badgesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Chargement...</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {badges?.map((badge) => (
                    <div
                      key={badge.id}
                      className="p-4 rounded-2xl border border-border bg-card hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                            style={{ backgroundColor: badge.color + '20' }}
                          >
                            {badge.emoji}
                          </div>
                          <div>
                            <p className="font-semibold">{badge.name}</p>
                            <p className="text-xs text-muted-foreground">{badge.description}</p>
                            <Badge variant="outline" className="mt-1 text-xs">
                              {CONDITION_TYPES.find(t => t.value === badge.condition_type)?.label}: {badge.condition_value}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                          onClick={() => deleteBadge.mutate(badge.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Weekly Schedule Configuration */}
        <TabsContent value="schedule" className="space-y-6">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Planning Hebdomadaire des Bonus
              </CardTitle>
              <CardDescription>
                Configurez les bonus quotidiens et concours pour chaque jour de la semaine
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {DAYS_OF_WEEK.map((day) => {
                  const daySettings = localSettings.weeklySchedule[day.key as keyof WeeklySchedule];
                  return (
                    <div 
                      key={day.key} 
                      className={`p-4 rounded-xl border-2 transition-all ${
                        daySettings.enabled 
                          ? 'border-primary/50 bg-primary/5' 
                          : 'border-border bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${
                            daySettings.enabled 
                              ? 'bg-primary text-primary-foreground' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {day.short}
                          </div>
                          <div>
                            <p className="font-semibold">{day.label}</p>
                            <p className="text-xs text-muted-foreground">
                              {daySettings.enabled ? 'Bonus activé' : 'Pas de bonus'}
                            </p>
                          </div>
                        </div>
                        <Switch
                          checked={daySettings.enabled}
                          onCheckedChange={(checked) => updateDayBonus(day.key as keyof WeeklySchedule, 'enabled', checked)}
                        />
                      </div>

                      {daySettings.enabled && (
                        <div className="space-y-4 pl-15">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Bonus Type */}
                            <div className="space-y-2">
                              <Label className="flex items-center gap-2">
                                <Gift className="w-4 h-4 text-accent" />
                                Type de bonus
                              </Label>
                              <Select
                                value={daySettings.bonusType}
                                onValueChange={(value) => updateDayBonus(day.key as keyof WeeklySchedule, 'bonusType', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">Aucun bonus XP</SelectItem>
                                  <SelectItem value="xp_flat">Bonus XP fixe (+)</SelectItem>
                                  <SelectItem value="xp_multiplier">Multiplicateur (x2 ou x3)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Bonus Value */}
                            {daySettings.bonusType !== 'none' && (
                              <div className="space-y-2">
                                <Label>
                                  {daySettings.bonusType === 'xp_flat' ? 'Bonus XP (+)' : 'Multiplicateur'}
                                </Label>
                                {daySettings.bonusType === 'xp_flat' ? (
                                  <Input
                                    type="number"
                                    value={daySettings.bonusValue}
                                    onChange={(e) => updateDayBonus(day.key as keyof WeeklySchedule, 'bonusValue', parseInt(e.target.value) || 0)}
                                    className="font-bold"
                                    placeholder="+5"
                                  />
                                ) : (
                                  <Select
                                    value={daySettings.bonusValue.toString()}
                                    onValueChange={(value) => updateDayBonus(day.key as keyof WeeklySchedule, 'bonusValue', parseInt(value))}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="2">x2 (Double XP)</SelectItem>
                                      <SelectItem value="3">x3 (Triple XP)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Contest Toggle */}
                          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2">
                              <Swords className="w-4 h-4 text-accent" />
                              <div>
                                <p className="text-sm font-medium">Jour de concours</p>
                                <p className="text-xs text-muted-foreground">Activer un concours spécial</p>
                              </div>
                            </div>
                            <Switch
                              checked={daySettings.hasContest}
                              onCheckedChange={(checked) => updateDayBonus(day.key as keyof WeeklySchedule, 'hasContest', checked)}
                            />
                          </div>

                          {daySettings.hasContest && (
                            <div className="space-y-2">
                              <Label>Nom du concours</Label>
                              <Input
                                value={daySettings.contestName || ''}
                                onChange={(e) => updateDayBonus(day.key as keyof WeeklySchedule, 'contestName', e.target.value)}
                                placeholder="Ex: Marathon XP du Lundi"
                              />
                            </div>
                          )}

                          {/* Preview Badge */}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-muted-foreground">Aperçu:</span>
                            {daySettings.bonusType === 'xp_flat' && daySettings.bonusValue > 0 && (
                              <Badge className="bg-primary/10 text-primary">+{daySettings.bonusValue} XP par exercice</Badge>
                            )}
                            {daySettings.bonusType === 'xp_multiplier' && (
                              <Badge className="bg-accent/10 text-accent">x{daySettings.bonusValue} sur tous les XP</Badge>
                            )}
                            {daySettings.hasContest && (
                              <Badge variant="outline" className="border-accent text-accent">🏆 {daySettings.contestName || 'Concours'}</Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Weekly Preview Table */}
              <div className="mt-6 p-4 bg-muted/30 rounded-xl">
                <p className="text-sm font-medium mb-4">Résumé de la semaine</p>
                <div className="grid grid-cols-7 gap-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const daySettings = localSettings.weeklySchedule[day.key as keyof WeeklySchedule];
                    return (
                      <div 
                        key={day.key}
                        className={`p-3 rounded-lg text-center ${
                          daySettings.enabled
                            ? 'bg-primary/10 border border-primary/30'
                            : 'bg-card border border-border'
                        }`}
                      >
                        <p className="text-xs font-semibold mb-1">{day.short}</p>
                        {daySettings.enabled ? (
                          <div className="space-y-1">
                            {daySettings.bonusType === 'xp_flat' && (
                              <p className="text-xs text-primary font-bold">+{daySettings.bonusValue}</p>
                            )}
                            {daySettings.bonusType === 'xp_multiplier' && (
                              <p className="text-xs text-accent font-bold">x{daySettings.bonusValue}</p>
                            )}
                            {daySettings.hasContest && (
                              <span className="text-xs">🏆</span>
                            )}
                            {daySettings.bonusType === 'none' && !daySettings.hasContest && (
                              <p className="text-xs text-muted-foreground">-</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">-</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
