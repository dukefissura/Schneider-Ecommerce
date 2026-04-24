import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

export default function AdminSettings() {
  const [form, setForm]     = useState({});
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [success, setSuccess]   = useState('');
  const [error, setError]       = useState('');

  useEffect(() => {
    api.get('/store-settings').then(r => {
      setForm(r.data || {});
    }).catch(() => setError('Erro ao carregar configurações')).finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.put('/store-settings', form);
      setSuccess('Configurações salvas com sucesso!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Configuracoes da Loja">
      {success && <div className="admin-toast success">{success}</div>}

      <form onSubmit={handleSave}>
        {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

        {/* Identidade */}
        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Identidade da Loja</h2>
          </div>
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">Nome da Loja</label>
              <input className="form-control" value={form.store_name || ''} onChange={e => set('store_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">CNPJ</label>
              <input className="form-control" value={form.store_cnpj || ''} onChange={e => set('store_cnpj', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">E-mail</label>
              <input className="form-control" type="email" value={form.store_email || ''} onChange={e => set('store_email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Telefone</label>
              <input className="form-control" value={form.store_phone || ''} onChange={e => set('store_phone', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Endereço</label>
              <input className="form-control" value={form.store_address || ''} onChange={e => set('store_address', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Descricao da Loja</label>
              <textarea className="form-control" rows={3} value={form.store_description || ''} onChange={e => set('store_description', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Redes sociais */}
        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Redes Sociais e Contato</h2>
          </div>
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">WhatsApp (numero com DDI)</label>
              <input className="form-control" placeholder="5555912345678" value={form.store_whatsapp || ''} onChange={e => set('store_whatsapp', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Instagram</label>
              <input className="form-control" placeholder="@ferragem.schneider" value={form.store_instagram || ''} onChange={e => set('store_instagram', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Facebook</label>
              <input className="form-control" placeholder="ferragem.schneider" value={form.store_facebook || ''} onChange={e => set('store_facebook', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Manutencao */}
        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Modo Manutencao</h2>
          </div>
          <div className="form-group">
            <label className="form-check-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
              <input type="checkbox" checked={form.maintenance_mode === 'true'} onChange={e => set('maintenance_mode', e.target.checked ? 'true' : 'false')} />
              Ativar modo manutencao (exibe aviso na loja)
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Mensagem de Manutencao</label>
            <textarea className="form-control" rows={2} value={form.maintenance_message || ''} onChange={e => set('maintenance_message', e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn-admin primary" disabled={saving || loading}>
            {saving ? 'Salvando...' : 'Salvar Configuracoes'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
