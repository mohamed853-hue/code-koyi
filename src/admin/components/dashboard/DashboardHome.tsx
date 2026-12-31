import { Users, BookOpen, GraduationCap, Zap, TrendingUp, Trophy, Target, Flame, Activity, Calendar } from 'lucide-react';
import { useDailyStats, useLanguages, useUserProfiles, useStatsOverview } from '@/hooks/useStats';
import { useUsersByLanguage, useUsersByLevel } from '@/hooks/useUserStats';
import { useCoursesByLanguage, useCoursesByLevel } from '@/hooks/useCourseStats';
import EnhancedStatCard from './EnhancedStatCard';
import EngagementChart from './EngagementChart';
import LanguagePopularityChart from './LanguagePopularityChart';
import UsersByLanguageChart from './UsersByLanguageChart';
import UsersByLevelChart from './UsersByLevelChart';
import CoursesByLanguageChart from './CoursesByLanguageChart';
import CoursesByLevelChart from './CoursesByLevelChart';
import CompletionPieChart from './CompletionPieChart';
import NigerMap from './NigerMap';
import PopularCourses from './PopularCourses';
import XPScatterChart from './XPScatterChart';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function DashboardHome() {
  const { data: dailyStats, isLoading: statsLoading } = useDailyStats(30);
  const { data: languages, isLoading: languagesLoading } = useLanguages();
  const { data: userProfiles, isLoading: profilesLoading } = useUserProfiles(50);
  const { data: overview, isLoading: overviewLoading } = useStatsOverview();
  const { data: usersByLanguage, isLoading: langStatsLoading } = useUsersByLanguage();
  const { data: usersByLevel, isLoading: levelStatsLoading } = useUsersByLevel();
  const { data: coursesByLanguage, isLoading: courseLangLoading } = useCoursesByLanguage();
  const { data: coursesByLevel, isLoading: courseLevelLoading } = useCoursesByLevel();

  const currentDate = format(new Date(), "EEEE d MMMM yyyy", { locale: fr });

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">Tableau Général</h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {currentDate}
          </p>
        </div>
        <motion.div 
          className="flex items-center gap-3 px-4 py-2 bg-card rounded-xl border border-border"
          whileHover={{ scale: 1.02 }}
        >
          <Activity className="w-5 h-5 text-primary animate-pulse" />
          <span className="text-sm font-medium">Données en temps réel</span>
        </motion.div>
      </motion.div>

      {/* Quick Stats - Today */}
      <div>
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"
        >
          <div className="w-2 h-6 rounded-full bg-primary" />
          Statistiques du jour
        </motion.h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <EnhancedStatCard
            title="Utilisateurs Actifs"
            value={overview?.todayActiveUsers || 0}
            subtitle="Aujourd'hui"
            icon={Users}
            iconClassName="bg-primary/10 text-primary"
            delay={0}
          />
          <EnhancedStatCard
            title="Nouveaux Inscrits"
            value={overview?.todayNewUsers || 0}
            subtitle="Aujourd'hui"
            icon={TrendingUp}
            iconClassName="bg-accent/10 text-accent"
            delay={0.05}
          />
          <EnhancedStatCard
            title="Leçons Complétées"
            value={overview?.todayLessonsCompleted || 0}
            subtitle="Aujourd'hui"
            icon={GraduationCap}
            iconClassName="bg-info/10 text-info"
            delay={0.1}
          />
          <EnhancedStatCard
            title="XP Gagnés"
            value={overview?.todayXpEarned?.toLocaleString() || 0}
            subtitle="Aujourd'hui"
            icon={Zap}
            iconClassName="bg-warning/10 text-warning"
            delay={0.15}
          />
        </div>
      </div>

      {/* Content Stats */}
      <div>
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"
        >
          <div className="w-2 h-6 rounded-full bg-accent" />
          Contenu de la plateforme
        </motion.h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <EnhancedStatCard
            title="Total Cours"
            value={overview?.totalCourses || 0}
            icon={BookOpen}
            iconClassName="bg-primary/10 text-primary"
            delay={0.2}
          />
          <EnhancedStatCard
            title="Total Leçons"
            value={overview?.totalLessons || 0}
            icon={Target}
            iconClassName="bg-accent/10 text-accent"
            delay={0.25}
          />
          <EnhancedStatCard
            title="Total Exercices"
            value={overview?.totalExercises || 0}
            icon={Trophy}
            iconClassName="bg-info/10 text-info"
            delay={0.3}
          />
          <EnhancedStatCard
            title="Utilisateurs Enregistrés"
            value={overview?.totalUsers || 0}
            icon={Flame}
            iconClassName="bg-warning/10 text-warning"
            delay={0.35}
          />
        </div>
      </div>

      {/* User Distribution Charts */}
      <div>
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"
        >
          <div className="w-2 h-6 rounded-full bg-info" />
          Distribution des utilisateurs
        </motion.h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UsersByLanguageChart 
            data={usersByLanguage || []} 
            isLoading={langStatsLoading} 
          />
          <UsersByLevelChart 
            data={usersByLevel || []} 
            isLoading={levelStatsLoading} 
          />
        </div>
      </div>

      {/* Course Distribution Charts */}
      <div>
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"
        >
          <div className="w-2 h-6 rounded-full bg-emerald-500" />
          Distribution des cours
        </motion.h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CoursesByLanguageChart 
            data={coursesByLanguage || []} 
            isLoading={courseLangLoading} 
          />
          <CoursesByLevelChart 
            data={coursesByLevel || []} 
            isLoading={courseLevelLoading} 
          />
        </div>
      </div>

      {/* Analytics Section */}
      <div>
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"
        >
          <div className="w-2 h-6 rounded-full bg-purple-500" />
          Analyses détaillées
        </motion.h2>
        <div className="bento-grid">
          <EngagementChart data={dailyStats || []} isLoading={statsLoading} />
          <LanguagePopularityChart data={languages || []} isLoading={languagesLoading} />
          
          <CompletionPieChart
            completed={overview?.completedLessons || 0}
            inProgress={overview?.inProgressLessons || 0}
            notStarted={Math.max(0, (overview?.totalLessons || 0) - (overview?.completedLessons || 0) - (overview?.inProgressLessons || 0))}
            isLoading={overviewLoading}
          />
          <NigerMap />
          
          <XPScatterChart data={userProfiles || []} isLoading={profilesLoading} />
          <PopularCourses />
        </div>
      </div>
    </div>
  );
}