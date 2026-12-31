import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Trophy, Medal, Crown, Flame, Zap, Award } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLeaderboard, LeaderboardProfile } from '@/hooks/useLeaderboard';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { CharacterAvatar } from '@/user/components/CharacterAvatar';
import { UserProfileModal } from '@/user/components/UserProfileModal';
import { cn } from '@/lib/utils';

const PARCHMENT_BG =
  'bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]';

const LEAGUES = [
  {
    name: 'Bronze',
    accent: '#9A6332',
    badgeBg: 'bg-[#9A6332]/12',
    badgeBorder: 'border-[#9A6332]/30',
    iconColor: 'text-[#8C5628]',
    icon: Medal,
    minXp: 0,
  },
  {
    name: 'Argent',
    accent: '#64707D',
    badgeBg: 'bg-[#64707D]/12',
    badgeBorder: 'border-[#64707D]/30',
    iconColor: 'text-[#55616E]',
    icon: Medal,
    minXp: 1000,
  },
  {
    name: 'Or',
    accent: '#B4882E',
    badgeBg: 'bg-[#C9A34E]/18',
    badgeBorder: 'border-[#B4882E]/40',
    iconColor: 'text-[#9A711D]',
    icon: Trophy,
    minXp: 5000,
  },
  {
    name: 'Émeraude',
    accent: '#0F4D37',
    badgeBg: 'bg-[#0F4D37]/12',
    badgeBorder: 'border-[#0F4D37]/30',
    iconColor: 'text-[#0F4D37]',
    icon: Award,
    minXp: 15000,
  },
  {
    name: 'Diamant',
    accent: '#2B5B78',
    badgeBg: 'bg-[#2B5B78]/12',
    badgeBorder: 'border-[#2B5B78]/30',
    iconColor: 'text-[#244E68]',
    icon: Crown,
    minXp: 30000,
  },
];

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { data: users = [], isLoading } = useLeaderboard();
  const [selectedLeague, setSelectedLeague] = useState('Bronze');
  const [selectedUser, setSelectedUser] = useState<LeaderboardProfile | null>(null);
  const [bannerVisible, setBannerVisible] = useState(true);

  const getUserLeague = (xp: number) => {
    for (let i = LEAGUES.length - 1; i >= 0; i--) {
      if (xp >= LEAGUES[i].minXp) return LEAGUES[i];
    }
    return LEAGUES[0];
  };

  const filteredUsers = users.filter((u) => {
    const league = getUserLeague(u.xp_total || 0);
    return league.name === selectedLeague;
  });

  const currentUserRank = users.findIndex((u) => u.user_id === user?.id) + 1;
  const currentUser = users.find((u) => u.user_id === user?.id);
  const currentUserLeague = currentUser ? getUserLeague(currentUser.xp_total || 0) : LEAGUES[0];

  // Progress toward next league
  const currentLeagueIndex = LEAGUES.findIndex((l) => l.name === currentUserLeague.name);
  const nextLeague =
    currentLeagueIndex >= 0 && currentLeagueIndex < LEAGUES.length - 1
      ? LEAGUES[currentLeagueIndex + 1]
      : null;
  const userXp = currentUser?.xp_total || 0;
  const leagueProgress = nextLeague
    ? Math.min(
        100,
        Math.max(
          0,
          ((userXp - currentUserLeague.minXp) / (nextLeague.minXp - currentUserLeague.minXp)) * 100
        )
      )
    : 100;

  const headerOffset = bannerVisible ? 90 : 54;

  const renderRankSeal = (rank: number, isCurrent: boolean) => {
    if (rank === 1) {
      return (
        <div className="w-11 h-11 rounded-full bg-[radial-gradient(circle_at_35%_30%,#F2D58B_0%,#C99F4F_58%,#8E6822_100%)] border border-[#F7E5B7]/80 shadow-[0_4px_12px_-3px_rgba(120,86,20,0.5),inset_0_1px_2px_rgba(255,248,224,0.6)] flex items-center justify-center shrink-0">
          <Crown className="h-5 w-5 text-[#2E1E06] stroke-[2.2]" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-11 h-11 rounded-full bg-[radial-gradient(circle_at_35%_30%,#EFF1F3_0%,#B7BFC7_62%,#7D868F_100%)] border border-white/80 shadow-[0_4px_12px_-3px_rgba(60,70,80,0.38),inset_0_1px_2px_rgba(255,255,255,0.65)] flex items-center justify-center shrink-0">
          <Medal className="h-5 w-5 text-[#2B333A] stroke-[2.1]" />
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-11 h-11 rounded-full bg-[radial-gradient(circle_at_35%_30%,#E5B58A_0%,#B57742_62%,#7A481E_100%)] border border-[#F2D1AE]/70 shadow-[0_4px_12px_-3px_rgba(95,52,20,0.42),inset_0_1px_2px_rgba(255,232,205,0.55)] flex items-center justify-center shrink-0">
          <Medal className="h-5 w-5 text-[#2D1808] stroke-[2.1]" />
        </div>
      );
    }
    return (
      <div
        className={cn(
          'w-11 h-11 rounded-full flex items-center justify-center shrink-0 border',
          isCurrent
            ? 'bg-[#F2D58B]/14 border-[#E4C272]/45 text-[#F6E4B4]'
            : 'bg-[#EDE5D5] border-stone-900/10 text-stone-700'
        )}
      >
        <span
          className="text-base font-semibold tabular-nums"
          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
        >
          {rank}
        </span>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className={cn('min-h-dvh flex items-center justify-center', PARCHMENT_BG)}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="rounded-full h-10 w-10 border-2 border-[#0F4D37]/20 border-t-[#0F4D37]"
        />
      </div>
    );
  }

  return (
    <div className={cn('min-h-dvh flex flex-col', PARCHMENT_BG)}>
      <GameHeader onBannerVisibilityChange={setBannerVisible} />

      <div
        className="flex-1 w-full max-w-[760px] mx-auto px-4 sm:px-6 pb-28 overflow-y-auto transition-[padding] duration-300"
        style={{ paddingTop: headerOffset + 18 }}
      >
        {/* Editorial Page Title */}
        <motion.header
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EDITORIAL_EASE }}
          className="flex items-end justify-between mb-4 px-0.5"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8E6A28]">
              Registre Koyi
            </p>
            <h1
              className="text-2xl sm:text-[28px] font-semibold text-stone-900 leading-tight"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Classement
            </h1>
          </div>
          <p className="text-xs font-medium text-stone-600 tabular-nums">
            {users.length} lecteur{users.length > 1 ? 's' : ''}
          </p>
        </motion.header>

        {/* Current User Collector Plaque (CSS selector 1) */}
        {currentUser && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
            className="mb-5"
          >
            <motion.div
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              onClick={() => navigate('/app/profile')}
              className="group relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#0F4331] via-[#0D3628] to-[#08241A] p-4 sm:p-5 text-[#FAF3E1] shadow-[0_18px_34px_-16px_rgba(10,30,22,0.58),inset_0_1px_0_rgba(242,213,139,0.28)] cursor-pointer border border-[#C9A34E]/45"
            >
              {/* Double antique gold inner frame rule */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[6px] rounded-[13px] border border-[#D9B462]/25"
              />

              {/* Subtle diagonal gold foil sheen sweep on entry & hover */}
              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-130%' }}
                  animate={{ x: '230%' }}
                  transition={{ duration: 1.35, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-y-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-[#F5D98E]/18 to-transparent"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F5D98E]/12 to-transparent -translate-x-full group-hover:translate-x-[520%] transition-transform duration-700 ease-out"
              />

              <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
                {/* Gold-framed avatar */}
                <div className="relative p-[2px] rounded-full bg-gradient-to-br from-[#F2D58B] via-[#C9A34E] to-[#7C5B1D] shadow-[0_6px_14px_rgba(0,0,0,0.35)] shrink-0">
                  <CharacterAvatar
                    avatarId={currentUser.avatar_url}
                    fallbackName={currentUser.display_name}
                    size="xl"
                    className="border-2 border-[#0D3527]"
                  />
                </div>

                {/* User info */}
                <div className="flex-1 min-w-0">
                  <p
                    className="font-semibold text-lg sm:text-xl text-[#FCF5E3] truncate leading-snug"
                    style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                  >
                    {currentUser.display_name || 'Vous'}
                  </p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E4C272]/18 border border-[#E4C272]/40 text-[11px] font-semibold text-[#F4D992] tabular-nums">
                      Rang #{currentUserRank}
                    </span>
                    <span className="text-xs text-[#E4D9BE]/80">
                      Ligue {currentUserLeague.name}
                    </span>
                  </div>
                </div>

                {/* XP readout */}
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 justify-end text-[#F2D58B]">
                    <Zap className="w-4 h-4 shrink-0" fill="currentColor" />
                    <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[#FCF5E3]">
                      {userXp.toLocaleString()}
                    </p>
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.1em] text-[#D9C79B]/80">
                    XP Total
                  </p>
                </div>
              </div>

              {/* Hairline gold league progression rule */}
              {nextLeague && (
                <div className="relative z-10 mt-4 pt-3 border-t border-[#D9B462]/20">
                  <div className="flex items-center justify-between text-[11px] text-[#E4D8B8]/80 mb-1.5">
                    <span>Cap vers {nextLeague.name}</span>
                    <span className="tabular-nums font-medium text-[#F4D992]">
                      {userXp.toLocaleString()} / {nextLeague.minXp.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="h-[3px] w-full rounded-full bg-black/30 overflow-hidden">
                    <motion.div
                      initial={prefersReducedMotion ? { scaleX: leagueProgress / 100 } : { scaleX: 0 }}
                      animate={{ scaleX: leagueProgress / 100 }}
                      transition={{ duration: 0.75, delay: 0.2, ease: EDITORIAL_EASE }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full bg-gradient-to-r from-[#C9A34E] via-[#F2D58B] to-[#D9B462] rounded-full"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}

        {/* League Tabs Ledger Strip (CSS selector 4 & 2) */}
        <div className="mb-5">
          <div
            className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-[#F9F4EA]/85 backdrop-blur-sm border border-[#0F4D37]/12 shadow-[0_6px_18px_-14px_rgba(24,18,10,0.28)] snap-x snap-mandatory scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
          >
            {LEAGUES.map((league, index) => {
              const isSelected = selectedLeague === league.name;
              const LeagueIcon = league.icon;
              return (
                <motion.button
                  key={league.name}
                  type="button"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04, duration: 0.35, ease: EDITORIAL_EASE }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => setSelectedLeague(league.name)}
                  className={cn(
                    'relative flex-1 min-w-fit shrink-0 snap-center px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors duration-200 flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4D37]/30',
                    isSelected
                      ? 'text-[#F8E7B9]'
                      : 'text-stone-700 hover:text-[#0F4D37] hover:bg-[#0F4D37]/[0.05]'
                  )}
                >
                  {/* Smooth sliding emerald-leather bookmark plaque */}
                  {isSelected && (
                    <motion.span
                      layoutId="activeLeagueFolio"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#12513A] to-[#0D3828] border border-[#C9A34E]/55 shadow-[0_6px_14px_-6px_rgba(12,42,30,0.6),inset_0_1px_0_rgba(242,213,139,0.3)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <LeagueIcon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors duration-200',
                        isSelected ? 'text-[#F2D58B]' : league.iconColor
                      )}
                    />
                    <span className="whitespace-nowrap tracking-[0.01em]">{league.name}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Leaderboard Folio Rows (CSS selector 3) */}
        <div className="space-y-2.5">
          <AnimatePresence mode="wait">
            {filteredUsers.length === 0 ? (
              <motion.div
                key={`empty-${selectedLeague}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                className="rounded-2xl bg-[#FAF6EC]/90 border border-[#0F4D37]/12 px-6 py-12 text-center shadow-[0_8px_22px_-16px_rgba(24,18,10,0.25)]"
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#EFE7D5] border border-[#C9A34E]/40 flex items-center justify-center">
                  <Trophy className="h-7 w-7 text-[#9A711D] stroke-[1.7]" />
                </div>
                <h3
                  className="text-lg font-semibold text-stone-900 mb-1.5"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  Page vierge en ligue {selectedLeague}
                </h3>
                <p className="text-sm text-stone-600 max-w-xs mx-auto leading-relaxed">
                  Soyez le premier à inscrire votre nom dans cette section du registre.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={selectedLeague}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                className="space-y-2.5"
              >
                {filteredUsers.map((leaderUser, index) => {
                  const globalRank = users.findIndex((u) => u.id === leaderUser.id) + 1;
                  const isCurrentUser = leaderUser.user_id === user?.id;

                  return (
                    <motion.div
                      key={leaderUser.id}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: Math.min(index * 0.045, 0.35),
                        duration: 0.36,
                        ease: EDITORIAL_EASE,
                      }}
                      whileHover={prefersReducedMotion ? undefined : { x: 3 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                      onClick={() => (isCurrentUser ? navigate('/app/profile') : setSelectedUser(leaderUser))}
                      className={cn(
                        'relative flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl transition-all duration-200 cursor-pointer overflow-hidden',
                        isCurrentUser
                          ? 'bg-gradient-to-r from-[#0F4331] to-[#0B3023] text-[#FAF3E1] border border-[#C9A34E]/55 shadow-[0_12px_24px_-14px_rgba(12,35,24,0.6)]'
                          : 'bg-[#FBF7EE]/95 border border-[#0F4D37]/12 hover:border-[#C9A34E]/55 shadow-[0_6px_18px_-14px_rgba(24,18,10,0.28)] hover:shadow-[0_10px_22px_-12px_rgba(24,18,10,0.32)]'
                      )}
                    >
                      {/* Subtle left gold spine accent for Top 3 */}
                      {globalRank <= 3 && !isCurrentUser && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute inset-y-2.5 left-0 w-[3px] rounded-r-full',
                            globalRank === 1 && 'bg-gradient-to-b from-[#E8C97A] to-[#9E7524]',
                            globalRank === 2 && 'bg-gradient-to-b from-[#CDD3D9] to-[#7D868F]',
                            globalRank === 3 && 'bg-gradient-to-b from-[#DFA878] to-[#8C5628]'
                          )}
                        />
                      )}

                      {/* Rank medallion */}
                      {renderRankSeal(globalRank, isCurrentUser)}

                      {/* Avatar */}
                      <div className="shrink-0">
                        <CharacterAvatar
                          avatarId={leaderUser.avatar_url}
                          fallbackName={leaderUser.display_name}
                          size="lg"
                          className={cn(
                            'border',
                            isCurrentUser ? 'border-[#E4C272]/65' : 'border-stone-900/10'
                          )}
                        />
                      </div>

                      {/* Name & streak */}
                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            'font-semibold text-[15px] sm:text-base truncate leading-snug',
                            isCurrentUser ? 'text-[#FCF5E3]' : 'text-stone-900'
                          )}
                          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                        >
                          {leaderUser.display_name || 'Anonyme'}
                          {isCurrentUser && (
                            <span
                              className="ml-2 text-xs font-sans font-medium text-[#E8C97A]"
                              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                            >
                              (Vous)
                            </span>
                          )}
                        </p>
                        <div
                          className={cn(
                            'flex items-center gap-2.5 text-xs mt-0.5',
                            isCurrentUser ? 'text-[#E3D7B7]/80' : 'text-stone-600'
                          )}
                        >
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Flame
                              className={cn(
                                'h-3.5 w-3.5',
                                isCurrentUser ? 'text-[#F2C36B]' : 'text-[#B8771E]'
                              )}
                              fill="currentColor"
                            />
                            {leaderUser.current_streak || 0} j
                          </span>
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                          <span className="font-mono text-[11px] opacity-70 tabular-nums">
                            #{leaderUser.friend_code?.slice(0, 4) || '—'}
                          </span>
                        </div>
                      </div>

                      {/* XP */}
                      <div className="text-right shrink-0">
                        <div
                          className={cn(
                            'flex items-center gap-1 justify-end',
                            isCurrentUser ? 'text-[#F2D58B]' : 'text-[#0F4D37]'
                          )}
                        >
                          <Zap className="w-3.5 h-3.5 shrink-0" fill="currentColor" />
                          <span
                            className={cn(
                              'font-bold text-base sm:text-[17px] tabular-nums',
                              isCurrentUser ? 'text-[#FCF5E3]' : 'text-stone-900'
                            )}
                          >
                            {(leaderUser.xp_total || 0).toLocaleString()}
                          </span>
                        </div>
                        <p
                          className={cn(
                            'text-[10px] font-semibold uppercase tracking-[0.08em]',
                            isCurrentUser ? 'text-[#D9C79B]/80' : 'text-stone-500'
                          )}
                        >
                          XP
                        </p>
                      </div>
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