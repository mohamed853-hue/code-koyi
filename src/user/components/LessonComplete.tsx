import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Star, Zap, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getRandomCompletionPhrase } from '@/user/utils/encouragementPhrases';
import { IakoCelebrating } from '@/user/components/IakoMascot';

export function LessonComplete() {
  const navigate = useNavigate();
  const location = useLocation();
  const { score = 40, xp = 40 } = location.state || {};

  const [displayedXP, setDisplayedXP] = useState(0);
  const [showConfetti, setShowConfetti] = useState(true);
  const [completionPhrase] = useState(() => getRandomCompletionPhrase());

  useEffect(() => {
    // Animate XP counter
    const duration = 1500;
    const steps = 30;
    const increment = xp / steps;
    let current = 0;

    const interval = setInterval(() => {
      current += increment;
      if (current >= xp) {
        setDisplayedXP(xp);
        clearInterval(interval);
      } else {
        setDisplayedXP(Math.floor(current));
      }
    }, duration / steps);

    // Hide confetti after animation
    const timeout = setTimeout(() => setShowConfetti(false), 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [xp]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/20 to-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Confetti Effect */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 50 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{
                x: Math.random() * window.innerWidth,
                y: -20,
                rotate: 0,
              }}
              animate={{
                y: window.innerHeight + 20,
                rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                delay: Math.random() * 0.5,
                ease: 'linear',
              }}
              className="absolute w-3 h-3 rounded-sm"
              style={{
                backgroundColor: ['#10b981', '#f97316', '#3b82f6', '#eab308'][
                  Math.floor(Math.random() * 4)
                ],
              }}
            />
          ))}
        </div>
      )}

      {/* Sparkles animation around trophy */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute"
      >
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            animate={{ 
              scale: [1, 1.5, 1],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              delay: i * 0.3 
            }}
            className="absolute"
            style={{
              transform: `rotate(${i * 60}deg) translateY(-80px)`,
            }}
          >
            <Sparkles className="w-6 h-6 text-yellow-400" />
          </motion.div>
        ))}
      </motion.div>

      {/* Iako Celebrating - replaces trophy */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', duration: 0.8 }}
        className="relative z-10 mb-8"
      >
        <IakoCelebrating />
      </motion.div>

      {/* Animated Title with Koyi phrase */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-center mb-2"
      >
        <motion.h1
          animate={{ 
            scale: [1, 1.05, 1],
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="text-3xl font-bold text-foreground bg-gradient-to-r from-primary via-emerald-500 to-primary bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient"
        >
          {completionPhrase.split('!')[0]}!
        </motion.h1>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-muted-foreground mb-8 text-center max-w-xs"
      >
        {completionPhrase.includes('!') ? completionPhrase.split('!').slice(1).join('!').trim() : ''}
      </motion.p>

      {/* Stats Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-card rounded-3xl p-6 w-full max-w-sm shadow-xl border mb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.div 
              animate={{ 
                boxShadow: ['0 0 0 0 rgba(16, 185, 129, 0)', '0 0 20px 10px rgba(16, 185, 129, 0.3)', '0 0 0 0 rgba(16, 185, 129, 0)']
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center"
            >
              <Zap className="w-6 h-6 text-primary" />
            </motion.div>
            <div>
              <p className="text-sm text-muted-foreground">XP gagnés</p>
              <motion.p 
                className="text-2xl font-bold text-primary"
                animate={{ scale: displayedXP === xp ? [1, 1.1, 1] : 1 }}
                transition={{ duration: 0.3 }}
              >
                +{displayedXP}
              </motion.p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((star) => (
            <motion.div
              key={star}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.8 + star * 0.15, type: 'spring', stiffness: 200 }}
            >
              <motion.div
                animate={{ 
                  y: [0, -5, 0],
                  rotate: [-5, 5, -5]
                }}
                transition={{ 
                  duration: 1.5, 
                  repeat: Infinity, 
                  delay: star * 0.2 
                }}
              >
                <Star
                  className="w-10 h-10 text-yellow-400 drop-shadow-lg"
                  fill="currentColor"
                />
              </motion.div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="w-full max-w-sm space-y-3"
      >
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button
            onClick={() => navigate('/app')}
            className="w-full py-6 text-lg font-bold rounded-2xl bg-primary hover:bg-primary/90"
          >
            Continuer l'aventure
          </Button>
        </motion.div>
        
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button
            variant="outline"
            onClick={() => navigate('/app/dojo')}
            className="w-full py-6 text-lg font-bold rounded-2xl"
          >
            Pratiquer au Dojo
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
