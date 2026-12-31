import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Star, Trophy, Crown, Gift } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useEffect } from 'react';

interface Level {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
  color: string;
  rewards: string[];
}

interface LevelUpCelebrationModalProps {
  newLevel: Level;
  onClose: () => void;
}

export function LevelUpCelebrationModal({ newLevel, onClose }: LevelUpCelebrationModalProps) {
  // Trigger confetti on mount
  useEffect(() => {
    const duration = 3000;
    const end = Date.now() + duration;

    const colors = [newLevel.color, '#10b981', '#f59e0b', '#ec4899'];

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }, [newLevel.color]);

  const getLevelIcon = (level: number) => {
    if (level <= 2) return <Star className="w-10 h-10" />;
    if (level <= 4) return <Trophy className="w-10 h-10" />;
    if (level <= 6) return <Crown className="w-10 h-10" />;
    return <Sparkles className="w-10 h-10" />;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md"
        onClick={onClose}
      >
        {/* Background glow */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 3, opacity: 0.3 }}
          transition={{ duration: 1 }}
          className="absolute w-64 h-64 rounded-full blur-3xl"
          style={{ backgroundColor: newLevel.color }}
        />

        <motion.div
          initial={{ scale: 0.3, y: 100, rotateX: 45 }}
          animate={{ scale: 1, y: 0, rotateX: 0 }}
          exit={{ scale: 0.5, y: 50, opacity: 0 }}
          transition={{ 
            type: "spring", 
            damping: 15, 
            stiffness: 200,
            delay: 0.1
          }}
          onClick={e => e.stopPropagation()}
          className="relative bg-gradient-to-b from-card to-background border-2 rounded-3xl p-8 max-w-sm mx-4 text-center shadow-2xl overflow-hidden"
          style={{ borderColor: newLevel.color }}
        >
          {/* Animated background particles */}
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ 
                opacity: 0, 
                y: 200,
                x: Math.random() * 300 - 150,
                scale: 0
              }}
              animate={{ 
                opacity: [0, 1, 0], 
                y: -200,
                scale: [0, 1, 0.5]
              }}
              transition={{ 
                duration: 2 + Math.random() * 2, 
                delay: Math.random() * 0.5,
                repeat: Infinity,
                repeatDelay: Math.random() * 2
              }}
              className="absolute w-2 h-2 rounded-full"
              style={{ 
                backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', newLevel.color][i % 5],
                left: '50%',
                bottom: 0
              }}
            />
          ))}

          {/* Level up text animation */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-sm font-bold uppercase tracking-widest mb-4"
            style={{ color: newLevel.color }}
          >
            ⚡ Niveau Supérieur ⚡
          </motion.div>

          {/* Main level badge */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ 
              type: "spring", 
              damping: 10, 
              stiffness: 100,
              delay: 0.4 
            }}
            className="relative mx-auto mb-6"
          >
            {/* Outer glow ring */}
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.5, 0.8, 0.5]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 w-32 h-32 rounded-full blur-xl"
              style={{ backgroundColor: newLevel.color }}
            />
            
            {/* Badge container */}
            <motion.div
              animate={{ 
                boxShadow: [
                  `0 0 30px ${newLevel.color}66`,
                  `0 0 60px ${newLevel.color}99`,
                  `0 0 30px ${newLevel.color}66`,
                ]
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="relative w-32 h-32 rounded-full flex flex-col items-center justify-center border-4 border-white/30"
              style={{ 
                background: `linear-gradient(135deg, ${newLevel.color}, ${newLevel.color}cc)`,
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(from 0deg, transparent, ${newLevel.color}40, transparent)`
                }}
              />
              
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="text-white"
              >
                {getLevelIcon(newLevel.level)}
              </motion.div>
              
              <motion.span
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 }}
                className="text-4xl font-black text-white mt-1"
              >
                {newLevel.level}
              </motion.span>
            </motion.div>

            {/* Sparkle decorations */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: [0, 1, 0],
                  opacity: [0, 1, 0]
                }}
                transition={{ 
                  duration: 1.5, 
                  delay: 0.8 + i * 0.1,
                  repeat: Infinity,
                  repeatDelay: 1
                }}
                className="absolute"
                style={{
                  top: `${50 + 60 * Math.sin(i * Math.PI / 3)}%`,
                  left: `${50 + 60 * Math.cos(i * Math.PI / 3)}%`,
                  transform: 'translate(-50%, -50%)'
                }}
              >
                <Sparkles className="w-5 h-5 text-yellow-400" />
              </motion.div>
            ))}
          </motion.div>

          {/* Level name */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-3xl font-black mb-2"
            style={{ color: newLevel.color }}
          >
            {newLevel.name}
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-muted-foreground mb-6"
          >
            Tu as atteint le niveau {newLevel.level}!
          </motion.p>

          {/* Rewards section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 rounded-2xl p-5 mb-6 border border-primary/20"
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              <Gift className="w-5 h-5 text-primary" />
              <h3 className="font-bold text-foreground">Récompenses débloquées</h3>
            </div>
            <div className="space-y-2">
              {newLevel.rewards.map((reward, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 + i * 0.1 }}
                  className="flex items-center justify-center gap-2 text-foreground"
                >
                  <motion.div
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 2, delay: i * 0.2, repeat: Infinity }}
                  >
                    <Sparkles className="w-4 h-4 text-yellow-500" />
                  </motion.div>
                  <span className="font-medium">{reward}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Continue button */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            className="w-full py-4 rounded-2xl font-bold text-lg text-white shadow-lg"
            style={{ 
              background: `linear-gradient(135deg, ${newLevel.color}, ${newLevel.color}cc)`,
              boxShadow: `0 10px 30px ${newLevel.color}40`
            }}
          >
            <motion.span
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >
              Continuer l'aventure
            </motion.span>
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
