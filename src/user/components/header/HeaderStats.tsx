import { Heart, Zap, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface HeaderStatsProps {
  xp: number;
  xpGain: number | null;
  showXpAnimation: boolean;
  streak: number;
  gems: number;
  lives: number;
  maxLives: number;
  isStreakValidatedToday: boolean;
}

export function HeaderStats({
  xp,
  xpGain,
  showXpAnimation,
  streak,
  lives,
  isStreakValidatedToday,
}: HeaderStatsProps) {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
      {/* Streak */}
      <div
        title={isStreakValidatedToday ? 'Série validée aujourd’hui' : 'Validez une leçon pour garder votre série'}
        className={cn(
          'flex items-center gap-1.5 transition-opacity',
          !isStreakValidatedToday && 'opacity-65'
        )}
      >
        <Flame
          className={cn(
            'w-[18px] h-[18px] sm:w-5 sm:h-5',
            isStreakValidatedToday ? 'text-[#B8771E]' : 'text-stone-400'
          )}
          fill={isStreakValidatedToday ? 'currentColor' : 'none'}
        />
        <span
          className={cn(
            'font-bold text-sm sm:text-[15px] tabular-nums',
            isStreakValidatedToday ? 'text-[#8E5B12]' : 'text-stone-500'
          )}
        >
          {streak}
        </span>
      </div>

      <span aria-hidden="true" className="w-px h-4 bg-stone-900/12" />

      {/* XP */}
      <div className="flex items-center gap-1.5 relative">
        <span className="w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-[6px] bg-[#0F4D37] text-[#F2D998] flex items-center justify-center shadow-[0_2px_6px_rgba(15,77,55,0.28)]">
          <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="currentColor" />
        </span>
        <motion.span
          key={xp}
          initial={xpGain ? { scale: 1.22, color: '#0F4D37' } : false}
          animate={{ scale: 1, color: '#1C1917' }}
          className="font-bold text-stone-900 text-sm sm:text-[15px] tabular-nums"
        >
          {xp}
        </motion.span>

        <AnimatePresence>
          {showXpAnimation && xpGain && (
            <motion.span
              initial={{ opacity: 0, y: 0, scale: 0.7 }}
              animate={{ opacity: 1, y: -22, scale: 1 }}
              exit={{ opacity: 0, y: -34, scale: 0.7 }}
              className="absolute -top-1 left-1/2 -translate-x-1/2 text-xs font-bold text-[#0F4D37] whitespace-nowrap tabular-nums"
            >
              +{xpGain}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <span aria-hidden="true" className="w-px h-4 bg-stone-900/12" />

      {/* Lives — clickable to open shop */}
      <motion.button
        type="button"
        onClick={() => navigate('/app/shop')}
        whileTap={{ scale: 0.94 }}
        aria-label={`${lives} vies restantes — ouvrir la boutique`}
        className="flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-[#A63232]/[0.08] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A63232]/30"
      >
        <Heart
          className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#A63232]"
          fill="currentColor"
        />
        <span className="font-bold text-[#8E2424] text-sm sm:text-[15px] tabular-nums">
          {lives}
        </span>
      </motion.button>
    </div>
  );
}
