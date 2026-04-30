import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { FaEdit, FaTrash, FaPlus, FaTimes } from 'react-icons/fa';
import AdminLayout from '../components/AdminLayout';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [imagePreviews, setImagePreviews] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    sku: '',
    images: [] // agora é array
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, categoriesRes] = await Promise.all([
        api.get('/products?limit=100'),
        api.get('/categories')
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
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    let validFiles = [];
    let previews = [];
    let errors = [];
    files.forEach(file => {
      if (file.size > maxSizeBytes) {
        errors.push(`Arquivo muito grande: ${file.name}`);
        return;
      }
      if (!allowedTypes.includes(file.type)) {
        errors.push(`Tipo inválido: ${file.name}`);
        return;
      }
      validFiles.push(file);
    });
    if (errors.length) {
      alert(errors.join('\n'));
      return;
    }
    // Ler previews
    Promise.all(validFiles.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = () => reject();
        reader.readAsDataURL(file);
      });
    })).then(results => {
      setImagePreviews(results);
      setFormData(prev => ({
        ...prev,
        images: results
      }));
    });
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
      // Remover campo images do submitData, pois imagens são enviadas separadamente
      delete submitData.images;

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

      // Enviar imagens se houver
      if (formData.images && formData.images.length > 0 && productId) {
        // Converter base64 para blob e enviar via FormData
        const form = new FormData();
        formData.images.forEach((img, idx) => {
          // Extrair mime e base64
          const match = img.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
          if (!match) return;
          const mime = match[1];
          const bstr = atob(match[2]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) u8arr[n] = bstr.charCodeAt(n);
          const file = new File([u8arr], `imagem${idx+1}.${mime.split('/')[1]}`, { type: mime });
          form.append('images', file);
        });
        await api.post(`/products/${productId}/images`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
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
    // Buscar imagens do produto
    api.get(`/products/${product.id}/images`).then(res => {
      const imgs = res.data || [];
      setFormData({
        name: product.name,
        description: product.description || '',
        price: product.price,
        stock: product.stock || 0,
        categoryId: product.categoryId || '',
        sku: product.sku || '',
        images: imgs.map(img => img.url)
      });
      setImagePreviews(imgs.map(img => img.url));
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
    setFormData({
      name: '',
      description: '',
      price: '',
      stock: '',
      categoryId: '',
      sku: '',
      images: []
    });
    setImagePreviews([]);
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
            onClick={() => setShowForm(!showForm)} 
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
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>{editingId ? 'Editar Produto' : 'Adicionar Novo Produto'}</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Imagens do Produto</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                />
                {imagePreviews.length > 0 && (
                  <div style={{ marginTop: '15px', display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative', display: 'inline-block' }}>
                        <img src={src} alt={`Preview ${idx+1}`} style={{ maxWidth: '100px', borderRadius: '8px', marginBottom: 4 }} />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreviews(prev => prev.filter((_, i) => i !== idx));
                            setFormData(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
                          }}
                          className="btn-admin secondary sm"
                          style={{ position: 'absolute', top: 0, right: 0, padding: 2 }}
                          title="Remover imagem"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="admin-label">Descrição</label>
              <textarea className="admin-textarea"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Descreva o produto em detalhes..."
                rows="3"
              />
            </div>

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

            <div className="admin-form-group">
              <label className="admin-label">SKU</label>
              <input className="admin-input"
                type="text" name="sku"
                value={formData.sku} onChange={handleInputChange} placeholder="Ex: ZAG-DUCALI-7500"
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Imagem do Produto</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
              {imagePreview && (
                <div style={{ marginTop: '15px', display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <img src={imagePreview} alt="Preview" style={{ maxWidth: '150px', borderRadius: '8px' }} />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setFormData(prev => ({ ...prev, image: '' }));
                    }}
                    className="btn-admin secondary sm"
                  >
                    Remover Imagem
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', gridColumn: '1 / -1' }}>
              <button type="submit" className="btn-admin primary">{editingId ? 'Atualizar Produto' : 'Adicionar Produto'}</button>
              <button type="button" onClick={resetForm} className="btn-admin secondary">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-section">
        <div className="admin-section-header"><h2 className="admin-section-title">Lista de Produtos ({products.length})</h2></div>
        
        {products.length === 0 ? (
          <div className="admin-empty"><div className="admin-empty-icon">📦</div><p>Nenhum produto cadastrado ainda</p><button onClick={() => setShowForm(true)} className="btn-admin primary" style={{ marginTop: 12 }}>Adicionar primeiro produto</button></div>
        ) : (
          <div className="admin-table-wrap"><table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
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
                  <td><strong>{product.name}</strong></td>
                  <td>{product.Category?.name || '-'}</td>
                  <td style={{ color: 'var(--primary)', fontWeight: 'bold' }}>R$ {parseFloat(product.price).toFixed(2)}</td>
                  <td style={{ color: product.stock < 5 ? '#dc2626' : '#16a34a' }}>
                    {product.stock > 0 ? product.stock : 'Fora'}
                  </td>
                  <td>{product.sku || '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button onClick={() => handleEdit(product)} className="btn-admin secondary sm"><FaEdit /> Editar</button>
                      <button onClick={() => handleDelete(product.id)} className="btn-admin danger sm"><FaTrash /> Deletar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </AdminLayout>
  );
}
