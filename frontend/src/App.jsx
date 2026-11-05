import { useEffect, useRef, useState, lazy, Suspense } from 'react';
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
import useIsMobile from './utils/useIsMobile';
// Import direto, nao pelo index de components/ui: o index puxaria todos os
// componentes base (e o CSS deles) para o pacote inicial.
import Toaster from './components/ui/Toaster';
import TopProgress from './components/TopProgress';
import { RouteSkeleton } from './components/PageSkeletons';

// Fora do pacote inicial: o menu lateral so existe no celular, e a janela de
// confirmacao (com Modal e Button) so aparece quando alguem confirma algo.
// Os dois montam logo depois, num chunk proprio, sem atrasar a primeira
// pintura.
const MobileDrawer = lazy(() => import('./components/MobileDrawer'));
const ConfirmHost = lazy(() => import('./components/ui/ConfirmHost'));

// Página inicial — eager para first-paint imediato
import Home from './pages/Home';

// Demais páginas — lazy para reduzir bundle inicial
const Products        = lazy(() => import('./pages/Products'));
const ProductDetail   = lazy(() => import('./pages/ProductDetail'));
const Cart            = lazy(() => import('./pages/Cart'));
const Checkout        = lazy(() => import('./pages/Checkout'));
const Login           = lazy(() => import('./pages/Login'));
const Register        = lazy(() => import('./pages/Register'));
const ForgotPassword  = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword   = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail     = lazy(() => import('./pages/VerifyEmail'));
const Profile         = lazy(() => import('./pages/Profile'));
const MyOrders        = lazy(() => import('./pages/MyOrders'));
const OrderDetail     = lazy(() => import('./pages/OrderDetail'));
const SobreNos        = lazy(() => import('./pages/SobreNos'));
const PoliticaPrivacidade = lazy(() => import('./pages/PoliticaPrivacidade'));
const TermosDeUso         = lazy(() => import('./pages/TermosDeUso'));
const PoliticaCookies     = lazy(() => import('./pages/PoliticaCookies'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'));
const NotFound          = lazy(() => import('./pages/NotFound'));

// Admin — nunca carregados por usuários comuns
const AdminDashboard  = lazy(() => import('./pages/AdminDashboard'));
const AdminProducts   = lazy(() => import('./pages/AdminProducts'));
const AdminOrders     = lazy(() => import('./pages/AdminOrders'));
const AdminReports    = lazy(() => import('./pages/AdminReports'));
const AdminCategories = lazy(() => import('./pages/AdminCategories'));
const AdminCustomers  = lazy(() => import('./pages/AdminCustomers'));
const AdminCoupons    = lazy(() => import('./pages/AdminCoupons'));
const AdminShipping   = lazy(() => import('./pages/AdminShipping'));
const AdminSettings   = lazy(() => import('./pages/AdminSettings'));
const AdminStock      = lazy(() => import('./pages/AdminStock'));
const AdminBanners    = lazy(() => import('./pages/AdminBanners'));
const AdminReviews    = lazy(() => import('./pages/AdminReviews'));
const AdminActivity   = lazy(() => import('./pages/AdminActivity'));
const AdminManagers   = lazy(() => import('./pages/AdminManagers'));
const AdminUI         = lazy(() => import('./pages/AdminUI'));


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
    <Suspense fallback={<RouteSkeleton />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/produto/:slug" element={<ProductDetail />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/sobre" element={<SobreNos />} />

        {/* Páginas legais */}
        <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />
        <Route path="/termos-de-uso" element={<TermosDeUso />} />
        <Route path="/politica-de-cookies" element={<PoliticaCookies />} />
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
        <Route path="/admin/ui" element={<PrivateRoute requiredRole="admin"><AdminUI /></PrivateRoute>} />
        {/* Antes: <Navigate to="/" />. Quem seguia um link quebrado caia na
            home sem entender o que houve, e o Google via soft-404. O servidor
            responde 404 para estes caminhos; a SPA mostra para onde ir. */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

function AppShell() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  const isMobile = useIsMobile();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const mainRef = useRef(null);
  const primeiraRota = useRef(true);

  // Troca de pagina na SPA: volta ao topo e leva o foco ao conteudo novo.
  // Sem isso o foco ficava no link clicado (que ja nem existe na pagina
  // nova) e o leitor de tela nao percebia que a pagina mudou. Na primeira
  // carga o foco fica onde o navegador poe.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (primeiraRota.current) {
      primeiraRota.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <TopProgress />
      {!isAdmin && (
        isMobile ? (
          <>
            <MobileTopBar onMenuClick={() => setIsDrawerOpen(true)} />
            <Suspense fallback={null}>
              <MobileDrawer
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                onOpen={() => setIsDrawerOpen(true)}
              />
            </Suspense>
          </>
        ) : (
          <Header />
        )
      )}
      <main id="conteudo" ref={mainRef} tabIndex={-1} className={`main-content${isAdmin ? ' main-content--admin' : ''}${(!isAdmin && isMobile) ? ' main-content--mobile' : ''}`}>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </main>
      {/* Rodapé também no celular: é onde ficam as páginas legais e os
          dados da empresa. */}
      {!isAdmin && <Footer />}
      {!isAdmin && isMobile && <MobileBottomNav />}
      {!isAdmin && <WhatsAppWidget />}
      {/* Avisos da loja e do painel (components/ui/feedback). A confirmacao do
          painel e desenhada pelo AdminLayout: dois hosts responderiam a mesma pergunta. */}
      <Toaster />
      {!isAdmin && <Suspense fallback={null}><ConfirmHost /></Suspense>}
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
