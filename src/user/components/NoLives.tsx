import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Heart, Gem, Clock } from 'lucide-react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import iakoHappy from '@/assets/iako-happy.png';

export function NoLives() {
  const navigate = useNavigate();
  const { gems, refillLives, maxLives } = useGame();

  const handleRefill = () => {
    if (gems >= 10) {
      refillLives();
      navigate('/app');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-background flex flex-col items-center justify-center p-6">
      {/* Iako looking sad/worried with broken heart */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.8 }}
        className="relative mb-8"
      >
        <motion.img
          src={iakoHappy}
          alt="Iako triste"
          className="w-32 h-32 object-contain grayscale opacity-70"
          animate={{ 
            rotate: [-3, 3, -3],
          }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="absolute -top-2 -right-2"
        >
          <span className="text-4xl">💔</span>
        </motion.div>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-2xl font-bold text-foreground mb-2"
      >
        Plus de vies !
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-muted-foreground text-center mb-8"
      >
        Tu as besoin de vies pour continuer à apprendre.
      </motion.p>

      {/* Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="w-full max-w-sm space-y-4"
      >
        {/* Refill with Gems */}
        <div className="bg-card rounded-2xl p-4 border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Gem className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="font-semibold">Recharger avec des gemmes</p>
                <p className="text-sm text-muted-foreground">
                  {maxLives} vies pour 10 gemmes
                </p>
              </div>
            </div>
            <span className="text-lg font-bold text-blue-500">{gems} 💎</span>
          </div>
          <Button
            onClick={handleRefill}
            disabled={gems < 10}
            className="w-full bg-blue-500 hover:bg-blue-600"
          >
            <Gem className="w-5 h-5 mr-2" />
            Recharger (10 💎)
          </Button>
        </div>

        {/* Wait */}
        <div className="bg-card rounded-2xl p-4 border shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-gray-500" />
            </div>
            <div>
              <p className="font-semibold">Attendre la recharge</p>
              <p className="text-sm text-muted-foreground">
                1 vie toutes les 30 minutes
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/app')}
            className="w-full"
          >
            Retour à l'accueil
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
