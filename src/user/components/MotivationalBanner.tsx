import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUp, ChevronDown } from 'lucide-react';

const MOTIVATIONAL_PHRASES = [
  "Apprendre une langue, c'est avoir un nouvel outil en main",
  "Ne te décourage pas, chaque mot compte",
  "Qui t'a dit que ça serait facile ? Continue !",
  "Un mot de plus, un pas vers la maîtrise",
  "Tu n'es pas venu dans Koyi pour rien",
  "Chacun a une méthode unique d'apprentissage",
  "Les erreurs sont les meilleures leçons",
  "Ton futur toi te remerciera",
  "Chaque leçon te rapproche de ton objectif",
  "La persévérance est la clé du succès",
  "Parler une nouvelle langue ouvre des portes",
  "Tu progresses plus que tu ne le penses",
  "Les petits efforts font les grands résultats",
  "Aujourd'hui est le meilleur jour pour apprendre",
  "Ta culture s'enrichit à chaque leçon",
  "Fais une pause si tu veux, mais ne lâche pas",
  "Une langue, c'est une nouvelle façon de voir le monde",
  "Les polyglottes ont tous commencé comme toi",
  "Chaque exercice renforce ta mémoire",
  "Tu construis ton avenir mot par mot",
  "La régularité bat le talent",
  "Le voyage de mille mots commence par un seul",
  "Tu es plus proche de la maîtrise qu'hier",
  "Apprendre, c'est grandir",
];

interface MotivationalBannerProps {
  isVisible: boolean;
  onToggle: () => void;
}

export function MotivationalBanner({ isVisible, onToggle }: MotivationalBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % MOTIVATIONAL_PHRASES.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isVisible]);

  const currentPhrase = MOTIVATIONAL_PHRASES[currentIndex];

  return (
    <div className="relative bg-[#0D3527] text-[#F5E5B8]">
      <AnimatePresence initial={false} mode="wait">
        {isVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full overflow-hidden border-b border-[#C9A34E]/35"
          >
            <div className="relative py-2 px-10 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="text-xs sm:text-[13px] text-center italic text-[#F4E3B2] tracking-[0.01em] truncate max-w-[680px]"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  « {currentPhrase} »
                </motion.p>
              </AnimatePresence>

              {/* Hairline antique gold reading progress */}
              <motion.div
                key={currentIndex}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 6, ease: 'linear' }}
                style={{ transformOrigin: 'left center' }}
                className="absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#C9A34E]/40 via-[#E8C97A] to-[#C9A34E]/40"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discreet brass clasp toggle button */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={isVisible ? 'Masquer la citation' : 'Afficher la citation'}
        className="absolute right-3 -bottom-3 z-20 w-6 h-6 rounded-full bg-[#0E3B2B] border border-[#D4AF5A]/60 text-[#E8C97A] shadow-[0_3px_8px_rgba(0,0,0,0.28)] flex items-center justify-center hover:bg-[#134D38] active:scale-95 transition-all duration-150"
      >
        {isVisible ? (
          <ChevronUp className="w-3.5 h-3.5" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  );
}
