import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap, BookOpen, Languages, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface LanguageStat {
  code: string;
  name: string;
  xp: number;
  lessons: number;
}

interface LanguageStatsSectionProps {
  userId: string | undefined;
}

const LANGUAGE_NAMES: Record<string, string> = {
  fr: 'Français',
  en: 'Anglais',
  ar: 'Arabe',
  es: 'Espagnol',
  it: 'Italien',
};

const LANGUAGE_FLAGS: Record<string, string> = {
  fr: '🇫🇷',
  en: '🇬🇧',
  ar: '🇸🇦',
  es: '🇪🇸',
  it: '🇮🇹',
};

export function LanguageStatsSection({ userId }: LanguageStatsSectionProps) {
  const [languageStats, setLanguageStats] = useState<LanguageStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchAllLanguageStats = async () => {
      if (!userId) return;
      setIsLoading(true);

      try {
        const { data: progress } = await supabase
          .from('user_lesson_progress')
          .select(`
            xp_earned,
            courses!inner(language_code)
          `)
          .eq('user_id', userId)
          .eq('is_completed', true);

        const statsMap: Record<string, { xp: number; lessons: number }> = {};

        progress?.forEach((p: any) => {
          const langCode = p.courses?.language_code;
          if (langCode) {
            if (!statsMap[langCode]) {
              statsMap[langCode] = { xp: 0, lessons: 0 };
            }
            statsMap[langCode].xp += p.xp_earned || 0;
            statsMap[langCode].lessons += 1;
          }
        });

        const stats = Object.entries(statsMap)
          .map(([code, data]) => ({
            code,
            name: LANGUAGE_NAMES[code] || code,
            xp: data.xp,
            lessons: data.lessons,
          }))
          .sort((a, b) => b.xp - a.xp);

        setLanguageStats(stats);
      } catch (error) {
        console.error('Error fetching language stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllLanguageStats();
  }, [userId]);

  const totalXP = languageStats.reduce((sum, s) => sum + s.xp, 0);
  const totalLessons = languageStats.reduce((sum, s) => sum + s.lessons, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl mb-4 overflow-hidden"
    >
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-2">
            <Languages className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Progression par langue</h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {languageStats.length} langue{languageStats.length > 1 ? 's' : ''} • {totalXP} XP
            </span>
            <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="px-4 pb-4">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-16 bg-muted rounded-xl" />
                <div className="h-16 bg-muted rounded-xl" />
              </div>
            ) : languageStats.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-4">
                Aucune progression enregistrée. Commencez à apprendre !
              </p>
            ) : (
              <div className="space-y-3">
                {languageStats.map((stat, index) => (
                  <motion.div
                    key={stat.code}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-xl"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{LANGUAGE_FLAGS[stat.code] || '🏳️'}</span>
                      <span className="font-medium text-foreground">{stat.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-sm">
                        <Zap className="w-4 h-4 text-yellow-500" />
                        <span className="font-semibold text-foreground">{stat.xp}</span>
                        <span className="text-muted-foreground">XP</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm">
                        <BookOpen className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-foreground">{stat.lessons}</span>
                        <span className="text-muted-foreground">leçons</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </motion.div>
  );
}
