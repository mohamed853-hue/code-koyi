import { motion } from 'framer-motion';
import { Users, Shield, Trophy, Crown, ChevronLeft, HelpCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface DojoLeaderboardButtonsProps {
  onCoopBoss: () => void;
  onFriendsLeaderboard: () => void;
  onGlobalLeaderboard: () => void;
  onFriendCourses: () => void;
}

export function DojoLeaderboardButtons({
  onCoopBoss,
  onFriendsLeaderboard,
  onGlobalLeaderboard,
  onFriendCourses,
}: DojoLeaderboardButtonsProps) {
  return (
    <>
      {/* Coop Boss Battle */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.38 }}
        className="relative"
      >
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 z-10 bg-white/20 hover:bg-white/30 text-white h-7 w-7"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-purple-500" />
                Boss Battle Coop
              </h4>
              <p className="text-sm text-muted-foreground">
                Créez un boss personnalisé et invitez un ami à le combattre ensemble! 
                Répondez correctement pour infliger des dégâts au boss.
              </p>
            </div>
          </PopoverContent>
        </Popover>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onCoopBoss}
          className="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-red-600 rounded-2xl p-4 text-white text-left flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">Boss Battle Coop</h3>
            <p className="text-sm opacity-80">Combats un boss avec un ami</p>
          </div>
          <Shield className="w-5 h-5" />
        </motion.button>
      </motion.div>

      {/* Dojo Friends Leaderboard */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="relative mt-3"
      >
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 z-10 bg-white/20 hover:bg-white/30 text-white h-7 w-7"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-500" />
                Classement Amis
              </h4>
              <p className="text-sm text-muted-foreground">
                Gagnez des points Dojo: exercices (10pts), défis (50pts), cours d'amis (25pts).
              </p>
            </div>
          </PopoverContent>
        </Popover>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onFriendsLeaderboard}
          className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl p-4 text-white text-left flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">Classement Amis</h3>
            <p className="text-sm opacity-80">Points Dojo entre amis</p>
          </div>
          <Trophy className="w-5 h-5" />
        </motion.button>
      </motion.div>

      {/* Global Leaderboard */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.42 }}
        className="relative mt-3"
      >
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 z-10 bg-white/20 hover:bg-white/30 text-white h-7 w-7"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-yellow-500" />
                Classement Global
              </h4>
              <p className="text-sm text-muted-foreground">
                Comparez-vous à tous les utilisateurs du Dojo!
              </p>
            </div>
          </PopoverContent>
        </Popover>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onGlobalLeaderboard}
          className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-2xl p-4 text-white text-left flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Crown className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">Classement Global</h3>
            <p className="text-sm opacity-80">Top combattants mondial</p>
          </div>
          <Trophy className="w-5 h-5" />
        </motion.button>
      </motion.div>

      {/* Friend Courses */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="relative mt-3 mb-6"
      >
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 z-10 bg-white/20 hover:bg-white/30 text-white h-7 w-7"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-500" />
                Cours avec amis
              </h4>
              <p className="text-sm text-muted-foreground">
                Créez des cours pour vos amis et suivez leur progression en temps réel!
              </p>
            </div>
          </PopoverContent>
        </Popover>
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onFriendCourses}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-2xl p-4 text-white text-left flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">Cours avec amis</h3>
            <p className="text-sm opacity-80">Créer et voir la progression</p>
          </div>
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </motion.button>
      </motion.div>
    </>
  );
}
