import { motion } from 'framer-motion';
import { Brain, Swords, Timer, Target, Users, Shield } from 'lucide-react';

interface DojoPracticeModesProps {
  errorsToReviewCount: number;
  onHardMode: () => void;
  onQuickReview: () => void;
  onTimedMode: () => void;
  onDailyChallenges: () => void;
  onFriendChallenge: () => void;
  onBossBattle: () => void;
}

export function DojoPracticeModes({
  errorsToReviewCount,
  onHardMode,
  onQuickReview,
  onTimedMode,
  onDailyChallenges,
  onFriendChallenge,
  onBossBattle,
}: DojoPracticeModesProps) {
  return (
    <>
      {/* Row 1 */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={onHardMode}
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white text-left"
        >
          <Brain className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Hard Mode</h3>
          <p className="text-sm opacity-80">Révise tes {errorsToReviewCount} erreurs</p>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          whileTap={{ scale: 0.95 }}
          onClick={onQuickReview}
          className="bg-gradient-to-br from-primary to-emerald-600 rounded-2xl p-4 text-white text-left"
        >
          <Swords className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Révision Rapide</h3>
          <p className="text-sm opacity-80">5 questions éclair</p>
        </motion.button>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          whileTap={{ scale: 0.95 }}
          onClick={onTimedMode}
          className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-4 text-white text-left"
        >
          <Timer className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Mode Chrono</h3>
          <p className="text-sm opacity-80">Contre la montre</p>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25 }}
          whileTap={{ scale: 0.95 }}
          onClick={onDailyChallenges}
          className="bg-gradient-to-br from-amber-500 to-yellow-500 rounded-2xl p-4 text-white text-left"
        >
          <Target className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Défis du Jour</h3>
          <p className="text-sm opacity-80">Objectifs quotidiens</p>
        </motion.button>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          whileTap={{ scale: 0.95 }}
          onClick={onFriendChallenge}
          className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-4 text-white text-left"
        >
          <Users className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Défier un Ami</h3>
          <p className="text-sm opacity-80">Défi multi-joueurs</p>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35 }}
          whileTap={{ scale: 0.95 }}
          onClick={onBossBattle}
          className="bg-gradient-to-br from-rose-600 to-pink-600 rounded-2xl p-4 text-white text-left"
        >
          <Shield className="w-8 h-8 mb-2" />
          <h3 className="font-bold">Boss Solo</h3>
          <p className="text-sm opacity-80">Affronter seul</p>
        </motion.button>
      </div>
    </>
  );
}
