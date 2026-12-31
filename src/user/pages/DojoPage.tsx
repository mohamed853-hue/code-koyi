import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { useDojoData } from '@/user/hooks/useDojoData';

// Dojo components
import { DojoHeader } from '@/user/components/dojo/DojoHeader';
import { DojoErrorStats } from '@/user/components/dojo/DojoErrorStats';
import { DojoPracticeModes } from '@/user/components/dojo/DojoPracticeModes';
import { DojoLeaderboardButtons } from '@/user/components/dojo/DojoLeaderboardButtons';
import { DojoFriendsProgressModal } from '@/user/components/dojo/DojoFriendsProgressModal';

export default function DojoPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showFriendsProgress, setShowFriendsProgress] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);

  const {
    errors,
    errorsToReview,
    isLoading,
    refetch,
    friends,
    sharedCourses,
    handleHardMode,
    handleQuickReview,
    getFriendCourseProgress,
  } = useDojoData(user?.id);

  const headerOffset = bannerVisible ? 90 : 54;

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />

      <div
        className="px-4 pb-28 overflow-y-auto transition-[padding] duration-300"
        style={{ minHeight: '100dvh', paddingTop: headerOffset + 18 }}
      >
        <DojoHeader />

        <DojoErrorStats
          errorsToReview={errorsToReview.length}
          isLoading={isLoading}
          onRefresh={() => refetch()}
        />

        <DojoPracticeModes
          errorsToReviewCount={errorsToReview.length}
          onHardMode={handleHardMode}
          onQuickReview={handleQuickReview}
          onTimedMode={() => navigate('/app/timed-mode')}
          onDailyChallenges={() => navigate('/app/daily-challenges')}
          onFriendChallenge={() => navigate('/app/friend-challenge')}
          onBossBattle={() => navigate('/app/boss-battle')}
        />

        <DojoLeaderboardButtons
          onCoopBoss={() => navigate('/app/coop-boss')}
          onFriendsLeaderboard={() => navigate('/app/dojo-friends-leaderboard')}
          onGlobalLeaderboard={() => navigate('/app/dojo-leaderboard')}
          onFriendCourses={() => navigate('/app/friend-courses')}
        />

      </div>

      <DojoFriendsProgressModal
        isOpen={showFriendsProgress}
        onClose={() => setShowFriendsProgress(false)}
        sharedCourses={sharedCourses || []}
        friends={friends || []}
        getFriendCourseProgress={getFriendCourseProgress}
        onNavigate={navigate}
      />

      <BottomTabBar />
    </div>
  );
}
