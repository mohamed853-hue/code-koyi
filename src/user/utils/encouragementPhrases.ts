// Phrases d'encouragement avec Koyi
export const ERROR_ENCOURAGEMENT_PHRASES = [
  "Pas de souci ! Avec Koyi, chaque erreur est une leçon 💪",
  "Continue comme ça ! Koyi croit en toi 🌟",
  "C'est normal de se tromper ! Koyi t'aide à progresser 📚",
  "Ne lâche rien ! Koyi est là pour t'accompagner 🚀",
  "Bravo pour essayer ! Avec Koyi, tu vas y arriver 💫",
  "L'erreur est le chemin de l'apprentissage ! Continue avec Koyi 🎯",
  "Tu progresses ! Koyi est fier de toi 🏆",
  "Chaque tentative te rapproche du succès ! Go Koyi ! ⭐",
  "C'est en forgeant qu'on devient forgeron ! Koyi t'encourage 🔥",
  "La persévérance paie toujours ! Koyi est avec toi 💚",
  "Tu es sur la bonne voie avec Koyi ! 🌈",
  "Recommence, tu vas y arriver ! Koyi croit en toi 🎉",
  "L'apprentissage prend du temps, Koyi le sait ! 📖",
  "Chaque erreur te rend plus fort ! Continue avec Koyi 💪",
  "Koyi t'accompagne dans chaque défi ! Tu peux le faire 🌟",
];

export const COMPLETION_PHRASES = [
  "Bravo ! Tu es une star avec Koyi ! 🌟",
  "Incroyable ! Koyi est impressionné par tes progrès ! 🎉",
  "Tu gères ! Continue ton aventure avec Koyi ! 🚀",
  "Extraordinaire ! Koyi célèbre ta victoire ! 🏆",
  "Champion ! Tu maîtrises Koyi comme un pro ! 💪",
  "Fantastique ! Koyi applaudit ta persévérance ! 👏",
  "Super travail ! Koyi est fier de toi ! 💚",
  "Magnifique ! Tu brilles avec Koyi ! ✨",
  "Génial ! Koyi te décerne une étoile ! ⭐",
  "Excellent ! Tu fais des progrès incroyables avec Koyi ! 📈",
  "Parfait ! Koyi reconnaît ton talent ! 🎯",
  "Superbe ! Continue ta route vers le succès avec Koyi ! 🌈",
  "Admirable ! Koyi salue ton dévouement ! 🙌",
  "Époustouflant ! Tu es un vrai warrior Koyi ! 🔥",
  "Sensationnel ! Koyi te félicite chaleureusement ! 💫",
];

export const getRandomErrorPhrase = (): string => {
  return ERROR_ENCOURAGEMENT_PHRASES[Math.floor(Math.random() * ERROR_ENCOURAGEMENT_PHRASES.length)];
};

export const getRandomCompletionPhrase = (): string => {
  return COMPLETION_PHRASES[Math.floor(Math.random() * COMPLETION_PHRASES.length)];
};

// Helper to format true/false display
export const formatTrueFalseAnswer = (answer: string): string => {
  const lower = answer.toLowerCase().trim();
  if (lower === 'true' || lower === 'vrai') return 'Vrai';
  if (lower === 'false' || lower === 'faux') return 'Faux';
  return answer;
};
