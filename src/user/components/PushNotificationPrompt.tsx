import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export default function PushNotificationPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const { isSupported, permission, requestPermission } = usePushNotifications();

  useEffect(() => {
    // Show prompt after 5 seconds if not already decided
    const hasDecided = localStorage.getItem('koyi_push_decided');
    
    if (isSupported && permission === 'default' && !hasDecided) {
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [isSupported, permission]);

  const handleEnable = async () => {
    await requestPermission();
    localStorage.setItem('koyi_push_decided', 'true');
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    localStorage.setItem('koyi_push_decided', 'true');
    setShowPrompt(false);
  };

  if (!isSupported || permission !== 'default') {
    return null;
  }

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.9 }}
          className="fixed bottom-24 left-4 right-4 z-50 mx-auto max-w-sm"
        >
          <div className="bg-card border border-border rounded-2xl p-4 shadow-xl">
            <button
              onClick={handleDismiss}
              className="absolute top-2 right-2 p-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-xl">
                <Bell className="w-6 h-6 text-primary" />
              </div>
              
              <div className="flex-1">
                <h3 className="font-semibold text-foreground text-sm">
                  Activer les notifications ?
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Reçois un rappel si tu oublies de pratiquer pour maintenir ta série 🔥
                </p>
              </div>
            </div>
            
            <div className="flex gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDismiss}
                className="flex-1 text-xs"
              >
                Plus tard
              </Button>
              <Button
                size="sm"
                onClick={handleEnable}
                className="flex-1 text-xs bg-primary hover:bg-primary/90"
              >
                <Bell className="w-3 h-3 mr-1" />
                Activer
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
