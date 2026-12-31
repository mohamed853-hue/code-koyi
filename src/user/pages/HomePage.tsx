import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { Stairway } from '@/user/components/Stairway';
import { StreakModal } from '@/user/components/StreakModal';
import { DailyBonusBanner } from '@/user/components/DailyBonusBanner';
import { useAuth } from '@/hooks/useAuth';
import { useStreak } from '@/hooks/useStreak';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { IakoGuide } from '@/user/components/IakoMascot';

export default function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);
  const [dailyBonusDismissed, setDailyBonusDismissed] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { 
    currentStreak, 
    longestStreak, 
    isNewRecord, 
    shouldShowModal, 
    dismissModal,
    isLoading: streakLoading 
  } = useStreak();

  useEffect(() => {
    if (loading) return;
    
    if (!user) {
      navigate('/app', { replace: true });
      return;
    }

    // Sync localStorage with database preferences
    const syncPreferences = async () => {
      const { data } = await supabase
        .from('user_language_preferences')
        .select('source_language, target_language, level')
        .eq('user_id', user.id)
        .single();
      
      if (data) {
        // Always sync localStorage with database (DB is source of truth)
        localStorage.setItem('koyi_source_lang', data.source_language);
        localStorage.setItem('koyi_target_lang', data.target_language);
        if (data.level) {
          localStorage.setItem('koyi_level', data.level);
        }
        // Invalidate queries to refresh data with correct language pair
        queryClient.invalidateQueries({ queryKey: ['user-courses'] });
        queryClient.invalidateQueries({ queryKey: ['user-lessons'] });
        setIsReady(true);
      } else {
        // No preferences in DB, redirect to language selection
        navigate('/app/welcome', { replace: true });
      }
    };

    syncPreferences();
  }, [user, loading, navigate, queryClient]);

  // Handle scroll for parallax effect
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    setScrollY(target.scrollTop);
  };

  if (loading || !isReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F4D37]" />
      </div>
    );
  }

  // Match exact refined GameHeader height (MotivationalBanner ~35px + header row ~53px)
  const headerHeight = bannerVisible ? 90 : 54;

  return (
    <div className="h-dvh max-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)] flex flex-col relative overflow-hidden">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />

      {/* Daily Bonus Banner (takes 0px when hidden/inactive) */}
      {!dailyBonusDismissed && (
        <div className="relative z-20 shrink-0" style={{ marginTop: headerHeight }}>
          <DailyBonusBanner onDismiss={() => setDailyBonusDismissed(true)} />
        </div>
      )}

      {/* Main content area — fills all remaining height seamlessly down to BottomTabBar */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-hidden relative z-10 w-full"
        style={{
          marginTop: dailyBonusDismissed ? headerHeight : 0,
        }}
      >
        <Stairway />
      </div>

      <BottomTabBar />

      {/* Daily Streak Modal */}
      <StreakModal
        isOpen={shouldShowModal && !streakLoading}
        onClose={dismissModal}
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        isNewRecord={isNewRecord}
      />
    </div>
  );
}
