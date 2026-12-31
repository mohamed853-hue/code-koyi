import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguages } from '@/hooks/useLanguages';
import { LanguageSelectorPopup } from './LanguageSelectorPopup';

// Mapping emoji vers code pays pour les drapeaux
const FLAG_EMOJI_TO_CODE: Record<string, string> = {
  '🇳🇪': 'ne', '🇳🇬': 'ng', '🇧🇫': 'bf', '🇲🇱': 'ml', '🇹🇩': 'td',
  '🇸🇳': 'sn', '🇨🇮': 'ci', '🇨🇲': 'cm', '🇧🇯': 'bj', '🇹🇬': 'tg',
  '🇬🇳': 'gn', '🇬🇭': 'gh', '🇩🇿': 'dz', '🇲🇦': 'ma', '🇫🇷': 'fr',
  '🇬🇧': 'gb', '🇺🇸': 'us', '🇪🇸': 'es', '🇵🇹': 'pt', '🇩🇪': 'de',
  '🇮🇹': 'it', '🇸🇦': 'sa', '🇪🇬': 'eg', '🇨🇳': 'cn', '🇯🇵': 'jp',
  '🇮🇳': 'in', '🇧🇷': 'br', '🇷🇺': 'ru',
};

const getFlagUrl = (emoji: string) => {
  const code = FLAG_EMOJI_TO_CODE[emoji];
  return code ? `https://flagcdn.com/w80/${code}.png` : null;
};

interface HeaderLanguageSectionProps {
  targetLang: string;
  langNames: Record<string, string>;
  level: {
    level: number;
    color: string;
  };
}

export function HeaderLanguageSection({ targetLang, langNames, level }: HeaderLanguageSectionProps) {
  const [showPopup, setShowPopup] = useState(false);
  const { data: languages } = useLanguages();
  
  const currentLanguage = languages?.find(l => l.code === targetLang);
  const flagEmoji = currentLanguage?.flag_emoji || '🏳️';
  const flagUrl = getFlagUrl(flagEmoji);

  return (
    <>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowPopup(true)}
        className="flex items-center gap-2 p-1 rounded-xl hover:bg-muted/50 transition-colors"
      >
        {/* Flag from CDN or emoji fallback */}
        <div className="w-10 h-8 rounded-lg overflow-hidden border border-border/30 shadow-sm flex items-center justify-center bg-muted/30">
          {flagUrl ? (
            <img 
              src={flagUrl} 
              alt={currentLanguage?.name || 'Langue'}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xl">{flagEmoji}</span>
          )}
        </div>
      </motion.button>

      <LanguageSelectorPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        currentLanguageCode={targetLang}
      />
    </>
  );
}
