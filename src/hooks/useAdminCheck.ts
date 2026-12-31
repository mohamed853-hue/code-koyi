import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useAdminCheck() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkAdminRole = async () => {
      setLoading(true);
      if (!user) {
        setIsAdmin(false);
        setCheckedUserId(null);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin',
        });

        if (error) throw error;
        if (active) setIsAdmin(data);
      } catch (error) {
        console.error('Unable to verify the administrator role:', error);
        if (active) setIsAdmin(false);
      } finally {
        if (active) {
          setCheckedUserId(user.id);
          setLoading(false);
        }
      }
    };

    if (!authLoading) {
      void checkAdminRole();
    }

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  return {
    isAdmin,
    loading: authLoading || loading || (!!user && checkedUserId !== user.id),
    user,
  };
}
