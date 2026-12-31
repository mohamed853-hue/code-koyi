import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, TrendingUp } from 'lucide-react';

interface XpGainAnimationProps {
  xpGained: number;
  onComplete?: () => void;
}

export function XpGainAnimation({ xpGained, onComplete }: XpGainAnimationProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, 2500);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 0.5 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
        >
          <motion.div
            animate={{ 
              scale: [1, 1.2, 1],
            }}
            transition={{ 
              duration: 0.5, 
              repeat: 2,
              repeatType: "reverse" 
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-primary to-emerald-400 text-white px-6 py-3 rounded-full shadow-2xl"
          >
            <motion.div
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 0.4, repeat: 3 }}
            >
              <Zap className="w-6 h-6" fill="currentColor" />
            </motion.div>
            <span className="font-bold text-xl">+{xpGained} XP</span>
            <TrendingUp className="w-5 h-5" />
          </motion.div>

          {/* Sparkles effect */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ 
                opacity: 1, 
                scale: 0,
                x: 0,
                y: 0 
              }}
              animate={{ 
                opacity: 0, 
                scale: 1,
                x: (Math.random() - 0.5) * 100,
                y: (Math.random() - 0.5) * 100
              }}
              transition={{ 
                duration: 1,
                delay: 0.2 + i * 0.1
              }}
              className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-yellow-400"
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
