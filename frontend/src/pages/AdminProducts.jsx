import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { FaEdit, FaTrash, FaPlus, FaTimes, FaCheck } from 'react-icons/fa';
import AdminLayout from '../components/AdminLayout';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Inline price/stock editing
  const [inlineEdit, setInlineEdit] = useState(null); // { id, field, value }
  const [inlineSaving, setInlineSaving] = useState(false);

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
  });

  useEffect(() => {
    fetchData();
  }, []);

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
      alert('Erro ao salvar: ' + (err.response?.data?.message || err.message));
    } finally {
      setInlineSaving(false);
    }
  };

  const cancelInlineEdit = () => setInlineEdit(null);

  const handleInlineKeyDown = (e) => {
    if (e.key === 'Enter') saveInlineEdit();
    if (e.key === 'Escape') cancelInlineEdit();
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const maxSizeBytes = 5 * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const validFiles = [];
    const errors = [];

    files.forEach(file => {
      if (file.size > maxSizeBytes) { errors.push(`Arquivo muito grande: ${file.name}`); return; }
      if (!allowedTypes.includes(file.type)) { errors.push(`Tipo inválido: ${file.name}`); return; }
      validFiles.push(file);
    });

    if (errors.length) { alert(errors.join('\n')); return; }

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
    if (!window.confirm('Remover esta imagem?')) return;
    try {
      await api.delete(`/products/${editingId}/images/${imageId}`);
      setExistingImages(prev => prev.filter(img => img.id !== imageId));
    } catch (error) {
      alert('Erro ao remover imagem: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.categoryId) {
      alert('Preencha os campos obrigatórios: Nome, Preço e Categoria');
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
        alert('Produto atualizado com sucesso!');
      } else {
        const res = await api.post('/products', submitData);
        productId = res.data.id || res.data.product?.id;
        alert('Produto criado com sucesso!');
      }

      // Upload new images if any
      if (newImageData.length > 0 && productId) {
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
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      resetForm();
      fetchData();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar produto: ' + (error.response?.data?.message || error.message));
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
      });
      setEditingId(product.id);
      setShowForm(true);
      window.scrollTo(0, 0);
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja deletar este produto?')) return;
    try {
      await api.delete(`/products/${id}`);
      alert('Produto deletado com sucesso!');
      fetchData();
    } catch (error) {
      console.error('Erro ao deletar:', error);
      alert('Erro ao deletar produto');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', price: '', stock: '', categoryId: '', sku: '' });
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
            {showForm ? <><FaTimes /> Cancelar</> : <><FaPlus /> Novo Produto</>}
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
              <textarea className="admin-textarea"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Descreva o produto em detalhes..."
                rows="3"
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

            {/* Images section */}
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
                          <FaTimes size={10} />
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
                          <FaTimes size={10} />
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
                Selecione uma ou mais imagens (JPEG, PNG, WEBP, GIF — máx. 5MB cada).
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
            <div className="admin-empty-icon">📦</div>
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
                          <button onClick={saveInlineEdit} disabled={inlineSaving} title="Salvar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a', fontSize: 14, padding: 2 }}><FaCheck /></button>
                          <button onClick={cancelInlineEdit} title="Cancelar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 14, padding: 2 }}><FaTimes /></button>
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
                          <button onClick={saveInlineEdit} disabled={inlineSaving} title="Salvar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a', fontSize: 14, padding: 2 }}><FaCheck /></button>
                          <button onClick={cancelInlineEdit} title="Cancelar" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 14, padding: 2 }}><FaTimes /></button>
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
                    <td>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button onClick={() => handleEdit(product)} className="btn-admin secondary sm">
                          <FaEdit /> Editar
                        </button>
                        <button onClick={() => handleDelete(product.id)} className="btn-admin danger sm">
                          <FaTrash /> Deletar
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
