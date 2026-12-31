import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Zap, Trophy, X, Sparkles } from 'lucide-react';
import { useGamificationSettings, WeeklySchedule } from '@/admin/hooks/useGamificationSettings';
import { Button } from '@/components/ui/button';

interface DailyBonusBannerProps {
  onDismiss?: () => void;
}

const DAY_KEYS: (keyof WeeklySchedule)[] = [
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'
];

const DAY_LABELS: Record<keyof WeeklySchedule, string> = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche',
};

export function DailyBonusBanner({ onDismiss }: DailyBonusBannerProps) {
  const { data: settings, isLoading } = useGamificationSettings();
  
  if (isLoading || !settings) return null;
  
  const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
  const todayKey = DAY_KEYS[today];
  const dayBonus = settings.weeklySchedule[todayKey];
  
  // If no bonus is enabled for today, don't show banner
  if (!dayBonus.enabled) return null;
  
  const hasXpBonus = dayBonus.bonusType !== 'none' && dayBonus.bonusValue > 0;
  const hasContest = dayBonus.hasContest;
  
  // If nothing special today, don't show
  if (!hasXpBonus && !hasContest) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="relative overflow-hidden"
      >
        <div className={`
          relative rounded-2xl p-4 mx-4 mt-2
          ${hasContest 
            ? 'bg-gradient-to-r from-accent via-orange-500 to-amber-500' 
            : 'bg-gradient-to-r from-primary via-emerald-500 to-teal-500'
          }
          shadow-lg
        `}>
          {/* Animated background particles */}
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 bg-white/20 rounded-full"
                initial={{ 
                  x: Math.random() * 100 + '%', 
                  y: Math.random() * 100 + '%',
                  scale: 0 
                }}
                animate={{ 
                  y: [null, '-100%'],
                  scale: [0, 1, 0],
                }}
                transition={{
                  duration: 3 + Math.random() * 2,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
              />
            ))}
          </div>

          <div className="relative flex items-center gap-3">
            {/* Icon */}
            <motion.div 
              className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center"
              animate={{ rotate: [0, -5, 5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {hasContest ? (
                <Trophy className="w-6 h-6 text-white" />
              ) : dayBonus.bonusType === 'xp_multiplier' ? (
                <Sparkles className="w-6 h-6 text-white" />
              ) : (
                <Gift className="w-6 h-6 text-white" />
              )}
            </motion.div>

            {/* Content */}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-white/80 text-xs font-medium uppercase tracking-wide">
                  {DAY_LABELS[todayKey]} - Jour spécial
                </span>
              </div>
              
              <div className="flex items-center gap-2 flex-wrap">
                {hasXpBonus && (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="flex items-center gap-1"
                  >
                    <Zap className="w-4 h-4 text-yellow-300" />
                    <span className="text-white font-bold text-lg">
                      {dayBonus.bonusType === 'xp_flat' 
                        ? `+${dayBonus.bonusValue} XP` 
                        : `x${dayBonus.bonusValue} XP`
                      }
                    </span>
                    <span className="text-white/80 text-sm">
                      {dayBonus.bonusType === 'xp_flat' 
                        ? 'par exercice' 
                        : 'sur tout'
                      }
                    </span>
                  </motion.div>
                )}
                
                {hasContest && (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="flex items-center gap-1 bg-white/20 rounded-full px-3 py-1"
                  >
                    <Trophy className="w-4 h-4 text-yellow-300" />
                    <span className="text-white font-semibold text-sm">
                      {dayBonus.contestName || 'Concours du jour'}
                    </span>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Dismiss button */}
            {onDismiss && (
              <Button
                variant="ghost"
                size="icon"
                className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-8 w-8"
                onClick={onDismiss}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Shine effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
