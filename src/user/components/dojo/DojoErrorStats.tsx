import { motion } from 'framer-motion';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DojoErrorStatsProps {
  errorsToReview: number;
  isLoading: boolean;
  onRefresh: () => void;
}

export function DojoErrorStats({ errorsToReview, isLoading, onRefresh }: DojoErrorStatsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="bg-card rounded-2xl border p-4 mb-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Erreurs à réviser</p>
          <p className="text-3xl font-bold text-foreground">{errorsToReview}</p>
        </div>
        <div className="flex items-center gap-2">
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          ) : (
            <Button variant="ghost" size="icon" onClick={onRefresh}>
              <RefreshCw className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>
      {errorsToReview > 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm text-amber-600 bg-amber-50 p-2 rounded-lg">
          <AlertCircle className="w-4 h-4" />
          <span>Des révisions t'attendent !</span>
        </div>
      )}
    </motion.div>
  );
}
