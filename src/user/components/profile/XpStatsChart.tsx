import { useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp, Zap } from 'lucide-react';

interface XpStatsChartProps {
  weeklyData: { day: string; xp: number }[];
  monthlyData: { week: string; xp: number }[];
  weeklyTotal: number;
  monthlyTotal: number;
}

export function XpStatsChart({ weeklyData, monthlyData, weeklyTotal, monthlyTotal }: XpStatsChartProps) {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  
  const data = period === 'week' ? weeklyData : monthlyData;
  const total = period === 'week' ? weeklyTotal : monthlyTotal;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl p-4 border shadow-sm"
    >
      {/* Header with period selector */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-emerald-500/20 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Progression XP</h3>
            <p className="text-xs text-muted-foreground">
              {period === 'week' ? 'Cette semaine' : 'Ce mois-ci'}
            </p>
          </div>
        </div>
        
        {/* Period selector */}
        <div className="flex bg-muted rounded-full p-1">
          <button
            onClick={() => setPeriod('week')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1 ${
              period === 'week'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calendar className="w-3 h-3" />
            Semaine
          </button>
          <button
            onClick={() => setPeriod('month')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1 ${
              period === 'month'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <TrendingUp className="w-3 h-3" />
            Mois
          </button>
        </div>
      </div>
      
      {/* Total XP */}
      <div className="flex items-center gap-2 mb-4 p-3 bg-gradient-to-r from-primary/10 to-emerald-500/10 rounded-xl">
        <Zap className="w-5 h-5 text-primary" />
        <div>
          <p className="text-2xl font-bold text-foreground">{total.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">XP gagnés</p>
        </div>
      </div>
      
      {/* Chart */}
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
            <XAxis 
              dataKey={period === 'week' ? 'day' : 'week'} 
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '12px',
                fontSize: '12px'
              }}
              formatter={(value: number) => [`${value} XP`, 'XP gagné']}
            />
            <Area 
              type="monotone" 
              dataKey="xp" 
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#xpGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}