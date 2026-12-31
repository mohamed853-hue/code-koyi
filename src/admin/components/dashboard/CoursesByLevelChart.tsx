import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Loader2, GraduationCap } from 'lucide-react';

interface CoursesByLevelData {
  level: string;
  count: number;
  color: string;
}

interface CoursesByLevelChartProps {
  data: CoursesByLevelData[];
  isLoading: boolean;
}

const levelLabels: Record<string, string> = {
  'débutant': '🌱 Débutant',
  'intermédiaire': '🌿 Intermédiaire',
  'avancé': '🌳 Avancé',
};

export default function CoursesByLevelChart({ data, isLoading }: CoursesByLevelChartProps) {
  const chartData = data.map(item => ({
    ...item,
    name: levelLabels[item.level] || item.level,
  }));

  if (isLoading) {
    return (
      <Card className="h-[380px]">
        <CardContent className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <Card className="h-[380px] overflow-hidden border-border/50 bg-gradient-to-br from-card to-card/80">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <div className="p-2 rounded-lg bg-accent/10">
              <GraduationCap className="w-4 h-4 text-accent" />
            </div>
            Cours par Niveau
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.every(d => d.count === 0) ? (
            <div className="flex items-center justify-center h-[280px] text-muted-foreground">
              Aucun cours disponible
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  width={120}
                  tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                  formatter={(value: number) => [`${value} cours`, '']}
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 8, 8, 0]}
                  maxBarSize={40}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
