import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

interface LevelBadgeProps {
  level: number;
  color: string;
}

export function LevelBadge({ level, color }: LevelBadgeProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.2, rotate: 5 }}
      whileTap={{ scale: 0.95 }}
      className="relative ml-1"
    >
      {/* Glow effect */}
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.5, 0.8, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute inset-0 rounded-full blur-md"
        style={{ background: color }}
      />
      
      {/* Main badge */}
      <motion.div
        animate={{
          boxShadow: [
            `0 0 10px ${color}66`,
            `0 0 20px ${color}99`,
            `0 0 10px ${color}66`,
          ],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white border-2 border-white/30"
        style={{ 
          background: `linear-gradient(135deg, ${color}, ${color}cc)`,
        }}
      >
        {/* Sparkle icon */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute -top-1 -right-1"
        >
          <Sparkles className="w-3 h-3 text-yellow-300" />
        </motion.div>
        
        {/* Level number */}
        <motion.span
          animate={{ scale: [1, 1.1, 1] }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {level}
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
