import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { FaUser, FaMapMarkerAlt, FaLock, FaEdit, FaCheck, FaTimes, FaTrash } from 'react-icons/fa';
import './Profile.css';

export default function Profile() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('info');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [orders, setOrders] = useState([]);
  
  // Personal Info State
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', cpf: '' });
  
  // Password State
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  
  // Addresses State
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    if (user) {
      setFormData({ name: user.name, phone: user.phone || '', cpf: user.cpf || '' });
    }
    fetchOrders();
    fetchAddresses();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const response = await api.get('/orders/my-orders');
      setOrders(response.data.data || response.data || []);
    } catch (err) {
      console.error('Erro ao buscar pedidos:', err);
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Deseja excluir este endereço?')) return;
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch {
      alert('Erro ao excluir endereço.');
    }
  };

  const fetchAddresses = async () => {
    try {
      const response = await api.get('/addresses');
      setAddresses(response.data.data || response.data || []);
    } catch (err) {
      console.error('Erro ao buscar endereços:', err);
    }
  };

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/users/profile', formData);
      showMessage('Perfil atualizado com sucesso!', 'success');
      setEditMode(false);
    } catch (err) {
      showMessage('Erro ao atualizar perfil', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showMessage('As senhas não conferem', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/users/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      showMessage('Senha alterada com sucesso!', 'success');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showMessage(err.response?.data?.message || 'Erro ao alterar senha', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container">
      {/* Header Card */}
      <div className="profile-header">
        <div className="profile-avatar">
          <div className="avatar-circle">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        </div>
        <div className="profile-welcome">
          <h1>Bem-vindo, {user?.name}!</h1>
          <p className="profile-email">{user?.email}</p>
          <p className="profile-member">Membro desde {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-BR') : '---'}</p>
        </div>
        <div className="profile-badge">
          {user?.role === 'admin' ? (
            <span className="badge admin-badge">👑 ADMINISTRADOR</span>
          ) : (
            <span className="badge customer-badge">⭐ CLIENTE</span>
          )}
        </div>
      </div>

      {/* Message Alert */}
      {message && (
        <div className={`alert alert-${messageType}`}>
          {messageType === 'success' ? '✓ ' : '✗ '}{message}
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="profile-tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          <FaUser /> Informações Pessoais
        </button>
        <button
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          📦 Meus Pedidos
        </button>
        <button
          className={`tab-btn ${activeTab === 'addresses' ? 'active' : ''}`}
          onClick={() => setActiveTab('addresses')}
        >
          <FaMapMarkerAlt /> Endereços
        </button>
        <button
          className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <FaLock /> Segurança
        </button>
      </div>

      {/* Tab Contents */}
      <div className="profile-content">

        {/* Informações Pessoais */}
        {activeTab === 'info' && (
          <div className="tab-pane">
            <div className="section-header">
              <h2>Informações Pessoais</h2>
              {!editMode && (
                <button className="btn-edit-toggle" onClick={() => setEditMode(true)}>
                  <FaEdit /> Editar
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitProfile} className="profile-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Email (não pode ser alterado)</label>
                  <input type="email" value={user?.email} disabled className="input-disabled" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Nome Completo</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={!editMode}
                    className={!editMode ? 'input-disabled' : ''}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Telefone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!editMode}
                    placeholder="(55) 99999-9999"
                    className={!editMode ? 'input-disabled' : ''}
                  />
                </div>
                <div className="form-group">
                  <label>CPF</label>
                  <input
                    type="text"
                    name="cpf"
                    value={formData.cpf}
                    onChange={handleChange}
                    disabled={!editMode}
                    placeholder="000.000.000-00"
                    className={!editMode ? 'input-disabled' : ''}
                  />
                </div>
              </div>

              {editMode && (
                <div className="form-actions">
                  <button type="submit" className="btn-primary" disabled={loading}>
                    <FaCheck /> {loading ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setEditMode(false);
                      setFormData({ name: user.name, phone: user.phone || '', cpf: user.cpf || '' });
                    }}
                  >
                    <FaTimes /> Cancelar
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Meus Pedidos */}
        {activeTab === 'orders' && (
          <div className="tab-pane">
            <h2>Histórico de Pedidos</h2>
            {orders.length === 0 ? (
              <div className="empty-state">
                <p>📦 Você ainda não tem pedidos</p>
                <a href="/products" className="btn-primary">Fazer Primeira Compra</a>
              </div>
            ) : (
              <div className="orders-grid">
                {orders.map(order => (
                  <div key={order.id} className="order-card">
                    <div className="order-header">
                      <span className="order-number">Pedido #{order.orderNumber || order.id}</span>
                      <span className={`order-status ${order.status}`}>{order.status}</span>
                    </div>
                    <div className="order-details">
                      <p><strong>Data:</strong> {new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>
                      <p><strong>Total:</strong> R$ {Number(order.totalPrice).toFixed(2)}</p>
                      <p><strong>Pagamento:</strong> <span className={`payment-${order.paymentStatus}`}>{order.paymentStatus}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Endereços */}
        {activeTab === 'addresses' && (
          <div className="tab-pane">
            <h2>Meus Endereços</h2>
            {addresses.length === 0 ? (
              <div className="empty-state">
                <p>📍 Você ainda não tem endereços salvos</p>
              </div>
            ) : (
              <div className="addresses-grid">
                {addresses.map(addr => (
                  <div key={addr.id} className="address-card">
                    <div className="address-card-header">
                      <strong>{addr.type || 'Endereço'}</strong>
                      <button className="address-delete-btn" onClick={() => handleDeleteAddress(addr.id)} title="Excluir endereço"><FaTrash /></button>
                    </div>
                    <p>{addr.street}, {addr.number}</p>
                    {addr.complement && <p>{addr.complement}</p>}
                    <p>{addr.city}, {addr.state} {addr.zipCode}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Segurança */}
        {activeTab === 'security' && (
          <div className="tab-pane">
            <h2>Alterar Senha</h2>
            <form onSubmit={handleChangePassword} className="profile-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Senha Atual</label>
                  <input
                    type="password"
                    name="currentPassword"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Nova Senha</label>
                  <input
                    type="password"
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Confirmar Nova Senha</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Alterando...' : 'Alterar Senha'}
                </button>
              </div>
            </form>

            <div className="security-info">
              <h3>Dicas de Segurança</h3>
              <ul>
                <li>✓ Use uma senha com pelo menos 8 caracteres</li>
                <li>✓ Combine letras maiúsculas, minúsculas e números</li>
                <li>✓ Não compartilhe sua senha com ninguém</li>
                <li>✓ Altere sua senha regularmente</li>
              </ul>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
