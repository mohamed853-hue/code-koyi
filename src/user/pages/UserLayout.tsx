import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { GameProvider } from '@/contexts/GameContext';
import { useAuth } from '@/hooks/useAuth';
import { Loader2 } from 'lucide-react';
import PushNotificationPrompt from '@/user/components/PushNotificationPrompt';
import { supabase } from '@/integrations/supabase/client';

export default function UserLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [syncingPrefs, setSyncingPrefs] = useState(false);

  // Public routes that don't require authentication
  const publicRoutes = ['/app', '/app/auth'];
  const isPublicRoute = publicRoutes.includes(location.pathname);

  // Sync localStorage with user's actual preferences from database
  useEffect(() => {
    const syncUserPreferences = async () => {
      if (!user) {
        // Clear localStorage when no user is logged in
        localStorage.removeItem('koyi_source_lang');
        localStorage.removeItem('koyi_target_lang');
        localStorage.removeItem('koyi_level');
        localStorage.removeItem('koyi_user_id');
        return;
      }

      // Check if localStorage belongs to current user
      const storedUserId = localStorage.getItem('koyi_user_id');
      
      if (storedUserId !== user.id) {
        setSyncingPrefs(true);
        
        // Different user - fetch their preferences from database
        const { data } = await supabase
          .from('user_language_preferences')
          .select('source_language, target_language, level')
          .eq('user_id', user.id)
          .limit(1);

        if (data && data.length > 0) {
          const pref = data[0];
          localStorage.setItem('koyi_source_lang', pref.source_language);
          localStorage.setItem('koyi_target_lang', pref.target_language);
          localStorage.setItem('koyi_level', pref.level || 'débutant');
          localStorage.setItem('koyi_user_id', user.id);
        } else {
          // No preferences - clear and let them select
          localStorage.removeItem('koyi_source_lang');
          localStorage.removeItem('koyi_target_lang');
          localStorage.removeItem('koyi_level');
          localStorage.setItem('koyi_user_id', user.id);
        }
        
        setSyncingPrefs(false);
      }
    };

    syncUserPreferences();
  }, [user]);

  if (loading || syncingPrefs) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // If not authenticated and trying to access protected route
  if (!user && !isPublicRoute) {
    return <Navigate to="/app" replace />;
  }

  // If authenticated and on auth page, redirect to welcome or home
  if (user && location.pathname === '/app') {
    const hasLanguagePrefs = localStorage.getItem('koyi_target_lang');
    if (hasLanguagePrefs) {
      return <Navigate to="/app/home" replace />;
    } else {
      return <Navigate to="/app/welcome" replace />;
    }
  }

  return (
    <GameProvider>
      <Outlet />
      <PushNotificationPrompt />
    </GameProvider>
  );
}
