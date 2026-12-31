import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Heart, Star, Flame, Lightbulb } from 'lucide-react';

interface MotivationToastProps {
  message: string;
  isVisible: boolean;
  type: 'error' | 'success';
}

const icons = {
  error: [Lightbulb, Heart, Flame],
  success: [Sparkles, Star, Flame],
};

export function MotivationToast({ message, isVisible, type }: MotivationToastProps) {
  const IconComponent = icons[type][Math.floor(Math.random() * icons[type].length)];
  
  return (
    <AnimatePresence>
      {isVisible && message && (
        <motion.div
          initial={{ opacity: 0, x: 100, scale: 0.8 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="fixed top-20 right-4 z-[200] max-w-xs pointer-events-none"
        >
          <motion.div
            initial={{ rotate: -5 }}
            animate={{ rotate: [0, 2, -2, 0] }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`
              relative overflow-hidden rounded-2xl shadow-2xl
              ${type === 'error' 
                ? 'bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500' 
                : 'bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500'
              }
            `}
          >
            {/* Sparkle effect background */}
            <div className="absolute inset-0 overflow-hidden">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ 
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    x: [0, Math.random() * 50 - 25],
                    y: [0, Math.random() * 50 - 25],
                  }}
                  transition={{ 
                    duration: 1.5, 
                    delay: i * 0.2,
                    repeat: Infinity,
                    repeatDelay: 1
                  }}
                  className="absolute w-2 h-2 bg-white/30 rounded-full"
                  style={{ 
                    left: `${20 + i * 15}%`, 
                    top: `${20 + i * 10}%` 
                  }}
                />
              ))}
            </div>
            
            <div className="relative p-4 flex items-start gap-3">
              {/* Animated Icon */}
              <motion.div
                animate={{ 
                  scale: [1, 1.2, 1],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ 
                  duration: 1,
                  repeat: Infinity,
                  repeatDelay: 0.5
                }}
                className="flex-shrink-0 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"
              >
                <IconComponent className="w-5 h-5 text-white" />
              </motion.div>
              
              {/* Message */}
              <div className="flex-1 min-w-0">
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-white font-semibold text-sm leading-relaxed"
                >
                  {message}
                </motion.p>
              </div>
            </div>
            
            {/* Bottom shine effect */}
            <motion.div
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
              className="absolute bottom-0 left-0 w-1/2 h-1 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
