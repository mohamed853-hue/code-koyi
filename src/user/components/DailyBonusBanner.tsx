import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Zap, Trophy, X } from 'lucide-react';
import { useGamificationSettings, WeeklySchedule } from '@/admin/hooks/useGamificationSettings';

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

  const today = new Date().getDay();
  const todayKey = DAY_KEYS[today];
  const dayBonus = settings.weeklySchedule[todayKey];

  if (!dayBonus.enabled) return null;

  const hasXpBonus = dayBonus.bonusType !== 'none' && dayBonus.bonusValue > 0;
  const hasContest = dayBonus.hasContest;

  if (!hasXpBonus && !hasContest) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="px-3 sm:px-6 pt-3"
      >
        <div className="relative max-w-[880px] mx-auto rounded-xl bg-[#0E3B2B] border border-[#D4AF5A]/50 shadow-[0_12px_26px_-12px_rgba(10,24,18,0.45)] overflow-hidden">
          {/* Fine inner antique gold frame */}
          <div
            aria-hidden="true"
            className="absolute inset-1 rounded-[8px] border border-[#E6C783]/20 pointer-events-none"
          />

          <div className="relative px-4 py-3 flex items-center gap-3.5">
            <div className="w-10 h-10 shrink-0 rounded-lg bg-[#D4AF5A]/15 border border-[#E6C783]/45 flex items-center justify-center text-[#F2D998]">
              {hasContest ? (
                <Trophy className="w-5 h-5" />
              ) : hasXpBonus ? (
                <Zap className="w-5 h-5" fill="currentColor" />
              ) : (
                <Gift className="w-5 h-5" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E6C783]">
                {DAY_LABELS[todayKey]} · Édition spéciale
              </p>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                {hasXpBonus && (
                  <p
                    className="text-base font-semibold text-[#FDF6E3] tabular-nums"
                    style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                  >
                    {dayBonus.bonusType === 'xp_flat'
                      ? `+${dayBonus.bonusValue} XP par exercice`
                      : `XP ×${dayBonus.bonusValue} sur tout`}
                  </p>
                )}
                {hasContest && (
                  <span className="text-xs font-medium text-[#E6C783]">
                    {hasXpBonus ? '· ' : ''}
                    {dayBonus.contestName || 'Concours du jour'}
                  </span>
                )}
              </div>
            </div>

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Fermer la bannière bonus"
                className="w-8 h-8 shrink-0 rounded-full text-[#E6C783]/75 hover:text-[#F7E5B7] hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
