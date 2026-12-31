import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Loader2 } from 'lucide-react';

interface CompletionPieChartProps {
  completed: number;
  inProgress: number;
  notStarted: number;
  isLoading?: boolean;
}

const COLORS = ['hsl(160 84% 39%)', 'hsl(25 95% 53%)', 'hsl(var(--muted))'];

export default function CompletionPieChart({ completed, inProgress, notStarted, isLoading }: CompletionPieChartProps) {
  const data = [
    { name: 'Terminés', value: completed },
    { name: 'En cours', value: inProgress },
    { name: 'Non commencés', value: notStarted },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-soft">
          <p className="text-sm font-medium">{data.name}</p>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{data.value}</span> cours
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
    <Card className="bento-item-small animate-fade-in" style={{ animationDelay: '0.2s' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Taux de Complétion</CardTitle>
      </CardHeader>
      <CardContent className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              innerRadius={50}
              outerRadius={70}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value) => <span className="text-sm text-foreground">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
