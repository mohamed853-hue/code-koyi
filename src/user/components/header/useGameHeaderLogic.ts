import { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useStreak } from '@/hooks/useStreak';
import { getLevelFromXp } from '../LevelSystem';

interface Level {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
  color: string;
  rewards: string[];
}

export function useGameHeaderLogic(onBannerVisibilityChange?: (visible: boolean) => void) {
  const { lives, maxLives, gems, streak, xp } = useGame();
  const { isStreakValidatedToday } = useStreak();
  const [xpGain, setXpGain] = useState<number | null>(null);
  const [showXpAnimation, setShowXpAnimation] = useState(false);
  const [showLevelUpModal, setShowLevelUpModal] = useState(false);
  const [newLevel, setNewLevel] = useState<Level | null>(null);
  const [bannerVisible, setBannerVisible] = useState(() => {
    const saved = localStorage.getItem('koyi_banner_visible');
    return saved === null ? true : saved === 'true';
  });
  
  const previousXp = useRef(xp);
  const previousLevel = useRef(getLevelFromXp(xp).level);
  
  const targetLang = localStorage.getItem('koyi_target_lang') || 'ha';
  
  const langNames: Record<string, string> = {
    'ha': 'Haoussa',
    'za': 'Zarma', 
    'ta': 'Tamashek',
    'fr': 'Français',
    'en': 'English',
    'ar': 'العربية'
  };

  const level = getLevelFromXp(xp);

  const handleBannerToggle = useCallback(() => {
    const newValue = !bannerVisible;
    setBannerVisible(newValue);
    localStorage.setItem('koyi_banner_visible', String(newValue));
    onBannerVisibilityChange?.(newValue);
    return newValue;
  }, [bannerVisible, onBannerVisibilityChange]);

  const closeLevelUpModal = useCallback(() => {
    setShowLevelUpModal(false);
    setNewLevel(null);
  }, []);

  // Detect XP gain and level up
  useEffect(() => {
    if (xp > previousXp.current && previousXp.current > 0) {
      const gain = xp - previousXp.current;
      setXpGain(gain);
      setShowXpAnimation(true);
      
      // Check for level up
      const currentLevel = getLevelFromXp(xp);
      if (currentLevel.level > previousLevel.current) {
        // Delay level up modal to let XP animation play first
        setTimeout(() => {
          setNewLevel(currentLevel);
          setShowLevelUpModal(true);
        }, 1500);
        previousLevel.current = currentLevel.level;
      }
      
      const timer = setTimeout(() => {
        setShowXpAnimation(false);
        setXpGain(null);
      }, 2500);
      
      return () => clearTimeout(timer);
    }
    previousXp.current = xp;
  }, [xp]);

  // Notify parent of initial banner state
  useEffect(() => {
    onBannerVisibilityChange?.(bannerVisible);
  }, []);

  return {
    lives,
    maxLives,
    gems,
    streak,
    xp,
    xpGain,
    showXpAnimation,
    bannerVisible,
    targetLang,
    langNames,
    level,
    handleBannerToggle,
    showLevelUpModal,
    newLevel,
    closeLevelUpModal,
    isStreakValidatedToday,
  };
}
