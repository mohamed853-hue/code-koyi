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
    <div className="flex items-center gap-3 sm:gap-4">
      {/* Streak with flame icon */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        className={cn(
          "flex items-center gap-1",
          !isStreakValidatedToday && "opacity-60"
        )}
      >
        <div className="relative">
          <Flame 
            className={cn(
              "w-6 h-6 sm:w-7 sm:h-7",
              isStreakValidatedToday ? "text-orange-500" : "text-muted-foreground"
            )} 
            fill={isStreakValidatedToday ? "currentColor" : "none"}
          />
          {!isStreakValidatedToday && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-destructive rounded-full flex items-center justify-center">
              <span className="text-[8px] text-white font-bold">!</span>
            </div>
          )}
        </div>
        <span className={cn(
          "font-bold text-sm sm:text-base",
          isStreakValidatedToday ? "text-orange-500" : "text-muted-foreground"
        )}>
          {streak}
        </span>
      </motion.div>

      {/* XP with gem icon */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        className="flex items-center gap-1 relative"
      >
        <div className="w-6 h-6 sm:w-7 sm:h-7 bg-primary rounded-lg flex items-center justify-center">
          <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-primary-foreground" fill="currentColor" />
        </div>
        <motion.span 
          key={xp}
          initial={xpGain ? { scale: 1.3, color: '#10b981' } : false}
          animate={{ scale: 1, color: 'inherit' }}
          className="font-bold text-foreground text-sm sm:text-base"
        >
          {xp}
        </motion.span>
        
        {/* XP Gain Indicator */}
        <AnimatePresence>
          {showXpAnimation && xpGain && (
            <motion.span
              initial={{ opacity: 0, y: 0, scale: 0.5 }}
              animate={{ opacity: 1, y: -25, scale: 1 }}
              exit={{ opacity: 0, y: -40, scale: 0.5 }}
              className="absolute -top-1 left-1/2 -translate-x-1/2 text-xs font-bold text-primary whitespace-nowrap"
            >
              +{xpGain}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Single Heart with lives count - Clickable to go to shop */}
      <motion.button
        onClick={() => navigate('/app/shop')}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center gap-1 cursor-pointer"
      >
        <Heart
          className="w-6 h-6 sm:w-7 sm:h-7 text-destructive"
          fill="currentColor"
        />
        <span className="font-bold text-destructive text-sm sm:text-base">{lives}</span>
      </motion.button>
    </div>
  );
}
