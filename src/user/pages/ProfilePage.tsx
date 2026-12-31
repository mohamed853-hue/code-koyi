import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useGame } from '@/contexts/GameContext';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { useAuth } from '@/hooks/useAuth';
import { useCompletedLessons } from '@/hooks/useLessonProgress';
import { AvatarPicker } from '@/user/components/AvatarPicker';
import { useProfileData } from '@/user/hooks/useProfileData';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationBell } from '@/user/components/NotificationBell';

// Profile components
import { ProfileHeader } from '@/user/components/profile/ProfileHeader';
import { ProfileStats, ProfileStatsSecondary } from '@/user/components/profile/ProfileStats';
import { ProfileBadges } from '@/user/components/profile/ProfileBadges';
import { ProfileQuickActions } from '@/user/components/profile/ProfileQuickActions';
import { ProfileActionButtons } from '@/user/components/profile/ProfileActionButtons';
import { LanguageProgressStats } from '@/user/components/profile/LanguageProgressStats';
import { FavoritesModal } from '@/user/components/profile/FavoritesModal';
import { FriendsSearchModal } from '@/user/components/profile/FriendsSearchModal';
import { InvitationsModal } from '@/user/components/profile/InvitationsModal';
import { SharedCoursesModal } from '@/user/components/profile/SharedCoursesModal';
import { FriendsListModal } from '@/user/components/profile/FriendsListModal';
import { ResetProgressModal } from '@/user/components/profile/ResetProgressModal';
import OfflineCoursesManager from '@/user/components/OfflineCoursesManager';

