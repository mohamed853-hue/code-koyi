import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  isNewRecord: boolean;
  shouldShowModal: boolean;
  isStreakValidatedToday: boolean;
}

export function useStreak() {
  const { user } = useAuth();
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    longestStreak: 0,
    isNewRecord: false,
    shouldShowModal: false,
    isStreakValidatedToday: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Only fetch current streak data on mount - don't auto-update
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    fetchStreakData();
  }, [user]);

  const fetchStreakData = async () => {
    if (!user) return;

    try {
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('current_streak, longest_streak, last_activity_at')
        .eq('user_id', user.id)
        .single();

      if (error || !profile) {
        setIsLoading(false);
        return;
      }

      // Check if streak was validated today
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const sessionKey = `streak_updated_${user.id}_${today.toISOString().split('T')[0]}`;
      const isValidatedToday = localStorage.getItem(sessionKey) === 'true';

      // Just display current streak without auto-updating
      setStreakData({
        currentStreak: profile.current_streak || 0,
        longestStreak: profile.longest_streak || 0,
        isNewRecord: false,
        shouldShowModal: false,
        isStreakValidatedToday: isValidatedToday,
      });
    } catch (err) {
      console.error('Error fetching streak:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // This function should be called ONLY when a lesson is completed
  const updateStreakOnLessonComplete = useCallback(async () => {
    if (!user) return;

    try {
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('current_streak, longest_streak, last_activity_at')
        .eq('user_id', user.id)
        .single();

      if (error || !profile) return;

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const lastActivity = profile.last_activity_at ? new Date(profile.last_activity_at) : null;
      const lastActivityDate = lastActivity 
        ? new Date(lastActivity.getFullYear(), lastActivity.getMonth(), lastActivity.getDate())
        : null;

      // Check if already completed a lesson today
      const sessionKey = `streak_updated_${user.id}_${today.toISOString().split('T')[0]}`;
      const alreadyUpdatedToday = localStorage.getItem(sessionKey);

      if (alreadyUpdatedToday) {
        // Already updated today, just show modal if not shown yet
        const modalKey = `streak_shown_${user.id}_${today.toISOString().split('T')[0]}`;
        const alreadyShownModal = localStorage.getItem(modalKey);
        
        if (!alreadyShownModal) {
          localStorage.setItem(modalKey, 'true');
          setStreakData(prev => ({
            ...prev,
            shouldShowModal: true,
          }));
        }
        return;
      }

      let newStreak = profile.current_streak || 0;
      let isNewRecord = false;

      if (!lastActivityDate) {
        // First lesson ever
        newStreak = 1;
      } else {
        const diffTime = today.getTime() - lastActivityDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
          // Same day - streak already counted, just return
          return;
        } else if (diffDays === 1) {
          // Consecutive day - increase streak
          newStreak = (profile.current_streak || 0) + 1;
        } else {
          // Streak broken (more than 1 day gap) - reset to 1
          newStreak = 1;
        }
      }

      // Check if new record
      const newLongestStreak = Math.max(newStreak, profile.longest_streak || 0);
      isNewRecord = newStreak > (profile.longest_streak || 0);

      // Update profile with new streak
      await supabase
        .from('user_profiles')
        .update({
          current_streak: newStreak,
          longest_streak: newLongestStreak,
          last_activity_at: now.toISOString(),
        })
        .eq('user_id', user.id);

      // Mark as updated today
      localStorage.setItem(sessionKey, 'true');
      
      // Show modal
      const modalKey = `streak_shown_${user.id}_${today.toISOString().split('T')[0]}`;
      localStorage.setItem(modalKey, 'true');

      setStreakData({
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        isNewRecord,
        shouldShowModal: true,
        isStreakValidatedToday: true,
      });
    } catch (err) {
      console.error('Error updating streak:', err);
    }
  }, [user]);

  const dismissModal = () => {
    setStreakData(prev => ({ ...prev, shouldShowModal: false }));
  };

  return {
    ...streakData,
    isLoading,
    dismissModal,
    updateStreakOnLessonComplete,
  };
}