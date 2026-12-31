import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface LanguageProgressChartProps {
  userId: string | undefined;
}

interface DailyXP {
  date: string;
  [key: string]: number | string;
}

const LANGUAGE_COLORS: Record<string, string> = {
  fr: 'hsl(var(--primary))',
  en: 'hsl(217, 91%, 60%)',
  ar: 'hsl(142, 71%, 45%)',
  es: 'hsl(38, 92%, 50%)',
  it: 'hsl(0, 84%, 60%)',
};

const LANGUAGE_NAMES: Record<string, string> = {
  fr: 'Français',
  en: 'Anglais',
  ar: 'Arabe',
  es: 'Espagnol',
  it: 'Italien',
};

export function LanguageProgressChart({ userId }: LanguageProgressChartProps) {
  const [chartData, setChartData] = useState<DailyXP[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchProgressData = async () => {
      if (!userId) return;
      setIsLoading(true);

      try {
        const startDate = subDays(new Date(), 13);
        
        const { data: progress } = await supabase
          .from('user_lesson_progress')
          .select(`
            xp_earned,
            completed_at,
            courses!inner(language_code)
          `)
          .eq('user_id', userId)
          .eq('is_completed', true)
          .gte('completed_at', startDate.toISOString());

        const dailyData: Record<string, Record<string, number>> = {};
        const languageSet = new Set<string>();

        for (let i = 0; i < 14; i++) {
          const date = format(subDays(new Date(), 13 - i), 'yyyy-MM-dd');
          dailyData[date] = {};
        }

        progress?.forEach((p: any) => {
          if (!p.completed_at) return;
          const date = format(parseISO(p.completed_at), 'yyyy-MM-dd');
          const langCode = p.courses?.language_code;
          
          if (langCode && dailyData[date] !== undefined) {
            languageSet.add(langCode);
            dailyData[date][langCode] = (dailyData[date][langCode] || 0) + (p.xp_earned || 0);
          }
        });

        const langs = Array.from(languageSet);
        const cumulativeXP: Record<string, number> = {};
        langs.forEach(lang => cumulativeXP[lang] = 0);

        const formattedData = Object.entries(dailyData).map(([date, xpByLang]) => {
          langs.forEach(lang => {
            cumulativeXP[lang] += xpByLang[lang] || 0;
          });
          
          return {
            date: format(parseISO(date), 'dd MMM', { locale: fr }),
            ...Object.fromEntries(langs.map(lang => [lang, cumulativeXP[lang]]))
          };
        });

        setLanguages(langs);
        setChartData(formattedData);
      } catch (error) {
        console.error('Error fetching progress data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProgressData();
  }, [userId]);

  const latestXP = languages.length > 0 && chartData.length > 0
    ? languages.reduce((sum, lang) => sum + (Number(chartData[chartData.length - 1][lang]) || 0), 0)
    : 0;

  const chartConfig = Object.fromEntries(
    languages.map(lang => [lang, { label: LANGUAGE_NAMES[lang] || lang, color: LANGUAGE_COLORS[lang] || 'hsl(var(--primary))' }])
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl mb-4 overflow-hidden"
    >
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Évolution XP (14 jours)</h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {languages.length > 0 ? `${latestXP} XP cumulés` : 'Pas de données'}
            </span>
            <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="px-4 pb-4">
            {isLoading ? (
              <div className="animate-pulse h-48 bg-muted rounded-xl" />
            ) : languages.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                Complétez des leçons pour voir votre progression !
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-3 mb-4">
                  {languages.map(lang => (
                    <div key={lang} className="flex items-center gap-1.5 text-xs">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: LANGUAGE_COLORS[lang] || 'hsl(var(--primary))' }}
                      />
                      <span className="text-muted-foreground">{LANGUAGE_NAMES[lang] || lang}</span>
                    </div>
                  ))}
                </div>

                <ChartContainer config={chartConfig} className="h-48 w-full">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 10 }} 
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tick={{ fontSize: 10 }} 
                      tickLine={false}
                      axisLine={false}
                      width={35}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    {languages.map(lang => (
                      <Line
                        key={lang}
                        type="monotone"
                        dataKey={lang}
                        stroke={LANGUAGE_COLORS[lang] || 'hsl(var(--primary))'}
                        strokeWidth={2}
                        dot={false}
                        name={LANGUAGE_NAMES[lang] || lang}
                      />
                    ))}
                  </LineChart>
                </ChartContainer>
              </>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </motion.div>
  );
}
