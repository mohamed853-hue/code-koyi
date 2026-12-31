import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Search, Users, Zap, Mail, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LeaderboardProfile } from '@/user/hooks/useProfileData';

interface FriendsSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  allUsers: LeaderboardProfile[] | undefined;
  currentUserId: string | undefined;
  onSendInvitation: (userId: string) => void;
  isSending: boolean;
}

export function FriendsSearchModal({ 
  isOpen, 
  onClose, 
  allUsers, 
  currentUserId,
  onSendInvitation,
  isSending
}: FriendsSearchModalProps) {
  const [friendSearch, setFriendSearch] = useState('');

  const filteredUsers = allUsers?.filter(u => 
    u.user_id !== currentUserId &&
    (u.display_name?.toLowerCase().includes(friendSearch.toLowerCase()) ||
     u.user_id?.toLowerCase().includes(friendSearch.toLowerCase()) ||
     u.friend_code?.toLowerCase().includes(friendSearch.toLowerCase()))
  ) || [];

  const displayUsers = friendSearch 
    ? filteredUsers 
    : (allUsers || []).filter(u => u.user_id !== currentUserId).slice(0, 20);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[85vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-emerald-500 rounded-xl flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="block">Rechercher un ami</span>
              <span className="text-xs font-normal text-muted-foreground">Par nom ou ID unique</span>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-6 space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Entrez un nom ou ID (ex: ABC12345)..."
              value={friendSearch}
              onChange={(e) => setFriendSearch(e.target.value)}
              className="pl-12 py-6 rounded-2xl text-base"
            />
          </div>
          
          <div className="text-sm text-muted-foreground flex items-center gap-2">
            <Users className="w-4 h-4" />
            {friendSearch ? `${filteredUsers.length} utilisateur(s) trouvé(s)` : `${allUsers?.length || 0} utilisateurs disponibles`}
          </div>
          
          <div className="space-y-3 flex-1 overflow-y-auto pr-2">
            {filteredUsers.length === 0 && friendSearch ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12"
              >
                <Search className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-medium">Aucun utilisateur trouvé</p>
                <p className="text-sm text-muted-foreground mt-1">Essayez un autre nom ou ID</p>
              </motion.div>
            ) : (
              displayUsers.map((u, index) => (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-muted/50 to-transparent border border-border/50 hover:border-primary/30 transition-all"
                >
                  <motion.div whileHover={{ scale: 1.1, rotate: 5 }}>
                    <Avatar className="h-12 w-12 border-2 border-primary/20">
                      <AvatarImage src={u.avatar_url || undefined} />
                      <AvatarFallback className="bg-gradient-to-br from-primary to-emerald-500 text-white font-bold">
                        {u.display_name?.[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                  </motion.div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{u.display_name || 'Anonyme'}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono bg-muted px-2 py-0.5 rounded">{u.friend_code || '...'}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Zap className="w-3 h-3 text-primary" />
                        {(u.xp_total || 0).toLocaleString()} XP
                      </span>
                    </div>
                  </div>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button 
                      size="sm"
                      onClick={() => u.user_id && onSendInvitation(u.user_id)}
                      disabled={isSending}
                      className="rounded-xl bg-gradient-to-r from-primary to-emerald-500 hover:opacity-90"
                    >
                      <Mail className="w-4 h-4 mr-1" />
                      Inviter
                    </Button>
                  </motion.div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
