import { motion } from 'framer-motion';
import { Users, Play, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';

interface SharedCourse {
  id: string;
  course_id: string;
  user_created_courses: {
    title: string;
    color: string | null;
    source_language: string;
    target_language: string;
  } | null;
}

interface Friend {
  user_id: string;
  display_name?: string | null;
  avatar_url?: string | null;
  xp_total?: number | null;
}

interface DojoFriendsProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  sharedCourses: SharedCourse[];
  friends: Friend[];
  getFriendCourseProgress: (friendId: string, courseId: string) => number;
  onNavigate: (path: string) => void;
}

export function DojoFriendsProgressModal({
  isOpen,
  onClose,
  sharedCourses,
  friends,
  getFriendCourseProgress,
  onNavigate,
}: DojoFriendsProgressModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Users className="w-5 h-5 text-blue-500" />
            Progression avec amis
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Shared Courses */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground mb-3">COURS PARTAGÉS</h3>
            {sharedCourses?.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Aucun cours partagé</p>
                <p className="text-sm text-muted-foreground">Partagez des cours avec vos amis dans l'onglet Création</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sharedCourses?.map((share) => (
                  <motion.div
                    key={share.id}
                    whileTap={{ scale: 0.98 }}
                    className="p-4 bg-muted rounded-xl"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div 
                        className="w-3 h-10 rounded-full" 
                        style={{ backgroundColor: share.user_created_courses?.color || '#10b981' }}
                      />
                      <div className="flex-1">
                        <p className="font-semibold">{share.user_created_courses?.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {share.user_created_courses?.source_language} → {share.user_created_courses?.target_language}
                        </p>
                      </div>
                      <Button 
                        size="sm" 
                        onClick={() => onNavigate(`/app/practice/${share.course_id}`)}
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Pratiquer
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Friends Progress */}
          <div>
            <h3 className="font-semibold text-sm text-muted-foreground mb-3">PROGRESSION DES AMIS</h3>
            {friends?.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Aucun ami</p>
                <p className="text-sm text-muted-foreground">Ajoutez des amis depuis votre profil</p>
              </div>
            ) : (
              <div className="space-y-3">
                {friends?.map((friend) => (
                  <motion.div
                    key={friend.user_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 bg-muted rounded-xl"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={friend.avatar_url || undefined} />
                        <AvatarFallback>{friend.display_name?.[0] || '?'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-semibold">{friend.display_name || 'Anonyme'}</p>
                        <p className="text-sm text-muted-foreground">{friend.xp_total || 0} XP</p>
                      </div>
                    </div>
                    
                    {/* Progress on shared courses */}
                    {sharedCourses?.slice(0, 3).map((share) => (
                      <div key={share.id} className="mt-2">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-muted-foreground truncate">{share.user_created_courses?.title}</span>
                          <span className="font-medium">{getFriendCourseProgress(friend.user_id, share.course_id)}%</span>
                        </div>
                        <Progress value={getFriendCourseProgress(friend.user_id, share.course_id)} className="h-1.5" />
                      </div>
                    ))}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
