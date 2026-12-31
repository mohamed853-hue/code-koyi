import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Json } from '@/integrations/supabase/types';

export interface DayBonus {
  enabled: boolean;
  bonusType: 'xp_flat' | 'xp_multiplier' | 'none';
  bonusValue: number; // XP flat bonus or multiplier (2 or 3)
  hasContest: boolean;
  contestName?: string;
}

export interface WeeklySchedule {
  monday: DayBonus;
  tuesday: DayBonus;
  wednesday: DayBonus;
  thursday: DayBonus;
  friday: DayBonus;
  saturday: DayBonus;
  sunday: DayBonus;
}

export interface GamificationSettings {
  xp: {
    lessonComplete: number;
    streakBonus: number;
    dailyGoal: number;
    perfectLesson: number;
    exerciseCorrect: number;
    challengeWin: number;
    // XP par type d'exercice
    byExerciseType: {
      flashcard: number;
      true_false: number;
      multiple_choice: number;
      fill_blank: number;
      listen_write: number;
      sentence_reconstruction: number;
      matching_pairs: number;
    };
    // Système de combo - niveaux personnalisables avec bonus additifs
    comboLevels: Array<{
      threshold: number; // Nombre de bonnes réponses consécutives
      bonusXp: number; // XP bonus ajouté (additif, pas multiplicateur)
      label: string; // Nom affiché (ex: "COMBO!", "SUPER!")
    }>;
    // Dojo
    errorCorrected: number;
    errorMastered: number;
    hardModeComplete: number;
    quickReviewComplete: number;
  };
  gems: {
    lessonComplete: number;
    dailyStreak: number;
    weeklyStreak: number;
    challengeWin: number;
    badgeEarned: number;
    hardModeComplete: number;
    quickReviewComplete: number;
    bossDefeated: number;
    friendInvite: number;
  };
  lives: {
    max: number;
    regenerationMinutes: number;
    correctAnswersForLife: number;
    lostPerError: number;
  };
  leagues: {
    bronze: { minXp: number; maxXp: number };
    silver: { minXp: number; maxXp: number };
    gold: { minXp: number; maxXp: number };
    platinum: { minXp: number; maxXp: number };
    diamond: { minXp: number; maxXp: number };
  };
  weeklySchedule: WeeklySchedule;
}

const DEFAULT_DAY_BONUS: DayBonus = {
  enabled: false,
  bonusType: 'none',
  bonusValue: 0,
  hasContest: false,
};

const DEFAULT_SETTINGS: GamificationSettings = {
  xp: {
    lessonComplete: 50,
    streakBonus: 10,
    dailyGoal: 100,
    perfectLesson: 25,
    exerciseCorrect: 10,
    challengeWin: 100,
    byExerciseType: {
      flashcard: 5,
      true_false: 8,
      multiple_choice: 10,
      fill_blank: 12,
      listen_write: 15,
      sentence_reconstruction: 15,
      matching_pairs: 12,
    },
    comboLevels: [
      { threshold: 3, bonusXp: 5, label: 'COMBO!' },
      { threshold: 5, bonusXp: 10, label: 'SUPER!' },
      { threshold: 7, bonusXp: 15, label: 'INCROYABLE!' },
    ],
    errorCorrected: 8,
    errorMastered: 20,
    hardModeComplete: 30,
    quickReviewComplete: 15,
  },
  gems: {
    lessonComplete: 5,
    dailyStreak: 10,
    weeklyStreak: 50,
    challengeWin: 25,
    badgeEarned: 15,
    hardModeComplete: 10,
    quickReviewComplete: 5,
    bossDefeated: 25,
    friendInvite: 30,
  },
  lives: {
    max: 5,
    regenerationMinutes: 2,
    correctAnswersForLife: 3,
    lostPerError: 1,
  },
  leagues: {
    bronze: { minXp: 0, maxXp: 999 },
    silver: { minXp: 1000, maxXp: 4999 },
    gold: { minXp: 5000, maxXp: 14999 },
    platinum: { minXp: 15000, maxXp: 49999 },
    diamond: { minXp: 50000, maxXp: 999999 },
  },
  weeklySchedule: {
    monday: { ...DEFAULT_DAY_BONUS },
    tuesday: { ...DEFAULT_DAY_BONUS },
    wednesday: { ...DEFAULT_DAY_BONUS },
    thursday: { ...DEFAULT_DAY_BONUS },
    friday: { ...DEFAULT_DAY_BONUS },
    saturday: { ...DEFAULT_DAY_BONUS },
    sunday: { ...DEFAULT_DAY_BONUS },
  },
};

export function useGamificationSettings() {
  return useQuery({
    queryKey: ['gamification-settings'],
    queryFn: async (): Promise<GamificationSettings> => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .eq('key', 'gamification')
        .maybeSingle();

      if (error) {
        console.error('Error fetching gamification settings:', error);
        return DEFAULT_SETTINGS;
      }

      if (!data) {
        return DEFAULT_SETTINGS;
      }

      // Merge with defaults to ensure all fields exist
      const storedSettings = data.value as unknown as GamificationSettings;
      return {
        xp: { 
          ...DEFAULT_SETTINGS.xp, 
          ...storedSettings?.xp,
          byExerciseType: { ...DEFAULT_SETTINGS.xp.byExerciseType, ...storedSettings?.xp?.byExerciseType },
          comboLevels: storedSettings?.xp?.comboLevels || DEFAULT_SETTINGS.xp.comboLevels,
        },
        gems: { ...DEFAULT_SETTINGS.gems, ...storedSettings?.gems },
        lives: { ...DEFAULT_SETTINGS.lives, ...storedSettings?.lives },
        leagues: { ...DEFAULT_SETTINGS.leagues, ...storedSettings?.leagues },
        weeklySchedule: {
          ...DEFAULT_SETTINGS.weeklySchedule,
          ...storedSettings?.weeklySchedule,
        },
      };
    },
  });
}

export function useSaveGamificationSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: GamificationSettings) => {
      // Try to update first
      const { data: existingData } = await supabase
        .from('app_settings')
        .select('id')
        .eq('key', 'gamification')
        .maybeSingle();

      if (existingData) {
        // Update existing
        const { error } = await supabase
          .from('app_settings')
          .update({
            value: JSON.parse(JSON.stringify(settings)) as Json,
            updated_at: new Date().toISOString(),
          })
          .eq('key', 'gamification');

        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from('app_settings')
          .insert([{
            key: 'gamification',
            value: JSON.parse(JSON.stringify(settings)) as Json,
            description: 'Paramètres de gamification (XP, gems, vies, ligues)',
          }]);

        if (error) throw error;
      }

      return settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gamification-settings'] });
      toast.success('Paramètres de gamification sauvegardés');
    },
    onError: (error) => {
      console.error('Error saving gamification settings:', error);
      toast.error('Erreur lors de la sauvegarde des paramètres');
    },
  });
}

export { DEFAULT_SETTINGS };
