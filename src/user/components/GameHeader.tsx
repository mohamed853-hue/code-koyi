import { MotivationalBanner } from './MotivationalBanner';
import { useGameHeaderLogic } from './header/useGameHeaderLogic';
import { HeaderLanguageSection } from './header/HeaderLanguageSection';
import { HeaderStats } from './header/HeaderStats';
import { HeaderXpOverlay } from './header/HeaderXpOverlay';
import { LevelUpCelebrationModal } from './header/LevelUpCelebrationModal';

interface GameHeaderProps {
  onBannerVisibilityChange?: (visible: boolean) => void;
}

export function GameHeader({ onBannerVisibilityChange }: GameHeaderProps) {
  const {
    lives,
    maxLives,
    gems,
    streak,
    xp,
    xpGain,
    showXpAnimation,
    bannerVisible,
    targetLang,
    langNames,
    level,
    handleBannerToggle,
    showLevelUpModal,
    newLevel,
    closeLevelUpModal,
    isStreakValidatedToday,
  } = useGameHeaderLogic(onBannerVisibilityChange);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <MotivationalBanner isVisible={bannerVisible} onToggle={handleBannerToggle} />
        
        <div className="flex items-center justify-between px-4 py-3">
          <HeaderLanguageSection 
            targetLang={targetLang}
            langNames={langNames}
            level={level}
          />

          <HeaderStats
            xp={xp}
            xpGain={xpGain}
            showXpAnimation={showXpAnimation}
            streak={streak}
            gems={gems}
            lives={lives}
            maxLives={maxLives}
            isStreakValidatedToday={isStreakValidatedToday}
          />
        </div>
      </header>

      <HeaderXpOverlay 
        showXpAnimation={showXpAnimation} 
        xpGain={xpGain} 
      />

      {/* Level Up Celebration Modal */}
      {showLevelUpModal && newLevel && (
        <LevelUpCelebrationModal 
          newLevel={newLevel} 
          onClose={closeLevelUpModal} 
        />
      )}
    </>
  );
}
