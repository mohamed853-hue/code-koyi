import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Zap, Star } from 'lucide-react';

interface ComboAnimationProps {
  comboCount: number;
  showCombo: boolean;
  bonusXp: number;
}

export function ComboAnimation({ comboCount, showCombo, bonusXp }: ComboAnimationProps) {
  const getComboLevel = () => {
    if (comboCount >= 10) return { emoji: '🔥🔥🔥', text: 'LÉGENDAIRE!', color: 'from-red-500 to-orange-500' };
    if (comboCount >= 7) return { emoji: '⚡️', text: 'INCROYABLE!', color: 'from-purple-500 to-pink-500' };
    if (comboCount >= 5) return { emoji: '🌟', text: 'SUPER!', color: 'from-yellow-500 to-orange-400' };
    if (comboCount >= 3) return { emoji: '✨', text: 'COMBO!', color: 'from-primary to-emerald-400' };
    return { emoji: '👍', text: 'Bien!', color: 'from-blue-500 to-cyan-400' };
  };

  const { emoji, text, color } = getComboLevel();

  return (
    <AnimatePresence>
      {showCombo && comboCount >= 3 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.3, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: -30 }}
          className="fixed top-32 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
        >
          <motion.div
            animate={{ 
              scale: [1, 1.15, 1],
              rotate: [0, -3, 3, 0],
            }}
            transition={{ 
              duration: 0.5, 
              repeat: 1,
              repeatType: "reverse" 
            }}
            className={`flex flex-col items-center gap-1 bg-gradient-to-r ${color} text-white px-6 py-3 rounded-2xl shadow-2xl`}
          >
            {/* Combo Counter Badge */}
            <div className="flex items-center gap-2">
              <motion.span
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 0.6 }}
                className="text-2xl"
              >
                {emoji}
              </motion.span>
              <div className="text-center">
                <div className="text-2xl font-black">{text}</div>
                <div className="text-sm font-bold opacity-90">x{comboCount} combo</div>
              </div>
              <motion.span
                animate={{ rotate: [0, -360] }}
                transition={{ duration: 0.6 }}
                className="text-2xl"
              >
                {emoji}
              </motion.span>
            </div>
            
            {/* Bonus XP */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full"
            >
              <Zap className="w-4 h-4" fill="currentColor" />
              <span className="font-bold text-sm">+{bonusXp} XP bonus</span>
            </motion.div>
          </motion.div>

          {/* Sparkles */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
              animate={{ 
                opacity: 0, 
                scale: 1.5,
                x: (Math.random() - 0.5) * 150,
                y: (Math.random() - 0.5) * 150
              }}
              transition={{ duration: 0.8, delay: i * 0.05 }}
              className="absolute top-1/2 left-1/2 w-3 h-3 rounded-full bg-yellow-300"
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Smaller inline combo indicator for the header/progress area
export function ComboIndicator({ comboCount }: { comboCount: number }) {
  if (comboCount < 2) return null;

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="flex items-center gap-1 bg-gradient-to-r from-orange-500 to-amber-500 text-white px-2 py-1 rounded-full text-xs font-bold"
    >
      <Flame className="w-3 h-3" />
      <span>x{comboCount}</span>
    </motion.div>
  );
}
