import { useState, useEffect } from 'react';
import { ClipboardText, Printer, X } from '@phosphor-icons/react';
import { toast } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { printInvoice } from '../components/PrintInvoice';

const STATUS_OPTIONS = [
  { value: 'pending',    label: 'Pendente' },
  { value: 'processing', label: 'Processando' },
  { value: 'shipped',    label: 'Enviado' },
  { value: 'delivered',  label: 'Entregue' },
  { value: 'cancelled',  label: 'Cancelado' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending',   label: 'Pendente' },
  { value: 'completed', label: 'Pago' },
  { value: 'failed',    label: 'Falhou' },
];

const fmt = (n) => `R$ ${Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export default function AdminOrders() {
  const [orders, setOrders]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [search, setSearch]         = useState('');
  const [filterStatus, setFilter]   = useState('');
  const [detailOrder, setDetail]    = useState(null);
  const [statusModal, setStatusModal] = useState(null); // { order, newStatus }
  const [tracking, setTracking]     = useState({ trackingNumber: '', carrier: '', estimatedDelivery: '' });
  const [saving, setSaving]         = useState(false);
  const [trackingEdit, setTrackingEdit] = useState(null); // { trackingCode, trackingUrl, notes }
  const [trackingSaving, setTrackingSaving] = useState(false);

  useEffect(() => { fetchOrders(); }, []);

  const openDetail = (order) => {
    setDetail(order);
    setTrackingEdit({ trackingCode: order.trackingCode || '', trackingUrl: order.trackingUrl || '', notes: order.notes || '' });
  };

  const saveTracking = async () => {
    if (!detailOrder) return;
    setTrackingSaving(true);
    try {
      await api.put(`/orders/${detailOrder.id}/tracking`, trackingEdit);
      const updated = { ...detailOrder, ...trackingEdit };
      setDetail(updated);
      setOrders(os => os.map(o => o.id === detailOrder.id ? updated : o));
    } catch (err) { toast.error(mensagemDeErro(err, 'Não foi possível salvar.')); }
    finally { setTrackingSaving(false); }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true); setError(null);
      const res = await api.get('/orders');
      const data = res.data?.data || res.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao carregar pedidos');
    } finally {
      setLoading(false);
    }
  };

  const openStatusModal = (order, newStatus) => {
    setTracking({ trackingNumber: order.trackingNumber || '', carrier: order.carrier || '', estimatedDelivery: '' });
    setStatusModal({ order, newStatus });
  };

  const confirmStatus = async () => {
    if (!statusModal) return;
    setSaving(true);
    try {
      const body = { status: statusModal.newStatus };
      if (statusModal.newStatus === 'shipped') Object.assign(body, tracking);
      await api.put(`/orders/${statusModal.order.id}/status`, body);
      setStatusModal(null);
      fetchOrders();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o pedido.'));
    } finally {
      setSaving(false);
    }
  };

  const updatePaymentStatus = async (order, paymentStatus) => {
    try {
      await api.put(`/orders/${order.id}/payment-status`, { paymentStatus });
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, paymentStatus } : o));
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o pedido.'));
    }
  };

  const filtered = orders.filter(o => {
    const q = search.toLowerCase();
    const matchSearch = !q || (o.orderNumber || String(o.id)).includes(q) || (o.User?.name || '').toLowerCase().includes(q);
    const matchStatus = !filterStatus || o.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <AdminLayout title="Gerenciar Pedidos">
      {error && <div className="admin-error">{error} <button onClick={fetchOrders} className="btn-admin secondary sm" style={{ marginLeft: 8 }}>Tentar novamente</button></div>}

      <div className="admin-section">
        <div className="admin-filter-bar">
          <input className="admin-search" placeholder="Buscar por # pedido ou cliente..." value={search} onChange={e => setSearch(e.target.value)} />
          <select className="admin-input" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilter(e.target.value)}>
            <option value="">Todos os status</option>
            {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button className="btn-admin secondary sm" onClick={fetchOrders}>↻ Atualizar</button>
        </div>

        {loading ? (
          <div className="admin-loading"><div className="admin-spinner"></div></div>
        ) : filtered.length === 0 ? (
          <div className="admin-empty"><div className="admin-empty-icon"><ClipboardText aria-hidden="true" /></div><p>Nenhum pedido encontrado</p></div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Pgto</th>
                  <th>Status</th>
                  <th>Data</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(order => (
                  <tr key={order.id}>
                    <td><strong>#{order.orderNumber || order.id}</strong></td>
                    <td>
                      <div>{order.User?.name || 'N/A'}</div>
                      <div style={{ color: '#9ca3af', fontSize: '11px' }}>{order.User?.email}</div>
                    </td>
                    <td>{fmt(order.totalPrice)}</td>
                    <td>
                      <select
                        className={`status-badge-select pay-${order.paymentStatus === 'completed' ? 'completed' : order.paymentStatus === 'failed' ? 'failed' : 'pending'}`}
                        value={order.paymentStatus || 'pending'}
                        onChange={e => updatePaymentStatus(order, e.target.value)}
                      >
                        {PAYMENT_STATUS_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        className="admin-input"
                        style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
                        value={order.status || 'pending'}
                        onChange={e => openStatusModal(order, e.target.value)}
                      >
                        {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-admin secondary sm" onClick={() => openDetail(order)}>Ver detalhes</button>
                        <button className="btn-admin primary sm" onClick={() => printInvoice(order)} title="Imprimir comprovante" aria-label="Imprimir comprovante"><Printer aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ padding: '10px 20px', color: '#9ca3af', fontSize: '12px' }}>{filtered.length} pedido(s)</div>
      </div>

      {/* Detail modal */}
      {detailOrder && (
        <div className="admin-modal-overlay" onClick={() => setDetail(null)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Pedido #{detailOrder.orderNumber || detailOrder.id}</h3>
              <button className="admin-modal-close" onClick={() => setDetail(null)} aria-label="Fechar"><X aria-hidden="true" /></button>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div><strong>Cliente:</strong><br />{detailOrder.User?.name}<br /><span style={{ color: '#6b7280', fontSize: '13px' }}>{detailOrder.User?.email}</span></div>
                <div><strong>Status:</strong><br /><span className={`status-badge ${detailOrder.status}`}>{STATUS_OPTIONS.find(s => s.value === detailOrder.status)?.label || detailOrder.status}</span></div>
                <div><strong>Total:</strong><br />{fmt(detailOrder.totalPrice)}</div>
                <div><strong>Data:</strong><br />{detailOrder.createdAt ? new Date(detailOrder.createdAt).toLocaleString('pt-BR') : 'N/A'}</div>
                {detailOrder.trackingNumber && <div><strong>Rastreio:</strong><br />{detailOrder.carrier} - {detailOrder.trackingNumber}</div>}
              </div>
              <strong>Itens:</strong>
              <table className="admin-table" style={{ marginTop: 8 }}>
                <thead><tr><th>Produto</th><th>Qtd</th><th>Preço Unit.</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {(detailOrder.OrderItems || detailOrder.items || []).map((item, i) => (
                    <tr key={i}>
                      <td>{item.Product?.name || item.productName || item.name}</td>
                      <td>{item.quantity}</td>
                      <td>{fmt(item.price)}</td>
                      <td>{fmt(Number(item.price) * Number(item.quantity))}</td>
                    </tr>
                  ))}
                  {!(detailOrder.OrderItems || detailOrder.items || []).length && (
                    <tr><td colSpan={4} style={{ color: '#9ca3af', textAlign: 'center' }}>Sem itens</td></tr>
                  )}
                </tbody>
              </table>
              {/* Tracking / rastreamento */}
              {trackingEdit && (
                <div style={{ marginTop: 20, padding: '14px 16px', background: '#f9fafb', borderRadius: 8 }}>
                  <strong style={{ fontSize: 14, color: '#374151' }}>Rastreamento do Pedido</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                    <div>
                      <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 600 }}>Código de rastreio</label>
                      <input className="admin-input" style={{ width: '100%', marginTop: 4 }} value={trackingEdit.trackingCode} onChange={e => setTrackingEdit(t => ({ ...t, trackingCode: e.target.value }))} placeholder="Ex: BR123456789BR" />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 600 }}>URL de rastreio</label>
                      <input className="admin-input" style={{ width: '100%', marginTop: 4 }} value={trackingEdit.trackingUrl} onChange={e => setTrackingEdit(t => ({ ...t, trackingUrl: e.target.value }))} placeholder="https://rastreamento.correios.com.br/..." />
                    </div>
                    <div style={{ gridColumn: '1/-1' }}>
                      <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 600 }}>Observações</label>
                      <textarea className="admin-input" style={{ width: '100%', marginTop: 4, resize: 'vertical', minHeight: 60 }} value={trackingEdit.notes} onChange={e => setTrackingEdit(t => ({ ...t, notes: e.target.value }))} placeholder="Notas internas..." />
                    </div>
                  </div>
                  <button className="btn-admin primary sm" style={{ marginTop: 10 }} onClick={saveTracking} disabled={trackingSaving}>
                    {trackingSaving ? 'Salvando...' : 'Salvar rastreamento'}
                  </button>
                </div>
              )}
            </div>
            <div className="admin-modal-footer">
              <button className="btn-admin secondary" onClick={() => setDetail(null)}>Fechar</button>
              <button className="btn-admin primary" onClick={() => printInvoice(detailOrder)}><Printer aria-hidden="true" /> Imprimir ou salvar PDF</button>
            </div>
          </div>
        </div>
      )}

      {/* Status change modal */}
      {statusModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: 440 }}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Alterar status do pedido</h3>
              <button className="admin-modal-close" onClick={() => setStatusModal(null)} aria-label="Fechar"><X aria-hidden="true" /></button>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <p style={{ margin: '0 0 12px', color: '#374151' }}>
                Pedido <strong>#{statusModal.order.orderNumber || statusModal.order.id}</strong> → <strong>{STATUS_OPTIONS.find(s => s.value === statusModal.newStatus)?.label}</strong>
              </p>
              {statusModal.newStatus === 'shipped' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">Código de rastreio</label>
                    <input className="admin-input" placeholder="Ex: BR123456789BR" value={tracking.trackingNumber} onChange={e => setTracking(t => ({ ...t, trackingNumber: e.target.value }))} />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Transportadora</label>
                    <input className="admin-input" placeholder="Ex: Correios, Jadlog..." value={tracking.carrier} onChange={e => setTracking(t => ({ ...t, carrier: e.target.value }))} />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Previsão de entrega</label>
                    <input className="admin-input" type="date" value={tracking.estimatedDelivery} onChange={e => setTracking(t => ({ ...t, estimatedDelivery: e.target.value }))} />
                  </div>
                </div>
              )}
              {statusModal.newStatus === 'cancelled' && (
                <p style={{ color: '#dc2626', fontSize: '13px', background: '#fef2f2', padding: '10px', borderRadius: '8px' }}>
                  O cliente receberá um e-mail de cancelamento.
                </p>
              )}
            </div>
            <div className="admin-modal-footer">
              <button className="btn-admin secondary" onClick={() => setStatusModal(null)}>Cancelar</button>
              <button className="btn-admin primary" onClick={confirmStatus} disabled={saving}>{saving ? 'Salvando...' : 'Confirmar'}</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

