import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "next-themes";
import OfflineIndicator from "@/components/OfflineIndicator";
import NotFound from "./pages/NotFound";

// Admin App Pages
import AdminIndexPage from "./admin/pages/AdminIndexPage";
import AdminAuthPage from "./admin/pages/AdminAuthPage";

// User App Pages
import UserLayout from "./user/pages/UserLayout";
import UserAuthPage from "./user/pages/UserAuthPage";
import WelcomePage from "./user/pages/WelcomePage";
import HomePage from "./user/pages/HomePage";
import SourceLanguagePage from "./user/pages/SourceLanguagePage";
import TargetLanguagePage from "./user/pages/TargetLanguagePage";
import LevelSelectionPage from "./user/pages/LevelSelectionPage";
import CoursesPage from "./user/pages/CoursesPage";
import LeaderboardPage from "./user/pages/LeaderboardPage";
import CreationPage from "./user/pages/CreationPage";
import ProfilePage from "./user/pages/ProfilePage";
import LessonPage from "./user/pages/LessonPage";
import LessonCompletePage from "./user/pages/LessonCompletePage";
import NoLivesPage from "./user/pages/NoLivesPage";
import DojoPage from "./user/pages/DojoPage";
import ShopPage from "./user/pages/ShopPage";
import PracticePage from "./user/pages/PracticePage";
import HardModePage from "./user/pages/HardModePage";
import QuickReviewPage from "./user/pages/QuickReviewPage";
import TimedModePage from "./user/pages/TimedModePage";
import DailyChallengesPage from "./user/pages/DailyChallengesPage";
import FriendChallengePage from "./user/pages/FriendChallengePage";
import ChallengePlayPage from "./user/pages/ChallengePlayPage";
import DojoLeaderboardPage from "./user/pages/DojoLeaderboardPage";
import DojoFriendsLeaderboardPage from "./user/pages/DojoFriendsLeaderboardPage";
import BossBattlePage from "./user/pages/BossBattlePage";
import CoopBossBattlePage from "./user/pages/CoopBossBattlePage";
import FriendCoursesPage from "./user/pages/FriendCoursesPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

const queryClient = new QueryClient();
const appMode = (import.meta.env.VITE_APP_MODE || "combined").toLowerCase();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <OfflineIndicator />
          <BrowserRouter>
            {appMode === "admin" ? (
              <Routes>
                <Route path="/" element={<Navigate to="/admin" replace />} />
                <Route path="/admin" element={<AdminIndexPage />} />
                <Route path="/admin/auth" element={<AdminAuthPage />} />
                <Route path="/auth" element={<Navigate to="/admin/auth" replace />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            ) : appMode === "user" ? (
              <Routes>
                <Route path="/" element={<Navigate to="/app" replace />} />
                <Route path="/app" element={<UserLayout />}>
                  <Route index element={<UserAuthPage />} />
                  <Route path="welcome" element={<WelcomePage />} />
                  <Route path="choose-source-language" element={<SourceLanguagePage />} />
                  <Route path="choose-target-language" element={<TargetLanguagePage />} />
                  <Route path="choose-level" element={<LevelSelectionPage />} />
                  <Route path="home" element={<HomePage />} />
                  <Route path="courses" element={<CoursesPage />} />
                  <Route path="dojo" element={<DojoPage />} />
                  <Route path="shop" element={<ShopPage />} />
                  <Route path="leaderboard" element={<LeaderboardPage />} />
                  <Route path="creation" element={<CreationPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="lesson/:lessonId" element={<LessonPage />} />
                  <Route path="lesson-complete" element={<LessonCompletePage />} />
                  <Route path="no-lives" element={<NoLivesPage />} />
                  <Route path="practice/:courseId" element={<PracticePage />} />
                  <Route path="hard-mode" element={<HardModePage />} />
                  <Route path="quick-review" element={<QuickReviewPage />} />
                  <Route path="timed-mode" element={<TimedModePage />} />
                  <Route path="daily-challenges" element={<DailyChallengesPage />} />
                  <Route path="friend-challenge" element={<FriendChallengePage />} />
                  <Route path="challenge-play/:challengeId" element={<ChallengePlayPage />} />
                  <Route path="dojo-leaderboard" element={<DojoLeaderboardPage />} />
                  <Route path="dojo-friends-leaderboard" element={<DojoFriendsLeaderboardPage />} />
                  <Route path="boss-battle" element={<BossBattlePage />} />
                  <Route path="coop-boss" element={<CoopBossBattlePage />} />
                  <Route path="coop-boss/:battleId" element={<CoopBossBattlePage />} />
                  <Route path="friend-courses" element={<FriendCoursesPage />} />
                </Route>
                <Route path="/auth" element={<Navigate to="/app" replace />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="*" element={<Navigate to="/app" replace />} />
              </Routes>
            ) : (
              <Routes>
                <Route path="/admin" element={<AdminIndexPage />} />
                <Route path="/admin/auth" element={<AdminAuthPage />} />
                <Route path="/" element={<Navigate to="/app" replace />} />
                <Route path="/auth" element={<AdminAuthPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/app" element={<UserLayout />}>
                  <Route index element={<UserAuthPage />} />
                  <Route path="welcome" element={<WelcomePage />} />
                  <Route path="choose-source-language" element={<SourceLanguagePage />} />
                  <Route path="choose-target-language" element={<TargetLanguagePage />} />
                  <Route path="choose-level" element={<LevelSelectionPage />} />
                  <Route path="home" element={<HomePage />} />
                  <Route path="courses" element={<CoursesPage />} />
                  <Route path="dojo" element={<DojoPage />} />
                  <Route path="shop" element={<ShopPage />} />
                  <Route path="leaderboard" element={<LeaderboardPage />} />
                  <Route path="creation" element={<CreationPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="lesson/:lessonId" element={<LessonPage />} />
                  <Route path="lesson-complete" element={<LessonCompletePage />} />
                  <Route path="no-lives" element={<NoLivesPage />} />
                  <Route path="practice/:courseId" element={<PracticePage />} />
                  <Route path="hard-mode" element={<HardModePage />} />
                  <Route path="quick-review" element={<QuickReviewPage />} />
                  <Route path="timed-mode" element={<TimedModePage />} />
                  <Route path="daily-challenges" element={<DailyChallengesPage />} />
                  <Route path="friend-challenge" element={<FriendChallengePage />} />
                  <Route path="challenge-play/:challengeId" element={<ChallengePlayPage />} />
                  <Route path="dojo-leaderboard" element={<DojoLeaderboardPage />} />
                  <Route path="dojo-friends-leaderboard" element={<DojoFriendsLeaderboardPage />} />
                  <Route path="boss-battle" element={<BossBattlePage />} />
                  <Route path="coop-boss" element={<CoopBossBattlePage />} />
                  <Route path="coop-boss/:battleId" element={<CoopBossBattlePage />} />
                  <Route path="friend-courses" element={<FriendCoursesPage />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            )}
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
