import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface EnhancedStatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    positive: boolean;
  };
  className?: string;
  iconClassName?: string;
  delay?: number;
}

export default function EnhancedStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className,
  iconClassName,
  delay = 0,
}: EnhancedStatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <Card className={cn(
        'group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-default overflow-hidden relative',
        className
      )}>
        {/* Subtle gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <CardContent className="p-5 relative">
          <div className="flex items-start justify-between">
            <div className="space-y-1.5 flex-1">
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <motion.p 
                className="text-3xl font-bold tracking-tight text-foreground"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, delay: delay + 0.1 }}
              >
                {value}
              </motion.p>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
              {trend && (
                <motion.div 
                  className={cn(
                    'inline-flex items-center gap-1 text-sm font-medium px-2 py-0.5 rounded-full',
                    trend.positive 
                      ? 'bg-primary/10 text-primary' 
                      : 'bg-destructive/10 text-destructive'
                  )}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3, delay: delay + 0.2 }}
                >
                  <span>{trend.positive ? '↑' : '↓'}</span>
                  <span>{Math.abs(trend.value)}%</span>
                  <span className="text-muted-foreground font-normal">vs hier</span>
                </motion.div>
              )}
            </div>
            <motion.div 
              className={cn(
                'w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110',
                iconClassName || 'bg-primary/10 text-primary'
              )}
              whileHover={{ rotate: 5 }}
            >
              <Icon className="w-7 h-7" />
            </motion.div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
