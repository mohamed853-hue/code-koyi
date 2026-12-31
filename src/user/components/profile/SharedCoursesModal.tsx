import { motion } from 'framer-motion';
import { Users, Play, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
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

interface SharedCoursesModalProps {
  isOpen: boolean;
  onClose: () => void;
  sharedCourses: SharedCourse[];
  getCourseProgress: (courseId: string) => number;
  onNavigate: (path: string) => void;
}

export function SharedCoursesModal({ 
  isOpen, 
  onClose, 
  sharedCourses, 
  getCourseProgress,
  onNavigate 
}: SharedCoursesModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="mr-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Users className="w-5 h-5 text-primary" />
            Cours avec amis
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {sharedCourses?.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Aucun cours partagé</p>
            </div>
          ) : (
            sharedCourses?.map((share) => (
              <motion.div
                key={share.id}
                whileTap={{ scale: 0.98 }}
                className="p-4 bg-muted rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-3 h-12 rounded-full" 
                    style={{ backgroundColor: share.user_created_courses?.color || '#10b981' }}
                  />
                  <div className="flex-1">
                    <p className="font-semibold">{share.user_created_courses?.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {share.user_created_courses?.source_language} → {share.user_created_courses?.target_language}
                    </p>
                    <Progress value={getCourseProgress(share.course_id)} className="mt-2 h-1.5" />
                  </div>
                  <Button 
                    size="icon" 
                    variant="ghost"
                    onClick={() => onNavigate(`/app/practice/${share.course_id}`)}
                  >
                    <Play className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
