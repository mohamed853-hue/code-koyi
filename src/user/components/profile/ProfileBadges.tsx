import { motion } from 'framer-motion';
import { Medal, Flame, Target, Star } from 'lucide-react';

interface Badge {
  id: string;
  name: string;
  emoji: string | null;
}

interface ProfileBadgesProps {
  allBadges: Badge[] | undefined;
  earnedBadgeIds: string[];
}

export function ProfileBadges({ allBadges, earnedBadgeIds }: ProfileBadgesProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="bg-gradient-to-br from-card to-card/50 rounded-3xl border p-6 mb-8 shadow-lg"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-xl flex items-center justify-center shadow-md"
          >
            <Medal className="w-5 h-5 text-white" />
          </motion.div>
          <h2 className="font-bold text-lg text-foreground">Médailles</h2>
        </div>
        <span className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
          {earnedBadgeIds.length}/{allBadges?.length || 0}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {allBadges?.slice(0, 6).map((badge, index) => {
          const isEarned = earnedBadgeIds.includes(badge.id);
          return (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ delay: 0.4 + index * 0.08, type: 'spring' }}
              whileHover={{ scale: 1.15, rotate: 10 }}
              whileTap={{ scale: 0.95 }}
              className={`text-center p-4 rounded-2xl transition-all ${
                isEarned
                  ? 'bg-gradient-to-br from-primary/20 to-emerald-500/20 border border-primary/30 shadow-md'
                  : 'bg-muted/50 opacity-40 grayscale'
              }`}
            >
              <motion.span 
                className="text-3xl block mb-2"
                animate={isEarned ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {badge.emoji}
              </motion.span>
              <p className="text-xs font-semibold truncate text-foreground">{badge.name}</p>
            </motion.div>
          );
        })}
        {(!allBadges || allBadges.length === 0) && (
          <>
            <div className="text-center p-4 rounded-2xl bg-muted/50 opacity-40">
              <Flame className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-xs font-medium">Première flamme</p>
            </div>
            <div className="text-center p-4 rounded-2xl bg-muted/50 opacity-40">
              <Target className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-xs font-medium">Lecteur</p>
            </div>
            <div className="text-center p-4 rounded-2xl bg-muted/50 opacity-40">
              <Star className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-xs font-medium">Étoile</p>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
