import { motion } from 'framer-motion';
import { Zap, Flame, Target, Gem } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProfileStatsProps {
  xp: number;
  streak: number;
  lessons: number;
  gems?: number;
}

export function ProfileStats({ xp, streak, lessons, gems = 0 }: ProfileStatsProps) {
  const navigate = useNavigate();
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="grid grid-cols-2 gap-3 mb-4"
    >
      <motion.div 
        whileHover={{ scale: 1.05, y: -4 }} 
        whileTap={{ scale: 0.98 }}
        className="bg-gradient-to-br from-card to-card/50 rounded-3xl p-5 border shadow-lg text-center relative overflow-hidden"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
        </motion.div>
        <motion.p 
          className="text-2xl font-bold text-foreground"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: 'spring' }}
        >
          {xp.toLocaleString()}
        </motion.p>
        <p className="text-xs text-muted-foreground font-medium">XP Total</p>
      </motion.div>
      
      <motion.div 
        whileHover={{ scale: 1.05, y: -4 }} 
        whileTap={{ scale: 0.98 }}
        className="bg-gradient-to-br from-card to-card/50 rounded-3xl p-5 border shadow-lg text-center relative overflow-hidden"
      >
        <motion.div
          animate={{ 
            rotate: [0, -15, 15, 0],
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <Flame className="w-8 h-8 text-orange-500 mx-auto mb-2" />
        </motion.div>
        <motion.p 
          className="text-2xl font-bold text-foreground"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4, type: 'spring' }}
        >
          {streak}
        </motion.p>
        <p className="text-xs text-muted-foreground font-medium">Jours de série</p>
      </motion.div>
    </motion.div>
  );
}

export function ProfileStatsSecondary({ lessons, gems = 0 }: { lessons: number; gems?: number }) {
  const navigate = useNavigate();
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-2 gap-3 mb-8"
    >
      <motion.div 
        whileHover={{ scale: 1.05, y: -4 }} 
        whileTap={{ scale: 0.98 }}
        className="bg-gradient-to-br from-card to-card/50 rounded-3xl p-5 border shadow-lg text-center relative overflow-hidden"
      >
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        >
          <Target className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
        </motion.div>
        <motion.p 
          className="text-2xl font-bold text-foreground"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: 'spring' }}
        >
          {lessons}
        </motion.p>
        <p className="text-xs text-muted-foreground font-medium">Leçons</p>
      </motion.div>
      
      <motion.button 
        onClick={() => navigate('/app/shop')}
        whileHover={{ scale: 1.05, y: -4 }} 
        whileTap={{ scale: 0.98 }}
        className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 rounded-3xl p-5 border border-blue-500/20 shadow-lg text-center relative overflow-hidden cursor-pointer"
      >
        <motion.div
          animate={{ 
            rotate: [0, 5, -5, 0],
            scale: [1, 1.05, 1]
          }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Gem className="w-8 h-8 text-blue-500 mx-auto mb-2" />
        </motion.div>
        <motion.p 
          className="text-2xl font-bold text-blue-600"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6, type: 'spring' }}
        >
          {gems}
        </motion.p>
        <p className="text-xs text-blue-600/70 font-medium">Gemmes</p>
      </motion.button>
    </motion.div>
  );
}
