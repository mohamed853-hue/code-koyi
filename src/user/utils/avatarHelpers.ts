// Import all avatar images
import avatarTuaregMan from '@/assets/avatars/avatar-tuareg-man.png';
import avatarSaharaMan from '@/assets/avatars/avatar-sahara-man.png';
import avatarBoyBrown from '@/assets/avatars/avatar-boy-brown.png';
import avatarBoyBlue from '@/assets/avatars/avatar-boy-blue.png';
import avatarManBlueCap from '@/assets/avatars/avatar-man-blue-cap.png';
import avatarFulaniMan from '@/assets/avatars/avatar-fulani-man.png';
import avatarWomanBlueHijab from '@/assets/avatars/avatar-woman-blue-hijab.png';
import avatarWomanColorful from '@/assets/avatars/avatar-woman-colorful.png';
import avatarGirlBraids from '@/assets/avatars/avatar-girl-braids.png';
import avatarWomanElegant from '@/assets/avatars/avatar-woman-elegant.png';
import avatarWomanBeige from '@/assets/avatars/avatar-woman-beige.png';
import avatarManBoubou from '@/assets/avatars/avatar-man-boubou.png';

// New diverse avatars
import avatarHausaElder from '@/assets/avatars/avatar-hausa-elder.png';
import avatarZarmaBoy from '@/assets/avatars/avatar-zarma-boy.png';
import avatarHausaWoman from '@/assets/avatars/avatar-hausa-woman.png';
import avatarArabMan from '@/assets/avatars/avatar-arab-man.png';
import avatarAmericanGirl from '@/assets/avatars/avatar-american-girl.png';
import avatarTuaregGirl from '@/assets/avatars/avatar-tuareg-girl.png';
import avatarZarmaGrandmother from '@/assets/avatars/avatar-zarma-grandmother.png';
import avatarAmericanBoy from '@/assets/avatars/avatar-american-boy.png';
import avatarHausaMan from '@/assets/avatars/avatar-hausa-man.png';
import avatarArabWoman from '@/assets/avatars/avatar-arab-woman.png';
import avatarFulaniGirl from '@/assets/avatars/avatar-fulani-girl.png';
import avatarTuaregElder from '@/assets/avatars/avatar-tuareg-elder.png';

// Character avatars mapping
export const CHARACTER_AVATARS: Record<string, { src: string; bgColor: string; category: string }> = {
  // Original avatars - Men
  'tuareg-man': { src: avatarTuaregMan, bgColor: 'from-blue-900 to-blue-700', category: 'men' },
  'sahara-man': { src: avatarSaharaMan, bgColor: 'from-amber-200 to-amber-100', category: 'men' },
  'man-blue-cap': { src: avatarManBlueCap, bgColor: 'from-blue-500 to-blue-400', category: 'men' },
  'fulani-man': { src: avatarFulaniMan, bgColor: 'from-red-400 to-orange-300', category: 'men' },
  'man-boubou': { src: avatarManBoubou, bgColor: 'from-blue-500 to-cyan-400', category: 'men' },
  'hausa-man': { src: avatarHausaMan, bgColor: 'from-emerald-500 to-green-400', category: 'men' },
  'arab-man': { src: avatarArabMan, bgColor: 'from-teal-500 to-teal-400', category: 'men' },
  
  // Original avatars - Women
  'woman-blue-hijab': { src: avatarWomanBlueHijab, bgColor: 'from-indigo-500 to-purple-400', category: 'women' },
  'woman-colorful': { src: avatarWomanColorful, bgColor: 'from-yellow-400 to-green-400', category: 'women' },
  'woman-elegant': { src: avatarWomanElegant, bgColor: 'from-blue-800 to-indigo-700', category: 'women' },
  'woman-beige': { src: avatarWomanBeige, bgColor: 'from-orange-100 to-amber-50', category: 'women' },
  'hausa-woman': { src: avatarHausaWoman, bgColor: 'from-purple-500 to-purple-400', category: 'women' },
  'arab-woman': { src: avatarArabWoman, bgColor: 'from-coral-400 to-red-300', category: 'women' },
  
  // Boys
  'boy-brown': { src: avatarBoyBrown, bgColor: 'from-orange-200 to-amber-100', category: 'boys' },
  'boy-blue': { src: avatarBoyBlue, bgColor: 'from-sky-200 to-blue-100', category: 'boys' },
  'zarma-boy': { src: avatarZarmaBoy, bgColor: 'from-lime-200 to-green-100', category: 'boys' },
  'american-boy': { src: avatarAmericanBoy, bgColor: 'from-red-500 to-red-400', category: 'boys' },
  
  // Girls
  'girl-braids': { src: avatarGirlBraids, bgColor: 'from-teal-400 to-cyan-300', category: 'girls' },
  'tuareg-girl': { src: avatarTuaregGirl, bgColor: 'from-blue-800 to-blue-600', category: 'girls' },
  'american-girl': { src: avatarAmericanGirl, bgColor: 'from-pink-300 to-pink-200', category: 'girls' },
  'fulani-girl': { src: avatarFulaniGirl, bgColor: 'from-pink-200 to-lavender-100', category: 'girls' },
  
  // Elders
  'hausa-elder': { src: avatarHausaElder, bgColor: 'from-orange-400 to-orange-300', category: 'elders' },
  'zarma-grandmother': { src: avatarZarmaGrandmother, bgColor: 'from-yellow-400 to-yellow-300', category: 'elders' },
  'tuareg-elder': { src: avatarTuaregElder, bgColor: 'from-purple-700 to-purple-600', category: 'elders' },
};

export function getAvatarSrc(avatarId: string | null | undefined): string | null {
  if (!avatarId) return null;
  return CHARACTER_AVATARS[avatarId]?.src || null;
}

export function getAvatarBgColor(avatarId: string | null | undefined): string {
  if (!avatarId) return 'from-primary to-emerald-400';
  return CHARACTER_AVATARS[avatarId]?.bgColor || 'from-primary to-emerald-400';
}

export function isCharacterAvatar(avatarId: string | null | undefined): boolean {
  if (!avatarId) return false;
  return avatarId in CHARACTER_AVATARS;
}

export function getAvatarsByCategory(category: string): Array<{ id: string; src: string; bgColor: string }> {
  return Object.entries(CHARACTER_AVATARS)
    .filter(([_, avatar]) => avatar.category === category)
    .map(([id, avatar]) => ({ id, src: avatar.src, bgColor: avatar.bgColor }));
}

export const AVATAR_CATEGORIES = [
  { id: 'men', label: 'Hommes' },
  { id: 'women', label: 'Femmes' },
  { id: 'boys', label: 'Garçons' },
  { id: 'girls', label: 'Filles' },
  { id: 'elders', label: 'Aînés' },
];
