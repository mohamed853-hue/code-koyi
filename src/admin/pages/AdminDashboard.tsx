import { useState } from 'react';
import Sidebar, { ViewType } from '../components/layout/Sidebar';
import DashboardHome from '../components/dashboard/DashboardHome';
import CourseStudio from '../components/CourseStudio';
import LessonEditor from '../components/LessonEditor';
import GamificationEngine from '../components/GamificationEngine';
import EnhancedUsersManagement from '../components/EnhancedUsersManagement';
import LanguagesManagement from '../components/LanguagesManagement';
import SmartPush from '../components/SmartPush';
import SettingsPage from '../components/SettingsPage';
import StatisticsPage from '../components/StatisticsPage';
import RealTimeDashboard from '../components/RealTimeDashboard';
import CoursesModeration from '../components/CoursesModeration';
import TagsManager from '../components/TagsManager';
import CourseImportExport from '../components/CourseImportExport';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  BookOpen,
  Trophy,
  Bell,
  Users,
  Globe,
  BarChart3,
  Settings,
  Plus,
  Activity,
  Shield,
  Tag,
  FileSpreadsheet,
} from 'lucide-react';

const VIEW_TITLES: Record<ViewType, { title: string; icon: typeof LayoutDashboard }> = {
  dashboard: { title: 'Tableau Général', icon: LayoutDashboard },
  courses: { title: 'Courses Studio', icon: BookOpen },
  'new-course': { title: 'Nouveau Cours', icon: Plus },
  'lesson-editor': { title: 'Éditeur de Leçon', icon: BookOpen },
  gamification: { title: 'Gamification Engine', icon: Trophy },
  push: { title: 'Smart Push', icon: Bell },
  users: { title: 'Utilisateurs', icon: Users },
  languages: { title: 'Langues', icon: Globe },
  stats: { title: 'Statistiques', icon: BarChart3 },
  settings: { title: 'Paramètres', icon: Settings },
  realtime: { title: 'Temps Réel', icon: Activity },
  moderation: { title: 'Modération', icon: Shield },
  tags: { title: 'Tags & Catégories', icon: Tag },
  'import-export': { title: 'Import/Export CSV', icon: FileSpreadsheet },
};

export default function AdminDashboard() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleEditLesson = (courseId: string, lessonId: string) => {
    setSelectedCourseId(courseId);
    setSelectedLessonId(lessonId);
    setCurrentView('lesson-editor');
  };

  const viewInfo = VIEW_TITLES[currentView];
  const ViewIcon = viewInfo.icon;

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardHome />;
      case 'realtime':
        return <RealTimeDashboard />;
      case 'moderation':
        return <CoursesModeration />;
      case 'courses':
        return <CourseStudio />;
      case 'new-course':
        return <CourseStudio />;
      case 'lesson-editor':
        return selectedCourseId && selectedLessonId ? (
          <LessonEditor
            courseId={selectedCourseId}
            lessonId={selectedLessonId}
            onBack={() => setCurrentView('courses')}
          />
        ) : null;
      case 'gamification':
        return <GamificationEngine />;
      case 'push':
        return <SmartPush />;
      case 'users':
        return <EnhancedUsersManagement />;
      case 'languages':
        return <LanguagesManagement />;
      case 'stats':
        return <StatisticsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'tags':
        return <TagsManager />;
      case 'import-export':
        return <CourseImportExport />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main Content */}
      <main
        className={cn(
          'min-h-screen transition-all duration-300',
          sidebarOpen ? 'ml-64' : 'ml-16'
        )}
      >
        {/* Header */}
        <header className="h-16 border-b border-border flex items-center px-6 bg-card sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <ViewIcon className="w-5 h-5 text-primary" />
            <h1 className="font-semibold text-lg">{viewInfo.title}</h1>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
