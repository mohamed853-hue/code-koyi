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

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-background">
      <GameHeader />

      <div className="pt-20 px-4 pb-28 overflow-y-auto" style={{ minHeight: 'calc(100vh - 70px)' }}>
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
