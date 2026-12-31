import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Dumbbell, Sparkles, Trophy, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const tabs = [
  { id: 'home', path: '/app/home', icon: Home, label: 'Accueil' },
  { id: 'dojo', path: '/app/dojo', icon: Dumbbell, label: 'Dojo' },
  { id: 'creation', path: '/app/creation', icon: Sparkles, label: 'Création' },
  { id: 'leaderboard', path: '/app/leaderboard', icon: Trophy, label: 'Classement' },
  { id: 'profile', path: '/app/profile', icon: User, label: 'Profil' },
];

export function BottomTabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/app/home') return location.pathname === '/app' || location.pathname === '/app/home';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pb-safe">
      <motion.nav
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        className="flex items-center justify-around bg-background/90 backdrop-blur-xl border-t border-border py-2 px-2"
      >
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          return (
            <motion.button
              key={tab.id}
              onClick={() => navigate(tab.path)}
              whileTap={{ scale: 0.9 }}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all duration-300 min-w-[56px]',
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {active && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -top-0 w-8 h-1 bg-primary rounded-full"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <tab.icon className={cn("w-5 h-5", active && "text-primary")} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </motion.button>
          );
        })}
      </motion.nav>
    </div>
  );
}
