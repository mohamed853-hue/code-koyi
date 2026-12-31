import { User } from 'lucide-react';
import { getAvatarSrc, getAvatarBgColor, isCharacterAvatar } from '@/user/utils/avatarHelpers';
interface CharacterAvatarProps {
  avatarId: string | null | undefined;
  fallbackName?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showBackground?: boolean;
}
const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-14 h-14',
  xl: 'w-16 h-16'
};
const iconSizes = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-7 h-7',
  xl: 'w-8 h-8'
};
const textSizes = {
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl'
};
export function CharacterAvatar({
  avatarId,
  fallbackName,
  size = 'md',
  className = '',
  showBackground = true
}: CharacterAvatarProps) {
  const avatarSrc = getAvatarSrc(avatarId);
  const avatarBgColor = getAvatarBgColor(avatarId);
  const hasCharacterAvatar = isCharacterAvatar(avatarId);
  return <div className={`${sizeClasses[size]} rounded-full overflow-hidden flex items-center justify-center ${showBackground ? `bg-gradient-to-br ${avatarBgColor}` : 'bg-muted'} ${className}`}>
      {hasCharacterAvatar && avatarSrc ? <img src={avatarSrc} alt="Avatar" className="w-full h-full object-top object-fill opacity-90" /> : fallbackName ? <span className={`font-bold text-white ${textSizes[size]}`}>
          {fallbackName.charAt(0).toUpperCase()}
        </span> : <User className={`${iconSizes[size]} text-white`} />}
    </div>;
}