import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

const STATUS_LABELS = {
  pending: 'Pendente', processing: 'Processando', ready_for_pickup: 'Pronto para retirada', shipped: 'Enviado',
  delivered: 'Entregue', cancelled: 'Cancelado',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [dashRes, ordersRes, topRes] = await Promise.allSettled([
        api.get('/reports/dashboard'),
        api.get('/orders?limit=5'),
        api.get('/reports/top-products?limit=5'),
      ]);

      if (dashRes.status === 'fulfilled') setStats(dashRes.value.data);
      if (ordersRes.status === 'fulfilled') {
        const d = ordersRes.value.data?.data || ordersRes.value.data || [];
        setRecentOrders(Array.isArray(d) ? d.slice(0, 5) : []);
      }
      if (topRes.status === 'fulfilled') {
        setTopProducts(topRes.value.data?.data || topRes.value.data || []);
      }

      setLoading(false);
    })();
  }, []);

  const fmt = (n) => `R$ ${Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  const quickActions = [
    { to: '/admin/products', label: 'Novo Produto', tone: 'primary', icon: 'product' },
    { to: '/admin/categories', label: 'Gerenciar Categorias', tone: 'secondary', icon: 'category' },
    { to: '/admin/coupons', label: 'Gerenciar Cupons', tone: 'secondary', icon: 'coupon' },
    { to: '/admin/customers', label: 'Ver Clientes', tone: 'secondary', icon: 'customer' },
    { to: '/admin/reports', label: 'Relatórios', tone: 'secondary', icon: 'report' },
  ];

  const renderQuickActionIcon = (icon) => {
    switch (icon) {
      case 'product':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 21V11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M5 7l7 4 7-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'category':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="13" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="13" y="13" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        );
      case 'coupon':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 8h12a2 2 0 012 2v1a2 2 0 010 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2v-1a2 2 0 010-4v-1a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M9.5 9.5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="14.5" cy="10" r="0.8" fill="currentColor" />
            <circle cx="14.5" cy="14" r="0.8" fill="currentColor" />
          </svg>
        );
      case 'customer':
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
            <path d="M5 19c1.4-2.6 3.8-4 7-4s5.6 1.4 7 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
      case 'report':
      default:
        return (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 4h8l4 4v12H7a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M15 4v4h4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M9 13h6M9 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
    }
  };

  if (loading) return (
    <AdminLayout title="Painel">
      <div className="admin-loading"><div className="admin-spinner"></div></div>
    </AdminLayout>
  );

  return (
    <AdminLayout title="Painel">
      {/* Stats */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <span className="admin-stat-label">Total de Pedidos</span>
          <span className="admin-stat-value">{stats?.totalOrders || 0}</span>
          <span className="admin-stat-sub">todos os tempos</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Receita Total</span>
          <span className="admin-stat-value" style={{ fontSize: '26px' }}>{fmt(stats?.totalRevenue)}</span>
          <span className="admin-stat-sub">todos os tempos</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Clientes</span>
          <span className="admin-stat-value">{stats?.totalCustomers || 0}</span>
          <span className="admin-stat-sub">cadastrados</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Produtos</span>
          <span className="admin-stat-value">{stats?.totalProducts || 0}</span>
          <span className="admin-stat-sub">no catálogo</span>
        </div>
      </div>

      {/* Pedidos recentes — full width */}
      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Pedidos Recentes</h2>
          <Link to="/admin/orders" className="btn-admin secondary sm">Ver todos →</Link>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af', padding: '40px' }}>Nenhum pedido ainda</td></tr>
              ) : recentOrders.map(o => (
                <tr key={o.id}>
                  <td><strong>#{o.orderNumber || o.id}</strong></td>
                  <td>{o.User?.name || 'N/A'}</td>
                  <td>{fmt(o.totalPrice)}</td>
                  <td><span className={`status-badge ${o.status}`}>{STATUS_LABELS[o.status] || o.status}</span></td>
                  <td>{o.createdAt ? new Date(o.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom grid — 2 colunas */}
      <div className="admin-dashboard-bottom-grid">
        {/* Top produtos */}
        <div className="admin-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Produtos Mais Vendidos</h2>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>#</th><th>Produto</th><th>Vendidos</th></tr></thead>
              <tbody>
                {(Array.isArray(topProducts) ? topProducts : []).slice(0, 5).map((p, i) => (
                  <tr key={p.id || i}>
                    <td style={{ color: '#9ca3af', fontWeight: 700 }}>{i + 1}</td>
                    <td>{p.name || p.productName || 'N/A'}</td>
                    <td><strong>{p.totalSold || p.sold || 0}</strong></td>
                  </tr>
                ))}
                {topProducts.length === 0 && (
                  <tr><td colSpan={3} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sem dados ainda</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ações rápidas */}
        <div className="admin-section admin-quick-actions">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Ações Rápidas</h2>
          </div>
          <div className="admin-quick-actions-list">
            {quickActions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className={`btn-admin ${action.tone} admin-quick-action-btn`}
              >
                <span className="admin-quick-action-left">
                  <span className={`admin-quick-action-icon ${action.tone}`} aria-hidden="true">{renderQuickActionIcon(action.icon)}</span>
                  <span className="admin-quick-action-label">{action.label}</span>
                </span>
                <span className="admin-quick-action-arrow" aria-hidden="true">&gt;</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
