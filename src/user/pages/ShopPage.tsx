import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gem, Heart, Sparkles, Zap, Clock, Gift, Star, Trophy, Target, Flame, BookOpen, Swords, Lock, Check, Palette, ArrowLeft } from 'lucide-react';
import { useGame } from '@/contexts/GameContext';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// XP Boost state stored in localStorage
const XP_BOOST_KEY = 'koyi-xp-boost';
const PURCHASED_AVATARS_KEY = 'koyi-purchased-avatars';

interface XPBoostState {
  active: boolean;
  expiresAt: number;
}

const getXPBoostState = (): XPBoostState | null => {
  const saved = localStorage.getItem(XP_BOOST_KEY);
  if (saved) {
    const state = JSON.parse(saved) as XPBoostState;
    if (state.active && state.expiresAt > Date.now()) {
      return state;
    }
    localStorage.removeItem(XP_BOOST_KEY);
  }
  return null;
};

const activateXPBoost = (): boolean => {
  const current = getXPBoostState();
  if (current) return false;
  
  const state: XPBoostState = {
    active: true,
    expiresAt: Date.now() + 30 * 60 * 1000,
  };
  localStorage.setItem(XP_BOOST_KEY, JSON.stringify(state));
  return true;
};

export const isXPBoostActive = (): boolean => {
  const state = getXPBoostState();
  return state?.active ?? false;
};

export const getXPBoostBonus = (): number => {
  return isXPBoostActive() ? 5 : 0;
};

// Purchased avatars management
export const getPurchasedAvatars = (): string[] => {
  const saved = localStorage.getItem(PURCHASED_AVATARS_KEY);
  return saved ? JSON.parse(saved) : [];
};

export const purchaseAvatar = (avatarId: string): void => {
  const purchased = getPurchasedAvatars();
  if (!purchased.includes(avatarId)) {
    purchased.push(avatarId);
    localStorage.setItem(PURCHASED_AVATARS_KEY, JSON.stringify(purchased));
  }
};

export const isAvatarPurchased = (avatarId: string): boolean => {
  return getPurchasedAvatars().includes(avatarId);
};

// Premium cosmetic avatars
export const PREMIUM_AVATARS = [
  { id: 'premium-crown', emoji: '👑', label: 'Couronne', price: 50, category: 'royal' },
  { id: 'premium-diamond', emoji: '💎', label: 'Diamant', price: 100, category: 'gems' },
  { id: 'premium-rainbow', emoji: '🌈', label: 'Arc-en-ciel', price: 30, category: 'nature' },
  { id: 'premium-phoenix', emoji: '🔥', label: 'Phénix', price: 75, category: 'mythical' },
  { id: 'premium-dragon-gold', emoji: '🐲', label: 'Dragon d\'or', price: 150, category: 'mythical' },
  { id: 'premium-robot', emoji: '🤖', label: 'Robot', price: 40, category: 'tech' },
  { id: 'premium-alien', emoji: '👽', label: 'Alien', price: 60, category: 'space' },
  { id: 'premium-ghost', emoji: '👻', label: 'Fantôme', price: 35, category: 'fun' },
  { id: 'premium-devil', emoji: '😈', label: 'Démon', price: 55, category: 'dark' },
  { id: 'premium-angel', emoji: '😇', label: 'Ange', price: 55, category: 'light' },
  { id: 'premium-samurai', emoji: '⚔️', label: 'Samouraï', price: 80, category: 'warrior' },
  { id: 'premium-viking', emoji: '🪓', label: 'Viking', price: 70, category: 'warrior' },
  { id: 'premium-crystal', emoji: '🔮', label: 'Crystal', price: 45, category: 'magic' },
  { id: 'premium-moon', emoji: '🌙', label: 'Lune', price: 25, category: 'space' },
  { id: 'premium-sun', emoji: '☀️', label: 'Soleil', price: 25, category: 'space' },
  { id: 'premium-thunder', emoji: '⚡', label: 'Tonnerre', price: 65, category: 'power' },
];

const GEM_EARNING_METHODS = [
  { icon: BookOpen, text: 'Terminer une leçon', gems: '+5', color: 'text-emerald-500' },
  { icon: Target, text: 'Défi quotidien complété', gems: '+10', color: 'text-blue-500' },
  { icon: Flame, text: 'Maintenir sa série (7 jours)', gems: '+15', color: 'text-orange-500' },
  { icon: Trophy, text: 'Gagner un défi contre un ami', gems: '+20', color: 'text-yellow-500' },
  { icon: Swords, text: 'Battre un boss', gems: '+25', color: 'text-red-500' },
  { icon: Star, text: 'Obtenir un badge', gems: '+10', color: 'text-purple-500' },
];