export default function ProfilePage() {
  const { xp, streak, gems } = useGame();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const completedLessonIds = useCompletedLessons();

  // Modal states
  const [showFavorites, setShowFavorites] = useState(false);
  const [showSearchFriend, setShowSearchFriend] = useState(false);
  const [showInvitations, setShowInvitations] = useState(false);
  const [showSharedCourses, setShowSharedCourses] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showFriendsList, setShowFriendsList] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);

  // Use custom hook for all profile data
  const {
    profile,
    isLoading,
    userBadges,
    allBadges,
    favoriteCourses,
    invitations,
    sharedCourses,
    allUsers,
    friends,
    sendInvitation,
    acceptInvitation,
    rejectInvitation,
    getCourseProgress,
    queryClient,
  } = useProfileData(user?.id);

  // Mark friend invitations as seen when viewing friends list
  useEffect(() => {
    if (showFriendsList) {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  }, [showFriendsList, queryClient]);

  const handleSignOut = async () => {
    await signOut();
    localStorage.removeItem('koyi_source_lang');
    localStorage.removeItem('koyi_target_lang');
    localStorage.removeItem('koyi-game-state');
    navigate('/app');
  };

  // Get current language info
  const targetLang = localStorage.getItem('koyi_target_lang') || '';
  const languageNames: Record<string, string> = {
    fr: 'Français',
    en: 'Anglais',
    ar: 'Arabe',
    es: 'Espagnol',
    it: 'Italien',
  };
  const currentLanguageName = languageNames[targetLang] || targetLang;

  // Calculate XP and lessons for current language only
  const [languageStats, setLanguageStats] = useState({ xp: 0, lessons: 0 });

  useEffect(() => {
    const fetchLanguageStats = async () => {
      if (!user) return;
      const sourceLang = localStorage.getItem('koyi_source_lang') || '';
      
      // Get lesson progress for current language pair
      const { data: progress } = await supabase
        .from('user_lesson_progress')
        .select(`
          xp_earned,
          lesson_id,
          courses!inner(source_language, language_code)
        `)
        .eq('user_id', user.id)
        .eq('courses.source_language', sourceLang)
        .eq('courses.language_code', targetLang)
        .eq('is_completed', true);

      const xp = progress?.reduce((sum, p) => sum + (p.xp_earned || 0), 0) || 0;
      const lessons = progress?.length || 0;
      setLanguageStats({ xp, lessons });
    };

    if (showResetModal) {
      fetchLanguageStats();
    }
  }, [user, showResetModal, targetLang]);

  const handleResetProgress = async () => {
    if (!user) return;
    setIsResetting(true);

    const sourceLang = localStorage.getItem('koyi_source_lang') || '';

    try {
      // 1. Get course IDs for current language pair
      const { data: courses } = await supabase
        .from('courses')
        .select('id')
        .eq('source_language', sourceLang)
        .eq('language_code', targetLang);

      const courseIds = courses?.map(c => c.id) || [];

      if (courseIds.length > 0) {
        // 2. Delete lesson progress for current language only
        await supabase
          .from('user_lesson_progress')
          .delete()
          .eq('user_id', user.id)
          .in('course_id', courseIds);

        // 3. Get lesson IDs for these courses
        const { data: lessons } = await supabase
          .from('lessons')
          .select('id')
          .in('course_id', courseIds);

        const lessonIds = lessons?.map(l => l.id) || [];

        if (lessonIds.length > 0) {
          // 4. Delete exercise errors for current language
          await supabase
            .from('user_exercise_errors')
            .delete()
            .eq('user_id', user.id)
            .in('lesson_id', lessonIds);
        }
      }

      // 5. Update user_profiles: subtract the language-specific XP and lessons
      if (profile) {
        const newXp = Math.max(0, (profile.xp_total || 0) - languageStats.xp);
        const newLessons = Math.max(0, (profile.lessons_completed || 0) - languageStats.lessons);

        await supabase
          .from('user_profiles')
          .update({
            xp_total: newXp,
            lessons_completed: newLessons,
          })
          .eq('user_id', user.id);
      }

      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['user-courses'] });
      queryClient.invalidateQueries({ queryKey: ['user-lessons'] });

      toast.success(`Progression en ${currentLanguageName} réinitialisée !`);
      setShowResetModal(false);
    } catch (error) {
      console.error('Error resetting progress:', error);
      toast.error('Erreur lors de la réinitialisation');
    } finally {
      setIsResetting(false);
    }
  };

  const earnedBadgeIds = userBadges?.map(ub => ub.badge_id) || [];
  const displayXp = profile?.xp_total || xp;
  const displayStreak = profile?.current_streak || streak;
  const displayLessons = profile?.lessons_completed || completedLessonIds.length;

  if (isLoading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F4D37]" />
      </div>
    );
  }

  const headerOffset = bannerVisible ? 90 : 54;

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />

      <div
        className="px-4 pb-28 overflow-y-auto transition-[padding] duration-300"
        style={{ minHeight: '100dvh', paddingTop: headerOffset + 16 }}
      >
        {/* Theme Toggle and Notifications moved here */}
        <div className="flex items-center justify-end gap-2 mb-4">
          <NotificationBell />
          <ThemeToggle />
        </div>

        <ProfileHeader
          profile={profile}
          email={user?.email}
          onAvatarClick={() => setShowAvatarPicker(true)}
        />

        <ProfileStats
          xp={displayXp}
          streak={displayStreak}
          lessons={displayLessons}
        />

        <ProfileStatsSecondary
          lessons={displayLessons}
          gems={gems}
        />

        <ProfileQuickActions
          favoritesCount={favoriteCourses?.length || 0}
          sharedCoursesCount={sharedCourses?.length || 0}
          onShowFavorites={() => setShowFavorites(true)}
          onShowSharedCourses={() => setShowSharedCourses(true)}
        />

        <ProfileBadges
          allBadges={allBadges}
          earnedBadgeIds={earnedBadgeIds}
        />

        <LanguageProgressStats userId={user?.id} />

        <div className="mb-8">
          <OfflineCoursesManager />
        </div>

        <ProfileActionButtons
          invitationsCount={invitations?.length || 0}
          friendsCount={friends?.length || 0}
          currentLanguageName={currentLanguageName}
          onSearchFriend={() => setShowSearchFriend(true)}
          onShowInvitations={() => setShowInvitations(true)}
          onShowFriendsList={() => setShowFriendsList(true)}
          
          onResetProgress={() => setShowResetModal(true)}
          onSignOut={handleSignOut}
        />
      </div>

      {/* Modals */}
      <FavoritesModal
        isOpen={showFavorites}
        onClose={() => setShowFavorites(false)}
        favoriteCourses={favoriteCourses || []}
        getCourseProgress={getCourseProgress}
        onNavigate={navigate}
      />

      <FriendsSearchModal
        isOpen={showSearchFriend}
        onClose={() => setShowSearchFriend(false)}
        allUsers={allUsers}
        currentUserId={user?.id}
        onSendInvitation={(userId) => {
          sendInvitation.mutate(userId);
          setShowSearchFriend(false);
        }}
        isSending={sendInvitation.isPending}
      />

      <InvitationsModal
        isOpen={showInvitations}
        onClose={() => setShowInvitations(false)}
        invitations={invitations || []}
        onAccept={(id) => acceptInvitation.mutate(id)}
        onReject={(id) => rejectInvitation.mutate(id)}
      />

      <SharedCoursesModal
        isOpen={showSharedCourses}
        onClose={() => setShowSharedCourses(false)}
        sharedCourses={sharedCourses || []}
        getCourseProgress={getCourseProgress}
        onNavigate={navigate}
      />

      <FriendsListModal
        isOpen={showFriendsList}
        onClose={() => setShowFriendsList(false)}
        friends={friends || []}
        onAddFriend={() => {
          setShowFriendsList(false);
          setShowSearchFriend(true);
        }}
      />

      <AvatarPicker 
        isOpen={showAvatarPicker} 
        onClose={() => setShowAvatarPicker(false)} 
        currentAvatar={profile?.avatar_url}
      />

      <ResetProgressModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={handleResetProgress}
        isResetting={isResetting}
        xpToLose={languageStats.xp}
        lessonsToLose={languageStats.lessons}
        languageName={currentLanguageName}
      />

      <BottomTabBar />
    </div>
  );
}
