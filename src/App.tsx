import { Loader2 } from 'lucide-react';
import { AdminAuthProvider, useAdminAuth } from '@/hooks/useAdminAuth';
import { AdminLoginPage } from '@/components/pages/AdminLoginPage';
import { SaaSAdminPage } from '@/components/pages/SaaSAdminPage';

function AdminAppShell() {
  const { isAuthenticated, loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Loader2 className="w-8 h-8 animate-spin text-lavender-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginPage />;
  }

  return <SaaSAdminPage />;
}

export default function App() {
  return (
    <AdminAuthProvider>
      <AdminAppShell />
    </AdminAuthProvider>
  );
}
