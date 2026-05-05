import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { StoreSettingsProvider } from './context/StoreSettingsContext';
import Header from './components/Header';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import WhatsAppWidget from './components/WhatsAppWidget';
import MobileTopBar from './components/MobileTopBar';
import MobileBottomNav from './components/MobileBottomNav';
import MobileDrawer from './components/MobileDrawer';
import useIsMobile from './utils/useIsMobile';

// Pages
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import Profile from './pages/Profile';
import MyOrders from './pages/MyOrders';
import OrderDetail from './pages/OrderDetail';
import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import AdminOrders from './pages/AdminOrders';
import AdminReports from './pages/AdminReports';
import AdminCategories from './pages/AdminCategories';
import AdminCustomers from './pages/AdminCustomers';
import AdminCoupons from './pages/AdminCoupons';
import AdminShipping from './pages/AdminShipping';
import AdminSettings from './pages/AdminSettings';
import AdminStock from './pages/AdminStock';
import AdminBanners from './pages/AdminBanners';
import AdminReviews from './pages/AdminReviews';
import AdminActivity from './pages/AdminActivity';
import AdminManagers from './pages/AdminManagers';
import SobreNos from './pages/SobreNos';
import OrderConfirmation from './pages/OrderConfirmation';

const PrivateRoute = ({ children, requiredRole = null }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!user || !user.id) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" />;
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Home />} />
      <Route path="/home" element={<Home />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:id" element={<ProductDetail />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/sobre" element={<SobreNos />} />
      <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
      <Route path="/checkout" element={<PrivateRoute><Checkout /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="/my-orders" element={<PrivateRoute><MyOrders /></PrivateRoute>} />
      <Route path="/orders/:id" element={<PrivateRoute><OrderDetail /></PrivateRoute>} />
      {/* Admin routes */}
      <Route path="/admin" element={<PrivateRoute requiredRole="admin"><AdminDashboard /></PrivateRoute>} />
      <Route path="/admin/products" element={<PrivateRoute requiredRole="admin"><AdminProducts /></PrivateRoute>} />
      <Route path="/admin/orders" element={<PrivateRoute requiredRole="admin"><AdminOrders /></PrivateRoute>} />
      <Route path="/admin/reports" element={<PrivateRoute requiredRole="admin"><AdminReports /></PrivateRoute>} />
      <Route path="/admin/categories" element={<PrivateRoute requiredRole="admin"><AdminCategories /></PrivateRoute>} />
      <Route path="/admin/customers" element={<PrivateRoute requiredRole="admin"><AdminCustomers /></PrivateRoute>} />
      <Route path="/admin/coupons" element={<PrivateRoute requiredRole="admin"><AdminCoupons /></PrivateRoute>} />
      <Route path="/admin/shipping" element={<PrivateRoute requiredRole="admin"><AdminShipping /></PrivateRoute>} />
      <Route path="/admin/stock" element={<PrivateRoute requiredRole="admin"><AdminStock /></PrivateRoute>} />
      <Route path="/admin/banners" element={<PrivateRoute requiredRole="admin"><AdminBanners /></PrivateRoute>} />
      <Route path="/admin/reviews" element={<PrivateRoute requiredRole="admin"><AdminReviews /></PrivateRoute>} />
      <Route path="/admin/settings" element={<PrivateRoute requiredRole="admin"><AdminSettings /></PrivateRoute>} />
      <Route path="/admin/managers" element={<PrivateRoute requiredRole="admin"><AdminManagers /></PrivateRoute>} />
      <Route path="/admin/activity" element={<PrivateRoute requiredRole="admin"><AdminActivity /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

function AppShell() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  const isMobile = useIsMobile();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {!isAdmin && (
        isMobile ? (
          <>
            <MobileTopBar onMenuClick={() => setIsDrawerOpen(true)} />
            <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
          </>
        ) : (
          <Header />
        )
      )}
      <main className={`main-content${isAdmin ? ' main-content--admin' : ''}${(!isAdmin && isMobile) ? ' main-content--mobile' : ''}`}>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </main>
      {!isAdmin && !isMobile && <Footer />}
      {!isAdmin && isMobile && <MobileBottomNav />}
      {!isAdmin && <WhatsAppWidget />}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <CartProvider>
          <StoreSettingsProvider>
            <AppShell />
          </StoreSettingsProvider>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}
