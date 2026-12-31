import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';
import iakoHappy from '@/assets/iako-happy.png';
export default function WelcomePage() {
  const navigate = useNavigate();
  const handleContinue = () => {
    navigate('/app/choose-source-language');
  };
  return <div className="min-h-screen flex flex-col bg-gradient-to-b from-muted/50 via-background to-background p-6 relative overflow-hidden">
      {/* Decorative sparkles */}
      <motion.div animate={{
      rotate: 360
    }} transition={{
      duration: 20,
      repeat: Infinity,
      ease: "linear"
    }} className="fixed top-10 right-10 opacity-20 pointer-events-none">
        <Sparkles className="h-12 w-12 text-primary" />
      </motion.div>
      <motion.div animate={{
      rotate: -360
    }} transition={{
      duration: 25,
      repeat: Infinity,
      ease: "linear"
    }} className="fixed bottom-20 left-10 opacity-20 pointer-events-none">
        <Sparkles className="h-8 w-8 text-accent" />
      </motion.div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto w-full">
        {/* Mascot with speech bubble */}
        <motion.div initial={{
        opacity: 0,
        scale: 0.8
      }} animate={{
        opacity: 1,
        scale: 1
      }} transition={{
        duration: 0.5,
        ease: "easeOut"
      }} className="relative mb-8">
          {/* Speech bubble avec message complet */}
          <motion.div initial={{
          opacity: 0,
          y: 10,
          scale: 0.9
        }} animate={{
          opacity: 1,
          y: 0,
          scale: 1
        }} transition={{
          delay: 0.4,
          duration: 0.4
        }} className="absolute -top-8 right-0 transform translate-x-1/4">
            <div className="relative bg-gradient-to-br from-primary via-primary to-primary/90 rounded-2xl shadow-xl border-primary-foreground/20 max-w-[260px] px-[7px] py-[15px] mx-0 my-0 pb-0 pr-0 pl-[19px] pt-[12px] border-0">
              <p className="text-primary-foreground font-bold text-base leading-relaxed">
                Salut, je suis <span className="text-amber-200">Lako</span> ! 👋
              </p>
              <p className="text-primary-foreground/90 text-sm mt-1 leading-relaxed">
                C'est parti pour <span className="font-semibold text-amber-200">3 petites questions</span> puis on passe à ton premier cours..
              </p>
              {/* Speech bubble tail */}
              <div className="absolute -bottom-2 left-8 w-4 h-4 bg-primary border-r-2 border-b-2 border-primary-foreground/10 transform rotate-45" />
            </div>
          </motion.div>

          {/* Mascot image - Iako statique avec animation de salutation */}
          <div className="relative -ml-8">
            <img alt="Lako - la mascotte de Koyi" src="/lovable-uploads/aad208a2-e712-4f64-8434-d1c4518ba7df.png" className="w-72 h-72 object-contain drop-shadow-2xl border-8 border-none" />
            {/* Animation de main qui salue */}
            <motion.div animate={{
            rotate: [0, 20, -10, 20, 0],
            scale: [1, 1.15, 1, 1.15, 1]
          }} transition={{
            duration: 1,
            repeat: Infinity,
            repeatDelay: 2,
            ease: "easeInOut"
          }} className="absolute top-14 right-6 text-4xl origin-bottom px-[85px] py-[26px]">
              👋
            </motion.div>
          </div>
        </motion.div>

        {/* Welcome text */}
        <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        delay: 0.6,
        duration: 0.4
      }} className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Bienvenue sur Koyi ! 🎉
          </h1>
        </motion.div>

        {/* Continue button */}
        <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        delay: 0.8,
        duration: 0.4
      }} className="w-full">
          <Button onClick={handleContinue} className="w-full h-14 text-lg font-bold rounded-2xl bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity">
            Continuer
          </Button>
        </motion.div>
      </div>

      {/* Footer sparkle */}
      <motion.div initial={{
      opacity: 0
    }} animate={{
      opacity: 1
    }} transition={{
      delay: 1
    }} className="absolute bottom-6 right-6">
        <Sparkles className="h-6 w-6 text-primary/30" />
      </motion.div>
    </div>;
}