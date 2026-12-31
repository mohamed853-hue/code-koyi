import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, ComposedChart } from 'recharts';
import { TrendingUp, Users, BookOpen, Zap, Target, Globe, Award, Calendar, Activity, Flame, Crown, MessageSquare, Share2, BarChart2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const COLORS = ['#10b981', '#f97316', '#8b5cf6', '#3b82f6', '#ef4444', '#eab308', '#06b6d4', '#ec4899'];

interface RealTimeStats {
  total_users: number;
  today_new_users: number;
  today_active: number;
  total_xp: number;
  total_lessons_completed: number;
  today_xp: number;
  total_courses: number;
  total_exercises: number;
  avg_streak: number;
  max_streak: number;
  total_user_courses: number;
  total_challenges: number;
  total_friendships: number;
}

interface LanguageStats {
  language_code: string;
  language_name: string;
  flag_emoji: string;
  learners: number;
  courses_count: number;
  total_xp: number;
  lessons_completed: number;
}

interface UserActivity {
  user_id: string;
  display_name: string;
  avatar_url: string;
  xp_total: number;
  lessons_completed: number;
  current_streak: number;
  league: string;
  last_activity_at: string;
}

// Hook for real-time stats
function useRealTimeStats() {
  return useQuery({
    queryKey: ['real-time-stats'],
    queryFn: async (): Promise<RealTimeStats> => {
      const [
        { count: totalUsers },
        { count: todayNewUsers },
        { count: todayActive },
        { data: xpData },
        { count: totalLessonsCompleted },
        { data: todayXpData },
        { count: totalCourses },
        { count: totalExercises },
        { data: streakData },
        { count: totalUserCourses },
        { count: totalChallenges },
        { count: totalFriendships }
      ] = await Promise.all([
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }).gte('created_at', new Date().toISOString().split('T')[0]),
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }).gte('last_activity_at', new Date().toISOString().split('T')[0]),
        supabase.from('user_profiles').select('xp_total'),
        supabase.from('user_lesson_progress').select('*', { count: 'exact', head: true }).eq('is_completed', true),
        supabase.from('user_lesson_progress').select('xp_earned').gte('completed_at', new Date().toISOString().split('T')[0]),
        supabase.from('courses').select('*', { count: 'exact', head: true }),
        supabase.from('exercises').select('*', { count: 'exact', head: true }),
        supabase.from('user_profiles').select('current_streak, longest_streak'),
        supabase.from('user_created_courses').select('*', { count: 'exact', head: true }),
        supabase.from('friend_challenges').select('*', { count: 'exact', head: true }),
        supabase.from('friends').select('*', { count: 'exact', head: true })
      ]);

      const totalXp = xpData?.reduce((sum, row) => sum + (row.xp_total || 0), 0) || 0;
      const todayXp = todayXpData?.reduce((sum, row) => sum + (row.xp_earned || 0), 0) || 0;
      const avgStreak = streakData?.length ? Math.round(streakData.reduce((sum, row) => sum + (row.current_streak || 0), 0) / streakData.length) : 0;
      const maxStreak = streakData?.reduce((max, row) => Math.max(max, row.longest_streak || 0), 0) || 0;

      return {
        total_users: totalUsers || 0,
        today_new_users: todayNewUsers || 0,
        today_active: todayActive || 0,
        total_xp: totalXp,
        total_lessons_completed: totalLessonsCompleted || 0,
        today_xp: todayXp,
        total_courses: totalCourses || 0,
        total_exercises: totalExercises || 0,
        avg_streak: avgStreak,
        max_streak: maxStreak,
        total_user_courses: totalUserCourses || 0,
        total_challenges: totalChallenges || 0,
        total_friendships: Math.floor((totalFriendships || 0) / 2) // Bidirectional
      };
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });
}

