import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, ChevronRight, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguages } from '@/hooks/useLanguages';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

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

interface LanguageSelectorPopupProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguageCode: string;
}

export function LanguageSelectorPopup({ isOpen, onClose, currentLanguageCode }: LanguageSelectorPopupProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: languages, isLoading } = useLanguages();
  const [switching, setSwitching] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Fetch user's learned languages
  const { data: userLanguages } = useQuery({
    queryKey: ['userLearnedLanguages', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_language_preferences')
        .select('id, target_language, source_language, level')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const currentLanguage = languages?.find(l => l.code === currentLanguageCode);
  const activeLanguages = languages?.filter(l => l.is_active) || [];

  // Get languages user is already learning
  const learnedLanguageCodes = userLanguages?.map(ul => ul.target_language) || [];
  
  // Languages user can still add (not already learning)
  const availableToAdd = activeLanguages.filter(l => !learnedLanguageCodes.includes(l.code));

  const handleSwitchLanguage = async (languageCode: string) => {
    if (languageCode === currentLanguageCode || !user) return;
    
    setSwitching(languageCode);
    
    try {
      // Just update localStorage to switch active language (no DB change needed)
      localStorage.setItem('koyi_target_lang', languageCode);
      
      // Find the source language for this target
      const userLangPref = userLanguages?.find(ul => ul.target_language === languageCode);
      if (userLangPref) {
        localStorage.setItem('koyi_source_lang', userLangPref.source_language);
        localStorage.setItem('koyi_level', userLangPref.level || 'débutant');
      }
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['userLanguagePreferences'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['user-courses'] });
      
      onClose();
      
      // Reload page to refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error switching language:', error);
      toast.error('Erreur lors du changement de langue');
    } finally {
      setSwitching(null);
    }
  };

  const handleDeleteLanguage = async (languageCode: string) => {
    if (!user || learnedLanguageCodes.length <= 1) {
      toast.error('Vous devez garder au moins une langue');
      return;
    }
    
    setDeleting(languageCode);
    
    try {
      const { error } = await supabase
        .from('user_language_preferences')
        .delete()
        .eq('user_id', user.id)
        .eq('target_language', languageCode);

      if (error) throw error;

      // If we're deleting the current language, switch to another one
      if (languageCode === currentLanguageCode) {
        const remainingLang = userLanguages?.find(ul => ul.target_language !== languageCode);
        if (remainingLang) {
          localStorage.setItem('koyi_target_lang', remainingLang.target_language);
          localStorage.setItem('koyi_source_lang', remainingLang.source_language);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['userLearnedLanguages'] });
      queryClient.invalidateQueries({ queryKey: ['userLanguagePreferences'] });
      
      toast.success('Langue supprimée');
      
      if (languageCode === currentLanguageCode) {
        window.location.reload();
      }
    } catch (error) {
      console.error('Error deleting language:', error);
      toast.error('Erreur lors de la suppression');
    } finally {
      setDeleting(null);
    }
  };

  const handleAddLanguage = () => {
    onClose();
    navigate('/app/choose-target-language', { state: { addLanguage: true } });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
            onClick={onClose}
          />
          
          {/* Popup */}
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed top-20 left-4 right-4 max-w-sm mx-auto bg-card border border-border/50 rounded-2xl shadow-2xl z-[70] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-3 border-b border-border/30">
              <h3 className="font-semibold text-foreground">Mes langues</h3>
              <p className="text-xs text-muted-foreground">Sélectionnez ou ajoutez une langue</p>
            </div>

            {/* Current Language */}
            {currentLanguage && (
              <div className="p-3 border-b border-border/30">
                <p className="text-xs text-muted-foreground mb-2">Langue active</p>
                <div className="flex items-center gap-3 bg-primary/10 rounded-xl p-3">
                  {getFlagUrl(currentLanguage.flag_emoji || '') ? (
                    <img 
                      src={getFlagUrl(currentLanguage.flag_emoji || '')!} 
                      alt={currentLanguage.name}
                      className="w-10 h-8 rounded-md object-cover shadow-sm"
                    />
                  ) : (
                    <span className="text-3xl">{currentLanguage.flag_emoji || '🏳️'}</span>
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{currentLanguage.name}</p>
                    <p className="text-xs text-muted-foreground uppercase">{currentLanguage.code}</p>
                  </div>
                  <Check className="w-5 h-5 text-primary" />
                </div>
              </div>
            )}

            {/* Other Languages */}
            <div className="max-h-60 overflow-y-auto">
              {isLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Chargement...
                </div>
              ) : learnedLanguageCodes.length > 1 ? (
                <div className="p-2 space-y-1">
                  <p className="text-xs text-muted-foreground px-2 py-1">Mes autres langues</p>
                  {userLanguages
                    ?.filter(ul => ul.target_language !== currentLanguageCode)
                    .map((userLang) => {
                      const language = activeLanguages.find(l => l.code === userLang.target_language);
                      if (!language) return null;
                      
                      return (
                        <div key={userLang.id} className="flex items-center gap-2">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleSwitchLanguage(language.code)}
                            disabled={switching === language.code}
                            className="flex-1 flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors disabled:opacity-50"
                          >
                            {getFlagUrl(language.flag_emoji || '') ? (
                              <img 
                                src={getFlagUrl(language.flag_emoji || '')!} 
                                alt={language.name}
                                className="w-8 h-6 rounded object-cover shadow-sm"
                              />
                            ) : (
                              <span className="text-2xl">{language.flag_emoji || '🏳️'}</span>
                            )}
                            <div className="flex-1 text-left">
                              <p className="font-medium text-foreground">{language.name}</p>
                              <p className="text-xs text-muted-foreground capitalize">{userLang.level}</p>
                            </div>
                            {switching === language.code ? (
                              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            )}
                          </motion.button>
                          
                          {/* Delete button */}
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDeleteLanguage(language.code)}
                            disabled={deleting === language.code}
                            className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-50"
                          >
                            {deleting === language.code ? (
                              <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </motion.button>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  Vous n'apprenez qu'une seule langue
                </div>
              )}
            </div>

            {/* Add Language Button */}
            {availableToAdd.length > 0 && (
              <div className="p-3 border-t border-border/30">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddLanguage}
                  className="w-full flex items-center justify-center gap-2 p-3 bg-primary/10 hover:bg-primary/20 rounded-xl text-primary font-medium transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Ajouter une langue ({availableToAdd.length} disponible{availableToAdd.length > 1 ? 's' : ''})
                </motion.button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
