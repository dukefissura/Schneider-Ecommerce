import { useState, useEffect } from 'react';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';

import api from '../services/api';
import { invalidarCategorias } from '../utils/useCategories';
import AdminLayout from '../components/AdminLayout';
import { FolderSimple, X } from '@phosphor-icons/react';

const EMPTY_FORM = { name: '', description: '', slug: '' };

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [modal, setModal]           = useState(null); // null | 'new' | { id, name, ... }
  const [form, setForm]             = useState(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await api.get('/categories');
      setCategories(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => { setForm(EMPTY_FORM); setError(''); setModal('new'); };
  const openEdit = (cat) => { setForm({ name: cat.name, description: cat.description || '', slug: cat.slug || '' }); setError(''); setModal(cat); };
  const closeModal = () => setModal(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Nome é obrigatório'); return; }
    setSaving(true); setError('');
    try {
      if (modal === 'new') {
        await api.post('/categories', form);
      } else {
        await api.put(`/categories/${modal.id}`, form);
      }
      closeModal();
      // A loja guarda as categorias em cache na sessao; sem isto o menu
      // continuaria mostrando o nome antigo ate recarregar a pagina.
      invalidarCategorias();
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar categoria');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!(await confirmar({
      title: `Excluir a categoria “${cat.name}”?`,
      message: 'Os produtos desta categoria ficam sem categoria. Não dá para desfazer.',
      confirmLabel: 'Excluir categoria',
      danger: true,
    }))) return;
    try {
      const res = await api.delete(`/categories/${cat.id}`);
      const n = res.data?.uncategorizedProducts;
      toast.success(`Categoria “${cat.name}” excluída.${n ? ` ${n} produto(s) ficaram sem categoria.` : ''}`);
      invalidarCategorias();
      fetchCategories();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir a categoria.'));
    }
  };

  return (
    <AdminLayout title="Categorias">
      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Categorias ({categories.length})</h2>
          <button className="btn-admin primary" onClick={openNew}>+ Nova Categoria</button>
        </div>

        {loading ? (
          <div className="admin-loading"><div className="admin-spinner"></div></div>
        ) : categories.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon"><FolderSimple aria-hidden="true" /></div>
            <p>Nenhuma categoria cadastrada</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nome</th>
                  <th>Slug</th>
                  <th>Descrição</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(cat => (
                  <tr key={cat.id}>
                    <td style={{ color: '#9ca3af', fontWeight: 700 }}>{cat.id}</td>
                    <td><strong>{cat.name}</strong></td>
                    <td style={{ color: '#6b7280', fontSize: '12px' }}>{cat.slug || '-'}</td>
                    <td style={{ color: '#6b7280', fontSize: '13px' }}>{cat.description ? cat.description.substring(0, 60) + (cat.description.length > 60 ? '...' : '') : '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn-admin secondary sm" onClick={() => openEdit(cat)}>Editar</button>
                        <button className="btn-admin danger sm" onClick={() => handleDelete(cat)}>Deletar</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal !== null && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">{modal === 'new' ? 'Nova Categoria' : 'Editar Categoria'}</h3>
              <button className="admin-modal-close" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                {error && <div className="admin-error" style={{ gridColumn: '1 / -1' }}>{error}</div>}
                <div className="admin-form-group full">
                  <label className="admin-label">Nome *</label>
                  <input className="admin-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Torneiras" autoFocus />
                </div>
                <div className="admin-form-group full">
                  <label className="admin-label">Slug</label>
                  <input className="admin-input" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="ex: torneiras (opcional)" />
                </div>
                <div className="admin-form-group full">
                  <label className="admin-label">Descrição</label>
                  <textarea className="admin-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descrição da categoria..." rows={3} />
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
