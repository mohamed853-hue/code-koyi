import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Swords, Users, BookOpen, Shield, Check, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useNotificationSounds } from '@/hooks/useNotificationSounds';
interface NotificationCount {
  friendInvitations: number;
  courseShares: number;
  friendChallenges: number;
  coopBattles: number;
}

interface PendingChallenge {
  id: string;
  challenger_id: string;
  exercises_count: number;
  created_at: string;
  challenger_profile?: {
    display_name: string | null;
    avatar_url: string | null;
  };
}

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAnimating, setIsAnimating] = useState(false);
  const [prevCount, setPrevCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const { playSound } = useNotificationSounds();
  const hasPlayedSound = useRef(false);
  // Fetch all notification counts
  const { data: notifications, refetch: refetchNotifications } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async (): Promise<NotificationCount> => {
      if (!user) return { friendInvitations: 0, courseShares: 0, friendChallenges: 0, coopBattles: 0 };
      
      // Friend invitations
      const { count: invCount } = await supabase
        .from('friend_invitations')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('status', 'pending');
      
      // Course shares
      const { count: shareCount } = await supabase
        .from('course_shares')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('status', 'pending');
      
      // Friend challenges
      const { count: challengeCount } = await supabase
        .from('friend_challenges')
        .select('*', { count: 'exact', head: true })
        .eq('challenged_id', user.id)
        .eq('status', 'pending');
      
      // Coop boss battles
      const { count: battleCount } = await supabase
        .from('coop_boss_battles')
        .select('*', { count: 'exact', head: true })
        .eq('partner_id', user.id)
        .eq('status', 'pending');
      
      return {
        friendInvitations: invCount || 0,
        courseShares: shareCount || 0,
        friendChallenges: challengeCount || 0,
        coopBattles: battleCount || 0
      };
    },
    enabled: !!user,
    refetchInterval: 10000, // Refetch every 10 seconds
  });

  // Fetch pending challenges with details
  const { data: pendingChallenges } = useQuery({
    queryKey: ['pending-challenges-bell', user?.id],
    queryFn: async (): Promise<PendingChallenge[]> => {
      if (!user) return [];
      
      const { data } = await supabase
        .from('friend_challenges')
        .select('*')
        .eq('challenged_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (!data || data.length === 0) return [];

      // Fetch challenger profiles
      const challengerIds = data.map(c => c.challenger_id);
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', challengerIds);

      return data.map(c => ({
        ...c,
        challenger_profile: profiles?.find(p => p.user_id === c.challenger_id)
      }));
    },
    enabled: !!user,
    refetchInterval: 10000,
  });

  const totalCount = notifications 
    ? notifications.friendInvitations + notifications.courseShares + 
      notifications.friendChallenges + notifications.coopBattles
    : 0;

  // Trigger animation and sound when count increases
  useEffect(() => {
    if (totalCount > prevCount && prevCount !== 0) {
      setIsAnimating(true);
      // Play sound for new notifications
      if ((notifications?.friendChallenges || 0) > 0) {
        playSound('challenge');
      } else {
        playSound('notification');
      }
      const timer = setTimeout(() => setIsAnimating(false), 3000);
      return () => clearTimeout(timer);
    }
    setPrevCount(totalCount);
  }, [totalCount, prevCount, notifications?.friendChallenges, playSound]);

  // Set up realtime subscriptions for new notifications
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'friend_invitations',
        filter: `receiver_id=eq.${user.id}`
      }, () => {
        setIsAnimating(true);
        refetchNotifications();
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'course_shares',
        filter: `receiver_id=eq.${user.id}`
      }, () => {
        setIsAnimating(true);
        refetchNotifications();
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'friend_challenges',
        filter: `challenged_id=eq.${user.id}`
      }, () => {
        setIsAnimating(true);
        refetchNotifications();
        queryClient.invalidateQueries({ queryKey: ['pending-challenges-bell'] });
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'coop_boss_battles',
        filter: `partner_id=eq.${user.id}`
      }, () => {
        setIsAnimating(true);
        refetchNotifications();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refetchNotifications, queryClient]);

  // Accept challenge mutation
  const acceptChallenge = useMutation({
    mutationFn: async (challengeId: string) => {
      const { error } = await supabase
        .from('friend_challenges')
        .update({ status: 'active' })
        .eq('id', challengeId);
      
      if (error) throw error;
    },
    onSuccess: (_, challengeId) => {
      playSound('accept');
      toast.success('Défi accepté! À toi de jouer!');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['pending-challenges-bell'] });
      queryClient.invalidateQueries({ queryKey: ['pending-challenges'] });
      queryClient.invalidateQueries({ queryKey: ['active-challenges'] });
      setIsOpen(false);
      navigate(`/app/challenge-play/${challengeId}`);
    },
    onError: () => {
      toast.error('Erreur lors de l\'acceptation du défi');
    }
  });

  // Decline challenge mutation
  const declineChallenge = useMutation({
    mutationFn: async (challengeId: string) => {
      const { error } = await supabase
        .from('friend_challenges')
        .update({ status: 'declined' })
        .eq('id', challengeId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.info('Défi refusé');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['pending-challenges-bell'] });
      queryClient.invalidateQueries({ queryKey: ['pending-challenges'] });
    },
    onError: () => {
      toast.error('Erreur');
    }
  });

  const hasPendingChallenges = (pendingChallenges?.length || 0) > 0;

  return (
    <div className="flex items-center gap-2">
      {/* Challenge notification text badge */}
      <AnimatePresence>
        {hasPendingChallenges && (
          <motion.button
            initial={{ opacity: 0, x: 20, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.8 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg"
          >
            <motion.div
              animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
              transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
            >
              <Swords className="w-3.5 h-3.5" />
            </motion.div>
            <span>Défi reçu!</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Bell with popover */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <motion.button
            whileTap={{ scale: 0.9 }}
            className="relative p-1.5 rounded-xl bg-muted/50 border border-border/50"
          >
            <motion.div
              animate={isAnimating ? {
                rotate: [0, -15, 15, -15, 15, -10, 10, -5, 5, 0],
                scale: [1, 1.1, 1.1, 1.1, 1.1, 1.05, 1.05, 1, 1, 1]
              } : {}}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            >
              <Bell className="w-4 h-4 text-foreground" />
            </motion.div>
            
            <AnimatePresence>
              {totalCount > 0 && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-destructive rounded-full flex items-center justify-center"
                >
                  <motion.span 
                    key={totalCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-[10px] font-bold text-destructive-foreground px-1"
                  >
                    {totalCount > 9 ? '9+' : totalCount}
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>
            
            {/* Ping animation when animating */}
            <AnimatePresence>
              {isAnimating && totalCount > 0 && (
                <motion.div
                  initial={{ scale: 1, opacity: 0.8 }}
                  animate={{ scale: 2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="absolute -top-1 -right-1 w-[18px] h-[18px] bg-destructive rounded-full"
                />
              )}
            </AnimatePresence>
          </motion.button>
        </PopoverTrigger>

        <PopoverContent className="w-80 p-0" align="end">
          <div className="p-3 border-b">
            <h3 className="font-semibold text-sm">Notifications</h3>
          </div>
          
          <div className="max-h-80 overflow-y-auto">
            {totalCount === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Aucune notification</p>
              </div>
            ) : (
              <div className="divide-y">
                {/* Pending Challenges */}
                {pendingChallenges?.map((challenge) => (
                  <motion.div
                    key={challenge.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-3 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950/20 dark:to-rose-950/20"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border-2 border-pink-200">
                        <AvatarImage src={challenge.challenger_profile?.avatar_url || undefined} />
                        <AvatarFallback className="bg-pink-100 text-pink-600">
                          {challenge.challenger_profile?.display_name?.[0] || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {challenge.challenger_profile?.display_name || 'Anonyme'}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Swords className="w-3 h-3 text-pink-500" />
                          Défi 1v1 • {challenge.exercises_count} questions
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-pink-500 to-rose-500 text-white h-8"
                        onClick={() => acceptChallenge.mutate(challenge.id)}
                        disabled={acceptChallenge.isPending}
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Accepter
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => declineChallenge.mutate(challenge.id)}
                        disabled={declineChallenge.isPending}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                ))}

                {/* Friend Invitations */}
                {notifications && notifications.friendInvitations > 0 && (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      navigate('/app/profile');
                    }}
                    className="w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-sm">Demandes d'amis</p>
                      <p className="text-xs text-muted-foreground">
                        {notifications.friendInvitations} invitation{notifications.friendInvitations > 1 ? 's' : ''} en attente
                      </p>
                    </div>
                  </button>
                )}

                {/* Course Shares */}
                {notifications && notifications.courseShares > 0 && (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      navigate('/app/creation');
                    }}
                    className="w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-sm">Cours partagés</p>
                      <p className="text-xs text-muted-foreground">
                        {notifications.courseShares} cours reçu{notifications.courseShares > 1 ? 's' : ''}
                      </p>
                    </div>
                  </button>
                )}

                {/* Coop Boss Battles */}
                {notifications && notifications.coopBattles > 0 && (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      navigate('/app/coop-boss');
                    }}
                    className="w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-sm">Boss Battle Coop</p>
                      <p className="text-xs text-muted-foreground">
                        {notifications.coopBattles} invitation{notifications.coopBattles > 1 ? 's' : ''} en attente
                      </p>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
