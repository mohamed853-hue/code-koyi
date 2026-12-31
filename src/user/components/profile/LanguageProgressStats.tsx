import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap, BookOpen, TrendingUp, Trophy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { AreaChart, Area, XAxis, YAxis } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

interface LanguageProgressStatsProps {
  userId: string | undefined;
}

interface LanguageStat {
  code: string;
  name: string;
  xp: number;
  lessons: number;
}

interface DailyXP {
  day: string;
  xp: number;
  lessons: number;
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

export function LanguageProgressStats({ userId }: LanguageProgressStatsProps) {
  const [languageStats, setLanguageStats] = useState<LanguageStat[]>([]);
  const [weeklyData, setWeeklyData] = useState<DailyXP[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!userId) return;
      setIsLoading(true);

      try {
        // Fetch language stats
        const { data: progress } = await supabase
          .from('user_lesson_progress')
          .select(`
            xp_earned,
            completed_at,
            courses!inner(language_code)
          `)
          .eq('user_id', userId)
          .eq('is_completed', true);

        const statsMap: Record<string, { xp: number; lessons: number }> = {};
        const dailyData: Record<string, { xp: number; lessons: number }> = {};

        // Init last 7 days
        for (let i = 6; i >= 0; i--) {
          const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
          dailyData[date] = { xp: 0, lessons: 0 };
        }

        progress?.forEach((p: any) => {
          const langCode = p.courses?.language_code;
          if (langCode) {
            if (!statsMap[langCode]) {
              statsMap[langCode] = { xp: 0, lessons: 0 };
            }
            statsMap[langCode].xp += p.xp_earned || 0;
            statsMap[langCode].lessons += 1;
          }

          // Daily data
          if (p.completed_at) {
            const date = format(parseISO(p.completed_at), 'yyyy-MM-dd');
            if (dailyData[date]) {
              dailyData[date].xp += p.xp_earned || 0;
              dailyData[date].lessons += 1;
            }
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

        const weekly = Object.entries(dailyData).map(([date, data]) => ({
          day: format(parseISO(date), 'EEE', { locale: fr }),
          xp: data.xp,
          lessons: data.lessons,
        }));

        setLanguageStats(stats);
        setWeeklyData(weekly);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [userId]);

  const totalXP = languageStats.reduce((sum, s) => sum + s.xp, 0);
  const totalLessons = languageStats.reduce((sum, s) => sum + s.lessons, 0);
  const weeklyXP = weeklyData.reduce((sum, d) => sum + d.xp, 0);

  const chartConfig = {
    xp: { label: 'XP', color: 'hsl(var(--primary))' },
  };

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-2xl p-4 mb-4"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted rounded w-1/3" />
          <div className="h-32 bg-muted rounded-xl" />
          <div className="h-16 bg-muted rounded-xl" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl p-4 mb-4 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-foreground">Progression</h3>
            <p className="text-xs text-muted-foreground">Cette semaine</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">+{weeklyXP}</p>
          <p className="text-xs text-muted-foreground">XP gagnés</p>
        </div>
      </div>

      {/* Chart */}
      <div className="mb-4">
        <ChartContainer config={chartConfig} className="h-28 w-full">
          <AreaChart data={weeklyData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="day" 
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis hide />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="xp"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#xpGradient)"
              name="XP"
            />
          </AreaChart>
        </ChartContainer>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-muted/50 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Zap className="w-4 h-4 text-yellow-500" />
          </div>
          <p className="text-lg font-bold text-foreground">{totalXP}</p>
          <p className="text-xs text-muted-foreground">XP total</p>
        </div>
        <div className="bg-muted/50 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <BookOpen className="w-4 h-4 text-primary" />
          </div>
          <p className="text-lg font-bold text-foreground">{totalLessons}</p>
          <p className="text-xs text-muted-foreground">Leçons</p>
        </div>
        <div className="bg-muted/50 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-lg font-bold text-foreground">{languageStats.length}</p>
          <p className="text-xs text-muted-foreground">Langues</p>
        </div>
      </div>

      {/* Languages List */}
      {languageStats.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground mb-2">Par langue</p>
          {languageStats.map((stat, index) => (
            <motion.div
              key={stat.code}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-2.5 bg-muted/30 rounded-xl"
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">{LANGUAGE_FLAGS[stat.code] || '🏳️'}</span>
                <span className="font-medium text-sm text-foreground">{stat.name}</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-yellow-500" />
                  <span className="font-semibold text-foreground">{stat.xp}</span>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <BookOpen className="w-3 h-3" />
                  <span>{stat.lessons}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Commencez à apprendre pour voir vos stats !
          </p>
        </div>
      )}
    </motion.div>
  );
}
