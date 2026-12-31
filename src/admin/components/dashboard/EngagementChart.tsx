import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { DailyStat } from '@/hooks/useStats';
import { Loader2 } from 'lucide-react';

interface EngagementChartProps {
  data: DailyStat[];
  isLoading?: boolean;
}

export default function EngagementChart({ data, isLoading }: EngagementChartProps) {
  const chartData = data.map((stat) => ({
    date: stat.date,
    'Utilisateurs Actifs': stat.active_users,
    'Nouveaux Utilisateurs': stat.new_users,
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-soft">
          <p className="text-sm font-medium mb-2">
            {format(parseISO(label), 'dd MMM yyyy', { locale: fr })}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: <span className="font-semibold">{entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card className="bento-item-large h-[400px]">
        <CardContent className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bento-item-large animate-fade-in">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Engagement (30 jours)</CardTitle>
      </CardHeader>
      <CardContent className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(160 84% 39%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(160 84% 39%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(25 95% 53%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(25 95% 53%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              tickFormatter={(value) => format(parseISO(value), 'dd/MM')}
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="Utilisateurs Actifs"
              stroke="hsl(160 84% 39%)"
              strokeWidth={2}
              fill="url(#colorActive)"
            />
            <Area
              type="monotone"
              dataKey="Nouveaux Utilisateurs"
              stroke="hsl(25 95% 53%)"
              strokeWidth={2}
              fill="url(#colorNew)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
