import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

const FILTER_OPTS = [['', 'Todos'], ['low', 'Estoque Baixo (1-5)'], ['out', 'Sem Estoque']];

export default function AdminStock() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [filter, setFilter]   = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null); // product obj
  const [form, setForm]       = useState({ type: 'in', quantity: '', reason: '' });
  const [saving, setSaving]   = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError]     = useState('');
  const [tab, setTab]         = useState('stock'); // 'stock' | 'movements'

  // useCallback porque as duas também são chamadas fora do efeito (depois de
  // um ajuste e no botão Atualizar) e o efeito precisa delas como dependência.
  const fetchStock = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/stock' + (filter ? `?filter=${filter}` : ''));
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filter]);

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/stock/movements?limit=50');
      setMovements(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStock(); }, [fetchStock]);
  useEffect(() => { if (tab === 'movements') fetchMovements(); }, [tab, fetchMovements]);

  const openAdjust = (p) => { setModal(p); setForm({ type: 'in', quantity: '', reason: '' }); setError(''); };
  const closeModal = () => setModal(null);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!form.quantity) { setError('Informe a quantidade'); return; }
    setSaving(true); setError('');
    try {
      await api.post('/stock/adjust', { productId: modal.id, type: form.type, quantity: parseInt(form.quantity), reason: form.reason });
      setSuccess('Estoque ajustado!'); setTimeout(() => setSuccess(''), 3000);
      closeModal(); fetchStock();
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao ajustar estoque');
    } finally { setSaving(false); }
  };

  const stockColor = (s) => {
    if (s <= 0) return '#ef4444';
    if (s <= 5) return '#f59e0b';
    return '#10b981';
  };

  return (
    <AdminLayout title="Gestao de Estoque">
      {success && <div className="admin-toast success">{success}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button className={'period-tab' + (tab === 'stock' ? ' active' : '')} onClick={() => setTab('stock')}>Estoque</button>
        <button className={'period-tab' + (tab === 'movements' ? ' active' : '')} onClick={() => setTab('movements')}>Historico</button>
      </div>

      {tab === 'stock' && (
        <div className="admin-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Produtos</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              {FILTER_OPTS.map(([v, l]) => (
                <button key={v} className={'period-tab' + (filter === v ? ' active' : '')} onClick={() => setFilter(v)}>{l}</button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="admin-loading">Carregando...</div>
          ) : products.length === 0 ? (
            <div className="admin-empty">Nenhum produto {filter ? 'com este filtro' : ''}.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>SKU</th><th>Produto</th><th>Estoque</th><th>Preco</th><th>Status</th><th>Acoes</th></tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: '#9ca3af', fontSize: 12 }}>{p.sku || '—'}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>
                        <span style={{ fontWeight: 800, fontSize: 18, color: stockColor(p.stock) }}>{p.stock}</span>
                        <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 4 }}>un</span>
                      </td>
                      <td>R$ {parseFloat(p.price).toFixed(2)}</td>
                      <td>
                        {p.stock <= 0
                          ? <span className="badge-status inactive">Sem estoque</span>
                          : p.stock <= 5
                          ? <span className="badge-status" style={{ background: '#fef3c7', color: '#92400e' }}>Estoque baixo</span>
                          : <span className="badge-status active">Normal</span>
                        }
                      </td>
                      <td>
                        <button className="btn-admin primary sm" onClick={() => openAdjust(p)}>Ajustar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'movements' && (
        <div className="admin-section">
          <div className="admin-section-header">
            <h2 className="admin-section-title">Historico de Movimentacoes</h2>
            <button className="btn-admin secondary sm" onClick={fetchMovements}>Atualizar</button>
          </div>
          {loading ? (
            <div className="admin-loading">Carregando...</div>
          ) : movements.length === 0 ? (
            <div className="admin-empty">Nenhuma movimentacao registrada.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Motivo</th></tr>
                </thead>
                <tbody>
                  {movements.map(m => (
                    <tr key={m.id}>
                      <td style={{ fontSize: 12, color: '#9ca3af' }}>{new Date(m.createdAt).toLocaleString('pt-BR')}</td>
                      <td>{m.Product?.name || '—'}</td>
                      <td>
                        <span className="badge-status" style={{
                          background: m.type === 'in' ? '#d1fae5' : m.type === 'out' ? '#fee2e2' : '#dbeafe',
                          color: m.type === 'in' ? '#065f46' : m.type === 'out' ? '#dc2626' : '#1d4ed8',
                        }}>
                          {m.type === 'in' ? 'Entrada' : m.type === 'out' ? 'Saida' : 'Ajuste'}
                        </span>
                      </td>
                      <td><strong>{m.type === 'out' ? '-' : '+'}{m.quantity}</strong></td>
                      <td style={{ fontSize: 12 }}>{m.reason || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modal && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Ajustar Estoque — {modal.name}</h3>
              <button className="admin-modal-close" onClick={closeModal}>x</button>
            </div>
            <form onSubmit={handleAdjust} className="admin-modal-body">
              {error && <div className="admin-alert error">{error}</div>}
              <div style={{ background: '#f9fafb', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Estoque atual: </span>
                <strong style={{ fontSize: 20, color: stockColor(modal.stock) }}>{modal.stock}</strong>
              </div>
              <div className="form-group">
                <label className="form-label">Tipo de Movimentacao</label>
                <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="in">Entrada (adicionar)</option>
                  <option value="out">Saida (remover)</option>
                  <option value="adjustment">Ajuste direto (definir valor)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantidade *</label>
                <input type="number" min="0" className="form-control" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Motivo (opcional)</label>
                <input className="form-control" placeholder="Ex: Recebimento de mercadoria, ajuste de inventario..." value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
              <div className="admin-modal-footer">
                <button type="button" className="btn-admin secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={saving}>{saving ? 'Salvando...' : 'Confirmar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