// Hook for language stats
function useLanguageStats() {
  return useQuery({
    queryKey: ['language-stats'],
    queryFn: async (): Promise<LanguageStats[]> => {
      // Get all courses with their language info
      const { data: courses } = await supabase
        .from('courses')
        .select('id, language_code');

      const { data: languages } = await supabase
        .from('languages')
        .select('code, name, flag_emoji');

      const { data: lessonProgress } = await supabase
        .from('user_lesson_progress')
        .select('lesson_id, user_id, xp_earned, is_completed');

      const { data: lessons } = await supabase
        .from('lessons')
        .select('id, course_id');

      // Build language stats
      const languageMap = new Map<string, LanguageStats>();

      languages?.forEach(lang => {
        languageMap.set(lang.code, {
          language_code: lang.code,
          language_name: lang.name,
          flag_emoji: lang.flag_emoji || '🏳️',
          learners: 0,
          courses_count: 0,
          total_xp: 0,
          lessons_completed: 0
        });
      });

      // Count courses per language
      courses?.forEach(course => {
        const stats = languageMap.get(course.language_code);
        if (stats) {
          stats.courses_count++;
        }
      });

      // Calculate XP and lessons per language
      const courseLanguageMap = new Map<string, string>(courses?.map(c => [c.id, c.language_code]) || []);
      const lessonCourseMap = new Map<string, string>(lessons?.map(l => [l.id, l.course_id]) || []);
      const usersByLanguage = new Map<string, Set<string>>();

      lessonProgress?.forEach(progress => {
        const courseId = lessonCourseMap.get(progress.lesson_id);
        if (courseId) {
          const langCode = courseLanguageMap.get(courseId);
          if (langCode) {
            const stats = languageMap.get(langCode);
            if (stats) {
              stats.total_xp += progress.xp_earned || 0;
              if (progress.is_completed) {
                stats.lessons_completed++;
              }
              
              // Track unique users per language
              if (!usersByLanguage.has(langCode)) {
                usersByLanguage.set(langCode, new Set());
              }
              usersByLanguage.get(langCode)?.add(progress.user_id);
            }
          }
        }
      });

      // Set learner counts
      usersByLanguage.forEach((users, langCode) => {
        const stats = languageMap.get(langCode);
        if (stats) {
          stats.learners = users.size;
        }
      });

      return Array.from(languageMap.values()).filter(s => s.courses_count > 0 || s.learners > 0);
    }
  });
}

// Hook for user activity
function useUserActivity() {
  return useQuery({
    queryKey: ['user-activity'],
    queryFn: async (): Promise<UserActivity[]> => {
      const { data } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, avatar_url, xp_total, lessons_completed, current_streak, league, last_activity_at')
        .order('last_activity_at', { ascending: false })
        .limit(20);

      return (data || []) as UserActivity[];
    }
  });
}

// Hook for daily trends (last 7 days)
function useDailyTrends() {
  return useQuery({
    queryKey: ['daily-trends'],
    queryFn: async () => {
      const days = [];
      const now = new Date();
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        const nextDateStr = nextDate.toISOString().split('T')[0];

        const [
          { count: newUsers },
          { count: activeUsers },
          { count: lessonsCompleted },
          { data: xpData }
        ] = await Promise.all([
          supabase.from('user_profiles').select('*', { count: 'exact', head: true })
            .gte('created_at', dateStr).lt('created_at', nextDateStr),
          supabase.from('user_profiles').select('*', { count: 'exact', head: true })
            .gte('last_activity_at', dateStr).lt('last_activity_at', nextDateStr),
          supabase.from('user_lesson_progress').select('*', { count: 'exact', head: true })
            .eq('is_completed', true).gte('completed_at', dateStr).lt('completed_at', nextDateStr),
          supabase.from('user_lesson_progress').select('xp_earned')
            .gte('completed_at', dateStr).lt('completed_at', nextDateStr)
        ]);

        days.push({
          date: date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
          fullDate: dateStr,
          newUsers: newUsers || 0,
          activeUsers: activeUsers || 0,
          lessonsCompleted: lessonsCompleted || 0,
          xpEarned: xpData?.reduce((sum, row) => sum + (row.xp_earned || 0), 0) || 0
        });
      }

      return days;
    }
  });
}

