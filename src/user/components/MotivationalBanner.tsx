import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Quote, Star, Heart, Lightbulb, ChevronUp, ChevronDown } from 'lucide-react';

const MOTIVATIONAL_PHRASES = [
  { text: "Apprendre une langue, c'est avoir un nouvel outil en main", icon: "tool" },
  { text: "Ne te décourage pas, chaque mot compte", icon: "heart" },
  { text: "Qui t'a dit que ça serait facile ? Continue !", icon: "star" },
  { text: "Pourquoi apprendre si c'est pas pour demain ?", icon: "light" },
  { text: "Practice makes perfect", icon: "sparkle" },
  { text: "Tu n'es pas venu dans Koyi pour rien", icon: "star" },
  { text: "Essaie la méthode de ton ami, elle marche peut-être pour toi", icon: "heart" },
  { text: "Tu as sûrement quelque chose à nous apprendre", icon: "light" },
  { text: "Chacun a une méthode unique d'apprentissage", icon: "sparkle" },
  { text: "Un mot de plus, un pas vers la maîtrise", icon: "star" },
  { text: "Les erreurs sont les meilleures leçons", icon: "light" },
  { text: "Ton futur toi te remerciera", icon: "heart" },
  { text: "Chaque leçon te rapproche de ton objectif", icon: "star" },
  { text: "La persévérance est la clé du succès", icon: "sparkle" },
  { text: "Parler une nouvelle langue ouvre des portes", icon: "light" },
  { text: "Tu progresses plus que tu ne le penses", icon: "heart" },
  { text: "Les petits efforts font les grands résultats", icon: "star" },
  { text: "Aujourd'hui est le meilleur jour pour apprendre", icon: "sparkle" },
  { text: "Ta culture s'enrichit à chaque leçon", icon: "light" },
  { text: "Fais une pause si tu veux, mais ne lâche pas", icon: "heart" },
  { text: "Ton cerveau te remercie de le stimuler", icon: "star" },
  { text: "Une langue, c'est une nouvelle façon de voir le monde", icon: "sparkle" },
  { text: "Les polyglottes ont tous commencé comme toi", icon: "light" },
  { text: "Chaque exercice renforce ta mémoire", icon: "heart" },
  { text: "Tu construis ton avenir mot par mot", icon: "star" },
  { text: "La régularité bat le talent", icon: "sparkle" },
  { text: "Fier de toi pour être là aujourd'hui", icon: "heart" },
  { text: "Le voyage de mille mots commence par un seul", icon: "light" },
  { text: "Tu es plus proche de la maîtrise qu'hier", icon: "star" },
  { text: "Apprendre, c'est grandir", icon: "sparkle" },
];

const getIcon = (type: string) => {
  switch (type) {
    case 'heart': return Heart;
    case 'star': return Star;
    case 'light': return Lightbulb;
    case 'sparkle': return Sparkles;
    default: return Quote;
  }
};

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
    }, 5000);

    return () => clearInterval(interval);
  }, [isVisible]);

  const currentPhrase = MOTIVATIONAL_PHRASES[currentIndex];
  const IconComponent = getIcon(currentPhrase.icon);

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {isVisible && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full bg-gradient-to-r from-primary/20 via-accent/10 to-primary/20 border-b border-primary/30 overflow-hidden"
          >
            <div className="py-2.5 px-4 relative">
              {/* Animated background particles */}
              <motion.div
                animate={{ 
                  x: [0, 100, 0],
                  opacity: [0.3, 0.6, 0.3]
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent"
              />
              
              <div className="flex items-center justify-center gap-3 relative">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`icon-left-${currentIndex}`}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 180 }}
                    transition={{ duration: 0.4, type: "spring" }}
                  >
                    <IconComponent className="w-4 h-4 text-primary flex-shrink-0" />
                  </motion.div>
                </AnimatePresence>
                
                <AnimatePresence mode="wait">
                  <motion.p
                    key={currentIndex}
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ 
                      opacity: 1, 
                      y: 0, 
                      scale: 1,
                    }}
                    exit={{ opacity: 0, y: -20, scale: 0.9 }}
                    transition={{ 
                      duration: 0.5, 
                      type: "spring",
                      stiffness: 100
                    }}
                    className="text-xs sm:text-sm text-center font-semibold text-foreground tracking-wide"
                  >
                    <motion.span
                      animate={{ 
                        textShadow: [
                          "0 0 0px hsl(var(--primary))",
                          "0 0 10px hsl(var(--primary))",
                          "0 0 0px hsl(var(--primary))"
                        ]
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {currentPhrase.text}
                    </motion.span>
                  </motion.p>
                </AnimatePresence>
                
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`icon-right-${currentIndex}`}
                    initial={{ scale: 0, rotate: 180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: -180 }}
                    transition={{ duration: 0.4, type: "spring" }}
                  >
                    <IconComponent className="w-4 h-4 text-primary flex-shrink-0" />
                  </motion.div>
                </AnimatePresence>
              </div>
              
              {/* Progress indicator */}
              <motion.div 
                className="absolute bottom-0 left-0 h-0.5 bg-primary/60"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 5, ease: "linear" }}
                key={currentIndex}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Toggle Button */}
      <motion.button
        onClick={onToggle}
        whileTap={{ scale: 0.95 }}
        className="absolute right-2 -bottom-5 z-10 w-6 h-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center hover:bg-primary/30 transition-colors"
      >
        {isVisible ? (
          <ChevronUp className="w-3 h-3 text-primary" />
        ) : (
          <ChevronDown className="w-3 h-3 text-primary" />
        )}
      </motion.button>
    </div>
  );
}
