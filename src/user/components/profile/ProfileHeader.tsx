import { motion } from 'framer-motion';
import { Trophy, User, Copy, Camera } from 'lucide-react';
import { toast } from 'sonner';
import { getAvatarSrc, getAvatarBgColor, isCharacterAvatar } from '@/user/utils/avatarHelpers';

interface ProfileHeaderProps {
  profile: {
    avatar_url?: string | null;
    display_name?: string | null;
    friend_code?: string | null;
    league?: string | null;
  } | null;
  email?: string;
  onAvatarClick: () => void;
}

export function ProfileHeader({ profile, email, onAvatarClick }: ProfileHeaderProps) {
  const copyFriendCode = () => {
    if (profile?.friend_code) {
      navigator.clipboard.writeText(profile.friend_code);
      toast.success('Code copié!');
    }
  };

  const avatarSrc = getAvatarSrc(profile?.avatar_url);
  const avatarBgColor = getAvatarBgColor(profile?.avatar_url);
  const hasCharacterAvatar = isCharacterAvatar(profile?.avatar_url);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative mb-8"
    >
      {/* Background decoration */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 blur-3xl"
      />
      
      <div className="text-center relative">
        <motion.div 
          whileHover={{ scale: 1.05, rotate: 5 }}
          whileTap={{ scale: 0.95 }}
          onClick={onAvatarClick}
          className="relative inline-block cursor-pointer"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-2 rounded-full border-2 border-dashed border-primary/30"
          />
          <motion.div
            animate={{ 
              boxShadow: ['0 0 20px 0 rgba(16, 185, 129, 0.3)', '0 0 40px 10px rgba(16, 185, 129, 0.5)', '0 0 20px 0 rgba(16, 185, 129, 0.3)']
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className={`w-28 h-28 bg-gradient-to-br ${avatarBgColor} rounded-full flex items-center justify-center shadow-2xl overflow-hidden`}
          >
            {hasCharacterAvatar && avatarSrc ? (
              <img 
                src={avatarSrc} 
                alt="Avatar" 
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <User className="w-14 h-14 text-white" />
            )}
          </motion.div>
          {/* Camera icon overlay */}
          <motion.div
            whileHover={{ scale: 1.1 }}
            className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg border-2 border-background"
          >
            <Camera className="w-4 h-4 text-white" />
          </motion.div>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-bold text-foreground mt-4"
        >
          {profile?.display_name || email?.split('@')[0] || 'Apprenant'}
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-muted-foreground text-sm"
        >
          {email}
        </motion.p>
        
        {/* Friend Code - Enhanced */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={copyFriendCode}
          className="mt-3 inline-flex items-center gap-2 bg-gradient-to-r from-muted to-muted/50 px-5 py-2.5 rounded-2xl border border-border/50 shadow-sm"
        >
          <span className="text-xs text-muted-foreground">Mon ID:</span>
          <span className="font-mono font-bold text-foreground tracking-wider">{profile?.friend_code || '...'}</span>
          <Copy className="w-4 h-4 text-primary" />
        </motion.button>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, type: 'spring' }}
          className="inline-flex items-center gap-2 mt-3 ml-3 bg-gradient-to-r from-primary/10 to-emerald-500/10 px-4 py-2 rounded-full border border-primary/20"
        >
          <Trophy className="w-5 h-5 text-primary" />
          <span className="text-sm font-semibold text-primary">
            {profile?.league || 'Bronze'}
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}
