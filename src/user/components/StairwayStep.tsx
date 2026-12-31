import { motion } from 'framer-motion';
import { Lock, Check, Play, Sparkles, ChevronRight } from 'lucide-react';
import iakoHappy from '@/assets/iako-happy.png';
import { cn } from '@/lib/utils';

interface StairwayStepProps {
  index: number;
  title: string;
  isCompleted: boolean;
  isCurrent: boolean;
  isLocked: boolean;
  onClick: () => void;
}

export function StairwayStep({
  index,
  title,
  isCompleted,
  isCurrent,
  isLocked,
  onClick,
}: StairwayStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: Math.min(index * 0.06, 0.4),
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        'relative isolate',
        isCurrent && 'pt-12'
      )}
    >
      {/* Vertical Path Connector */}
      {index > 0 && (
        <div
          className={cn(
            'absolute left-1/2 -translate-x-1/2 w-1.5 rounded-full -z-20',
            isCurrent ? 'top-0 h-14' : '-top-6 h-8',
            isCompleted
              ? 'bg-gradient-to-b from-emerald-400 to-emerald-500'
              : isCurrent
                ? 'bg-gradient-to-b from-emerald-400 via-amber-400 to-orange-500'
                : 'bg-slate-300/70'
          )}
        />
      )}

      {/* Subtle Breathing Aura Behind Active Lesson (no blinking) */}
      {isCurrent && (
        <motion.div
          aria-hidden="true"
          animate={{
            scale: [1, 1.035, 1],
            opacity: [0.45, 0.7, 0.45],
          }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-x-0 top-12 bottom-0 rounded-[24px] bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 blur-lg -z-10 pointer-events-none"
        />
      )}

      {/* Iako Mascot Perched Above Active Lesson (clear of button text) */}
      {isCurrent && (
        <motion.div
          initial={{ scale: 0.6, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: [0, -6, 0] }}
          transition={{
            scale: { type: 'spring', stiffness: 260, damping: 18 },
            opacity: { duration: 0.3 },
            y: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute -top-2 right-5 z-20 pointer-events-none"
        >
          <img
            src={iakoHappy}
            alt="Iako"
            className="w-20 h-20 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.18)]"
          />
        </motion.div>
      )}

      {/* Tactile 3D Lesson Button */}
      <motion.button
        type="button"
        onClick={onClick}
        disabled={isLocked}
        whileHover={!isLocked ? { y: -3, scale: 1.015 } : undefined}
        whileTap={!isLocked ? { y: 3, scale: 0.985 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={cn(
          'group relative w-full overflow-hidden rounded-[22px] px-4 py-4 text-left transition-shadow duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/30',
          isCurrent && [
            'bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white',
            'border border-white/30 border-b-[5px] border-b-orange-700',
            'shadow-[0_14px_28px_-10px_rgba(249,115,22,0.55)]',
            'hover:shadow-[0_18px_34px_-10px_rgba(249,115,22,0.68)]',
            'active:border-b-[2px]',
          ],
          isCompleted && [
            'bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-500 text-white',
            'border border-white/25 border-b-[5px] border-b-emerald-700',
            'shadow-[0_10px_22px_-10px_rgba(16,185,129,0.48)]',
            'hover:shadow-[0_14px_26px_-10px_rgba(16,185,129,0.62)]',
            'active:border-b-[2px]',
          ],
          isLocked && [
            'bg-slate-100/90 text-slate-400 cursor-not-allowed',
            'border border-slate-200/90 border-b-[4px] border-b-slate-300/80',
            'shadow-sm',
          ],
          !isCompleted && !isCurrent && !isLocked && [
            'bg-white text-foreground',
            'border border-emerald-200/80 border-b-[5px] border-b-slate-200',
            'shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)]',
            'hover:border-primary/50 hover:shadow-[0_12px_26px_-10px_rgba(16,185,129,0.25)]',
            'active:border-b-[2px]',
          ]
        )}
      >
        {/* Top Gloss Highlight */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-x-3 top-1 h-[42%] rounded-full pointer-events-none',
            isCurrent && 'bg-gradient-to-b from-white/30 to-transparent',
            isCompleted && 'bg-gradient-to-b from-white/25 to-transparent',
            !isCurrent && !isCompleted && 'hidden'
          )}
        />

        {/* Smooth Diagonal Shimmer Sweep on Active Lesson */}
        {isCurrent && (
          <motion.div
            aria-hidden="true"
            initial={{ x: '-140%' }}
            animate={{ x: '240%' }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              repeatDelay: 2.6,
              ease: [0.4, 0, 0.2, 1],
            }}
            className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none"
          />
        )}

        <div className="relative flex items-center gap-3.5">
          {/* Status Icon Medallion */}
          <div
            className={cn(
              'relative w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105',
              isCurrent && 'bg-white text-orange-500 shadow-[0_4px_12px_rgba(154,52,18,0.28)]',
              isCompleted && 'bg-white/25 text-white ring-1 ring-white/40 backdrop-blur-sm',
              isLocked && 'bg-slate-200/80 text-slate-400',
              !isCompleted && !isCurrent && !isLocked && 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70'
            )}
          >
            {isCompleted && <Check className="w-6 h-6 stroke-[2.8]" />}
            {isCurrent && (
              <motion.span
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="flex items-center justify-center"
              >
                <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
              </motion.span>
            )}
            {isLocked && <Lock className="w-5 h-5" />}
            {!isCompleted && !isCurrent && !isLocked && (
              <span className="text-lg font-extrabold">{index + 1}</span>
            )}
          </div>

          {/* Lesson Title & Meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className={cn(
                  'text-[11px] font-bold uppercase tracking-wider',
                  isCurrent && 'text-orange-100',
                  isCompleted && 'text-emerald-100',
                  isLocked && 'text-slate-400',
                  !isCompleted && !isCurrent && !isLocked && 'text-muted-foreground'
                )}
              >
                Leçon {index + 1}
              </span>
              {isCurrent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
                  <Sparkles className="w-2.5 h-2.5" />
                  À faire
                </span>
              )}
              {isCompleted && (
                <span className="inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  Terminée
                </span>
              )}
            </div>
            <h3
              className={cn(
                'font-extrabold text-[15px] leading-snug truncate',
                (isCurrent || isCompleted) && 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]',
                isLocked && 'text-slate-400',
                !isCompleted && !isCurrent && !isLocked && 'text-foreground'
              )}
            >
              {title}
            </h3>
          </div>

          {/* Right Action / XP Reward */}
          {!isLocked && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-extrabold tracking-tight',
                  isCurrent && 'bg-white/25 text-white ring-1 ring-white/30 backdrop-blur-sm',
                  isCompleted && 'bg-white/20 text-white',
                  !isCompleted && !isCurrent && 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                )}
              >
                +10 XP
              </span>
              {isCurrent && (
                <ChevronRight className="w-5 h-5 text-white/90 transition-transform duration-200 group-hover:translate-x-1" />
              )}
            </div>
          )}
        </div>
      </motion.button>
    </motion.div>
  );
}
