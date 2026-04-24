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
  const [imagePreview, setImagePreview] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    sku: '',
    image: ''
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
    const file = e.target.files[0];
    if (file) {
      // Validar tamanho máximo (5MB)
      const maxSizeBytes = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSizeBytes) {
        alert(`Arquivo muito grande. Tamanho máximo: 5MB. Seu arquivo: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
        e.target.value = ''; // Limpar input
        return;
      }

      // Validar tipo de arquivo
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        alert('Tipo de arquivo inválido. Aceitos: JPEG, PNG, WebP, GIF');
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setFormData(prev => ({
          ...prev,
          image: reader.result
        }));
      };
      reader.onerror = () => {
        alert('Erro ao ler arquivo. Tente novamente.');
        e.target.value = '';
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.categoryId) {
      alert('Preencha os campos obrigatórios: Nome, Preço e Categoria');
      return;
    }

    try {
      let imageUrl = formData.image;

      // Se a imagem for base64 (foi feito upload novo), enviar para servidor primeiro
      if (formData.image && formData.image.startsWith('data:')) {
        const uploadRes = await api.post('/upload/image', {
          imageData: formData.image
        });
        imageUrl = uploadRes.data.imageUrl;
      }

      const submitData = {
        ...formData,
        image: imageUrl,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock) || 0,
        categoryId: parseInt(formData.categoryId)
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, submitData);
        alert('Produto atualizado com sucesso!');
      } else {
        await api.post('/products', submitData);
        alert('Produto criado com sucesso!');
      }

      resetForm();
      fetchData();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar produto: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock || 0,
      categoryId: product.categoryId || '',
      sku: product.sku || '',
      image: product.image || ''
    });
    setImagePreview(product.image || null);
    setEditingId(product.id);
    setShowForm(true);
    window.scrollTo(0, 0);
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
      image: ''
    });
    setImagePreview(null);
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
                <label className="admin-label">Nome do Produto *</label>
                <input className="admin-input"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Ex: Ducha Eletrônica 7500W"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Categoria *</label>
                <select className="admin-select"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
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
