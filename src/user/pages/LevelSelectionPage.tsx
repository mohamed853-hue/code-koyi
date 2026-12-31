import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft, Sprout, Leaf, TreeDeciduous } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguages } from '@/hooks/useLanguages';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import iakoHappy from '@/assets/iako-happy.png';

const LEVELS = [
  { 
    id: 'débutant', 
    name: 'Je débute', 
    desc: 'Je ne connais pas cette langue',
    Icon: Sprout,
    color: 'text-green-500'
  },
  { 
    id: 'intermédiaire', 
    name: 'Je connais quelques mots', 
    desc: 'J\'ai des bases dans cette langue',
    Icon: Leaf,
    color: 'text-emerald-500'
  },
  { 
    id: 'avancé', 
    name: 'Je suis fort', 
    desc: 'Je maîtrise déjà bien cette langue',
    Icon: TreeDeciduous,
    color: 'text-teal-600'
  },
];

export default function LevelSelectionPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: languages } = useLanguages();
  const [isLoading, setIsLoading] = useState(false);

  const sourceLanguage = localStorage.getItem('koyi_source_lang');
  const targetLanguage = localStorage.getItem('koyi_target_lang');

  useEffect(() => {
    if (!sourceLanguage || !targetLanguage) {
      navigate('/app/choose-source-language', { replace: true });
    }
  }, [sourceLanguage, targetLanguage, navigate]);

  const targetLang = languages?.find(l => l.code === targetLanguage);

  const handleSelectLevel = async (level: string) => {
    if (!user || !sourceLanguage || !targetLanguage) return;

    setIsLoading(true);

    try {
      // Check if user already has language preferences (adding new language)
      const { data: existingPrefs } = await supabase
        .from('user_language_preferences')
        .select('id')
        .eq('user_id', user.id);

      // Insert the new language preference
      const { error: insertError } = await supabase
        .from('user_language_preferences')
        .insert({
          user_id: user.id,
          source_language: sourceLanguage,
          target_language: targetLanguage,
          level: level,
        });

      if (insertError) throw insertError;

      // Create user profile if it doesn't exist
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!profile) {
        await supabase
          .from('user_profiles')
          .insert({
            user_id: user.id,
            display_name: user.email?.split('@')[0] || 'Apprenant',
          });
      }

      // Update localStorage
      localStorage.setItem('koyi_level', level);
      localStorage.setItem('koyi_user_id', user.id);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['user-courses'] });
      queryClient.invalidateQueries({ queryKey: ['userLearnedLanguages'] });
      queryClient.invalidateQueries({ queryKey: ['userLanguagePreferences'] });

      toast.success(existingPrefs && existingPrefs.length > 0 
        ? 'Nouvelle langue ajoutée !' 
        : 'Préférences enregistrées !'
      );

      navigate('/app/home', { replace: true });
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setIsLoading(false);
    }
  };

  if (!sourceLanguage || !targetLanguage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 flex flex-col">
      {/* Back button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => navigate(-1)}
        className="absolute left-4 top-6 p-2 rounded-full hover:bg-muted transition-colors z-10"
      >
        <ArrowLeft className="h-6 w-6 text-foreground" />
      </motion.button>

      {/* Iako avec bulle */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 pb-0 pt-16"
      >
        <div className="flex items-start gap-4">
          {/* Iako mascot */}
          <motion.div
            animate={{ 
              y: [0, -8, 0],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="flex-shrink-0"
          >
            <img 
              src={iakoHappy} 
              alt="Iako" 
              className="w-24 h-24 object-contain"
            />
          </motion.div>

          {/* Speech bubble */}
          <div className="relative flex-1 mt-2">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-foreground/90 dark:bg-foreground/80 rounded-2xl px-5 py-4 shadow-lg"
            >
              <h1 className="text-xl font-bold text-background mb-1">
                Quel est ton niveau en {targetLang?.name || targetLanguage} ?
              </h1>
              <p className="text-background/70 text-sm">
                Pour adapter tes leçons à ton niveau
              </p>
            </motion.div>
            {/* Speech bubble tail */}
            <div className="absolute top-4 -left-2 w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-r-[10px] border-r-foreground/90 dark:border-r-foreground/80" />
          </div>
        </div>
      </motion.div>

      {/* Levels List */}
      <div className="flex-1 px-6 py-6 overflow-y-auto pb-8">
        <div className="space-y-4">
          {LEVELS.map((level, index) => {
            const IconComponent = level.Icon;
            
            return (
              <motion.button
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleSelectLevel(level.id)}
                disabled={isLoading}
                className="w-full bg-card hover:bg-accent/50 border border-border rounded-2xl p-5 flex items-center gap-4 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
              >
                <div className={`w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center ${level.color}`}>
                  <IconComponent className="w-7 h-7" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-semibold text-foreground text-lg">{level.name}</p>
                  <p className="text-sm text-muted-foreground">{level.desc}</p>
                </div>
                {isLoading && (
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
