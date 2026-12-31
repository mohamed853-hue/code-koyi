import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLanguages } from '@/hooks/useLanguages';
import { LanguageSelectorPopup } from './LanguageSelectorPopup';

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

  const currentLanguage = languages?.find((l) => l.code === targetLang);
  const flagEmoji = currentLanguage?.flag_emoji || '🏳️';
  const flagUrl = getFlagUrl(flagEmoji);
  const displayName = currentLanguage?.name || langNames[targetLang] || 'Langue';

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setShowPopup(true)}
        className="group flex items-center gap-2.5 pr-2 py-0.5 rounded-lg hover:bg-[#0F4D37]/[0.06] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4D37]/30"
      >
        {/* Gold-framed flag medallion */}
        <div className="w-9 h-7 rounded-[6px] overflow-hidden border border-[#B89342]/55 shadow-[0_2px_6px_rgba(20,16,10,0.16)] flex items-center justify-center bg-stone-200 shrink-0">
          {flagUrl ? (
            <img
              src={flagUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-base">{flagEmoji}</span>
          )}
        </div>

        <div className="text-left leading-tight hidden sm:block">
          <p
            className="text-sm font-semibold text-stone-900 whitespace-nowrap"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            {displayName}
          </p>
          <p className="text-[11px] font-medium text-[#0F4D37] tabular-nums">
            Niveau {level.level}
          </p>
        </div>

        <ChevronDown className="w-3.5 h-3.5 text-stone-500 group-hover:text-[#0F4D37] transition-colors shrink-0" />
      </motion.button>

      <LanguageSelectorPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        currentLanguageCode={targetLang}
      />
    </>
  );
}
