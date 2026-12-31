import { motion } from 'framer-motion';
import { Check, Palette } from 'lucide-react';

const BACKGROUND_COLORS = [
  { id: 'from-primary to-emerald-400', label: 'Vert primaire' },
  { id: 'from-purple-500 to-pink-500', label: 'Violet rose' },
  { id: 'from-blue-500 to-cyan-400', label: 'Bleu cyan' },
  { id: 'from-orange-500 to-yellow-400', label: 'Orange jaune' },
  { id: 'from-red-500 to-pink-400', label: 'Rouge rose' },
  { id: 'from-indigo-600 to-purple-500', label: 'Indigo violet' },
  { id: 'from-teal-500 to-emerald-400', label: 'Teal émeraude' },
  { id: 'from-rose-500 to-orange-400', label: 'Rose orange' },
  { id: 'from-amber-500 to-red-400', label: 'Ambre rouge' },
  { id: 'from-sky-500 to-indigo-500', label: 'Ciel indigo' },
  { id: 'from-lime-500 to-teal-400', label: 'Lime teal' },
  { id: 'from-fuchsia-500 to-purple-600', label: 'Fuchsia violet' },
];

interface ProfileBackgroundPickerProps {
  selectedColor: string;
  onSelect: (color: string) => void;
}

export function ProfileBackgroundPicker({ selectedColor, onSelect }: ProfileBackgroundPickerProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Palette className="w-4 h-4 text-primary" />
        Couleur de fond du profil
      </div>
      
      <div className="grid grid-cols-4 gap-2">
        {BACKGROUND_COLORS.map((color, index) => (
          <motion.button
            key={color.id}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: index * 0.03 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSelect(color.id)}
            className={`relative aspect-square rounded-xl overflow-hidden transition-all ${
              selectedColor === color.id
                ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                : 'hover:ring-2 hover:ring-primary/50 hover:ring-offset-1'
            }`}
            title={color.label}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${color.id}`} />
            
            {selectedColor === color.id && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute inset-0 flex items-center justify-center bg-black/20"
              >
                <Check className="w-4 h-4 text-white drop-shadow-lg" />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export { BACKGROUND_COLORS };