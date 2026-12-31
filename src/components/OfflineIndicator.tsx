import { useOfflineMode } from '@/hooks/useOfflineMode';
import { WifiOff, Wifi } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function OfflineIndicator() {
  const { isOnline } = useOfflineMode();

  if (isOnline) return null;

  return (
    <div className={cn(
      "fixed bottom-20 left-1/2 -translate-x-1/2 z-50",
      "bg-destructive text-destructive-foreground",
      "px-4 py-2 rounded-full shadow-lg",
      "flex items-center gap-2 animate-slide-in"
    )}>
      <WifiOff className="w-4 h-4" />
      <span className="text-sm font-medium">Mode hors-ligne</span>
    </div>
  );
}
