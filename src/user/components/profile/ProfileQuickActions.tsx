import { motion } from 'framer-motion';
import { Bookmark, Users } from 'lucide-react';

interface ProfileQuickActionsProps {
  favoritesCount: number;
  sharedCoursesCount: number;
  onShowFavorites: () => void;
  onShowSharedCourses: () => void;
}

export function ProfileQuickActions({ 
  favoritesCount, 
  sharedCoursesCount, 
  onShowFavorites, 
  onShowSharedCourses 
}: ProfileQuickActionsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="grid grid-cols-2 gap-3 mb-8"
    >
      <motion.button
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onShowFavorites}
        className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 rounded-3xl p-5 border border-yellow-500/20 text-left shadow-lg flex items-center gap-4"
      >
        <motion.div 
          animate={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg"
        >
          <Bookmark className="w-6 h-6 text-white" />
        </motion.div>
        <div>
          <p className="font-bold text-foreground">Favoris</p>
          <p className="text-sm text-muted-foreground">{favoritesCount} cours</p>
        </div>
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onShowSharedCourses}
        className="bg-gradient-to-br from-primary/10 to-emerald-500/10 rounded-3xl p-5 border border-primary/20 text-left shadow-lg flex items-center gap-4"
      >
        <motion.div 
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 bg-gradient-to-br from-primary to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg"
        >
          <Users className="w-6 h-6 text-white" />
        </motion.div>
        <div>
          <p className="font-bold text-foreground">Avec amis</p>
          <p className="text-sm text-muted-foreground">{sharedCoursesCount} cours</p>
        </div>
      </motion.button>
    </motion.div>
  );
}
