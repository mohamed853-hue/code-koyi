import { motion } from 'framer-motion';
import { Star, Trophy, Crown, Sparkles, Lock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface Level {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
  icon: React.ReactNode;
  color: string;
  rewards: string[];
}

const LEVELS: Level[] = [
  { level: 1, name: 'Débutant', minXp: 0, maxXp: 100, icon: <Star className="w-5 h-5" />, color: '#94a3b8', rewards: ['Badge Débutant'] },
  { level: 2, name: 'Apprenti', minXp: 100, maxXp: 300, icon: <Star className="w-5 h-5" />, color: '#22c55e', rewards: ['Avatar vert', '+5 Gems'] },
  { level: 3, name: 'Explorateur', minXp: 300, maxXp: 600, icon: <Trophy className="w-5 h-5" />, color: '#3b82f6', rewards: ['Badge Explorateur', '+10 Gems'] },
  { level: 4, name: 'Conquérant', minXp: 600, maxXp: 1000, icon: <Trophy className="w-5 h-5" />, color: '#8b5cf6', rewards: ['Avatar violet', '+15 Gems'] },
  { level: 5, name: 'Champion', minXp: 1000, maxXp: 1500, icon: <Crown className="w-5 h-5" />, color: '#f59e0b', rewards: ['Badge Champion', '+20 Gems'] },
  { level: 6, name: 'Maître', minXp: 1500, maxXp: 2500, icon: <Crown className="w-5 h-5" />, color: '#ef4444', rewards: ['Avatar doré', '+30 Gems'] },
  { level: 7, name: 'Légende', minXp: 2500, maxXp: 4000, icon: <Sparkles className="w-5 h-5" />, color: '#ec4899', rewards: ['Badge Légende', '+50 Gems'] },
  { level: 8, name: 'Immortel', minXp: 4000, maxXp: Infinity, icon: <Sparkles className="w-5 h-5" />, color: '#fbbf24', rewards: ['Titre Immortel', '+100 Gems'] },
];

export function getLevelFromXp(xp: number): Level {
  return LEVELS.find(l => xp >= l.minXp && xp < l.maxXp) || LEVELS[LEVELS.length - 1];
}

export function getNextLevel(currentLevel: Level): Level | null {
  const index = LEVELS.findIndex(l => l.level === currentLevel.level);
  return index < LEVELS.length - 1 ? LEVELS[index + 1] : null;
}

export function getXpProgress(xp: number): { current: number; max: number; percentage: number } {
  const level = getLevelFromXp(xp);
  const xpInLevel = xp - level.minXp;
  const levelRange = level.maxXp === Infinity ? 1000 : level.maxXp - level.minXp;
  return {
    current: xpInLevel,
    max: levelRange,
    percentage: Math.min((xpInLevel / levelRange) * 100, 100)
  };
}

interface LevelBadgeProps {
  xp: number;
  showProgress?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function LevelBadge({ xp, showProgress = false, size = 'md' }: LevelBadgeProps) {
  const level = getLevelFromXp(xp);
  const progress = getXpProgress(xp);
  const nextLevel = getNextLevel(level);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-base'
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <motion.div
        whileHover={{ scale: 1.1, rotate: 5 }}
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center shadow-lg`}
        style={{ 
          background: `linear-gradient(135deg, ${level.color}, ${level.color}dd)`,
          boxShadow: `0 4px 20px ${level.color}40`
        }}
      >
        <span className="text-white font-bold">{level.level}</span>
      </motion.div>
      
      <span className="font-semibold text-foreground" style={{ color: level.color }}>
        {level.name}
      </span>

      {showProgress && nextLevel && (
        <div className="w-full max-w-[200px]">
          <Progress 
            value={progress.percentage} 
            className="h-2"
            style={{ 
              '--progress-color': level.color
            } as React.CSSProperties}
          />
          <p className="text-xs text-muted-foreground text-center mt-1">
            {progress.current}/{progress.max} XP
          </p>
        </div>
      )}
    </div>
  );
}

interface LevelUpModalProps {
  newLevel: Level;
  onClose: () => void;
}

export function LevelUpModal({ newLevel, onClose }: LevelUpModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.5, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.5, y: 50 }}
        onClick={e => e.stopPropagation()}
        className="bg-card border border-border rounded-3xl p-8 max-w-sm mx-4 text-center shadow-2xl"
      >
        {/* Confetti Effect */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 1, y: 0, x: 0 }}
            animate={{ 
              opacity: 0, 
              y: -100 - Math.random() * 100,
              x: (Math.random() - 0.5) * 200
            }}
            transition={{ duration: 1.5, delay: i * 0.05 }}
            className="absolute w-3 h-3 rounded-full"
            style={{ 
              backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899'][i % 4],
              left: '50%',
              top: '50%'
            }}
          />
        ))}

        <motion.div
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 10, -10, 0]
          }}
          transition={{ duration: 0.6, repeat: 2 }}
          className="w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6"
          style={{ 
            background: `linear-gradient(135deg, ${newLevel.color}, ${newLevel.color}dd)`,
            boxShadow: `0 8px 40px ${newLevel.color}60`
          }}
        >
          <span className="text-4xl text-white font-bold">{newLevel.level}</span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-bold mb-2"
        >
          Niveau supérieur!
        </motion.h2>
        
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-lg font-semibold mb-6"
          style={{ color: newLevel.color }}
        >
          {newLevel.name}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-muted rounded-xl p-4 mb-6"
        >
          <h3 className="font-semibold text-sm text-muted-foreground mb-2">Récompenses débloquées</h3>
          <div className="space-y-2">
            {newLevel.rewards.map((reward, i) => (
              <div key={i} className="flex items-center gap-2 text-foreground">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                <span className="text-sm">{reward}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onClose}
          className="w-full py-3 bg-gradient-to-r from-primary to-emerald-400 text-white rounded-xl font-bold"
        >
          Continuer
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

interface LevelProgressListProps {
  currentXp: number;
}

export function LevelProgressList({ currentXp }: LevelProgressListProps) {
  const currentLevel = getLevelFromXp(currentXp);

  return (
    <div className="space-y-3">
      {LEVELS.map((level) => {
        const isUnlocked = currentXp >= level.minXp;
        const isCurrent = level.level === currentLevel.level;
        
        return (
          <motion.div
            key={level.level}
            whileHover={isUnlocked ? { scale: 1.02 } : undefined}
            className={`p-4 rounded-xl border ${
              isCurrent 
                ? 'border-2 bg-primary/5' 
                : isUnlocked 
                  ? 'bg-card border-border' 
                  : 'bg-muted/50 border-muted opacity-60'
            }`}
            style={isCurrent ? { borderColor: level.color } : undefined}
          >
            <div className="flex items-center gap-3">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isUnlocked ? '' : 'grayscale'
                }`}
                style={{ backgroundColor: isUnlocked ? `${level.color}20` : undefined }}
              >
                {isUnlocked ? (
                  <div style={{ color: level.color }}>{level.icon}</div>
                ) : (
                  <Lock className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold" style={{ color: isUnlocked ? level.color : undefined }}>
                    Niveau {level.level} - {level.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {level.minXp}+ XP
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {level.rewards.join(' • ')}
                </p>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
