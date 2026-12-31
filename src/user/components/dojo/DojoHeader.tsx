import { motion } from 'framer-motion';
import { Swords } from 'lucide-react';
import iakoHappy from '@/assets/iako-happy.png';

export function DojoHeader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-4 mb-6"
    >
      {/* Iako in a fighting/training stance */}
      <motion.div
        animate={{ 
          rotate: [-5, 5, -5],
          y: [0, -3, 0]
        }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="flex-shrink-0"
      >
        <img 
          src={iakoHappy} 
          alt="Iako" 
          className="w-16 h-16 object-contain drop-shadow-lg"
        />
      </motion.div>
      
      <div className="text-left">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Swords className="w-6 h-6 text-purple-500" />
          Le Dojo
        </h1>
        <p className="text-muted-foreground text-sm">Entraîne-toi et maîtrise tes erreurs</p>
      </div>
    </motion.div>
  );
}