// Hook for weekly trends (4 weeks)
function useWeeklyTrends() {
  return useQuery({
    queryKey: ['weekly-trends'],
    queryFn: async () => {
      const weeks: Array<{
        week: string;
        weekNumber: number;
        newUsers: number;
        activeUsers: number;
        lessonsCompleted: number;
        xpEarned: number;
        challengesCompleted: number;
      }> = [];
      
      const now = new Date();
      
      for (let i = 3; i >= 0; i--) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (i * 7) - weekStart.getDay());
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);
        
        const weekStartStr = weekStart.toISOString();
        const weekEndStr = weekEnd.toISOString();

        const [
          { count: newUsers },
          { count: activeUsers },
          { count: lessonsCompleted },
          { data: xpData },
          { count: challengesCompleted }
        ] = await Promise.all([
          supabase.from('user_profiles').select('*', { count: 'exact', head: true })
            .gte('created_at', weekStartStr).lt('created_at', weekEndStr),
          supabase.from('user_profiles').select('*', { count: 'exact', head: true })
            .gte('last_activity_at', weekStartStr).lt('last_activity_at', weekEndStr),
          supabase.from('user_lesson_progress').select('*', { count: 'exact', head: true })
            .eq('is_completed', true).gte('completed_at', weekStartStr).lt('completed_at', weekEndStr),
          supabase.from('user_lesson_progress').select('xp_earned')
            .gte('completed_at', weekStartStr).lt('completed_at', weekEndStr),
          supabase.from('friend_challenges').select('*', { count: 'exact', head: true })
            .eq('status', 'completed').gte('completed_at', weekStartStr).lt('completed_at', weekEndStr)
        ]);

        weeks.push({
          week: `Sem ${4 - i}`,
          weekNumber: 4 - i,
          newUsers: newUsers || 0,
          activeUsers: activeUsers || 0,
          lessonsCompleted: lessonsCompleted || 0,
          xpEarned: xpData?.reduce((sum, row) => sum + (row.xp_earned || 0), 0) || 0,
          challengesCompleted: challengesCompleted || 0
        });
      }

      return weeks;
    }
  });
}