export default function ShopPage() {
  const { gems, spendGems, refillLives, lives, maxLives } = useGame();
  const navigate = useNavigate();
  const [xpBoostActive, setXpBoostActive] = useState(false);
  const [boostTimeRemaining, setBoostTimeRemaining] = useState<string | null>(null);
  const [purchasedAvatars, setPurchasedAvatars] = useState<string[]>([]);
  const [bannerVisible, setBannerVisible] = useState(true);

  useEffect(() => {
    setPurchasedAvatars(getPurchasedAvatars());
  }, []);

  useEffect(() => {
    const checkBoost = () => {
      const state = getXPBoostState();
      if (state) {
        setXpBoostActive(true);
        const remaining = state.expiresAt - Date.now();
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        setBoostTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
      } else {
        setXpBoostActive(false);
        setBoostTimeRemaining(null);
      }
    };

    checkBoost();
    const interval = setInterval(checkBoost, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleRefillLives = () => {
    if (lives >= maxLives) {
      toast.error('Vos cœurs sont déjà pleins !');
      return;
    }
    if (gems >= 10) {
      refillLives();
      toast.success('Cœurs rechargés !', { icon: '❤️' });
    } else {
      toast.error('Pas assez de gemmes !');
    }
  };

  const handleBuyXPBoost = () => {
    if (xpBoostActive) {
      toast.error('Bonus XP déjà actif !');
      return;
    }
    if (gems >= 10) {
      if (spendGems(10)) {
        activateXPBoost();
        setXpBoostActive(true);
        toast.success('Bonus +5 XP activé pour 30 minutes !', { icon: '⚡' });
      }
    } else {
      toast.error('Pas assez de gemmes !');
    }
  };

  const handleBuyAvatar = (avatar: typeof PREMIUM_AVATARS[0]) => {
    if (purchasedAvatars.includes(avatar.id)) {
      toast.info('Vous possédez déjà cet avatar !');
      return;
    }
    if (gems >= avatar.price) {
      if (spendGems(avatar.price)) {
        purchaseAvatar(avatar.id);
        setPurchasedAvatars([...purchasedAvatars, avatar.id]);
        toast.success(`Avatar "${avatar.label}" débloqué !`, { icon: avatar.emoji });
      }
    } else {
      toast.error('Pas assez de gemmes !');
    }
  };

  const headerOffset = bannerVisible ? 90 : 54;

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)]">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />
      
      <div
        className="px-4 pb-28 overflow-y-auto transition-[padding] duration-300"
        style={{ minHeight: '100dvh', paddingTop: headerOffset + 18 }}
      >
        {/* Back Button */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 mb-4 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Retour</span>
        </motion.button>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <h1 className="text-2xl font-bold text-foreground flex items-center justify-center gap-2">
            <Gem className="w-6 h-6 text-blue-500" />
            Boutique
          </h1>
          <motion.div 
            className="flex items-center justify-center gap-2 mt-2 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-full px-4 py-2"
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Gem className="w-5 h-5 text-blue-500" />
            <span className="text-xl font-bold text-blue-600">{gems}</span>
            <span className="text-muted-foreground">gemmes</span>
          </motion.div>
        </motion.div>

        {/* Active Boost Banner */}
        <AnimatePresence>
          {xpBoostActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4"
            >
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 rounded-2xl p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  >
                    <Zap className="w-6 h-6" fill="currentColor" />
                  </motion.div>
                  <div>
                    <p className="font-bold">Bonus +5 XP actif</p>
                    <p className="text-sm opacity-80">Temps restant: {boostTimeRemaining}</p>
                  </div>
                </div>
                <Clock className="w-5 h-5 opacity-80" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shop Items */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h2 className="font-bold text-foreground mb-3 flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            Articles
          </h2>
          <div className="space-y-3">
            {/* Refill Lives */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className={cn(
                "bg-card rounded-2xl p-4 border shadow-sm flex items-center gap-4",
                lives >= maxLives && "opacity-50"
              )}
            >
              <div className="w-14 h-14 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <Heart className="w-7 h-7 text-white" fill="currentColor" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Recharger les cœurs</h3>
                <p className="text-sm text-muted-foreground">
                  {lives >= maxLives ? 'Cœurs déjà pleins' : `Recharge complète (${lives}/${maxLives})`}
                </p>
              </div>
              <Button
                onClick={handleRefillLives}
                disabled={gems < 10 || lives >= maxLives}
                size="sm"
                className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 gap-1"
              >
                <Gem className="w-4 h-4" />
                10
              </Button>
            </motion.div>

            {/* XP Boost */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className={cn(
                "bg-card rounded-2xl p-4 border shadow-sm flex items-center gap-4",
                xpBoostActive && "opacity-50 border-yellow-500"
              )}
            >
              <div className="w-14 h-14 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="w-7 h-7 text-white" fill="currentColor" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Bonus +5 XP</h3>
                <p className="text-sm text-muted-foreground">
                  {xpBoostActive ? `Actif - ${boostTimeRemaining} restant` : 'Pendant 30 minutes'}
                </p>
              </div>
              <Button
                onClick={handleBuyXPBoost}
                disabled={gems < 10 || xpBoostActive}
                size="sm"
                className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 gap-1"
              >
                <Gem className="w-4 h-4" />
                10
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Cosmetics Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <h2 className="font-bold text-foreground mb-3 flex items-center gap-2">
            <Palette className="w-5 h-5 text-purple-500" />
            Avatars Premium
            <span className="text-xs bg-purple-500/10 text-purple-600 px-2 py-0.5 rounded-full">
              {purchasedAvatars.length}/{PREMIUM_AVATARS.length}
            </span>
          </h2>
          <div className="grid grid-cols-4 gap-3">
            {PREMIUM_AVATARS.map((avatar, index) => {
              const isPurchased = purchasedAvatars.includes(avatar.id);
              const canAfford = gems >= avatar.price;
              
              return (
                <motion.button
                  key={avatar.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + index * 0.03 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleBuyAvatar(avatar)}
                  disabled={isPurchased}
                  className={cn(
                    "relative aspect-square rounded-2xl flex flex-col items-center justify-center p-2 border transition-all",
                    isPurchased 
                      ? "bg-gradient-to-br from-primary/20 to-emerald-500/20 border-primary/50"
                      : canAfford
                        ? "bg-card hover:bg-muted border-border hover:border-purple-400"
                        : "bg-muted/50 border-border/50 opacity-60"
                  )}
                >
                  {/* Avatar emoji */}
                  <span className={cn(
                    "text-2xl mb-1",
                    !isPurchased && !canAfford && "grayscale"
                  )}>
                    {avatar.emoji}
                  </span>
                  
                  {/* Price or owned badge */}
                  {isPurchased ? (
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow-md"
                    >
                      <Check className="w-3 h-3 text-white" />
                    </motion.div>
                  ) : (
                    <>
                      {!canAfford && (
                        <div className="absolute top-1 right-1">
                          <Lock className="w-3 h-3 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex items-center gap-0.5 text-xs">
                        <Gem className="w-3 h-3 text-blue-500" />
                        <span className={cn(
                          "font-bold",
                          canAfford ? "text-blue-600" : "text-muted-foreground"
                        )}>
                          {avatar.price}
                        </span>
                      </div>
                    </>
                  )}
                  
                  {/* Label on hover */}
                  <span className="text-[10px] text-muted-foreground truncate w-full text-center mt-0.5">
                    {avatar.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* How to Earn Gems */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-8"
        >
          <h2 className="font-bold text-foreground mb-3 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            Comment gagner des gemmes
          </h2>
          <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
            {GEM_EARNING_METHODS.map((method, index) => (
              <motion.div
                key={method.text}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.05 }}
                className={cn(
                  "flex items-center gap-3 p-3",
                  index !== GEM_EARNING_METHODS.length - 1 && "border-b border-border"
                )}
              >
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center bg-muted", method.color)}>
                  <method.icon className="w-5 h-5" />
                </div>
                <span className="flex-1 text-sm text-foreground">{method.text}</span>
                <div className="flex items-center gap-1 text-blue-500 font-bold">
                  <Gem className="w-4 h-4" />
                  <span>{method.gems}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-2xl p-4 border border-primary/20"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <Gift className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-1">Astuce</h3>
              <p className="text-sm text-muted-foreground">
                Les avatars premium débloqués apparaissent dans le sélecteur d'avatar de votre profil !
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <BottomTabBar />
    </div>
  );
}
