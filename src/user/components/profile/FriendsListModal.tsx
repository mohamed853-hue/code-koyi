import { motion } from 'framer-motion';
import { Users, UserPlus, Zap, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

interface Friend {
  id: string;
  display_name?: string | null;
  avatar_url?: string | null;
  friend_code?: string | null;
  xp_total?: number | null;
  league?: string | null;
}

interface FriendsListModalProps {
  isOpen: boolean;
  onClose: () => void;
  friends: Friend[];
  onAddFriend: () => void;
}

export function FriendsListModal({ 
  isOpen, 
  onClose, 
  friends, 
  onAddFriend 
}: FriendsListModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Users className="w-5 h-5 text-emerald-500" />
            Mes amis ({friends?.length || 0})
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {friends?.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Aucun ami pour le moment</p>
              <Button 
                className="mt-4"
                onClick={onAddFriend}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Ajouter un ami
              </Button>
            </div>
          ) : (
            friends?.map((friend) => (
              <motion.div
                key={friend.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 p-4 bg-gradient-to-r from-muted/50 to-transparent rounded-xl border"
              >
                <Avatar className="h-12 w-12 border-2 border-emerald-200">
                  <AvatarImage src={friend.avatar_url || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white font-bold">
                    {friend.display_name?.[0]?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-semibold">{friend.display_name || 'Anonyme'}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono bg-muted px-2 py-0.5 rounded">{friend.friend_code || '...'}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-primary" />
                      {(friend.xp_total || 0).toLocaleString()} XP
                    </span>
                  </div>
                </div>
                <Badge variant="outline" className="text-emerald-600 border-emerald-200">
                  {friend.league || 'Bronze'}
                </Badge>
              </motion.div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
