import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, X, Zap, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import iakoHappy from '@/assets/iako-happy.png';

interface StreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStreak: number;
  longestStreak: number;
  isNewRecord: boolean;
}

export function StreakModal({ isOpen, onClose, currentStreak, longestStreak, isNewRecord }: StreakModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm border-0 bg-transparent shadow-none">
        <DialogTitle className="sr-only">
          {currentStreak === 1 ? 'Tu as commencé une série !' : `Série en cours : ${currentStreak} jours`}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Votre série actuelle est de {currentStreak} jour{currentStreak > 1 ? 's' : ''} et votre record est de {longestStreak} jour{longestStreak > 1 ? 's' : ''}.
        </DialogDescription>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="relative bg-gradient-to-b from-orange-500 via-orange-600 to-red-600 rounded-3xl p-6 text-white overflow-hidden"
        >
          {/* Close button */}
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Animated flames background */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute bottom-0"
                style={{
                  left: `${10 + i * 12}%`,
                }}
                initial={{ y: 100, opacity: 0 }}
                animate={{
                  y: [100, -20, 100],
                  opacity: [0, 0.6, 0],
                  scale: [0.5, 1.2, 0.5],
                }}
                transition={{
                  duration: 2 + Math.random(),
                  repeat: Infinity,
                  delay: i * 0.2,
                  ease: "easeOut"
                }}
              >
                <Flame className="w-8 h-8 text-yellow-300/60" />
              </motion.div>
            ))}
          </div>

          {/* Main content */}
          <div className="relative z-10 text-center">
            {/* Iako celebrating with flame */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", duration: 0.8, delay: 0.2 }}
              className="relative mx-auto mb-4"
            >
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                }}
                className="relative"
              >
                <motion.img
                  src={iakoHappy}
                  alt="Iako célèbre"
                  className="w-24 h-24 object-contain drop-shadow-xl"
                  animate={{
                    y: [0, -8, 0],
                    rotate: [-5, 5, -5],
                  }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                  }}
                />
                {/* Flame badge */}
                <motion.div
                  className="absolute -top-2 -right-2 w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg"
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  style={{
                    boxShadow: '0 0 20px rgba(251, 191, 36, 0.6)'
                  }}
                >
                  <Flame className="w-6 h-6 text-white" />
                </motion.div>
              </motion.div>

              {/* Sparkles around the flame */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 bg-yellow-300 rounded-full"
                  style={{
                    top: '50%',
                    left: '50%',
                  }}
                  initial={{ scale: 0, x: 0, y: 0 }}
                  animate={{
                    scale: [0, 1, 0],
                    x: [0, Math.cos(i * 60 * Math.PI / 180) * 60],
                    y: [0, Math.sin(i * 60 * Math.PI / 180) * 60],
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.15,
                  }}
                />
              ))}
            </motion.div>

            {/* Streak count */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="text-lg font-medium mb-1 opacity-90">
                {currentStreak === 1 ? "Tu as commencé une série !" : "Série en cours !"}
              </h2>
              <div className="flex items-center justify-center gap-2 mb-2">
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: 0.5 }}
                  className="text-6xl font-black"
                >
                  {currentStreak}
                </motion.span>
                <span className="text-2xl font-bold opacity-80">jour{currentStreak > 1 ? 's' : ''}</span>
              </div>
            </motion.div>

            {/* New record badge */}
            {isNewRecord && (
              <motion.div
                initial={{ scale: 0, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", delay: 0.6 }}
                className="inline-flex items-center gap-1 bg-yellow-400 text-orange-900 px-3 py-1 rounded-full text-sm font-bold mb-4"
              >
                <Trophy className="w-4 h-4" />
                Nouveau record !
              </motion.div>
            )}

            {/* Stats */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-2 gap-3 mt-4 mb-6"
            >
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3">
                <Flame className="w-5 h-5 mx-auto mb-1 text-yellow-300" />
                <p className="text-2xl font-bold">{currentStreak}</p>
                <p className="text-xs opacity-80">Série actuelle</p>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3">
                <Trophy className="w-5 h-5 mx-auto mb-1 text-yellow-300" />
                <p className="text-2xl font-bold">{longestStreak}</p>
                <p className="text-xs opacity-80">Meilleur série</p>
              </div>
            </motion.div>

            {/* Continue button */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <Button
                onClick={onClose}
                className="w-full bg-white text-orange-600 hover:bg-white/90 font-bold py-6 rounded-2xl text-lg"
              >
                <Zap className="w-5 h-5 mr-2" />
                Continuer
              </Button>
            </motion.div>

            {/* Motivational text */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mt-4 text-sm opacity-80"
            >
              Reviens demain pour continuer ta série !
            </motion.p>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
