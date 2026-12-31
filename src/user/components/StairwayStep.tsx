import { motion } from 'framer-motion';
import { Lock, Check, Play } from 'lucide-react';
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
      initial={{ opacity: 0, x: -50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="relative"
      style={{
        marginLeft: `${(index % 2) * 40}px`,
        transform: 'perspective(1000px) rotateX(5deg)',
      }}
    >
      {/* Connection Line */}
      {index > 0 && (
        <div
          className={cn(
            'absolute -top-8 left-1/2 w-1 h-8 -translate-x-1/2',
            isCompleted || isCurrent ? 'bg-primary' : 'bg-muted'
          )}
        />
      )}

      {/* Step Platform */}
      <motion.button
        onClick={onClick}
        disabled={isLocked}
        whileHover={!isLocked ? { scale: 1.05, y: -5 } : {}}
        whileTap={!isLocked ? { scale: 0.95 } : {}}
        className={cn(
          'relative w-full p-4 rounded-2xl border-2 transition-all duration-300',
          'shadow-lg hover:shadow-xl',
          isCompleted && 'bg-gradient-to-br from-primary to-emerald-400 border-primary text-primary-foreground',
          isCurrent && 'bg-gradient-to-br from-accent to-orange-400 border-accent text-white animate-pulse',
          isLocked && 'bg-muted border-muted-foreground/20 opacity-50 cursor-not-allowed',
          !isCompleted && !isCurrent && !isLocked && 'bg-card border-border hover:border-primary'
        )}
      >
        {/* 3D Effect Layers */}
        <div
          className={cn(
            'absolute inset-0 rounded-2xl -z-10 translate-y-2',
            isCompleted && 'bg-emerald-600',
            isCurrent && 'bg-orange-600',
            isLocked && 'bg-gray-400',
            !isCompleted && !isCurrent && !isLocked && 'bg-gray-300'
          )}
        />

        <div className="flex items-center gap-4">
          {/* Status Icon */}
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center',
              isCompleted && 'bg-white/20',
              isCurrent && 'bg-white/20',
              isLocked && 'bg-muted-foreground/20',
              !isCompleted && !isCurrent && !isLocked && 'bg-primary/10'
            )}
          >
            {isCompleted && <Check className="w-6 h-6" />}
            {isCurrent && <Play className="w-6 h-6" fill="currentColor" />}
            {isLocked && <Lock className="w-6 h-6" />}
            {!isCompleted && !isCurrent && !isLocked && (
              <span className="text-xl font-bold text-primary">{index + 1}</span>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 text-left">
            <p className="text-xs uppercase tracking-wide opacity-70">
              Leçon {index + 1}
            </p>
            <h3 className="font-bold">{title}</h3>
          </div>

          {/* XP Badge */}
          {!isLocked && (
            <div
              className={cn(
                'px-3 py-1 rounded-full text-sm font-bold',
                isCompleted ? 'bg-white/20' : 'bg-primary/10 text-primary'
              )}
            >
              +10 XP
            </div>
          )}
        </div>
      </motion.button>

      {/* Iako on Current Step */}
      {isCurrent && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1, y: [0, -10, 0] }}
          transition={{
            scale: { duration: 0.3 },
            y: { duration: 1, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute -top-12 left-1/2 -translate-x-1/2 z-10"
        >
          <img 
            src={iakoHappy} 
            alt="Iako" 
            className="w-28 h-28 object-contain drop-shadow-lg"
          />
        </motion.div>
      )}
    </motion.div>
  );
}
