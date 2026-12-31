import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis } from 'recharts';
import { UserProfile } from '@/hooks/useStats';
import { Loader2, Sparkles } from 'lucide-react';

interface XPScatterChartProps {
  data: UserProfile[];
  isLoading?: boolean;
}

export default function XPScatterChart({ data, isLoading }: XPScatterChartProps) {
  const chartData = data.slice(0, 50).map((user) => ({
    x: user.lessons_completed,
    y: user.xp_total,
    z: user.current_streak,
    name: user.display_name || 'Anonyme',
    league: user.league,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-soft">
          <p className="text-sm font-medium">{data.name}</p>
          <p className="text-xs text-muted-foreground">
            XP: <span className="font-semibold text-primary">{data.y}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Leçons: <span className="font-semibold">{data.x}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Série: <span className="font-semibold text-accent">{data.z} jours</span>
          </p>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <Card className="bento-item-medium h-[350px]">
        <CardContent className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card className="bento-item-medium h-[350px] animate-fade-in" style={{ animationDelay: '0.5s' }}>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            Distribution XP
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[270px] flex items-center justify-center text-muted-foreground">
          <p className="text-sm">Pas encore de données utilisateurs</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bento-item-medium animate-fade-in" style={{ animationDelay: '0.5s' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          Distribution XP
        </CardTitle>
      </CardHeader>
      <CardContent className="h-[270px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 10, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              type="number"
              dataKey="x"
              name="Leçons"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="XP"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <ZAxis type="number" dataKey="z" range={[50, 400]} />
            <Tooltip content={<CustomTooltip />} />
            <Scatter name="Utilisateurs" data={chartData} fill="hsl(160 84% 39%)" fillOpacity={0.6} />
          </ScatterChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
