import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Medal, Crown, Flame, Sparkles, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLeaderboard, LeaderboardProfile } from '@/hooks/useLeaderboard';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { CharacterAvatar } from '@/user/components/CharacterAvatar';
import { UserProfileModal } from '@/user/components/UserProfileModal';

const LEAGUES = [
  { name: 'Bronze', color: 'from-amber-600 to-amber-800', bgColor: 'bg-amber-500/10', textColor: 'text-amber-600', icon: Medal, minXp: 0 },
  { name: 'Argent', color: 'from-gray-400 to-gray-600', bgColor: 'bg-gray-400/10', textColor: 'text-gray-500', icon: Medal, minXp: 1000 },
  { name: 'Or', color: 'from-yellow-400 to-yellow-600', bgColor: 'bg-yellow-400/10', textColor: 'text-yellow-500', icon: Trophy, minXp: 5000 },
  { name: 'Émeraude', color: 'from-emerald-400 to-emerald-600', bgColor: 'bg-emerald-400/10', textColor: 'text-emerald-500', icon: Trophy, minXp: 15000 },
  { name: 'Diamant', color: 'from-blue-400 to-purple-600', bgColor: 'bg-blue-400/10', textColor: 'text-blue-500', icon: Crown, minXp: 30000 },
];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const { data: users = [], isLoading } = useLeaderboard();
  const [selectedLeague, setSelectedLeague] = useState('Bronze');
  const [hoveredLeague, setHoveredLeague] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<LeaderboardProfile | null>(null);

  const getUserLeague = (xp: number) => {
    for (let i = LEAGUES.length - 1; i >= 0; i--) {
      if (xp >= LEAGUES[i].minXp) return LEAGUES[i];
    }
    return LEAGUES[0];
  };

  const filteredUsers = users.filter(u => {
    const league = getUserLeague(u.xp_total || 0);
    return league.name === selectedLeague;
  });

  const currentUserRank = users.findIndex(u => u.user_id === user?.id) + 1;
  const currentUser = users.find(u => u.user_id === user?.id);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return (
      <motion.div
        animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Crown className="h-6 w-6 text-yellow-500" />
      </motion.div>
    );
    if (rank === 2) return (
      <motion.div animate={{ y: [0, -2, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
        <Medal className="h-6 w-6 text-gray-400" />
      </motion.div>
    );
    if (rank === 3) return (
      <motion.div animate={{ y: [0, -2, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}>
        <Medal className="h-6 w-6 text-amber-600" />
      </motion.div>
    );
    return <span className="text-lg font-bold text-muted-foreground">{rank}</span>;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="rounded-full h-12 w-12 border-b-2 border-primary"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-background">
      <GameHeader />
      <div className="pb-28 overflow-y-auto" style={{ minHeight: 'calc(100vh - 70px)' }}>

      {/* Current User Card */}
      {currentUser && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="mx-4 mt-20 mb-6"
        >
          <motion.div 
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSelectedUser(currentUser)}
            className={`bg-gradient-to-r ${getUserLeague(currentUser.xp_total || 0).color} rounded-3xl p-5 text-white relative overflow-hidden shadow-2xl cursor-pointer`}
          >
            {/* Animated background effects */}
            <motion.div
              animate={{
                opacity: [0.05, 0.15, 0.05],
                scale: [1, 1.3, 1],
                rotate: [0, 180, 360],
              }}
              transition={{ duration: 10, repeat: Infinity }}
              className="absolute top-0 right-0 opacity-10"
            >
              {(() => {
                const LeagueIcon = getUserLeague(currentUser.xp_total || 0).icon;
                return <LeagueIcon className="w-32 h-32" />;
              })()}
            </motion.div>
            
            <motion.div 
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-4 relative z-10"
            >
              <motion.div 
                whileHover={{ scale: 1.1, rotate: 5 }}
                className="relative"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                  className="absolute -inset-1 rounded-full border-2 border-white/30 border-dashed"
                />
                <CharacterAvatar 
                  avatarId={currentUser.avatar_url}
                  fallbackName={currentUser.display_name}
                  size="xl"
                  className="border-3 border-white shadow-lg"
                />
              </motion.div>
              <div className="flex-1">
                <p className="font-bold text-lg">{currentUser.display_name || 'Vous'}</p>
                <div className="flex items-center gap-2">
                  <motion.span 
                    className="bg-white/20 px-2 py-0.5 rounded-full text-xs"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    Rang #{currentUserRank}
                  </motion.span>
                  <span className="text-white/80 text-sm">
                    {getUserLeague(currentUser.xp_total || 0).name}
                  </span>
                </div>
              </div>
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
                className="text-right"
              >
                <div className="flex items-center gap-1 justify-end">
                  <Zap className="w-5 h-5" />
                  <p className="text-2xl font-bold">{(currentUser.xp_total || 0).toLocaleString()}</p>
                </div>
                <p className="text-sm text-white/80">XP Total</p>
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}

      {/* League Tabs with Horizontal Scroll */}
      <div className="mb-6">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-3 overflow-x-auto px-4 pb-3 snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
        >
          {LEAGUES.map((league, index) => (
            <motion.button
              key={league.name}
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: index * 0.08, type: 'spring' }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onHoverStart={() => setHoveredLeague(league.name)}
              onHoverEnd={() => setHoveredLeague(null)}
              onClick={() => setSelectedLeague(league.name)}
              className={`flex-shrink-0 snap-center px-5 py-3 rounded-2xl text-base font-semibold transition-all flex items-center gap-2.5 relative overflow-hidden min-w-fit ${
                selectedLeague === league.name
                  ? `bg-gradient-to-r ${league.color} text-white shadow-lg`
                  : `${league.bgColor} ${league.textColor} hover:shadow-md`
              }`}
            >
              <motion.div
                animate={hoveredLeague === league.name || selectedLeague === league.name ? {
                  rotate: [0, -15, 15, -15, 0],
                  scale: [1, 1.3, 1],
                } : {}}
                transition={{ duration: 0.6 }}
              >
                <league.icon className="h-5 w-5 flex-shrink-0" />
              </motion.div>
              <span className="whitespace-nowrap">{league.name}</span>
              
              {/* Sparkle effect */}
              <AnimatePresence>
                {(hoveredLeague === league.name || selectedLeague === league.name) && (
                  <>
                    <motion.div
                      initial={{ opacity: 0, scale: 0, x: -10 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0 }}
                      className="absolute -top-1 -right-1"
                    >
                      <Sparkles className="h-4 w-4 text-yellow-400" />
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.5, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="absolute inset-0 bg-white/20 rounded-2xl"
                    />
                  </>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Leaderboard List */}
      <div className="px-4 space-y-3">
        <AnimatePresence mode="wait">
          {filteredUsers.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center py-16"
            >
              <motion.div
                animate={{ 
                  y: [0, -15, 0],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ duration: 3, repeat: Infinity }}
                className="relative inline-block"
              >
                <Trophy className="h-20 w-20 mx-auto text-muted-foreground mb-4" />
                <motion.div
                  animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-2 -right-2"
                >
                  <Sparkles className="h-6 w-6 text-yellow-400" />
                </motion.div>
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Aucun joueur dans cette ligue
              </h3>
              <p className="text-muted-foreground">
                Soyez le premier à atteindre ce niveau!
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={selectedLeague}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-3"
            >
              {filteredUsers.map((leaderUser, index) => {
                const globalRank = users.findIndex(u => u.id === leaderUser.id) + 1;
                const isCurrentUser = leaderUser.user_id === user?.id;
                const userLeague = getUserLeague(leaderUser.xp_total || 0);
                
                return (
                  <motion.div
                    key={leaderUser.id}
                    initial={{ opacity: 0, x: -30, y: 20 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ delay: index * 0.06, type: 'spring', stiffness: 150 }}
                    whileHover={{ 
                      scale: 1.02, 
                      x: 8,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedUser(leaderUser)}
                    className={`flex items-center gap-4 p-4 rounded-2xl transition-all cursor-pointer relative overflow-hidden ${
                      isCurrentUser 
                        ? `bg-gradient-to-r ${userLeague.color} text-white shadow-xl` 
                        : 'bg-card border border-border hover:bg-accent/50 hover:shadow-lg hover:border-primary/20'
                    }`}
                  >
                    {/* Rank badge */}
                    <motion.div 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        isCurrentUser ? 'bg-white/20' : globalRank <= 3 ? userLeague.bgColor : 'bg-muted'
                      }`}
                      animate={globalRank <= 3 ? {
                        boxShadow: ['0 0 0 0 rgba(var(--primary), 0)', '0 0 20px 5px rgba(var(--primary), 0.3)', '0 0 0 0 rgba(var(--primary), 0)'],
                      } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {getRankIcon(globalRank)}
                    </motion.div>

                    {/* Avatar */}
                    <motion.div
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className="relative"
                    >
                      <CharacterAvatar 
                        avatarId={leaderUser.avatar_url}
                        fallbackName={leaderUser.display_name}
                        size="lg"
                        className={isCurrentUser ? 'border-2 border-white' : 'border-2 border-transparent'}
                      />
                      {globalRank <= 3 && (
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center"
                        >
                          <span className="text-xs font-bold text-yellow-900">#{globalRank}</span>
                        </motion.div>
                      )}
                    </motion.div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold text-base truncate ${isCurrentUser ? 'text-white' : 'text-foreground'}`}>
                        {leaderUser.display_name || 'Anonyme'}
                        {isCurrentUser && (
                          <motion.span 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="ml-2 text-white/80 text-sm font-normal"
                          >
                            (Vous)
                          </motion.span>
                        )}
                      </p>
                      <div className={`flex items-center gap-3 text-sm ${isCurrentUser ? 'text-white/80' : 'text-muted-foreground'}`}>
                        <motion.span 
                          className="flex items-center gap-1"
                          whileHover={{ scale: 1.1 }}
                        >
                          <Flame className="h-4 w-4 text-orange-500" />
                          {leaderUser.current_streak || 0} jours
                        </motion.span>
                        <span className="text-xs font-mono opacity-60">
                          #{leaderUser.friend_code?.slice(0, 4) || '...'}
                        </span>
                      </div>
                    </div>

                    {/* XP */}
                    <motion.div 
                      className="text-right"
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.06 + 0.1 }}
                    >
                      <motion.div 
                        className={`flex items-center gap-1 justify-end ${isCurrentUser ? 'text-white' : 'text-primary'}`}
                        whileHover={{ scale: 1.1 }}
                      >
                        <Zap className="w-4 h-4" />
                        <span className="font-bold text-lg">
                          {(leaderUser.xp_total || 0).toLocaleString()}
                        </span>
                      </motion.div>
                      <p className={`text-xs ${isCurrentUser ? 'text-white/70' : 'text-muted-foreground'}`}>XP</p>
                    </motion.div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>

      {/* User Profile Modal */}
      <UserProfileModal
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        userProfile={selectedUser}
      />

      <BottomTabBar />
    </div>
  );
}