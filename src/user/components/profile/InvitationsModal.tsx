import { motion } from 'framer-motion';
import { Bell, Check, X, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface Invitation {
  id: string;
  sender_profile?: {
    display_name?: string | null;
    avatar_url?: string | null;
  };
}

interface InvitationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitations: Invitation[];
  onAccept: (invitationId: string) => void;
  onReject: (invitationId: string) => void;
}

export function InvitationsModal({ 
  isOpen, 
  onClose, 
  invitations, 
  onAccept, 
  onReject 
}: InvitationsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Bell className="w-5 h-5 text-accent" />
            Invitations
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {invitations?.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Aucune invitation</p>
            </div>
          ) : (
            invitations?.map((inv) => (
              <motion.div
                key={inv.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 p-4 bg-muted rounded-xl"
              >
                <Avatar className="h-12 w-12">
                  <AvatarImage src={inv.sender_profile?.avatar_url || undefined} />
                  <AvatarFallback>{inv.sender_profile?.display_name?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-semibold">{inv.sender_profile?.display_name || 'Anonyme'}</p>
                  <p className="text-sm text-muted-foreground">Veut être votre ami</p>
                </div>
                <div className="flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onAccept(inv.id)}
                    className="p-2 bg-primary text-white rounded-full"
                  >
                    <Check className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onReject(inv.id)}
                    className="p-2 bg-destructive text-white rounded-full"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
