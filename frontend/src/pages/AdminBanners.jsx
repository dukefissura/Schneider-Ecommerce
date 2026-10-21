import { useState, useEffect, useRef } from 'react';
import { confirmar } from '../components/ui/feedback';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

const EMPTY = { title: '', subtitle: '', imageUrl: '', linkUrl: '', buttonText: '', position: 0, isActive: true };

export default function AdminBanners() {
  const [banners, setBanners]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(null); // null | 'create' | banner obj
  const [form, setForm]           = useState(EMPTY);
  const [saving, setSaving]       = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageMode, setImageMode] = useState('url'); // 'url' | 'upload'
  const [success, setSuccess]     = useState('');
  const [error, setError]         = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => { fetchBanners(); }, []);

  const fetchBanners = async () => {
    setLoading(true);
    try {
      const res = await api.get('/banners');
      setBanners(Array.isArray(res.data) ? res.data : (res.data.banners || []));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setForm(EMPTY); setModal('create'); setError(''); setImageMode('url'); };
  const openEdit   = (b) => { setForm({ ...b }); setModal(b); setError(''); setImageMode(b.imageUrl ? 'url' : 'url'); };
  const closeModal = () => setModal(null);

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) { setError('Formato nao suportado. Use JPEG, PNG, GIF ou WEBP.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Imagem muito grande. Maximo: 5MB.'); return; }

    // Validate banner dimensions: must be at least 3:1 ratio (wide) and height >= 300px
    await new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const ratio = img.width / img.height;
        const minRatio = 3;    // at least 3:1 (wide banner)
        const maxRatio = 7;    // max ~7:1
        const minHeight = 300;
        if (img.height < minHeight) {
          setError(`Altura muito pequena (${img.height}px). Minimo: ${minHeight}px.`);
          resolve(false);
          return;
        }
        if (ratio < minRatio || ratio > maxRatio) {
          setError(`Proporcao incorreta (${img.width}×${img.height}px, ratio ${ratio.toFixed(1)}:1). O banner deve ter proporcao entre 3:1 e 7:1 — ex: 1920×350px ou 1200×300px.`);
          resolve(false);
          return;
        }
        resolve(true);
      };
      img.onerror = () => { URL.revokeObjectURL(objectUrl); setError('Nao foi possivel ler a imagem.'); resolve(false); };
      img.src = objectUrl;
    }).then(async (valid) => {
      if (!valid) return;
      setUploading(true); setError('');
      try {
        const reader = new FileReader();
        reader.onload = async (ev) => {
          try {
            const res = await api.post('/upload/image', { imageData: ev.target.result });
            setForm(f => ({ ...f, imageUrl: res.data.imageUrl }));
          } catch (err) {
            setError(err.response?.data?.message || 'Erro ao fazer upload da imagem');
          } finally { setUploading(false); }
        };
        reader.readAsDataURL(file);
      } catch {
        setError('Erro ao ler o arquivo');
        setUploading(false);
      }
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title || !form.imageUrl) { setError('Titulo e imagem sao obrigatorios'); return; }
    setSaving(true); setError('');
    try {
      if (modal === 'create') {
        await api.post('/banners', form);
      } else {
        await api.put(`/banners/${modal.id}`, form);
      }
      setSuccess(modal === 'create' ? 'Banner criado.' : 'Banner atualizado.');
      setTimeout(() => setSuccess(''), 3000);
      closeModal(); fetchBanners();
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar');
    } finally { setSaving(false); }
  };

  const handleDelete = async (banner) => {
    const id = banner.id;
    if (!(await confirmar({ title: `Excluir o banner${banner.title ? ` “${banner.title}”` : ''}?`, message: 'Ele sai da página inicial na hora. Não dá para desfazer.', confirmLabel: 'Excluir', danger: true }))) return;
    try {
      await api.delete(`/banners/${id}`);
      setSuccess('Banner excluído.'); setTimeout(() => setSuccess(''), 3000);
      fetchBanners();
    } catch (err) { console.error(err); }
  };

  const toggleActive = async (b) => {
    try {
      await api.put(`/banners/${b.id}`, { ...b, isActive: !b.isActive });
      fetchBanners();
    } catch (err) { console.error(err); }
  };

  return (
    <AdminLayout title="Banners da Home">
      {success && <div className="admin-toast success">{success}</div>}

      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Banners ({banners.length})</h2>
          <button className="btn-admin primary" onClick={openCreate}>+ Novo Banner</button>
        </div>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : banners.length === 0 ? (
          <div className="admin-empty">Nenhum banner cadastrado.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Preview</th><th>Titulo</th><th>Posicao</th><th>Status</th><th>Acoes</th></tr>
              </thead>
              <tbody>
                {banners.map(b => (
                  <tr key={b.id}>
                    <td>
                      {b.imageUrl
                        ? <img src={b.imageUrl} alt={b.title} style={{ width: 80, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                        : <span style={{ color: '#9ca3af', fontSize: 12 }}>Sem imagem</span>}
                    </td>
                    <td>
                      <strong>{b.title}</strong>
                      {b.subtitle && <div style={{ fontSize: 12, color: '#6b7280' }}>{b.subtitle}</div>}
                    </td>
                    <td>{b.position}</td>
                    <td>
                      <button
                        className={'badge-status ' + (b.isActive ? 'active' : 'inactive')}
                        style={{ cursor: 'pointer', border: 'none', background: undefined }}
                        onClick={() => toggleActive(b)}
                      >
                        {b.isActive ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-admin secondary sm" onClick={() => openEdit(b)}>Editar</button>
                      <button className="btn-admin danger sm" onClick={() => handleDelete(b)}>Excluir</button>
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
          <div className="admin-modal" style={{ maxWidth: 580, borderRadius: 16, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="admin-modal-header" style={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', color: '#fff', padding: '18px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

                <div>
                  <h3 style={{ margin: 0, fontWeight: 700, fontSize: 17, color: '#fff' }}>
                    {modal === 'create' ? 'Novo Banner' : 'Editar Banner'}
                  </h3>
                  <p style={{ margin: 0, fontSize: 12, opacity: 0.85, color: '#fff' }}>
                    Banners exibidos no carousel principal da Home
                  </p>
                </div>
              </div>
              <button onClick={closeModal} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>

            <form onSubmit={handleSave}>
              <div className="admin-modal-body" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 0, overflowY: 'auto', flex: 1 }}>
                {error && (
                  <div className="admin-alert error" style={{ marginBottom: 16, borderRadius: 10, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span>{error}</span>
                  </div>
                )}

                {/* Section: Conteúdo */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <div style={{ width: 4, height: 18, background: '#f97316', borderRadius: 2 }} />
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Conteúdo</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                      <label className="form-label">Título <span style={{ color: '#ef4444' }}>*</span></label>
                      <input className="form-control" placeholder="Ex: Mega Promoção de Verão" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                      <label className="form-label">Subtítulo</label>
                      <input className="form-control" placeholder="Ex: Até 50% off em ferragens selecionadas" value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ height: 1, background: '#f3f4f6', marginBottom: 20 }} />

                {/* Section: Imagem */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <div style={{ width: 4, height: 18, background: '#f97316', borderRadius: 2 }} />
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Imagem <span style={{ color: '#ef4444' }}>*</span></span>
                  </div>

                  {/* Mode tabs */}
                  <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: 10, padding: 4, gap: 4, marginBottom: 14, width: 'fit-content' }}>
                    {[['url', 'URL Externa'], ['upload', 'Arquivo Local']].map(([mode, label]) => (
                      <button key={mode} type="button" onClick={() => setImageMode(mode)} style={{
                        padding: '7px 18px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
                        background: imageMode === mode ? '#fff' : 'transparent',
                        color: imageMode === mode ? '#f97316' : '#6b7280',
                        boxShadow: imageMode === mode ? '0 1px 4px rgba(0,0,0,0.10)' : 'none',
                        transition: 'all 0.15s',
                        display: 'flex', alignItems: 'center'
                      }}>
                        {label}
                      </button>
                    ))}
                  </div>

                  {imageMode === 'url' ? (
                    <input className="form-control" placeholder="https://exemplo.com/imagem.jpg" value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} />
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed #e5e7eb', borderRadius: 12, padding: '28px 16px',
                        textAlign: 'center', cursor: 'pointer', background: '#fafafa',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#f97316'; e.currentTarget.style.background = '#fff7ed'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#fafafa'; }}
                    >
                      {uploading ? (
                        <div style={{ color: '#f97316', fontWeight: 600, fontSize: 14 }}>
                          Enviando imagem...
                        </div>
                      ) : (
                        <>

                          <div style={{ fontWeight: 600, color: '#111827', fontSize: 14 }}>Clique para selecionar</div>
                          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>JPEG · PNG · GIF · WEBP · máx 5MB</div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 8, background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 6, padding: '4px 10px' }}>
                            <span style={{ fontSize: 11, color: '#ea580c', fontWeight: 700 }}>Tamanho ideal: 1920 × 350 px (proporção 3:1 a 7:1)</span>
                          </div>
                        </>
                      )}
                      <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/gif,image/webp" style={{ display: 'none' }} onChange={handleImageFile} />
                    </div>
                  )}

                  {form.imageUrl && (
                    <div style={{ marginTop: 12, position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' }}>
                      <img src={form.imageUrl} alt="preview" style={{ width: '100%', maxHeight: 140, objectFit: 'cover', display: 'block' }} onError={e => { e.target.style.display = 'none'; }} />
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.5))', padding: '8px 10px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <span style={{ color: '#fff', fontSize: 11, fontWeight: 600, opacity: 0.85 }}>Preview</span>
                        <button type="button" onClick={() => setForm(f => ({ ...f, imageUrl: '' }))} style={{ background: 'rgba(239,68,68,0.85)', border: 'none', color: '#fff', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>
                          Remover
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Divider */}
                <div style={{ height: 1, background: '#f3f4f6', marginBottom: 20 }} />

                {/* Section: Link e Configurações */}
                <div style={{ marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <div style={{ width: 4, height: 18, background: '#f97316', borderRadius: 2 }} />
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Link & Configurações</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">URL do Link</label>
                      <input className="form-control" placeholder="/produtos?categoria=..." value={form.linkUrl} onChange={e => setForm(f => ({ ...f, linkUrl: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Texto do Botão</label>
                      <input className="form-control" placeholder="Ver mais" value={form.buttonText} onChange={e => setForm(f => ({ ...f, buttonText: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Posição (ordem)</label>
                      <input type="number" min="0" className="form-control" value={form.position} onChange={e => setForm(f => ({ ...f, position: parseInt(e.target.value) || 0 }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Visibilidade</label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', height: 42, padding: '0 12px', border: '1px solid #e5e7eb', borderRadius: 8, background: form.isActive ? '#f0fdf4' : '#fff', transition: 'background 0.15s' }}>
                        <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} style={{ width: 17, height: 17, accentColor: '#22c55e' }} />
                        <span style={{ fontWeight: 600, fontSize: 14, color: form.isActive ? '#16a34a' : '#6b7280' }}>
                          {form.isActive ? 'Visível na Home' : 'Oculto'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="admin-modal-footer" style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', background: '#fafafa', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-admin secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-admin primary" disabled={saving} style={{ minWidth: 110 }}>
                  {saving ? 'Salvando...' : (modal === 'create' ? 'Criar Banner' : 'Salvar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