export default function StatisticsPage() {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const { data: stats, isLoading: statsLoading } = useRealTimeStats();
  const { data: languageStats, isLoading: langLoading } = useLanguageStats();
  const { data: userActivity, isLoading: activityLoading } = useUserActivity();
  const { data: dailyTrends, isLoading: trendsLoading } = useDailyTrends();
  const { data: weeklyTrends, isLoading: weeklyLoading } = useWeeklyTrends();

  const isLoading = statsLoading || langLoading;

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Chargement des statistiques en temps réel...</div>;
  }

  const langStatsArray = Array.isArray(languageStats) ? languageStats : [];
  const selectedLangStats = selectedLanguage === 'all' 
    ? langStatsArray 
    : langStatsArray.filter(l => l.language_code === selectedLanguage);

  const totalByLanguage = selectedLangStats.reduce((acc, lang) => ({
    learners: acc.learners + lang.learners,
    courses: acc.courses + lang.courses_count,
    xp: acc.xp + lang.total_xp,
    lessons: acc.lessons + lang.lessons_completed
  }), { learners: 0, courses: 0, xp: 0, lessons: 0 });

  return (
    <div className="space-y-6 animate-slide-in">
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
          <TabsTrigger value="languages">Par Langue</TabsTrigger>
          <TabsTrigger value="trends">Tendances</TabsTrigger>
          <TabsTrigger value="activity">Activité</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Real-time Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="shadow-soft bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center">
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Utilisateurs Total</p>
                    <p className="text-2xl font-bold text-primary">{stats?.total_users || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft bg-gradient-to-br from-accent/5 to-accent/10 border-accent/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-accent/20 flex items-center justify-center">
                    <Activity className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Actifs Aujourd'hui</p>
                    <p className="text-2xl font-bold text-accent">{stats?.today_active || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft bg-gradient-to-br from-purple-500/5 to-purple-500/10 border-purple-500/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center">
                    <Zap className="w-6 h-6 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">XP Total</p>
                    <p className="text-2xl font-bold text-purple-500">{stats?.total_xp?.toLocaleString() || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Leçons Terminées</p>
                    <p className="text-2xl font-bold text-blue-500">{stats?.total_lessons_completed || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <BookOpen className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.total_courses || 0}</p>
                <p className="text-xs text-muted-foreground">Cours Admin</p>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <Target className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.total_exercises || 0}</p>
                <p className="text-xs text-muted-foreground">Exercices</p>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <MessageSquare className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.total_user_courses || 0}</p>
                <p className="text-xs text-muted-foreground">Cours Utilisateurs</p>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <Flame className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.avg_streak || 0}j</p>
                <p className="text-xs text-muted-foreground">Streak Moyen</p>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <Crown className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.max_streak || 0}j</p>
                <p className="text-xs text-muted-foreground">Record Streak</p>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-4 text-center">
                <Share2 className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xl font-bold">{stats?.total_friendships || 0}</p>
                <p className="text-xs text-muted-foreground">Amitiés</p>
              </CardContent>
            </Card>
          </div>

          {/* Today's Activity */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Activité d'Aujourd'hui
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-primary/5 rounded-xl">
                  <p className="text-3xl font-bold text-primary">{stats?.today_new_users || 0}</p>
                  <p className="text-sm text-muted-foreground">Nouveaux inscrits</p>
                </div>
                <div className="text-center p-4 bg-accent/5 rounded-xl">
                  <p className="text-3xl font-bold text-accent">{stats?.today_active || 0}</p>
                  <p className="text-sm text-muted-foreground">Utilisateurs actifs</p>
                </div>
                <div className="text-center p-4 bg-purple-500/5 rounded-xl">
                  <p className="text-3xl font-bold text-purple-500">{stats?.today_xp || 0}</p>
                  <p className="text-sm text-muted-foreground">XP gagnés</p>
                </div>
                <div className="text-center p-4 bg-blue-500/5 rounded-xl">
                  <p className="text-3xl font-bold text-blue-500">{stats?.total_challenges || 0}</p>
                  <p className="text-sm text-muted-foreground">Défis créés</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Languages Tab */}
        <TabsContent value="languages" className="space-y-6">
          <div className="flex items-center gap-4">
            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Toutes les langues" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">🌍 Toutes les langues</SelectItem>
                {langStatsArray.map(lang => (
                  <SelectItem key={lang.language_code} value={lang.language_code}>
                    {lang.flag_emoji} {lang.language_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Stats by selected language */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="shadow-soft">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Apprenants</p>
                    <p className="text-2xl font-bold">{totalByLanguage.learners}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Cours</p>
                    <p className="text-2xl font-bold">{totalByLanguage.courses}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center">
                    <Zap className="w-6 h-6 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">XP Gagnés</p>
                    <p className="text-2xl font-bold">{totalByLanguage.xp}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                    <Award className="w-6 h-6 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Leçons Terminées</p>
                    <p className="text-2xl font-bold">{totalByLanguage.lessons}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Language comparison chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  Apprenants par Langue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {!langStatsArray.length ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={langStatsArray} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" />
                        <YAxis 
                          type="category" 
                          dataKey="language_name" 
                          width={100}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          formatter={(value, name) => [value, name === 'learners' ? 'Apprenants' : name]}
                          contentStyle={{
                            backgroundColor: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                          }}
                        />
                        <Bar dataKey="learners" fill="#10b981" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-500" />
                  XP par Langue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {!langStatsArray.length ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={langStatsArray.filter(l => l.total_xp > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="total_xp"
                          label={({ language_name, total_xp }) => `${language_name}: ${total_xp} XP`}
                          labelLine={true}
                        >
                          {langStatsArray.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed language table */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle>Détail par Langue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Langue</th>
                      <th className="text-right py-3 px-4">Apprenants</th>
                      <th className="text-right py-3 px-4">Cours</th>
                      <th className="text-right py-3 px-4">Leçons Terminées</th>
                      <th className="text-right py-3 px-4">XP Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {langStatsArray.map(lang => (
                      <tr key={lang.language_code} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4 font-medium">
                          {lang.flag_emoji} {lang.language_name}
                        </td>
                        <td className="text-right py-3 px-4">{lang.learners}</td>
                        <td className="text-right py-3 px-4">{lang.courses_count}</td>
                        <td className="text-right py-3 px-4">{lang.lessons_completed}</td>
                        <td className="text-right py-3 px-4 font-medium text-purple-500">{lang.total_xp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Nouveaux Utilisateurs (7 jours)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {trendsLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Chargement...
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyTrends}>
                        <defs>
                          <linearGradient id="colorNewUsers" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="newUsers"
                          name="Nouveaux inscrits"
                          stroke="#10b981"
                          fillOpacity={1}
                          fill="url(#colorNewUsers)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-accent" />
                  Utilisateurs Actifs (7 jours)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {trendsLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Chargement...
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dailyTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="activeUsers"
                          name="Utilisateurs actifs"
                          stroke="#f97316"
                          strokeWidth={2}
                          dot={{ fill: '#f97316', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                  Leçons Terminées (7 jours)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {trendsLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Chargement...
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="lessonsCompleted" name="Leçons" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-500" />
                  XP Distribués (7 jours)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {trendsLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Chargement...
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyTrends}>
                        <defs>
                          <linearGradient id="colorXP" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="xpEarned"
                          name="XP gagnés"
                          stroke="#8b5cf6"
                          fillOpacity={1}
                          fill="url(#colorXP)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Trends Section */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Tendances Hebdomadaires (4 semaines)
            </h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly Comparison Chart */}
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BarChart2 className="w-5 h-5 text-primary" />
                    Comparaison Hebdomadaire
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    {weeklyLoading ? (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        Chargement...
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyTrends || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'white',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            }}
                          />
                          <Legend />
                          <Bar dataKey="newUsers" name="Nouveaux" fill="#10b981" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="activeUsers" name="Actifs" fill="#f97316" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Weekly XP & Lessons Chart */}
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Zap className="w-5 h-5 text-purple-500" />
                    XP & Leçons par Semaine
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    {weeklyLoading ? (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        Chargement...
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={weeklyTrends || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                          <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'white',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            }}
                          />
                          <Legend />
                          <Bar yAxisId="left" dataKey="lessonsCompleted" name="Leçons" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          <Line yAxisId="right" type="monotone" dataKey="xpEarned" name="XP" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 5 }} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Weekly Challenges Chart */}
              <Card className="shadow-soft lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className="w-5 h-5 text-accent" />
                    Évolution Globale (4 semaines)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    {weeklyLoading ? (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        Chargement...
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={weeklyTrends || []}>
                          <defs>
                            <linearGradient id="colorWeeklyUsers" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorWeeklyLessons" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorWeeklyChallenges" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'white',
                              border: 'none',
                              borderRadius: '12px',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            }}
                          />
                          <Legend />
                          <Area type="monotone" dataKey="activeUsers" name="Actifs" stroke="#10b981" fillOpacity={1} fill="url(#colorWeeklyUsers)" />
                          <Area type="monotone" dataKey="lessonsCompleted" name="Leçons" stroke="#3b82f6" fillOpacity={1} fill="url(#colorWeeklyLessons)" />
                          <Area type="monotone" dataKey="challengesCompleted" name="Défis" stroke="#f97316" fillOpacity={1} fill="url(#colorWeeklyChallenges)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Activité Récente des Utilisateurs
              </CardTitle>
              <CardDescription>Les 20 dernières activités</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLoading ? (
                <div className="text-center py-8 text-muted-foreground">Chargement...</div>
              ) : (
                <div className="space-y-3">
                  {userActivity?.map(user => (
                    <div key={user.user_id} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                          {user.avatar_url || '👤'}
                        </div>
                        <div>
                          <p className="font-medium">{user.display_name || 'Utilisateur'}</p>
                          <p className="text-xs text-muted-foreground">
                            Dernière activité: {user.last_activity_at ? new Date(user.last_activity_at).toLocaleString('fr-FR') : 'Jamais'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-bold text-purple-500">{user.xp_total}</p>
                          <p className="text-xs text-muted-foreground">XP</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-blue-500">{user.lessons_completed}</p>
                          <p className="text-xs text-muted-foreground">Leçons</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-accent">{user.current_streak}j</p>
                          <p className="text-xs text-muted-foreground">Streak</p>
                        </div>
                        <div className="px-2 py-1 rounded-full bg-primary/10 text-xs capitalize">
                          {user.league}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}