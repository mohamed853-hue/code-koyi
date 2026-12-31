import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import AdminDashboard from './AdminDashboard';
import { Loader2 } from 'lucide-react';

const AdminIndexPage = () => {
  const { user, isAdmin, loading } = useAdminCheck();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate('/admin/auth');
      } else if (!isAdmin) {
        navigate('/app'); // Redirect non-admins to user app
      }
    }
  }, [user, isAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !isAdmin) return null;

  return <AdminDashboard />;
};

export default AdminIndexPage;
