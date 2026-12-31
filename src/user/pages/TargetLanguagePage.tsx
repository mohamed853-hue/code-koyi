import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronRight, Loader2, ArrowLeft } from 'lucide-react';
import { useLanguages } from '@/hooks/useLanguages';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import lakoTeacher from '@/assets/lako-teacher.png';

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

export default function TargetLanguagePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { data: languages, isLoading: languagesLoading } = useLanguages();
  const [existingLanguages, setExistingLanguages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Check if adding a new language (from popup)
  const isAddingLanguage = location.state?.addLanguage === true;

  const sourceLanguage = localStorage.getItem('koyi_source_lang');

  useEffect(() => {
    if (!sourceLanguage && !isAddingLanguage) {
      navigate('/app/choose-source-language', { replace: true });
      return;
    }

    const fetchExistingLanguages = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('user_language_preferences')
        .select('target_language')
        .eq('user_id', user.id);

      if (data) {
        setExistingLanguages(data.map(d => d.target_language));
      }
      setLoading(false);
    };

    fetchExistingLanguages();
  }, [user, sourceLanguage, navigate, isAddingLanguage]);

  const handleSelectTarget = (code: string) => {
    if (code === sourceLanguage) {
      toast.error('Veuillez choisir une langue différente');
      return;
    }

    if (existingLanguages.includes(code)) {
      toast.error('Vous apprenez déjà cette langue !');
      return;
    }

    localStorage.setItem('koyi_target_lang', code);
    navigate('/app/choose-level');
  };

  const activeLanguages = languages?.filter(l => l.is_active) || [];
  
  // Filter out source language and already learned languages
  const availableLanguages = activeLanguages.filter(
    l => l.code !== sourceLanguage && !existingLanguages.includes(l.code)
  );

  if (languagesLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 flex flex-col">
      {/* Back button for adding language */}
      {isAddingLanguage && (
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate(-1)}
          className="absolute left-4 top-6 p-2 rounded-full hover:bg-muted transition-colors z-10"
        >
          <ArrowLeft className="h-6 w-6 text-foreground" />
        </motion.button>
      )}

      {/* Lako avec question stylée */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 pb-4"
      >
        <div className="flex items-start gap-4">
          {/* Lako teacher - static */}
          <div className="flex-shrink-0">
            <img 
              src={lakoTeacher} 
              alt="Lako" 
              className="w-32 h-32 object-contain drop-shadow-lg"
            />
          </div>

          {/* Question stylée */}
          <div className="relative flex-1 pt-2">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, x: -20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
              className="bg-gradient-to-br from-accent via-accent to-accent/90 rounded-3xl px-5 py-4 shadow-xl border-2 border-accent-foreground/20"
            >
              <p className="text-accent-foreground font-bold text-lg leading-relaxed">
                {isAddingLanguage ? '📚 Choisis une langue à apprendre' : '🌍 Tu veux apprendre quelle langue ?'}
              </p>
              <p className="text-accent-foreground/80 text-sm mt-1">
                Question 2 sur 3
              </p>
            </motion.div>
            {/* Tail de la bulle */}
            <div className="absolute top-8 -left-3 w-0 h-0 border-t-[10px] border-t-transparent border-b-[10px] border-b-transparent border-r-[14px] border-r-accent" />
          </div>
        </div>
      </motion.div>

      {/* Languages List */}
      <div className="flex-1 px-6 py-4 overflow-y-auto pb-8">
        {availableLanguages.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>
              {activeLanguages.length === 0
                ? "Aucune langue n'est disponible pour le moment. Revenez bientôt !"
                : "Toutes les langues sont déjà en cours d'apprentissage !"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {availableLanguages.map((lang, index) => (
              <motion.button
                key={lang.code}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => handleSelectTarget(lang.code)}
                className="w-full bg-card hover:bg-accent/50 border border-border rounded-2xl p-4 flex items-center justify-between transition-all hover:scale-[1.02] active:scale-95"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                    {getFlagUrl(lang.flag_emoji || '') ? (
                      <img 
                        src={getFlagUrl(lang.flag_emoji || '')!} 
                        alt={lang.name}
                        className="w-10 h-8 rounded object-cover"
                      />
                    ) : (
                      <span className="text-2xl">{lang.flag_emoji || '🏳️'}</span>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-foreground">{lang.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {lang.learner_count || 0} apprenants
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
