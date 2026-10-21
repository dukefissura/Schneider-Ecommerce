import { useState, useEffect } from 'react';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import RichTextEditor from '../components/RichTextEditor';
import { Check, Package, PencilSimple, Plus, Star, Trash, X } from '@phosphor-icons/react';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Inline price/stock editing
  const [inlineEdit, setInlineEdit] = useState(null); // { id, field, value }
  const [inlineSaving, setInlineSaving] = useState(false);

  // Produtos em destaque na home
  const [featuredIds, setFeaturedIds] = useState([]);
  const [savingFeatured, setSavingFeatured] = useState(false);

  // Images already saved in the DB (shown when editing)
  const [existingImages, setExistingImages] = useState([]);
  // Base64 previews for newly selected files
  const [newImagePreviews, setNewImagePreviews] = useState([]);
  // Raw base64 data to upload
  const [newImageData, setNewImageData] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    sku: '',
    compareAtPrice: '',
    pixDiscountPercent: '',
    maxInstallments: '',
    installmentFeePercent: '',
    promoLabel: '',
  });

  useEffect(() => {
    fetchData();
    fetchFeatured();
  }, []);

  const fetchFeatured = async () => {
    try {
      const res = await api.get('/store-settings');
      const ids = JSON.parse(res.data.home_featured_product_ids || '[]');
      setFeaturedIds(Array.isArray(ids) ? ids.map(Number) : []);
    } catch { /* ignora */ }
  };

  const toggleFeatured = async (productId) => {
    const next = featuredIds.includes(productId)
      ? featuredIds.filter(id => id !== productId)
      : [...featuredIds, productId];
    setFeaturedIds(next);
    setSavingFeatured(true);
    try {
      await api.put('/store-settings', { home_featured_product_ids: JSON.stringify(next) });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
      setFeaturedIds(featuredIds); // reverte
    } finally {
      setSavingFeatured(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, categoriesRes] = await Promise.all([
        api.get('/products?limit=100'),
        api.get('/categories'),
      ]);
      setProducts(productsRes.data.data || []);
      setCategories(categoriesRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const startInlineEdit = (product, field) => {
    setInlineEdit({ id: product.id, field, value: field === 'price' ? parseFloat(product.price).toFixed(2) : String(product.stock) });
  };

  const saveInlineEdit = async () => {
    if (!inlineEdit) return;
    setInlineSaving(true);
    try {
      const payload = inlineEdit.field === 'price'
        ? { price: parseFloat(inlineEdit.value) }
        : { stock: parseInt(inlineEdit.value) || 0 };
      await api.put(`/products/${inlineEdit.id}`, payload);
      setProducts(prev => prev.map(p => p.id === inlineEdit.id ? { ...p, ...payload } : p));
      setInlineEdit(null);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
    } finally {
      setInlineSaving(false);
    }
  };

  const cancelInlineEdit = () => setInlineEdit(null);

  const handleInlineKeyDown = (e) => {
    if (e.key === 'Enter') saveInlineEdit();
    if (e.key === 'Escape') cancelInlineEdit();
  };

  const MAX_IMAGES = 5;

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const maxSizeBytes = 5 * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const validFiles = [];
    const errors = [];

    const totalExisting = existingImages.length + newImagePreviews.length;
    const slotsAvailable = MAX_IMAGES - totalExisting;

    if (slotsAvailable <= 0) {
      toast.warning(`Cada produto aceita até ${MAX_IMAGES} imagens.`);
      e.target.value = '';
      return;
    }

    files.slice(0, slotsAvailable).forEach(file => {
      if (file.size > maxSizeBytes) { errors.push(`Arquivo muito grande: ${file.name}`); return; }
      if (!allowedTypes.includes(file.type)) { errors.push(`Tipo inválido: ${file.name}`); return; }
      validFiles.push(file);
    });

    if (files.length > slotsAvailable) {
      errors.push(`Apenas ${slotsAvailable} imagem(ns) adicionada(s) (limite de ${MAX_IMAGES} por produto).`);
    }

    if (errors.length) { toast.warning(errors.join(' ')); }
    if (validFiles.length === 0) { e.target.value = ''; return; }

    Promise.all(validFiles.map(file => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }))).then(results => {
      setNewImagePreviews(prev => [...prev, ...results]);
      setNewImageData(prev => [...prev, ...results]);
    });

    e.target.value = '';
  };

  const removeNewImage = (idx) => {
    setNewImagePreviews(prev => prev.filter((_, i) => i !== idx));
    setNewImageData(prev => prev.filter((_, i) => i !== idx));
  };

  const removeExistingImage = async (imageId) => {
    if (!(await confirmar({ title: 'Remover esta imagem?', message: 'Não dá para desfazer.', confirmLabel: 'Remover', danger: true }))) return;
    try {
      await api.delete(`/products/${editingId}/images/${imageId}`);
      setExistingImages(prev => prev.filter(img => img.id !== imageId));
    } catch (error) {
      toast.error(mensagemDeErro(error, 'Não foi possível remover a imagem.'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.categoryId) {
      toast.warning('Preencha os campos obrigatórios: nome, preço e categoria.');
      return;
    }
    try {
      const submitData = {
        ...formData,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock) || 0,
        categoryId: parseInt(formData.categoryId),
      };

      let productId = editingId;
      if (editingId) {
        await api.put(`/products/${editingId}`, submitData);
        productId = editingId;
      } else {
        const res = await api.post('/products', submitData);
        productId = res.data.product?.id || res.data.id;
      }

      if (!productId) {
        toast.error('O servidor não confirmou o produto criado. Recarregue a lista antes de tentar de novo.');
        return;
      }

      // Upload new images if any
      if (newImageData.length > 0) {
        const form = new FormData();
        newImageData.forEach((img, idx) => {
          const match = img.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
          if (!match) return;
          const mime = match[1];
          const bstr = atob(match[2]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) u8arr[n] = bstr.charCodeAt(n);
          const file = new File([u8arr], `imagem${idx + 1}.${mime.split('/')[1]}`, { type: mime });
          form.append('images', file);
        });
        await api.post(`/products/${productId}/images`, form, {
          headers: { 'Content-Type': undefined },
        });
      }

      toast.success(editingId ? 'Produto atualizado.' : 'Produto criado.');
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error(mensagemDeErro(error, 'Não foi possível salvar o produto.'));
    }
  };

  const handleEdit = (product) => {
    api.get(`/products/${product.id}/images`).then(res => {
      const imgs = res.data || [];
      setExistingImages(imgs);
      setNewImagePreviews([]);
      setNewImageData([]);
      setFormData({
        name: product.name,
        description: product.description || '',
        price: product.price,
        stock: product.stock || 0,
        categoryId: product.categoryId || '',
        sku: product.sku || '',
        compareAtPrice:        product.compareAtPrice        != null ? product.compareAtPrice        : '',
        pixDiscountPercent:    product.pixDiscountPercent    != null ? product.pixDiscountPercent    : '',
        maxInstallments:       product.maxInstallments       != null ? product.maxInstallments       : '',
        installmentFeePercent: product.installmentFeePercent != null ? product.installmentFeePercent : '',
        promoLabel:            product.promoLabel            || '',
      });
      setEditingId(product.id);
      setShowForm(true);
      window.scrollTo(0, 0);
    });
  };

  const handleDelete = async (product) => {
    if (!(await confirmar({
      title: `Excluir o produto “${product.name}”?`,
      message: 'Ele sai da loja na hora. Não dá para desfazer — para tirar do ar só por um tempo, desative em vez de excluir.',
      confirmLabel: 'Excluir produto',
      danger: true,
    }))) return;
    try {
      await api.delete(`/products/${product.id}`);
      toast.success(`“${product.name}” excluído.`);
      fetchData();
    } catch (error) {
      console.error('Erro ao deletar:', error);
      toast.error(mensagemDeErro(error, 'Não foi possível excluir o produto.'));
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', price: '', stock: '', categoryId: '', sku: '', compareAtPrice: '', pixDiscountPercent: '', maxInstallments: '', installmentFeePercent: '', promoLabel: '' });
    setExistingImages([]);
    setNewImagePreviews([]);
    setNewImageData([]);
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <AdminLayout title="Gerenciar Produtos">
        <div className="admin-loading"><div className="admin-spinner"></div></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Gerenciar Produtos">
      <div className="admin-section" style={{ marginBottom: 20 }}>
        <div className="admin-section-header">
          <div>
            <h2 className="admin-section-title">Produtos ({products.length})</h2>
          </div>
          <button
            onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}
            className={`btn-admin ${showForm ? 'secondary' : 'primary'}`}
            style={{ gap: '8px' }}
          >
            {showForm ? <><X /> Cancelar</> : <><Plus /> Novo Produto</>}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="admin-section" style={{ marginBottom: 20 }}>
          <form onSubmit={handleSubmit} style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700 }}>
              {editingId ? 'Editar Produto' : 'Adicionar Novo Produto'}
            </h3>

            {/* Row 1: Name + Category */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Nome do Produto *</label>
                <input className="admin-input"
                  type="text" name="name"
                  value={formData.name} onChange={handleInputChange}
                  placeholder="Nome do produto" required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Categoria *</label>
                <select className="admin-input" name="categoryId" value={formData.categoryId} onChange={handleInputChange} required>
                  <option value="">Selecione uma categoria</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="admin-form-group">
              <label className="admin-label">Descrição</label>
              <RichTextEditor
                key={editingId || 'new'}
                value={formData.description}
                onChange={html => setFormData(prev => ({ ...prev, description: html }))}
              />
            </div>

            {/* Row 2: Price + Stock */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Preço (R$) *</label>
                <input className="admin-input"
                  type="number" name="price" step="0.01" min="0"
                  value={formData.price} onChange={handleInputChange} placeholder="0.00" required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Estoque (Unidades)</label>
                <input className="admin-input"
                  type="number" name="stock" min="0"
                  value={formData.stock} onChange={handleInputChange} placeholder="0"
                />
              </div>
            </div>

            {/* SKU */}
            <div className="admin-form-group">
              <label className="admin-label">SKU</label>
              <input className="admin-input"
                type="text" name="sku"
                value={formData.sku} onChange={handleInputChange} placeholder="Ex: ZAG-DUCALI-7500"
              />
            </div>

            {/* ── Precificação avançada ───────────────────────────────────────── */}
            <div style={{ borderTop: '1px solid #e5e7eb', margin: '20px 0 16px', paddingTop: 16 }}>
              <h4 style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '.05em' }}>
                Precificação &amp; Condições de Pagamento
              </h4>

              {/* Compare price + Promo label */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-label">
                    Preço &quot;De&quot; — riscado (R$)
                    <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 6, fontSize: 11 }}>opcional</span>
                  </label>
                  <input className="admin-input"
                    type="number" name="compareAtPrice" step="0.01" min="0"
                    value={formData.compareAtPrice} onChange={handleInputChange}
                    placeholder="Ex: 199.90  (deixe vazio para não exibir)"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">
                    Tag / Badge promocional
                    <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 6, fontSize: 11 }}>opcional</span>
                  </label>
                  <select className="admin-input" name="promoLabel" value={formData.promoLabel} onChange={handleInputChange}>
                    <option value="">Sem tag</option>
                    <option value="PROMOÇÃO">PROMOÇÃO</option>
                    <option value="OFERTA">OFERTA</option>
                    <option value="NOVO">NOVO</option>
                    <option value="LANÇAMENTO">LANÇAMENTO</option>
                    <option value="MAIS VENDIDO">MAIS VENDIDO</option>
                    <option value="EXCLUSIVO">EXCLUSIVO</option>
                  </select>
                </div>
              </div>

              {/* PIX discount */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-label">
                    Desconto PIX (%)
                    <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 6, fontSize: 11 }}>vazio = padrão da loja</span>
                  </label>
                  <input className="admin-input"
                    type="number" name="pixDiscountPercent" step="0.5" min="0" max="100"
                    value={formData.pixDiscountPercent} onChange={handleInputChange}
                    placeholder="Ex: 10"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">
                    Máx. parcelas sem juros
                    <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 6, fontSize: 11 }}>vazio = padrão da loja</span>
                  </label>
                  <input className="admin-input"
                    type="number" name="maxInstallments" step="1" min="1" max="24"
                    value={formData.maxInstallments} onChange={handleInputChange}
                    placeholder="Ex: 12"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">
                    Juros por parcela (%)
                    <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 6, fontSize: 11 }}>0 = sem juros</span>
                  </label>
                  <input className="admin-input"
                    type="number" name="installmentFeePercent" step="0.1" min="0" max="30"
                    value={formData.installmentFeePercent} onChange={handleInputChange}
                    placeholder="Ex: 2.5"
                  />
                </div>
              </div>

              {/* Preview */}
              {(formData.price || formData.compareAtPrice || formData.pixDiscountPercent || formData.maxInstallments) && (
                <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
                  <strong style={{ display: 'block', marginBottom: 6, color: '#0369a1' }}>Pré-visualização:</strong>
                  {formData.compareAtPrice && parseFloat(formData.compareAtPrice) > 0 && (
                    <div style={{ color: '#9ca3af', textDecoration: 'line-through', fontSize: 12 }}>
                      De R$ {parseFloat(formData.compareAtPrice).toFixed(2)}
                    </div>
                  )}
                  {formData.price && (
                    <div style={{ fontWeight: 700, fontSize: 16 }}>Por R$ {parseFloat(formData.price || 0).toFixed(2)}</div>
                  )}
                  {formData.pixDiscountPercent && parseFloat(formData.pixDiscountPercent) > 0 && formData.price && (
                    <div style={{ color: '#16a34a', fontSize: 12 }}>
                      {formData.pixDiscountPercent}% de desconto no PIX → R$ {(parseFloat(formData.price) * (1 - parseFloat(formData.pixDiscountPercent) / 100)).toFixed(2)}
                    </div>
                  )}
                  {formData.maxInstallments && parseInt(formData.maxInstallments) > 1 && formData.price && (
                    <div style={{ color: '#374151', fontSize: 12 }}>
                      {(() => {
                        const n = parseInt(formData.maxInstallments) || 1;
                        const fee = parseFloat(formData.installmentFeePercent) || 0;
                        const p = parseFloat(formData.price) || 0;
                        if (fee === 0) return `Ou ${n}x de R$ ${(p / n).toFixed(2)} sem juros`;
                        const r = fee / 100;
                        const pmt = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
                        return `Ou ${n}x de R$ ${pmt.toFixed(2)} (com ${fee}% a.m.)`;
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="admin-form-group">
              <label className="admin-label">
                Imagens do Produto
                <span style={{ fontWeight: 400, color: '#6b7280', marginLeft: 8, fontSize: 12 }}>
                  (múltiplas imagens formam o carrossel na página do produto)
                </span>
              </label>

              {/* Existing images (when editing) */}
              {existingImages.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Imagens salvas:</p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {existingImages.map(img => (
                      <div key={img.id} style={{ position: 'relative', display: 'inline-block' }}>
                        <img
                          src={img.imageUrl}
                          alt={img.altText || 'Imagem'}
                          style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 8, border: img.isPrimary ? '2px solid var(--primary)' : '2px solid #e5e7eb' }}
                        />
                        {img.isPrimary && (
                          <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 10, textAlign: 'center', borderRadius: '0 0 6px 6px' }}>
                            Principal
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeExistingImage(img.id)}
                          style={{ position: 'absolute', top: 2, right: 2, background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                          title="Remover imagem"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New image previews */}
              {newImagePreviews.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Novas imagens (ainda não salvas):</p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {newImagePreviews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative', display: 'inline-block' }}>
                        <img
                          src={src}
                          alt={`Nova ${idx + 1}`}
                          style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 8, border: '2px dashed #9ca3af' }}
                        />
                        <button
                          type="button"
                          onClick={() => removeNewImage(idx)}
                          style={{ position: 'absolute', top: 2, right: 2, background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                          title="Remover imagem"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
              />
              <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>
                Selecione até {MAX_IMAGES} imagens no total (JPEG, PNG, WEBP, GIF — máx. 5MB cada).
                A primeira imagem será a principal.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button type="submit" className="btn-admin primary">
                {editingId ? 'Atualizar Produto' : 'Adicionar Produto'}
              </button>
              <button type="button" onClick={resetForm} className="btn-admin secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Lista de Produtos ({products.length})</h2>
        </div>

        {products.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon"><Package aria-hidden="true" /></div>
            <p>Nenhum produto cadastrado ainda</p>
            <button onClick={() => setShowForm(true)} className="btn-admin primary" style={{ marginTop: 12 }}>
              Adicionar primeiro produto
            </button>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Imagem</th>
                  <th>Nome</th>
                  <th>Categoria</th>
                  <th>Preço</th>
                  <th>Estoque</th>
                  <th>SKU</th>
                  <th title="Exibir na Home">Home</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {products.map(product => (
                  <tr key={product.id}>
                    <td><strong>#{product.id}</strong></td>
                    <td>
                      {product.image
                        ? <img src={product.image} alt={product.name} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6 }} />
                        : <span style={{ color: '#9ca3af', fontSize: 12 }}>Sem imagem</span>
                      }
                    </td>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.Category?.name || '-'}</td>
                    <td style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                      {inlineEdit?.id === product.id && inlineEdit.field === 'price' ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ fontSize: 12 }}>R$</span>
                          <input
                            autoFocus
                            type="number" step="0.01" min="0"
                            value={inlineEdit.value}
                            onChange={e => setInlineEdit(ie => ({ ...ie, value: e.target.value }))}
                            onKeyDown={handleInlineKeyDown}
                            style={{ width: 80, padding: '2px 4px', border: '1px solid var(--primary)', borderRadius: 4, fontSize: 13, fontWeight: 'bold', color: 'var(--primary)' }}
                          />
                          <button onClick={saveInlineEdit} disabled={inlineSaving} title="Salvar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a', fontSize: 14, padding: 2 }}><Check /></button>
                          <button onClick={cancelInlineEdit} title="Cancelar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 14, padding: 2 }}><X /></button>
                        </div>
                      ) : (
                        <span
                          title="Clique para editar"
                          style={{ cursor: 'pointer', borderBottom: '1px dashed var(--primary)' }}
                          onClick={() => startInlineEdit(product, 'price')}
                        >
                          R$ {parseFloat(product.price).toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td>
                      {inlineEdit?.id === product.id && inlineEdit.field === 'stock' ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            autoFocus
                            type="number" min="0"
                            value={inlineEdit.value}
                            onChange={e => setInlineEdit(ie => ({ ...ie, value: e.target.value }))}
                            onKeyDown={handleInlineKeyDown}
                            style={{ width: 64, padding: '2px 4px', border: '1px solid #6b7280', borderRadius: 4, fontSize: 13 }}
                          />
                          <button onClick={saveInlineEdit} disabled={inlineSaving} title="Salvar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a', fontSize: 14, padding: 2 }}><Check /></button>
                          <button onClick={cancelInlineEdit} title="Cancelar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 14, padding: 2 }}><X /></button>
                        </div>
                      ) : (
                        <span
                          title="Clique para editar"
                          style={{ cursor: 'pointer', color: product.stock < 5 ? '#dc2626' : '#16a34a', borderBottom: '1px dashed currentColor' }}
                          onClick={() => startInlineEdit(product, 'stock')}
                        >
                          {product.stock > 0 ? product.stock : 'Fora'}
                        </span>
                      )}
                    </td>
                    <td>{product.sku || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        title={featuredIds.includes(product.id) ? 'Remover da home' : 'Destacar na home'}
                        onClick={() => toggleFeatured(product.id)}
                        disabled={savingFeatured}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: featuredIds.includes(product.id) ? '#f59e0b' : '#d1d5db', transition: 'color 0.15s', padding: 2 }}
                      >
                        <Star />
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button onClick={() => handleEdit(product)} className="btn-admin secondary sm">
                          <PencilSimple /> Editar
                        </button>
                        <button onClick={() => handleDelete(product)} className="btn-admin danger sm">
                          <Trash /> Deletar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
