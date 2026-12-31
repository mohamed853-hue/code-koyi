import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Language } from '@/hooks/useStats';
import { Loader2 } from 'lucide-react';

interface LanguagePopularityChartProps {
  data: Language[];
  isLoading?: boolean;
}

const COLORS = ['hsl(160 84% 39%)', 'hsl(25 95% 53%)', 'hsl(217 91% 60%)', 'hsl(280 65% 60%)'];

export default function LanguagePopularityChart({ data, isLoading }: LanguagePopularityChartProps) {
  const chartData = data.map((lang) => ({
    name: lang.name,
    emoji: lang.flag_emoji,
    learners: lang.learner_count,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-soft">
          <p className="text-sm font-medium">
            {data.emoji} {data.name}
          </p>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{data.learners}</span> apprenants
          </p>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card className="bento-item-small h-[300px]">
        <CardContent className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bento-item-small animate-fade-in" style={{ animationDelay: '0.1s' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Langues Populaires</CardTitle>
      </CardHeader>
      <CardContent className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={80}
              tickFormatter={(value, index) => `${chartData[index]?.emoji || ''} ${value}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="learners" radius={[0, 8, 8, 0]}>
              {chartData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
