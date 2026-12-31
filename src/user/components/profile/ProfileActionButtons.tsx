import { motion } from 'framer-motion';
import { UserPlus, Bell, Users, LogOut, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ProfileActionButtonsProps {
  invitationsCount: number;
  friendsCount: number;
  currentLanguageName: string;
  onSearchFriend: () => void;
  onShowInvitations: () => void;
  onShowFriendsList: () => void;
  
  onResetProgress: () => void;
  onSignOut: () => void;
}

export function ProfileActionButtons({
  invitationsCount,
  friendsCount,
  currentLanguageName,
  onSearchFriend,
  onShowInvitations,
  onShowFriendsList,
  
  onResetProgress,
  onSignOut,
}: ProfileActionButtonsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="space-y-3"
    >
      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          variant="outline"
          onClick={onSearchFriend}
          className="w-full justify-between gap-3 py-6 rounded-2xl"
        >
          <div className="flex items-center gap-3">
            <UserPlus className="w-5 h-5 text-primary" />
            Rechercher un ami
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </Button>
      </motion.div>

      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          variant="outline"
          onClick={onShowInvitations}
          className="w-full justify-between gap-3 py-6 rounded-2xl"
        >
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-accent" />
            Invitations
            {invitationsCount > 0 && (
              <Badge variant="destructive" className="ml-2">
                {invitationsCount}
              </Badge>
            )}
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </Button>
      </motion.div>

      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          variant="outline"
          onClick={onShowFriendsList}
          className="w-full justify-between gap-3 py-6 rounded-2xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-emerald-500" />
            Mes amis
            {friendsCount > 0 && (
              <Badge className="ml-2 bg-emerald-500">
                {friendsCount}
              </Badge>
            )}
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </Button>
      </motion.div>



      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          variant="outline"
          onClick={onResetProgress}
          className="w-full justify-between gap-3 py-6 rounded-2xl text-orange-500 hover:text-orange-500"
        >
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5" />
            Réinitialiser {currentLanguageName}
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </Button>
      </motion.div>

      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          variant="outline"
          onClick={onSignOut}
          className="w-full justify-between gap-3 py-6 rounded-2xl text-destructive hover:text-destructive"
        >
          <div className="flex items-center gap-3">
            <LogOut className="w-5 h-5" />
            Se déconnecter
          </div>
        </Button>
      </motion.div>
    </motion.div>
  );
}
