import { RouterProvider, useRouter } from '@/lib/router';
import { AuthProvider, useAuth } from '@/lib/auth';
import { CartProvider } from '@/lib/cart';
import { ToastProvider } from '@/components/Toast';
import { PublicLayout } from '@/components/Layout';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { ShopPage } from '@/pages/ShopPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { ContactPage } from '@/pages/ContactPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage, OrderConfirmationPage } from '@/pages/CheckoutPage';
import { CustomerDashboard } from '@/pages/CustomerDashboard';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { AdminDashboard, adminNavItems } from '@/pages/admin/AdminDashboard';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminInventoryPage } from '@/pages/admin/AdminInventoryPage';
import { AdminCropsPage } from '@/pages/admin/AdminCropsPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminSensorsPage } from '@/pages/admin/AdminSensorsPage';
import { AdminAlertsPage } from '@/pages/admin/AdminAlertsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { StaffDashboard, staffNavItems } from '@/pages/StaffDashboard';
import { DashboardLayout } from '@/components/Dashboard';
import { Sprout, Activity, AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: string[] }) {
  const { profile, loading } = useAuth();
  const { navigate } = useRouter();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-gray-400">Loading...</div></div>;
  }

  if (!profile) {
    navigate('/login');
    return null;
  }

  if (roles && !roles.includes(profile.role)) {
    navigate('/');
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { path } = useRouter();
  const { profile, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-gray-400">Loading...</div></div>;
  }

  // Auth pages (no layout)
  if (path === '/login') return <LoginPage />;
  if (path === '/register') return <RegisterPage />;
  if (path === '/forgot-password') return <ForgotPasswordPage />;

  // Admin routes
  if (path === '/admin') return <ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>;
  if (path === '/admin/orders') return <ProtectedRoute roles={['admin']}><AdminOrdersPage /></ProtectedRoute>;
  if (path === '/admin/products') return <ProtectedRoute roles={['admin']}><AdminProductsPage /></ProtectedRoute>;
  if (path === '/admin/inventory') return <ProtectedRoute roles={['admin']}><AdminInventoryPage /></ProtectedRoute>;
  if (path === '/admin/crops') return <ProtectedRoute roles={['admin']}><AdminCropsPage /></ProtectedRoute>;
  if (path === '/admin/customers') return <ProtectedRoute roles={['admin']}><AdminCustomersPage /></ProtectedRoute>;
  if (path === '/admin/sensors') return <ProtectedRoute roles={['admin']}><AdminSensorsPage /></ProtectedRoute>;
  if (path === '/admin/alerts') return <ProtectedRoute roles={['admin']}><AdminAlertsPage /></ProtectedRoute>;
  if (path === '/admin/reports') return <ProtectedRoute roles={['admin']}><AdminReportsPage /></ProtectedRoute>;

  // Staff routes
  if (path === '/staff') return <ProtectedRoute roles={['staff', 'admin']}><StaffDashboard /></ProtectedRoute>;
  if (path === '/staff/crops') return <ProtectedRoute roles={['staff', 'admin']}><StaffDashboard /></ProtectedRoute>;
  if (path === '/staff/readings') return <ProtectedRoute roles={['staff', 'admin']}><StaffDashboard /></ProtectedRoute>;
  if (path === '/staff/alerts') return <ProtectedRoute roles={['staff', 'admin']}><StaffDashboard /></ProtectedRoute>;

  // Customer routes
  if (path === '/account' || path === '/account/profile') return <ProtectedRoute><PublicLayout><CustomerDashboard /></PublicLayout></ProtectedRoute>;
  if (path === '/account/orders') return <ProtectedRoute><PublicLayout><CustomerDashboard /></PublicLayout></ProtectedRoute>;
  if (path === '/account/notifications') return <ProtectedRoute><PublicLayout><CustomerDashboard /></PublicLayout></ProtectedRoute>;
  if (path.startsWith('/order/')) return <ProtectedRoute><PublicLayout><OrderDetailPage orderId={path.split('/')[2]} /></PublicLayout></ProtectedRoute>;
  if (path.startsWith('/order-confirmation/')) return <PublicLayout><OrderConfirmationPage orderId={path.split('/')[2]} /></PublicLayout>;

  // Public pages
  if (path === '/') return <PublicLayout><HomePage /></PublicLayout>;
  if (path === '/about') return <PublicLayout><AboutPage /></PublicLayout>;
  if (path === '/shop') return <PublicLayout><ShopPage /></PublicLayout>;
  if (path.startsWith('/product/')) return <PublicLayout><ProductDetailPage productId={path.split('/')[2]} /></PublicLayout>;
  if (path === '/contact') return <PublicLayout><ContactPage /></PublicLayout>;
  if (path === '/cart') return <PublicLayout><CartPage /></PublicLayout>;
  if (path === '/checkout') return <ProtectedRoute><PublicLayout><CheckoutPage /></PublicLayout></ProtectedRoute>;

  // 404
  return <PublicLayout><div className="max-w-3xl mx-auto px-4 py-16 text-center"><h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Page Not Found</h1><p className="text-gray-500 mb-6">The page you're looking for doesn't exist.</p><a href="#/" className="btn-primary">Go Home</a></div></PublicLayout>;
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
