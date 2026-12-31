import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function usePushNotifications() {
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    const supported = 'Notification' in window && 'serviceWorker' in navigator;
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
    }
  }, []);

  const registerServiceWorker = async () => {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', registration);
        return registration;
      } catch (error) {
        console.error('Service Worker registration failed:', error);
        return null;
      }
    }
    return null;
  };

  const requestPermission = async () => {
    if (!isSupported) {
      console.log('Push notifications not supported');
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted' && user) {
        await registerServiceWorker();
        
        // Store that user has enabled notifications
        await supabase
          .from('user_profiles')
          .update({ 
            // We'll use a JSON field in the profile or create a new table
            // For now, we'll track in localStorage
          })
          .eq('user_id', user.id);
        
        localStorage.setItem('koyi_push_enabled', 'true');
        
        // Show a test notification
        new Notification('Koyi - Notifications activées ! 🎉', {
          body: 'Tu recevras des rappels si tu oublies de pratiquer.',
          icon: '/favicon.ico'
        });
        
        return true;
      }
      
      return result === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  };

  const sendLocalNotification = (title: string, body: string) => {
    if (permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico'
      });
    }
  };

  return {
    isSupported,
    permission,
    requestPermission,
    sendLocalNotification
  };
}
