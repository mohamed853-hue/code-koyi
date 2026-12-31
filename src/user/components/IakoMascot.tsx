import { motion, AnimatePresence, Variants } from 'framer-motion';
import iakoHappy from '@/assets/iako-happy.png';
import iakoMascot from '@/assets/iako-mascot.jpg';
import iakoTeacher from '@/assets/iako-teacher.jpg';
export type IakoMood = 'happy' | 'thinking' | 'excited' | 'teaching' | 'celebrating' | 'idle';
export type IakoSize = 'sm' | 'md' | 'lg' | 'xl';
interface IakoMascotProps {
  mood?: IakoMood;
  size?: IakoSize;
  message?: string;
  showBubble?: boolean;
  animate?: boolean;
  className?: string;
  onClick?: () => void;
}
const sizeClasses: Record<IakoSize, string> = {
  sm: 'w-12 h-12',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-36 h-36'
};

// Different animation variants for different moods
const getAnimationVariants = (mood: IakoMood): Variants => {
  switch (mood) {
    case 'happy':
      return {
        animate: {
          y: [0, -8, 0],
          rotate: [-2, 2, -2],
          transition: {
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
    case 'excited':
      return {
        animate: {
          y: [0, -12, 0, -6, 0],
          scale: [1, 1.05, 1, 1.03, 1],
          rotate: [-3, 3, -3, 2, -2, 0],
          transition: {
            duration: 0.8,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
    case 'thinking':
      return {
        animate: {
          rotate: [-5, 5, -5],
          transition: {
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
    case 'celebrating':
      return {
        animate: {
          y: [0, -20, 0],
          scale: [1, 1.1, 1],
          rotate: [-10, 10, -10],
          transition: {
            duration: 0.6,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
    case 'teaching':
      return {
        animate: {
          y: [0, -5, 0],
          transition: {
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
    case 'idle':
    default:
      return {
        animate: {
          y: [0, -3, 0],
          transition: {
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut'
          }
        }
      };
  }
};

// Eye blinking animation overlay
const BlinkingEyes = () => <motion.div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none" initial={{
  opacity: 0
}} animate={{
  opacity: [0, 0, 1, 0, 0]
}} transition={{
  duration: 0.15,
  repeat: Infinity,
  repeatDelay: 3,
  times: [0, 0.3, 0.5, 0.7, 1]
}}>
    <div className="absolute top-[35%] left-[30%] w-[15%] h-[3%] bg-background/80 rounded-full" />
    <div className="absolute top-[35%] right-[30%] w-[15%] h-[3%] bg-background/80 rounded-full" />
  </motion.div>;

// Nodding animation component
export const IakoNodding = ({
  size = 'md',
  className = ''
}: {
  size?: IakoSize;
  className?: string;
}) => <motion.div className={`relative ${className}`} animate={{
  rotateX: [0, -15, 0, -10, 0]
}} transition={{
  duration: 0.8,
  times: [0, 0.25, 0.5, 0.75, 1]
}}>
    <img src={iakoHappy} alt="Iako approuve" className={`${sizeClasses[size]} object-contain drop-shadow-lg`} />
  </motion.div>;

// Reaction animations
export const IakoReaction = ({
  type,
  size = 'md',
  onComplete
}: {
  type: 'nod' | 'shake' | 'bounce' | 'spin';
  size?: IakoSize;
  onComplete?: () => void;
}) => {
  const reactionVariants: Record<string, Variants> = {
    nod: {
      animate: {
        y: [0, 10, 0, 8, 0],
        transition: {
          duration: 0.6,
          onComplete
        }
      }
    },
    shake: {
      animate: {
        x: [0, -10, 10, -10, 10, 0],
        transition: {
          duration: 0.5,
          onComplete
        }
      }
    },
    bounce: {
      animate: {
        y: [0, -30, 0, -15, 0],
        scale: [1, 1.1, 1, 1.05, 1],
        transition: {
          duration: 0.6,
          onComplete
        }
      }
    },
    spin: {
      animate: {
        rotate: [0, 360],
        scale: [1, 1.2, 1],
        transition: {
          duration: 0.8,
          onComplete
        }
      }
    }
  };
  return <motion.div variants={reactionVariants[type]} animate="animate">
      <img src={iakoHappy} alt="Iako" className={`${sizeClasses[size]} object-contain drop-shadow-lg`} />
    </motion.div>;
};
export function IakoMascot({
  mood = 'idle',
  size = 'md',
  message,
  showBubble = false,
  animate = true,
  className = '',
  onClick
}: IakoMascotProps) {
  const animationVariants = getAnimationVariants(mood);

  // Choose image based on mood
  const getImageSrc = () => {
    switch (mood) {
      case 'teaching':
        return iakoTeacher;
      case 'happy':
      case 'excited':
      case 'celebrating':
        return iakoHappy;
      default:
        return iakoHappy;
    }
  };
  return <div className={`flex items-center gap-3 ${className}`}>
      <motion.div variants={animate ? animationVariants : undefined} animate={animate ? 'animate' : undefined} className={`relative flex-shrink-0 ${onClick ? 'cursor-pointer' : ''}`} onClick={onClick} whileTap={onClick ? {
      scale: 0.95
    } : undefined}>
        <img src={getImageSrc()} alt="Iako" className={`${sizeClasses[size]} object-contain drop-shadow-lg rounded-2xl`} />
        {animate && mood !== 'teaching' && <BlinkingEyes />}
      </motion.div>

      {/* Speech bubble */}
      <AnimatePresence>
        {showBubble && message && <motion.div initial={{
        opacity: 0,
        scale: 0.8,
        x: -10
      }} animate={{
        opacity: 1,
        scale: 1,
        x: 0
      }} exit={{
        opacity: 0,
        scale: 0.8,
        x: -10
      }} className="relative flex-1">
            <div className="bg-foreground/90 dark:bg-foreground/80 rounded-2xl px-4 py-3 shadow-lg">
              <p className="text-background text-sm font-medium">{message}</p>
            </div>
            {/* Speech bubble tail */}
            <div className="absolute top-1/2 -left-2 transform -translate-y-1/2 w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-r-[10px] border-r-foreground/90 dark:border-r-foreground/80" />
          </motion.div>}
      </AnimatePresence>
    </div>;
}

// Standalone Iako for celebrations with confetti explosions
export function IakoCelebrating({
  className = ''
}: {
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      {/* Explosion particles */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute top-1/2 left-1/2 w-3 h-3 rounded-full"
          style={{
            backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'][i % 8],
          }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{
            x: Math.cos((i * 30) * Math.PI / 180) * 80,
            y: Math.sin((i * 30) * Math.PI / 180) * 80,
            scale: [0, 1.5, 0],
            opacity: [1, 1, 0],
          }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            delay: i * 0.1,
            ease: 'easeOut',
          }}
        />
      ))}
      {/* Sparkle stars */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={`star-${i}`}
          className="absolute text-2xl"
          style={{
            top: `${20 + Math.random() * 60}%`,
            left: `${10 + Math.random() * 80}%`,
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: [0, 1, 0],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.15,
          }}
        >
          ✨
        </motion.div>
      ))}
      {/* Static Iako image */}
      <img 
        alt="Iako célèbre" 
        className="w-32 h-32 object-contain drop-shadow-xl relative z-10" 
        src="/lovable-uploads/66fd6aa4-ef87-4a41-b81e-ce716ac439f6.png" 
      />
    </div>
  );
}

// Iako for guides/tutorials
export function IakoGuide({
  message,
  position = 'left'
}: {
  message: string;
  position?: 'left' | 'right';
}) {
  return <div className={`flex items-center gap-4 ${position === 'right' ? 'flex-row-reverse' : ''}`}>
      <motion.div animate={{
      y: [0, -5, 0]
    }} transition={{
      duration: 2,
      repeat: Infinity
    }}>
        <img src={iakoTeacher} alt="Iako guide" className="w-16 h-16 object-cover rounded-xl shadow-lg" />
      </motion.div>
      <div className={`relative bg-foreground/90 dark:bg-foreground/80 rounded-2xl px-4 py-3 shadow-lg max-w-xs`}>
        <p className="text-background text-sm">{message}</p>
        {/* Tail pointing to Iako */}
        <div className={`absolute top-1/2 transform -translate-y-1/2 w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent ${position === 'right' ? '-right-2 border-l-[10px] border-l-foreground/90 dark:border-l-foreground/80' : '-left-2 border-r-[10px] border-r-foreground/90 dark:border-r-foreground/80'}`} />
      </div>
    </div>;
}
export default IakoMascot;