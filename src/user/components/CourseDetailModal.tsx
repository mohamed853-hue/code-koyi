import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Heart, Star, Bookmark, Play, Share2, Send, ChevronRight, 
  Globe, Lock, User, Calendar, BookOpen, MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface Course {
  id: string;
  title: string;
  description: string | null;
  source_language: string;
  target_language: string;
  color: string;
  is_public: boolean;
  likes_count: number;
  favorites_count: number;
  average_rating: number;
  user_id: string;
  created_at: string;
  plays_count?: number;
}

interface CourseDetailModalProps {
  course: Course;
  isOpen: boolean;
  onClose: () => void;
  onStartCourse: () => void;
  onShare: () => void;
  onLike: () => void;
  onFavorite: () => void;
  onRate: (rating: number) => void;
}

const LANGUAGES: Record<string, { name: string; icon: string }> = {
  'fr': { name: 'Français', icon: 'FR' },
  'en': { name: 'English', icon: 'EN' },
  'ar': { name: 'العربية', icon: 'AR' },
  'ha': { name: 'Haoussa', icon: 'HA' },
  'za': { name: 'Zarma', icon: 'ZA' },
  'ta': { name: 'Tamashek', icon: 'TA' },
};

export function CourseDetailModal({
  course,
  isOpen,
  onClose,
  onStartCourse,
  onShare,
  onLike,
  onFavorite,
  onRate
}: CourseDetailModalProps) {
  const { user } = useAuth();
  const [creatorName, setCreatorName] = useState<string>('');
  const [lessonsCount, setLessonsCount] = useState(0);
  const [userRating, setUserRating] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    if (isOpen && course) {
      fetchCourseDetails();
    }
  }, [isOpen, course?.id]);

  const fetchCourseDetails = async () => {
    // Fetch creator info
    const { data: profile } = await supabase
      .from('leaderboard_profiles')
      .select('display_name')
      .eq('user_id', course.user_id)
      .single();
    
    if (profile) {
      setCreatorName(profile.display_name || 'Utilisateur');
    }

    // Fetch lessons count
    const { count } = await supabase
      .from('user_created_lessons')
      .select('*', { count: 'exact', head: true })
      .eq('course_id', course.id);
    
    setLessonsCount(count || 0);

    // Check if user liked/favorited
    if (user) {
      const { data: like } = await supabase
        .from('course_likes')
        .select('id')
        .eq('course_id', course.id)
        .eq('user_id', user.id)
        .maybeSingle();
      setIsLiked(!!like);

      const { data: fav } = await supabase
        .from('course_favorites')
        .select('id')
        .eq('course_id', course.id)
        .eq('user_id', user.id)
        .maybeSingle();
      setIsFavorited(!!fav);

      const { data: rating } = await supabase
        .from('course_ratings')
        .select('rating')
        .eq('course_id', course.id)
        .eq('user_id', user.id)
        .maybeSingle();
      setUserRating(rating?.rating || 0);
    }
  };

  const handleRate = (rating: number) => {
    setUserRating(rating);
    onRate(rating);
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    onLike();
  };

  const handleFavorite = () => {
    setIsFavorited(!isFavorited);
    onFavorite();
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg bg-card rounded-t-3xl sm:rounded-3xl max-h-[85vh] overflow-hidden shadow-2xl"
          >
            {/* Header with color */}
            <div 
              className="h-3 w-full"
              style={{ backgroundColor: course.color }}
            />
            
            <div className="p-6 overflow-y-auto max-h-[calc(85vh-12px)]">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-5 right-5 w-8 h-8 bg-muted rounded-full flex items-center justify-center"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>

              {/* Title & Languages */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-foreground mb-3 pr-8">
                  {course.title}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="bg-muted px-2 py-1 rounded-lg text-sm font-bold">
                    {LANGUAGES[course.source_language]?.icon}
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  <span className="bg-muted px-2 py-1 rounded-lg text-sm font-bold">
                    {LANGUAGES[course.target_language]?.icon}
                  </span>
                  <span className="ml-auto">
                    {course.is_public ? (
                      <span className="flex items-center gap-1 text-sm text-primary">
                        <Globe className="w-4 h-4" />
                        Public
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Lock className="w-4 h-4" />
                        Privé
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Description */}
              {course.description && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-muted/50 rounded-xl"
                >
                  <p className="text-muted-foreground">{course.description}</p>
                </motion.div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-5 gap-2 mb-6">
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-muted/50 rounded-xl"
                >
                  <Heart className={`w-5 h-5 mx-auto mb-1 ${isLiked ? 'text-red-500 fill-red-500' : 'text-muted-foreground'}`} />
                  <span className="font-bold text-foreground">{course.likes_count || 0}</span>
                  <p className="text-xs text-muted-foreground">Likes</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-muted/50 rounded-xl"
                >
                  <Bookmark className={`w-5 h-5 mx-auto mb-1 ${isFavorited ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground'}`} />
                  <span className="font-bold text-foreground">{course.favorites_count || 0}</span>
                  <p className="text-xs text-muted-foreground">Favoris</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-muted/50 rounded-xl"
                >
                  <Star className="w-5 h-5 mx-auto mb-1 text-yellow-500 fill-yellow-500" />
                  <span className="font-bold text-foreground">{(course.average_rating || 0).toFixed(1)}</span>
                  <p className="text-xs text-muted-foreground">Note</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-muted/50 rounded-xl"
                >
                  <BookOpen className="w-5 h-5 mx-auto mb-1 text-primary" />
                  <span className="font-bold text-foreground">{lessonsCount}</span>
                  <p className="text-xs text-muted-foreground">Leçons</p>
                </motion.div>
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-3 bg-muted/50 rounded-xl"
                >
                  <Play className="w-5 h-5 mx-auto mb-1 text-green-500" />
                  <span className="font-bold text-foreground">{course.plays_count || 0}</span>
                  <p className="text-xs text-muted-foreground">Joués</p>
                </motion.div>
              </div>

              {/* Creator & Date */}
              <div className="flex items-center gap-3 mb-6 p-3 bg-muted/30 rounded-xl">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{creatorName}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Créé le {formatDate(course.created_at)}
                  </p>
                </div>
              </div>

              {/* Rating */}
              <div className="mb-6">
                <p className="text-sm font-medium text-muted-foreground mb-2">Votre note</p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.button
                      key={star}
                      whileTap={{ scale: 0.8 }}
                      whileHover={{ scale: 1.2 }}
                      onClick={() => handleRate(star)}
                      className="p-1"
                    >
                      <Star 
                        className={`w-8 h-8 transition-colors ${
                          star <= userRating 
                            ? 'text-yellow-500 fill-yellow-500' 
                            : 'text-muted-foreground/30'
                        }`} 
                      />
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mb-4">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLike}
                  className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 ${
                    isLiked 
                      ? 'bg-red-500/10 text-red-500' 
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                  {isLiked ? 'Aimé' : 'Aimer'}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleFavorite}
                  className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 ${
                    isFavorited 
                      ? 'bg-yellow-500/10 text-yellow-500' 
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Bookmark className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} />
                  {isFavorited ? 'Favori' : 'Ajouter'}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={onShare}
                  className="py-3 px-4 rounded-xl bg-muted text-muted-foreground"
                >
                  <Share2 className="w-5 h-5" />
                </motion.button>
              </div>

              {/* Start Course Button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                whileHover={{ scale: 1.02 }}
                onClick={onStartCourse}
                className="w-full py-4 bg-gradient-to-r from-primary to-emerald-400 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg"
              >
                <Play className="w-6 h-6" fill="currentColor" />
                Commencer le cours
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
