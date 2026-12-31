import { motion } from 'framer-motion';
import { Bookmark, Play, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface FavoriteCourse {
  id: string;
  course_id: string;
  user_created_courses: {
    title: string;
    color: string | null;
    source_language: string;
    target_language: string;
  } | null;
}

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  favoriteCourses: FavoriteCourse[];
  getCourseProgress: (courseId: string) => number;
  onNavigate: (path: string) => void;
}

export function FavoritesModal({ 
  isOpen, 
  onClose, 
  favoriteCourses, 
  getCourseProgress,
  onNavigate 
}: FavoritesModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Bookmark className="w-5 h-5 text-yellow-500" />
            Mes Favoris
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {favoriteCourses?.length === 0 ? (
            <div className="text-center py-8">
              <Bookmark className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Aucun cours en favori</p>
            </div>
          ) : (
            favoriteCourses?.map((fav) => (
              <motion.div
                key={fav.id}
                whileTap={{ scale: 0.98 }}
                className="p-4 bg-muted rounded-xl flex items-center gap-3"
              >
                <div 
                  className="w-3 h-12 rounded-full" 
                  style={{ backgroundColor: fav.user_created_courses?.color || '#10b981' }}
                />
                <div className="flex-1">
                  <p className="font-semibold">{fav.user_created_courses?.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {fav.user_created_courses?.source_language} → {fav.user_created_courses?.target_language}
                  </p>
                  <Progress value={getCourseProgress(fav.course_id)} className="mt-2 h-1.5" />
                </div>
                <Button 
                  size="icon" 
                  variant="ghost"
                  onClick={() => onNavigate(`/app/practice/${fav.course_id}`)}
                >
                  <Play className="w-4 h-4" />
                </Button>
              </motion.div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
