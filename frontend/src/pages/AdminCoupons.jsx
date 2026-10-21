import { useState, useEffect } from 'react';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';

import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { Tag, X } from '@phosphor-icons/react';

const EMPTY_FORM = {
  code: '', discountType: 'percentage', discountValue: '', minOrderAmount: '',
  maxUses: '', expiresAt: '', isActive: true,
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null);
  const [form, setForm]       = useState(EMPTY_FORM);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');

  useEffect(() => { fetchCoupons(); }, []);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const res = await api.get('/coupons');
      setCoupons(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openNew  = () => { setForm(EMPTY_FORM); setError(''); setModal('new'); };
  const openEdit = (c) => {
    setForm({
      code: c.code, discountType: c.discountType || 'percentage',
      discountValue: c.discountValue || c.discount || '',
      minOrderAmount: c.minOrderAmount || '', maxUses: c.maxUses || '',
      expiresAt: c.expiresAt ? c.expiresAt.substring(0, 10) : '',
      isActive: c.isActive !== false,
    });
    setError(''); setModal(c);
  };
  const closeModal = () => setModal(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.discountValue) { setError('Código e valor são obrigatórios'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        discountValue: parseFloat(form.discountValue),
        minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : null,
        maxUses: form.maxUses ? parseInt(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      };
      if (modal === 'new') {
        await api.post('/coupons', payload);
      } else {
        await api.put(`/coupons/${modal.id}`, payload);
      }
      closeModal();
      fetchCoupons();
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar cupom');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (coupon) => {
    if (!(await confirmar({ title: `Excluir o cupom ${coupon.code}?`, message: 'Quem ainda não usou não vai conseguir mais. Não dá para desfazer.', confirmLabel: 'Excluir', danger: true }))) return;
    try {
      await api.delete(`/coupons/${coupon.id}`);
      fetchCoupons();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir o cupom.'));
    }
  };

  const toggleActive = async (coupon) => {
    try {
      await api.put(`/coupons/${coupon.id}`, { isActive: !coupon.isActive });
      fetchCoupons();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o cupom.'));
    }
  };

  const fmtDiscount = (c) => {
    const val = c.discountValue || c.discount || 0;
    return c.discountType === 'fixed' ? `R$ ${Number(val).toFixed(2)}` : `${val}%`;
  };

  return (
    <AdminLayout title="Cupons de Desconto">
      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Cupons ({coupons.length})</h2>
          <button className="btn-admin primary" onClick={openNew}>+ Novo Cupom</button>
        </div>

        {loading ? (
          <div className="admin-loading"><div className="admin-spinner"></div></div>
        ) : coupons.length === 0 ? (
          <div className="admin-empty"><div className="admin-empty-icon"><Tag aria-hidden="true" /></div><p>Nenhum cupom cadastrado</p></div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Desconto</th>
                  <th>Pedido mín.</th>
                  <th>Usos</th>
                  <th>Validade</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map(c => {
                  const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                  return (
                    <tr key={c.id}>
                      <td><strong style={{ fontFamily: 'monospace', fontSize: 14 }}>{c.code}</strong></td>
                      <td>{fmtDiscount(c)}</td>
                      <td style={{ color: '#6b7280' }}>{c.minOrderAmount ? `R$ ${Number(c.minOrderAmount).toFixed(2)}` : '-'}</td>
                      <td style={{ color: '#6b7280' }}>{c.usedCount || 0}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                      <td style={{ color: expired ? '#dc2626' : '#374151', fontSize: '13px' }}>
                        {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('pt-BR') : 'Sem validade'}
                        {expired && <span style={{ marginLeft: 4, fontSize: 11, fontWeight: 700 }}>EXPIRADO</span>}
                      </td>
                      <td>
                        <button
                          className={`status-badge ${c.isActive ? 'active' : 'inactive'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          onClick={() => toggleActive(c)}
                          title="Clique para alternar"
                        >
                          {c.isActive ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-admin secondary sm" onClick={() => openEdit(c)}>Editar</button>
                          <button className="btn-admin danger sm" onClick={() => handleDelete(c)}>Deletar</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal !== null && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">{modal === 'new' ? 'Novo Cupom' : 'Editar Cupom'}</h3>
              <button className="admin-modal-close" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                {error && <div className="admin-error" style={{ gridColumn: '1 / -1' }}>{error}</div>}
                <div className="admin-form-group full">
                  <label className="admin-label">Código *</label>
                  <input className="admin-input" style={{ textTransform: 'uppercase' }} value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="Ex: DESCONTO10" autoFocus />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Tipo de desconto</label>
                  <select className="admin-select" value={form.discountType} onChange={e => setForm(f => ({ ...f, discountType: e.target.value }))}>
                    <option value="percentage">Porcentagem (%)</option>
                    <option value="fixed">Valor fixo (R$)</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Valor do desconto *</label>
                  <input className="admin-input" type="number" min="0" step="0.01"
                    value={form.discountValue} onChange={e => setForm(f => ({ ...f, discountValue: e.target.value }))}
                    placeholder={form.discountType === 'percentage' ? '10 (= 10%)' : '20 (= R$ 20)'}  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Pedido mínimo (R$)</label>
                  <input className="admin-input" type="number" min="0" step="0.01"
                    value={form.minOrderAmount} onChange={e => setForm(f => ({ ...f, minOrderAmount: e.target.value }))}
                    placeholder="0 = sem mínimo" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Máximo de usos</label>
                  <input className="admin-input" type="number" min="0"
                    value={form.maxUses} onChange={e => setForm(f => ({ ...f, maxUses: e.target.value }))}
                    placeholder="Deixe vazio = ilimitado" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Data de expiração</label>
                  <input className="admin-input" type="date" value={form.expiresAt}
                    onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Status</label>
                  <select className="admin-select" value={form.isActive ? 'true' : 'false'}
                    onChange={e => setForm(f => ({ ...f, isActive: e.target.value === 'true' }))}>
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" className="btn-admin secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
