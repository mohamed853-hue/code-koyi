import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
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
  LogOut,
  ChevronLeft,
  ChevronRight,
  Tag,
  FileSpreadsheet,
} from 'lucide-react';

export type ViewType = 
  | 'dashboard'
  | 'courses'
  | 'new-course'
  | 'lesson-editor'
  | 'gamification'
  | 'push'
  | 'users'
  | 'languages'
  | 'stats'
  | 'settings'
  | 'realtime'
  | 'moderation'
  | 'tags'
  | 'import-export';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  isOpen: boolean;
  onToggle: () => void;
}

interface NavItem {
  id: ViewType;
  label: string;
  icon: typeof LayoutDashboard;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Tableau Général', icon: LayoutDashboard },
  { id: 'realtime', label: 'Temps Réel', icon: BarChart3 },
  { id: 'courses', label: 'Courses (Studio)', icon: BookOpen },
  { id: 'tags', label: 'Tags & Catégories', icon: Tag },
  { id: 'import-export', label: 'Import/Export', icon: FileSpreadsheet },
  { id: 'moderation', label: 'Modération', icon: Users },
  { id: 'gamification', label: 'Gamification', icon: Trophy },
  { id: 'push', label: 'Smart Push', icon: Bell },
  { id: 'users', label: 'Utilisateurs', icon: Users },
  { id: 'languages', label: 'Langues', icon: Globe },
  { id: 'stats', label: 'Statistiques', icon: BarChart3 },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export default function Sidebar({ currentView, onViewChange, isOpen, onToggle }: SidebarProps) {
  const { user, signOut } = useAuth();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300 z-50 flex flex-col',
        isOpen ? 'w-64' : 'w-16'
      )}
    >
      {/* Header with Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-primary flex items-center justify-center shrink-0">
            <span className="text-xl font-bold text-primary-foreground">K</span>
          </div>
          {isOpen && (
            <div className="animate-fade-in">
              <h1 className="font-bold text-lg text-sidebar-foreground">
                <span className="text-primary">K</span>oyi
              </h1>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">Admin</span>
                <span className="text-xs bg-muted px-1.5 py-0.5 rounded">🇫🇷 FR</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id || 
            (item.id === 'courses' && (currentView === 'new-course' || currentView === 'lesson-editor'));
          
          return (
            <Button
              key={item.id}
              variant="ghost"
              className={cn(
                'w-full justify-start gap-3 h-11 transition-all duration-200 group',
                isActive 
                  ? 'bg-primary/10 text-primary hover:bg-primary/15' 
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary hover:translate-x-1',
                !isOpen && 'justify-center px-3'
              )}
              onClick={() => onViewChange(item.id)}
            >
              <Icon className={cn(
                'w-5 h-5 shrink-0 transition-transform',
                isActive && 'scale-110'
              )} />
              {isOpen && (
                <span className="animate-fade-in font-medium">{item.label}</span>
              )}
            </Button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border space-y-2">
        {isOpen && user && (
          <p className="text-xs text-muted-foreground truncate px-3 animate-fade-in">
            {user.email}
          </p>
        )}
        <Button
          variant="ghost"
          className={cn(
            'w-full justify-start gap-3 h-11 text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive',
            !isOpen && 'justify-center px-3'
          )}
          onClick={signOut}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {isOpen && <span className="animate-fade-in">Déconnexion</span>}
        </Button>
        
        {isOpen && (
          <p className="text-xs text-muted-foreground text-center animate-fade-in">
            v1.0.0
          </p>
        )}
      </div>

      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 bg-card border border-border rounded-full flex items-center justify-center shadow-sm hover:bg-muted transition-colors"
      >
        {isOpen ? (
          <ChevronLeft className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        )}
      </button>
    </aside>
  );
}
