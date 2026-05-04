import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

const EMPTY_ZONE = {
  name: '', cepStart: '', cepEnd: '', state: '',
  price: '', estimatedDays: '7', isActive: true,
};

const EMPTY_METHOD = {
  name: '', description: '', price: '', estimatedDays: '', isActive: true, sortOrder: '0',
};

export default function AdminShipping() {
  const [zones, setZones]       = useState([]);
  const [methods, setMethods]   = useState([]);
  const [settings, setSettings] = useState({ free_shipping_threshold: '', default_rate: '' });
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'new' | zone object
  const [form, setForm]         = useState(EMPTY_ZONE);
  const [saving, setSaving]     = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');

  // ── Shipping Methods (checkout options) state ──────────────
  const [methodModal, setMethodModal] = useState(null); // null | 'new' | method object
  const [methodForm, setMethodForm]   = useState(EMPTY_METHOD);
  const [savingMethod, setSavingMethod] = useState(false);
  const [methodError, setMethodError]   = useState('');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [zonesRes, settingsRes, methodsRes] = await Promise.all([
        api.get('/shipping/zones'),
        api.get('/shipping/settings'),
        api.get('/shipping/methods/all'),
      ]);
      setZones(Array.isArray(zonesRes.data) ? zonesRes.data : []);
      setSettings({
        free_shipping_threshold: settingsRes.data?.free_shipping_threshold || '',
        default_rate: settingsRes.data?.default_rate || '',
      });
      setMethods(Array.isArray(methodsRes.data) ? methodsRes.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const flashSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 3000); };

  // ── Settings save ──────────────────────────────────────────
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/shipping/settings', {
        free_shipping_threshold: parseFloat(settings.free_shipping_threshold) || 0,
        default_rate: parseFloat(settings.default_rate) || 0,
      });
      flashSuccess('Configurações salvas!');
    } catch (err) {
      setError('Erro ao salvar configurações');
    } finally {
      setSavingSettings(false);
    }
  };

  // ── Zone modal ─────────────────────────────────────────────
  const openNew  = () => { setForm(EMPTY_ZONE); setError(''); setModal('new'); };
  const openEdit = (z) => {
    setForm({
      name: z.name || '', cepStart: z.cepStart || '', cepEnd: z.cepEnd || '',
      state: z.state || '', price: z.price != null ? String(z.price) : '',
      estimatedDays: z.estimatedDays != null ? String(z.estimatedDays) : '7',
      isActive: z.isActive !== false,
    });
    setError(''); setModal(z);
  };
  const closeModal = () => setModal(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.price === '') { setError('Nome e preço são obrigatórios'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        name: form.name.trim(),
        cepStart: form.cepStart.replace(/\D/g, '') || null,
        cepEnd: form.cepEnd.replace(/\D/g, '') || null,
        state: form.state.trim().toUpperCase() || null,
        price: parseFloat(form.price),
        estimatedDays: form.estimatedDays ? parseInt(form.estimatedDays) : null,
        isActive: form.isActive,
      };
      if (modal === 'new') {
        await api.post('/shipping/zones', payload);
      } else {
        await api.put(`/shipping/zones/${modal.id}`, payload);
      }
      closeModal();
      fetchAll();
      flashSuccess(modal === 'new' ? 'Zona criada!' : 'Zona atualizada!');
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar zona');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (zone) => {
    if (!window.confirm(`Remover a zona "${zone.name}"?`)) return;
    try {
      await api.delete(`/shipping/zones/${zone.id}`);
      fetchAll();
      flashSuccess('Zona removida!');
    } catch (err) {
      alert('Erro ao remover zona');
    }
  };

  const handleToggle = async (zone) => {
    try {
      await api.put(`/shipping/zones/${zone.id}`, { isActive: !zone.isActive });
      fetchAll();
    } catch (err) {
      alert('Erro ao alterar status');
    }
  };

  // ── Checkout Methods CRUD ──────────────────────────────────
  const openNewMethod = () => { setMethodForm(EMPTY_METHOD); setMethodError(''); setMethodModal('new'); };
  const openEditMethod = (m) => {
    setMethodForm({
      name: m.name || '', description: m.description || '',
      price: m.price != null ? String(m.price) : '',
      estimatedDays: m.estimatedDays || '',
      isActive: m.isActive !== false,
      sortOrder: m.sortOrder != null ? String(m.sortOrder) : '0',
    });
    setMethodError(''); setMethodModal(m);
  };
  const closeMethodModal = () => setMethodModal(null);

  const handleSaveMethod = async (e) => {
    e.preventDefault();
    if (!methodForm.name.trim() || methodForm.price === '') { setMethodError('Nome e preço são obrigatórios'); return; }
    setSavingMethod(true); setMethodError('');
    try {
      const payload = {
        name: methodForm.name.trim(),
        description: methodForm.description.trim() || null,
        price: parseFloat(methodForm.price),
        estimatedDays: methodForm.estimatedDays.trim() || null,
        isActive: methodForm.isActive,
        sortOrder: parseInt(methodForm.sortOrder) || 0,
      };
      if (methodModal === 'new') {
        await api.post('/shipping/methods', payload);
      } else {
        await api.put(`/shipping/methods/${methodModal.id}`, payload);
      }
      closeMethodModal();
      fetchAll();
      flashSuccess(methodModal === 'new' ? 'Opção de entrega criada!' : 'Opção de entrega atualizada!');
    } catch (err) {
      setMethodError(err.response?.data?.message || 'Erro ao salvar');
    } finally {
      setSavingMethod(false);
    }
  };

  const handleDeleteMethod = async (m) => {
    if (!window.confirm(`Remover a opção "${m.name}"?`)) return;
    try {
      await api.delete(`/shipping/methods/${m.id}`);
      fetchAll();
      flashSuccess('Opção removida!');
    } catch (err) {
      alert('Erro ao remover opção');
    }
  };

  const handleToggleMethod = async (m) => {
    try {
      await api.put(`/shipping/methods/${m.id}`, { isActive: !m.isActive });
      fetchAll();
    } catch (err) {
      alert('Erro ao alterar status');
    }
  };

  return (
    <AdminLayout title="Configurações de Frete">
      {/* Success toast */}
      {success && (
        <div className="admin-toast success">{success}</div>
      )}

      {/* ── Checkout Shipping Methods ────────────────────────── */}
      <section className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Opções de Entrega no Checkout</h2>
          <button className="btn-admin primary" onClick={openNewMethod}>+ Nova Opção</button>
        </div>
        <p className="admin-hint-text">
          Estas são as opções que o cliente vê e escolhe na etapa de entrega do checkout. Você pode personalizar nome, descrição, preço e prazo.
        </p>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : methods.length === 0 ? (
          <div className="admin-empty">Nenhuma opção criada.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ordem</th>
                  <th>Nome</th>
                  <th>Descrição / Prazo</th>
                  <th>Preço</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {methods.map(m => (
                  <tr key={m.id}>
                    <td style={{ textAlign: 'center' }}>{m.sortOrder}</td>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.description || m.estimatedDays || '—'}</td>
                    <td>
                      {parseFloat(m.price) === 0
                        ? <span style={{ color: '#10b981', fontWeight: 700 }}>Grátis</span>
                        : `R$ ${parseFloat(m.price).toFixed(2)}`}
                    </td>
                    <td>
                      <span
                        className={`badge-status ${m.isActive ? 'active' : 'inactive'}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleMethod(m)}
                        title="Clique para alternar"
                      >
                        {m.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-admin secondary sm" onClick={() => openEditMethod(m)}>Editar</button>
                        <button className="btn-admin danger sm" onClick={() => handleDeleteMethod(m)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Global Settings ─────────────────────────────────── */}
      <section className="admin-section" style={{ marginTop: '24px' }}>
        <div className="admin-section-header">
          <h2 className="admin-section-title">Configurações Gerais</h2>
        </div>
        <form className="shipping-settings-form" onSubmit={handleSaveSettings}>
          <div className="shipping-settings-grid">
            <div className="form-group">
              <label className="form-label">Frete Grátis acima de (R$)</label>
              <input
                type="number" step="0.01" min="0"
                className="form-control"
                placeholder="Ex: 299.00"
                value={settings.free_shipping_threshold}
                onChange={e => setSettings(s => ({ ...s, free_shipping_threshold: e.target.value }))}
              />
              <small className="form-hint">Pedidos com valor maior ficam com frete grátis</small>
            </div>
            <div className="form-group">
              <label className="form-label">Taxa Padrão de Frete (R$)</label>
              <input
                type="number" step="0.01" min="0"
                className="form-control"
                placeholder="Ex: 25.00"
                value={settings.default_rate}
                onChange={e => setSettings(s => ({ ...s, default_rate: e.target.value }))}
              />
              <small className="form-hint">Aplicado quando o CEP não se encaixa em nenhuma zona</small>
            </div>
          </div>
          <button type="submit" className="btn-admin primary" disabled={savingSettings}>
            {savingSettings ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </form>
      </section>

      {/* ── Zones Table ─────────────────────────────────────── */}
      <section className="admin-section" style={{ marginTop: '24px' }}>
        <div className="admin-section-header">
          <h2 className="admin-section-title">Zonas de Frete por CEP</h2>
          <button className="btn-admin primary" onClick={openNew}>+ Nova Zona</button>
        </div>
        <p className="admin-hint-text">
          Defina regiões por faixa de CEP ou estado. O sistema busca a primeira zona que corresponde ao CEP do cliente.
        </p>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : zones.length === 0 ? (
          <div className="admin-empty">Nenhuma zona criada. Clique em "+ Nova Zona" para começar.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>CEP Início</th>
                  <th>CEP Fim</th>
                  <th>Estado</th>
                  <th>Preço</th>
                  <th>Prazo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {zones.map(z => (
                  <tr key={z.id}>
                    <td><strong>{z.name}</strong></td>
                    <td>{z.cepStart ? formatCep(z.cepStart) : '—'}</td>
                    <td>{z.cepEnd ? formatCep(z.cepEnd) : '—'}</td>
                    <td>{z.state || '—'}</td>
                    <td>{z.price == 0 ? <span style={{color:'#10b981',fontWeight:700}}>Grátis</span> : `R$ ${parseFloat(z.price).toFixed(2)}`}</td>
                    <td>{z.estimatedDays ? `${z.estimatedDays} dias` : '—'}</td>
                    <td>
                      <span
                        className={`badge-status ${z.isActive ? 'active' : 'inactive'}`}
                        style={{ cursor: 'pointer' }}
                        title="Clique para alternar"
                        onClick={() => handleToggle(z)}
                      >
                        {z.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-admin secondary sm" onClick={() => openEdit(z)}>Editar</button>
                        <button className="btn-admin danger sm" onClick={() => handleDelete(z)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Zone Modal ──────────────────────────────────────── */}
      {modal && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{modal === 'new' ? 'Nova Zona de Frete' : 'Editar Zona'}</h3>
              <button className="admin-modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSave} className="admin-modal-body">
              {error && <div className="admin-alert error">{error}</div>}

              <div className="form-group">
                <label className="form-label">Nome da Zona *</label>
                <input
                  className="form-control"
                  placeholder="Ex: Uruguaiana e região, Rio Grande do Sul..."
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">CEP Início</label>
                  <input
                    className="form-control"
                    placeholder="97500000"
                    maxLength={8}
                    value={form.cepStart}
                    onChange={e => setForm(f => ({ ...f, cepStart: e.target.value.replace(/\D/g, '') }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CEP Fim</label>
                  <input
                    className="form-control"
                    placeholder="97599999"
                    maxLength={8}
                    value={form.cepEnd}
                    onChange={e => setForm(f => ({ ...f, cepEnd: e.target.value.replace(/\D/g, '') }))}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Estado (UF)</label>
                  <input
                    className="form-control"
                    placeholder="RS"
                    maxLength={2}
                    value={form.state}
                    onChange={e => setForm(f => ({ ...f, state: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prazo (dias)</label>
                  <input
                    type="number" min="1"
                    className="form-control"
                    placeholder="7"
                    value={form.estimatedDays}
                    onChange={e => setForm(f => ({ ...f, estimatedDays: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Preço do Frete (R$) * — use 0 para frete grátis</label>
                <input
                  type="number" step="0.01" min="0"
                  className="form-control"
                  placeholder="0.00"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-check-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  />
                  Zona ativa
                </label>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="btn-admin secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Shipping Method Modal ────────────────────────────── */}
      {methodModal && (
        <div className="admin-modal-overlay" onClick={closeMethodModal}>
          <div className="admin-modal" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{methodModal === 'new' ? 'Nova Opção de Entrega' : 'Editar Opção de Entrega'}</h3>
              <button className="admin-modal-close" onClick={closeMethodModal}>×</button>
            </div>
            <form onSubmit={handleSaveMethod} className="admin-modal-body">
              {methodError && <div className="admin-alert error">{methodError}</div>}

              <div className="form-group">
                <label className="form-label">Nome *</label>
                <input
                  className="form-control"
                  placeholder="Ex: Padrão, Expresso, Retirada..."
                  value={methodForm.name}
                  onChange={e => setMethodForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Descrição / Prazo (texto livre)</label>
                <input
                  className="form-control"
                  placeholder="Ex: 7-10 dias úteis"
                  value={methodForm.description}
                  onChange={e => setMethodForm(f => ({ ...f, description: e.target.value }))}
                />
                <small className="form-hint">Este texto aparece abaixo do nome no checkout</small>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Preço (R$) *</label>
                  <input
                    type="number" step="0.01" min="0"
                    className="form-control"
                    placeholder="0.00"
                    value={methodForm.price}
                    onChange={e => setMethodForm(f => ({ ...f, price: e.target.value }))}
                  />
                  <small className="form-hint">Use 0 para grátis</small>
                </div>
                <div className="form-group">
                  <label className="form-label">Ordem de exibição</label>
                  <input
                    type="number" min="0"
                    className="form-control"
                    placeholder="0"
                    value={methodForm.sortOrder}
                    onChange={e => setMethodForm(f => ({ ...f, sortOrder: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-check-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={methodForm.isActive}
                    onChange={e => setMethodForm(f => ({ ...f, isActive: e.target.checked }))}
                  />
                  Opção ativa (visível no checkout)
                </label>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="btn-admin secondary" onClick={closeMethodModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={savingMethod}>
                  {savingMethod ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function formatCep(cep) {
  const s = String(cep).padStart(8, '0');
  return s.slice(0, 5) + '-' + s.slice(5);
}


const EMPTY_ZONE = {
  name: '', cepStart: '', cepEnd: '', state: '',
  price: '', estimatedDays: '7', isActive: true,
};

export default function AdminShipping() {
  const [zones, setZones]       = useState([]);
  const [settings, setSettings] = useState({ free_shipping_threshold: '', default_rate: '' });
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'new' | zone object
  const [form, setForm]         = useState(EMPTY_ZONE);
  const [saving, setSaving]     = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [zonesRes, settingsRes] = await Promise.all([
        api.get('/shipping/zones'),
        api.get('/shipping/settings'),
      ]);
      setZones(Array.isArray(zonesRes.data) ? zonesRes.data : []);
      setSettings({
        free_shipping_threshold: settingsRes.data?.free_shipping_threshold || '',
        default_rate: settingsRes.data?.default_rate || '',
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const flashSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 3000); };

  // ── Settings save ──────────────────────────────────────────
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/shipping/settings', {
        free_shipping_threshold: parseFloat(settings.free_shipping_threshold) || 0,
        default_rate: parseFloat(settings.default_rate) || 0,
      });
      flashSuccess('Configurações salvas!');
    } catch (err) {
      setError('Erro ao salvar configurações');
    } finally {
      setSavingSettings(false);
    }
  };

  // ── Zone modal ─────────────────────────────────────────────
  const openNew  = () => { setForm(EMPTY_ZONE); setError(''); setModal('new'); };
  const openEdit = (z) => {
    setForm({
      name: z.name || '', cepStart: z.cepStart || '', cepEnd: z.cepEnd || '',
      state: z.state || '', price: z.price != null ? String(z.price) : '',
      estimatedDays: z.estimatedDays != null ? String(z.estimatedDays) : '7',
      isActive: z.isActive !== false,
    });
    setError(''); setModal(z);
  };
  const closeModal = () => setModal(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.price === '') { setError('Nome e preço são obrigatórios'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        name: form.name.trim(),
        cepStart: form.cepStart.replace(/\D/g, '') || null,
        cepEnd: form.cepEnd.replace(/\D/g, '') || null,
        state: form.state.trim().toUpperCase() || null,
        price: parseFloat(form.price),
        estimatedDays: form.estimatedDays ? parseInt(form.estimatedDays) : null,
        isActive: form.isActive,
      };
      if (modal === 'new') {
        await api.post('/shipping/zones', payload);
      } else {
        await api.put(`/shipping/zones/${modal.id}`, payload);
      }
      closeModal();
      fetchAll();
      flashSuccess(modal === 'new' ? 'Zona criada!' : 'Zona atualizada!');
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar zona');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (zone) => {
    if (!window.confirm(`Remover a zona "${zone.name}"?`)) return;
    try {
      await api.delete(`/shipping/zones/${zone.id}`);
      fetchAll();
      flashSuccess('Zona removida!');
    } catch (err) {
      alert('Erro ao remover zona');
    }
  };

  const handleToggle = async (zone) => {
    try {
      await api.put(`/shipping/zones/${zone.id}`, { isActive: !zone.isActive });
      fetchAll();
    } catch (err) {
      alert('Erro ao alterar status');
    }
  };

  return (
    <AdminLayout title="Configurações de Frete">
      {/* Success toast */}
      {success && (
        <div className="admin-toast success">{success}</div>
      )}

      {/* ── Global Settings ─────────────────────────────────── */}
      <section className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Configurações Gerais</h2>
        </div>
        <form className="shipping-settings-form" onSubmit={handleSaveSettings}>
          <div className="shipping-settings-grid">
            <div className="form-group">
              <label className="form-label">Frete Grátis acima de (R$)</label>
              <input
                type="number" step="0.01" min="0"
                className="form-control"
                placeholder="Ex: 299.00"
                value={settings.free_shipping_threshold}
                onChange={e => setSettings(s => ({ ...s, free_shipping_threshold: e.target.value }))}
              />
              <small className="form-hint">Pedidos com valor maior ficam com frete grátis</small>
            </div>
            <div className="form-group">
              <label className="form-label">Taxa Padrão de Frete (R$)</label>
              <input
                type="number" step="0.01" min="0"
                className="form-control"
                placeholder="Ex: 25.00"
                value={settings.default_rate}
                onChange={e => setSettings(s => ({ ...s, default_rate: e.target.value }))}
              />
              <small className="form-hint">Aplicado quando o CEP não se encaixa em nenhuma zona</small>
            </div>
          </div>
          <button type="submit" className="btn-admin primary" disabled={savingSettings}>
            {savingSettings ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </form>
      </section>

      {/* ── Zones Table ─────────────────────────────────────── */}
      <section className="admin-section" style={{ marginTop: '24px' }}>
        <div className="admin-section-header">
          <h2 className="admin-section-title">Zonas de Frete</h2>
          <button className="btn-admin primary" onClick={openNew}>+ Nova Zona</button>
        </div>
        <p className="admin-hint-text">
          Defina regiões por faixa de CEP ou estado. O sistema busca a primeira zona que corresponde ao CEP do cliente.
        </p>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : zones.length === 0 ? (
          <div className="admin-empty">Nenhuma zona criada. Clique em "+ Nova Zona" para começar.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>CEP Início</th>
                  <th>CEP Fim</th>
                  <th>Estado</th>
                  <th>Preço</th>
                  <th>Prazo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {zones.map(z => (
                  <tr key={z.id}>
                    <td><strong>{z.name}</strong></td>
                    <td>{z.cepStart ? formatCep(z.cepStart) : '—'}</td>
                    <td>{z.cepEnd ? formatCep(z.cepEnd) : '—'}</td>
                    <td>{z.state || '—'}</td>
                    <td>{z.price == 0 ? <span style={{color:'#10b981',fontWeight:700}}>Grátis</span> : `R$ ${parseFloat(z.price).toFixed(2)}`}</td>
                    <td>{z.estimatedDays ? `${z.estimatedDays} dias` : '—'}</td>
                    <td>
                      <span
                        className={`badge-status ${z.isActive ? 'active' : 'inactive'}`}
                        style={{ cursor: 'pointer' }}
                        title="Clique para alternar"
                        onClick={() => handleToggle(z)}
                      >
                        {z.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-admin secondary sm" onClick={() => openEdit(z)}>Editar</button>
                        <button className="btn-admin danger sm" onClick={() => handleDelete(z)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Modal ───────────────────────────────────────────── */}
      {modal && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{modal === 'new' ? 'Nova Zona de Frete' : 'Editar Zona'}</h3>
              <button className="admin-modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSave} className="admin-modal-body">
              {error && <div className="admin-alert error">{error}</div>}

              <div className="form-group">
                <label className="form-label">Nome da Zona *</label>
                <input
                  className="form-control"
                  placeholder="Ex: Uruguaiana e região, Rio Grande do Sul..."
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">CEP Início</label>
                  <input
                    className="form-control"
                    placeholder="97500000"
                    maxLength={8}
                    value={form.cepStart}
                    onChange={e => setForm(f => ({ ...f, cepStart: e.target.value.replace(/\D/g, '') }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CEP Fim</label>
                  <input
                    className="form-control"
                    placeholder="97599999"
                    maxLength={8}
                    value={form.cepEnd}
                    onChange={e => setForm(f => ({ ...f, cepEnd: e.target.value.replace(/\D/g, '') }))}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Estado (UF)</label>
                  <input
                    className="form-control"
                    placeholder="RS"
                    maxLength={2}
                    value={form.state}
                    onChange={e => setForm(f => ({ ...f, state: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prazo (dias)</label>
                  <input
                    type="number" min="1"
                    className="form-control"
                    placeholder="7"
                    value={form.estimatedDays}
                    onChange={e => setForm(f => ({ ...f, estimatedDays: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Preço do Frete (R$) * — use 0 para frete grátis</label>
                <input
                  type="number" step="0.01" min="0"
                  className="form-control"
                  placeholder="0.00"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-check-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  />
                  Zona ativa
                </label>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="btn-admin secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function formatCep(cep) {
  const s = String(cep).padStart(8, '0');
  return s.slice(0, 5) + '-' + s.slice(5);
}
