import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

interface GameState {
  lives: number;
  maxLives: number;
  gems: number;
  streak: number;
  xp: number;
  currentStep: number;
  completedLessons: string[];
  lastActivityDate: string | null;
  lastLivesUpdate: number; // Timestamp for lives regeneration
}

interface GameContextType extends GameState {
  loseLife: () => void;
  addGems: (amount: number) => void;
  spendGems: (amount: number) => boolean;
  addXP: (amount: number) => void;
  completeLesson: (lessonId: string) => void;
  refillLives: () => void;
  incrementStreak: () => void;
  syncFromDatabase: () => Promise<void>;
  gainLife: () => void; // New: gain a life (e.g., after correct answer)
}

const GameContext = createContext<GameContextType | undefined>(undefined);

const INITIAL_STATE: GameState = {
  lives: 5,
  maxLives: 5,
  gems: 50,
  streak: 0,
  xp: 0,
  currentStep: 0,
  completedLessons: [],
  lastActivityDate: null,
  lastLivesUpdate: Date.now(),
};

const LIVES_REGEN_INTERVAL = 2 * 60 * 1000; // 2 minutes in milliseconds

export function GameProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<GameState>(() => {
    const saved = localStorage.getItem('koyi-game-state');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure lastLivesUpdate exists
      if (!parsed.lastLivesUpdate) {
        parsed.lastLivesUpdate = Date.now();
      }
      return parsed;
    }
    return INITIAL_STATE;
  });

  const regenerationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync XP from database on mount
  useEffect(() => {
    syncFromDatabase();
  }, []);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem('koyi-game-state', JSON.stringify(state));
  }, [state]);

  // Lives regeneration system - regenerate 1 life every 2 minutes
  useEffect(() => {
    const checkAndRegenerateLives = () => {
      if (state.lives < state.maxLives) {
        const now = Date.now();
        const timeSinceLastUpdate = now - state.lastLivesUpdate;
        const livesToAdd = Math.floor(timeSinceLastUpdate / LIVES_REGEN_INTERVAL);
        
        if (livesToAdd > 0) {
          setState(prev => {
            const newLives = Math.min(prev.maxLives, prev.lives + livesToAdd);
            return {
              ...prev,
              lives: newLives,
              lastLivesUpdate: now,
            };
          });
        }
      }
    };

    // Check immediately on mount
    checkAndRegenerateLives();

    // Set up interval to check every 30 seconds
    regenerationTimerRef.current = setInterval(checkAndRegenerateLives, 30000);

    return () => {
      if (regenerationTimerRef.current) {
        clearInterval(regenerationTimerRef.current);
      }
    };
  }, [state.lives, state.maxLives, state.lastLivesUpdate]);

  const syncFromDatabase = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('xp_total, current_streak')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        setState(prev => ({
          ...prev,
          xp: profile.xp_total || 0,
          streak: profile.current_streak || 0,
        }));
      }
    } catch (error) {
      console.error('Failed to sync from database:', error);
    }
  };

  const loseLife = useCallback(() => {
    setState(prev => ({
      ...prev,
      lives: Math.max(0, prev.lives - 1),
      lastLivesUpdate: prev.lives === prev.maxLives ? Date.now() : prev.lastLivesUpdate,
    }));
  }, []);

  const gainLife = useCallback(() => {
    setState(prev => {
      if (prev.lives >= prev.maxLives) return prev;
      return {
        ...prev,
        lives: Math.min(prev.maxLives, prev.lives + 1),
      };
    });
  }, []);

  const addGems = useCallback((amount: number) => {
    setState(prev => ({
      ...prev,
      gems: prev.gems + amount,
    }));
  }, []);

  const spendGems = useCallback((amount: number): boolean => {
    if (state.gems >= amount) {
      setState(prev => ({
        ...prev,
        gems: prev.gems - amount,
      }));
      return true;
    }
    return false;
  }, [state.gems]);

  const addXP = useCallback((amount: number) => {
    setState(prev => ({
      ...prev,
      xp: prev.xp + amount,
    }));
    // Invalidate leaderboard and profile queries to sync new XP
    queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    queryClient.invalidateQueries({ queryKey: ['user-profile'] });
  }, [queryClient]);

  const completeLesson = useCallback((lessonId: string) => {
    setState(prev => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      return {
        ...prev,
        completedLessons: [...prev.completedLessons, lessonId],
        currentStep: prev.currentStep + 1,
      };
    });
  }, []);

  const refillLives = useCallback(() => {
    if (spendGems(10)) {
      setState(prev => ({
        ...prev,
        lives: prev.maxLives,
        lastLivesUpdate: Date.now(),
      }));
    }
  }, [spendGems]);

  const incrementStreak = useCallback(() => {
    const today = new Date().toDateString();
    setState(prev => {
      if (prev.lastActivityDate === today) return prev;
      return {
        ...prev,
        streak: prev.streak + 1,
        lastActivityDate: today,
      };
    });
  }, []);

  return (
    <GameContext.Provider
      value={{
        ...state,
        loseLife,
        addGems,
        spendGems,
        addXP,
        completeLesson,
        refillLives,
        incrementStreak,
        syncFromDatabase,
        gainLife,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
