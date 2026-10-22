import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import AdminLayout from "../components/AdminLayout";
import "./AdminReports.css";

const toNum = (v) => parseFloat(v) || 0;
const fmt   = (v) => "R$ " + toNum(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const STATUS_LABELS = {
  pending: "Pendente", processing: "Processando", ready_for_pickup: "Pronto para retirada", shipped: "Enviado",
  delivered: "Entregue", cancelled: "Cancelado", completed: "Concluido",
};
const STATUS_COLORS = {
  pending: "#f59e0b", processing: "#3b82f6", shipped: "#8b5cf6",
  delivered: "#10b981", cancelled: "#ef4444", completed: "#10b981",
};

const IconMoney = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
  </svg>
);
const IconBox = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
);
const IconUsers = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const IconTag = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
);

export default function AdminReports() {
  const [period, setPeriod]           = useState("monthly");
  const [stats, setStats]             = useState(null);
  const [salesData, setSalesData]     = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [customers, setCustomers]     = useState([]);
  const [loading, setLoading]         = useState(true);
  const [errors, setErrors]           = useState({});

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setErrors({});
    const [statsRes, salesRes, productsRes, customersRes] = await Promise.allSettled([
      api.get("/reports/dashboard"),
      api.get("/reports/sales?groupBy=" + period),
      api.get("/reports/top-products?limit=10"),
      api.get("/reports/customers?limit=10"),
    ]);

    const extract = (r) => Array.isArray(r.value?.data) ? r.value.data : (r.value?.data?.data || []);

    if (statsRes.status === "fulfilled")    setStats(statsRes.value.data);
    else setErrors(e => ({ ...e, stats: true }));

    if (salesRes.status === "fulfilled")    setSalesData(extract(salesRes));
    else setErrors(e => ({ ...e, sales: true }));

    if (productsRes.status === "fulfilled") setTopProducts(extract(productsRes));
    else setErrors(e => ({ ...e, products: true }));

    if (customersRes.status === "fulfilled") setCustomers(extract(customersRes));
    else setErrors(e => ({ ...e, customers: true }));

    setLoading(false);
  }, [period]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const maxRevenue     = salesData.length ? Math.max(...salesData.map(s => toNum(s.totalRevenue))) : 1;
  const ordersByStatus = stats?.ordersByStatus || [];
  const totalCount     = ordersByStatus.reduce((a, b) => a + parseInt(b.count || 0), 0) || 1;

  const exportCSV = () => {
    if (!salesData.length) return;
    const rows = [
      ['Periodo', 'Pedidos', 'Receita (R$)'],
      ...salesData.map(s => [s.period || s.label || s.date || '', s.totalOrders ?? '', toNum(s.totalRevenue).toFixed(2)]),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href = url; a.download = `relatorio-vendas-${period}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Relatórios">

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="btn-admin secondary" onClick={exportCSV} disabled={!salesData.length}>
          ↓ Exportar CSV
        </button>
      </div>

      {/* KPI cards */}
      <div className="reports-kpi-grid">
        <KpiCard label="Receita Total"    value={fmt(stats?.totalRevenue)}    icon={<IconMoney />} color="#fe8917" loading={loading} />
        <KpiCard label="Total de Pedidos" value={stats?.totalOrders ?? "—"}   icon={<IconBox />}   color="#3b82f6" loading={loading} />
        <KpiCard label="Clientes"         value={stats?.totalCustomers ?? "—"} icon={<IconUsers />} color="#8b5cf6" loading={loading} />
        <KpiCard label="Produtos"         value={stats?.totalProducts ?? "—"} icon={<IconTag />}   color="#10b981" loading={loading} />
      </div>

      {/* Row 1: Sales chart + Status */}
      <div className="reports-row">

        <div className="admin-section reports-chart-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Vendas</h2>
            <div className="reports-period-tabs">
              {[["daily","Diario"],["monthly","Mensal"],["yearly","Anual"]].map(([v,l]) => (
                <button key={v} className={"period-tab" + (period === v ? " active" : "")} onClick={() => setPeriod(v)}>{l}</button>
              ))}
            </div>
          </div>
          {errors.sales ? (
            <div className="reports-error">Erro ao carregar dados de vendas.</div>
          ) : loading ? (
            <div className="reports-skeleton-bars">
              {[80,55,70,40,90,65,50,75,60,45,85,70].map((h,i) => (
                <div key={i} className="skeleton-bar" style={{ height: h + "px" }} />
              ))}
            </div>
          ) : salesData.length === 0 ? (
            <div className="reports-empty">Nenhum dado para o periodo selecionado.</div>
          ) : (
            <div className="reports-bar-chart">
              {salesData.map((sale, idx) => {
                const h     = maxRevenue > 0 ? Math.round((toNum(sale.totalRevenue) / maxRevenue) * 120) : 4;
                const label = formatPeriodLabel(sale.date, period);
                return (
                  <div key={idx} className="bar-col" title={label + " - " + fmt(sale.totalRevenue) + " (" + sale.totalOrders + " pedidos)"}>
                    <div className="bar-fill" style={{ height: Math.max(h, 4) + "px" }} />
                    <span className="bar-label">{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-section reports-status-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Status dos Pedidos</h2>
          </div>
          {loading ? (
            <div className="reports-skeleton-list">
              {[1,2,3,4].map(i => <div key={i} className="skeleton-line" style={{ height: 32, borderRadius: 8, marginBottom: 10 }} />)}
            </div>
          ) : ordersByStatus.length === 0 ? (
            <div className="reports-empty">Sem dados.</div>
          ) : (
            <div className="reports-status-list">
              {ordersByStatus.map((s, i) => {
                const pct   = Math.round((parseInt(s.count) / totalCount) * 100);
                const color = STATUS_COLORS[s.status] || "#9ca3af";
                return (
                  <div key={i} className="status-row">
                    <div className="status-row-top">
                      <div className="status-row-label">
                        <span className="status-dot" style={{ background: color }} />
                        <span>{STATUS_LABELS[s.status] || s.status}</span>
                      </div>
                      <div className="status-row-meta">
                        <span className="status-count">{s.count}</span>
                        <span className="status-pct">{pct}%</span>
                      </div>
                    </div>
                    <div className="status-bar-wrap">
                      <div className="status-bar-fill" style={{ width: pct + "%", background: color, boxShadow: "0 0 8px " + color + "88" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Top products + Top customers */}
      <div className="reports-row" style={{ marginTop: 0 }}>

        <div className="admin-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Produtos Mais Vendidos</h2>
          </div>
          {errors.products ? (
            <div className="reports-error">Erro ao carregar produtos.</div>
          ) : loading ? (
            <SkeletonTable rows={5} />
          ) : topProducts.length === 0 ? (
            <div className="reports-empty">Nenhum dado disponivel.</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr><th>#</th><th>Produto</th><th>Qtd</th><th>Receita</th></tr>
              </thead>
              <tbody>
                {topProducts.map((p, idx) => (
                  <tr key={idx}>
                    <td><span className="rank-badge">{idx + 1}</span></td>
                    <td>{p.Product?.name || "—"}</td>
                    <td>{p.totalSold}</td>
                    <td>{fmt(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Melhores Clientes</h2>
          </div>
          {errors.customers ? (
            <div className="reports-error">Erro ao carregar clientes.</div>
          ) : loading ? (
            <SkeletonTable rows={5} />
          ) : customers.length === 0 ? (
            <div className="reports-empty">Nenhum dado disponivel.</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr><th>#</th><th>Nome</th><th>Pedidos</th><th>Gasto Total</th></tr>
              </thead>
              <tbody>
                {customers.map((c, idx) => (
                  <tr key={idx}>
                    <td><span className="rank-badge">{idx + 1}</span></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name || "—"}</div>
                      <div style={{ fontSize: 11, color: "#9ca3af" }}>{c.email}</div>
                    </td>
                    <td>{c.totalOrders || 0}</td>
                    <td>{fmt(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </AdminLayout>
  );
}

function KpiCard({ label, value, icon, color, loading }) {
  return (
    <div className="kpi-card" style={{ borderTopColor: color }}>
      <div className="kpi-icon" style={{ background: color + "18", color }}>{icon}</div>
      <div className="kpi-body">
        <div className="kpi-label">{label}</div>
        {loading
          ? <div className="kpi-skeleton" />
          : <div className="kpi-value">{value}</div>
        }
      </div>
    </div>
  );
}

function SkeletonTable({ rows }) {
  return (
    <div style={{ padding: "12px 16px" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: 12, marginBottom: 12 }}>
          <div className="skeleton-line" style={{ width: 28, height: 16, borderRadius: 6 }} />
          <div className="skeleton-line" style={{ flex: 1, height: 16, borderRadius: 6 }} />
          <div className="skeleton-line" style={{ width: 50, height: 16, borderRadius: 6 }} />
          <div className="skeleton-line" style={{ width: 80, height: 16, borderRadius: 6 }} />
        </div>
      ))}
    </div>
  );
}

function formatPeriodLabel(date, period) {
  if (!date) return "";
  if (period === "monthly") {
    const [y, m] = date.split("-");
    return (MONTHS[parseInt(m) - 1] || m) + " " + (y ? y.slice(2) : "");
  }
  if (period === "yearly") return date;
  const p = date.split("-");
  return p.length === 3 ? p[2] + "/" + p[1] : date;
}
