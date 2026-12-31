import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';

interface HeaderXpOverlayProps {
  showXpAnimation: boolean;
  xpGain: number | null;
}

export function HeaderXpOverlay({ showXpAnimation, xpGain }: HeaderXpOverlayProps) {
  return (
    <AnimatePresence>
      {showXpAnimation && xpGain && xpGain >= 10 && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 0.5 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
        >
          <motion.div
            animate={{ 
              scale: [1, 1.15, 1],
            }}
            transition={{ 
              duration: 0.4, 
              repeat: 2,
              repeatType: "reverse" 
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-primary to-emerald-400 text-white px-5 py-2.5 rounded-full shadow-2xl"
          >
            <motion.div
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 0.3, repeat: 3 }}
            >
              <Zap className="w-5 h-5" fill="currentColor" />
            </motion.div>
            <span className="font-bold text-lg">+{xpGain} XP</span>
          </motion.div>

          {/* Sparkles */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
              animate={{ 
                opacity: 0, 
                scale: 1,
                x: (Math.random() - 0.5) * 80,
                y: (Math.random() - 0.5) * 80
              }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.08 }}
              className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-yellow-400"
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
