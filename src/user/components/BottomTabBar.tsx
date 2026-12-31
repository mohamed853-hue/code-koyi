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
    <div className="fixed bottom-0 left-0 right-0 z-50 pb-safe bg-[#0D3527] border-t border-[#C9A34E]/40 shadow-[0_-10px_28px_-12px_rgba(8,22,16,0.5)]">
      <motion.nav
        initial={{ y: 80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-[920px] mx-auto flex items-center justify-around py-1.5 px-2"
      >
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.path)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors duration-150 min-w-[56px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C97A]/60',
                active
                  ? 'text-[#F2D58B]'
                  : 'text-[#DDD6C3]/65 hover:text-[#F5EBD0]'
              )}
            >
              {active && (
                <motion.div
                  layoutId="activeTabGold"
                  className="absolute -top-1.5 w-8 h-[2px] bg-gradient-to-r from-[#C9A34E]/60 via-[#F2D58B] to-[#C9A34E]/60 rounded-full"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                />
              )}
              <tab.icon
                className={cn(
                  'w-5 h-5 transition-transform duration-150',
                  active && 'scale-105 text-[#F2D58B]'
                )}
              />
              <span
                className={cn(
                  'text-[10px] tracking-[0.02em] whitespace-nowrap',
                  active ? 'font-bold text-[#F7E6B6]' : 'font-medium'
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </motion.nav>
    </div>
  );
}
