import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { UsersByLevel } from '@/hooks/useUserStats';
import { Loader2, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

interface UsersByLevelChartProps {
  data: UsersByLevel[];
  isLoading?: boolean;
}

const LEVEL_CONFIG: Record<string, { color: string; label: string; icon: string }> = {
  'débutant': { color: 'hsl(160 84% 39%)', label: 'Débutant', icon: '🌱' },
  'intermédiaire': { color: 'hsl(217 91% 60%)', label: 'Intermédiaire', icon: '📚' },
  'avancé': { color: 'hsl(25 95% 53%)', label: 'Avancé', icon: '🎯' },
  'expert': { color: 'hsl(280 65% 60%)', label: 'Expert', icon: '🏆' },
};

export default function UsersByLevelChart({ data, isLoading }: UsersByLevelChartProps) {
  const chartData = data.map((item) => ({
    name: LEVEL_CONFIG[item.level]?.label || item.level,
    value: item.count,
    icon: LEVEL_CONFIG[item.level]?.icon || '📊',
    color: LEVEL_CONFIG[item.level]?.color || 'hsl(160 84% 39%)',
    level: item.level,
  }));

  const total = chartData.reduce((acc, item) => acc + item.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = total > 0 ? ((data.value / total) * 100).toFixed(1) : '0';
      return (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card border border-border rounded-xl p-4 shadow-lg"
        >
          <p className="text-base font-semibold mb-1">
            {data.icon} {data.name}
          </p>
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-foreground text-lg">{data.value}</span> inscrits
          </p>
          <p className="text-xs text-primary font-medium mt-1">
            {percentage}% du total
          </p>
        </motion.div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card className="bento-item-medium h-[380px]">
        <CardContent className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className="bento-item-medium h-[380px]">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent" />
            </div>
            <CardTitle className="text-lg font-semibold">Inscrits par Niveau</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="h-[280px] flex items-center justify-center">
          <p className="text-muted-foreground">Aucune donnée disponible</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <Card className="bento-item-medium h-[380px] hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold">Inscrits par Niveau</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">{total} utilisateurs au total</p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={chartData} 
              margin={{ top: 20, right: 20, left: 0, bottom: 20 }}
              barCategoryGap="20%"
            >
              <CartesianGrid 
                strokeDasharray="3 3" 
                stroke="hsl(var(--border))" 
                vertical={false}
              />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value, index) => `${chartData[index]?.icon || ''} ${value}`}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="value" 
                radius={[8, 8, 0, 0]}
                animationBegin={0}
                animationDuration={800}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
