import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  FaUser, FaMapMarkerAlt, FaLock, FaEdit, FaCheck, FaTimes, FaTrash,
  FaBoxOpen, FaHeart, FaSignOutAlt, FaPlus, FaChevronRight, FaShieldAlt,
  FaEye, FaEyeSlash
} from 'react-icons/fa';
import './Profile.css';

const STATUS_MAP = {
  pending:    { label: 'Pendente',    color: '#f59e0b', bg: '#fef3c7' },
  processing: { label: 'Processando', color: '#3b82f6', bg: '#dbeafe' },
  shipped:    { label: 'Enviado',     color: '#8b5cf6', bg: '#ede9fe' },
  delivered:  { label: 'Entregue',    color: '#10b981', bg: '#d1fae5' },
  cancelled:  { label: 'Cancelado',   color: '#ef4444', bg: '#fee2e2' },
};

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('info');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', cpf: '' });
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState({ current: false, new: false, confirm: false });
  const [addresses, setAddresses] = useState([]);
  const [addingAddress, setAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', cep: '' });

  useEffect(() => {
    if (user) setFormData({ name: user.name, phone: user.phone || '', cpf: user.cpf || '' });
    fetchOrders();
    fetchAddresses();
    fetchFavorites();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const r = await api.get('/orders/my-orders?limit=5');
      setOrders(r.data?.data ?? r.data ?? []);
    } catch { setOrders([]); }
  };

  const fetchAddresses = async () => {
    try {
      const r = await api.get('/addresses');
      setAddresses(r.data?.data ?? r.data ?? []);
    } catch { setAddresses([]); }
  };

  const fetchFavorites = async () => {
    try {
      const r = await api.get('/favorites');
      setFavorites(r.data?.data ?? r.data ?? []);
    } catch { setFavorites([]); }
  };

  const showMessage = (text, type = 'success') => {
    setMessage(text); setMessageType(type);
    setTimeout(() => setMessage(''), 4000);
  };

  const handleSubmitProfile = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await api.put('/users/profile', formData);
      showMessage('Perfil atualizado com sucesso!');
      setEditMode(false);
    } catch { showMessage('Erro ao atualizar perfil', 'error'); }
    finally { setLoading(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword)
      return showMessage('As senhas não conferem', 'error');
    setLoading(true);
    try {
      await api.post('/users/change-password', { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword });
      showMessage('Senha alterada com sucesso!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { showMessage(err.response?.data?.message || 'Erro ao alterar senha', 'error'); }
    finally { setLoading(false); }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Deseja excluir este endereço?')) return;
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch { alert('Erro ao excluir endereço.'); }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const r = await api.post('/addresses', newAddress);
      setAddresses(prev => [...prev, r.data]);
      setAddingAddress(false);
      setNewAddress({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', cep: '' });
      showMessage('Endereço adicionado!');
    } catch { showMessage('Erro ao adicionar endereço', 'error'); }
    finally { setLoading(false); }
  };

  const handleRemoveFavorite = async (productId) => {
    try {
      await api.delete(`/favorites/${productId}`);
      setFavorites(prev => prev.filter(f => (f.Product?.id ?? f.productId) !== productId));
    } catch { alert('Erro ao remover favorito.'); }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  const TABS = [
    { id: 'info',      icon: <FaUser />,        label: 'Meu Perfil' },
    { id: 'orders',    icon: <FaBoxOpen />,      label: 'Pedidos' },
    { id: 'addresses', icon: <FaMapMarkerAlt />, label: 'Endereços' },
    { id: 'favorites', icon: <FaHeart />,        label: 'Favoritos' },
    { id: 'security',  icon: <FaShieldAlt />,    label: 'Segurança' },
  ];

  return (
    <div className="pf-page">
      <div className="pf-container">

        {/* Sidebar */}
        <aside className="pf-sidebar">
          <div className="pf-avatar-block">
            <div className="pf-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
            <div>
              <p className="pf-avatar-name">{user?.name}</p>
              <p className="pf-avatar-email">{user?.email}</p>
            </div>
          </div>

          <nav className="pf-nav">
            {TABS.map(t => (
              <button key={t.id} className={`pf-nav-item ${activeTab === t.id ? 'pf-nav-item--active' : ''}`} onClick={() => setActiveTab(t.id)}>
                <span className="pf-nav-icon">{t.icon}</span>
                <span className="pf-nav-label">{t.label}</span>
                {t.id === 'orders'    && orders.length    > 0 && <span className="pf-nav-badge">{orders.length}</span>}
                {t.id === 'favorites' && favorites.length > 0 && <span className="pf-nav-badge">{favorites.length}</span>}
                <FaChevronRight className="pf-nav-arrow" />
              </button>
            ))}
          </nav>

          <button className="pf-logout" onClick={handleLogout}>
            <FaSignOutAlt /> Sair da conta
          </button>
        </aside>

        {/* Main */}
        <main className="pf-main">
          {message && (
            <div className={`pf-alert pf-alert--${messageType}`}>
              {messageType === 'success' ? <FaCheck /> : <FaTimes />} {message}
            </div>
          )}

          {/* ── Meu Perfil ── */}
          {activeTab === 'info' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Informações Pessoais</h2>
                {!editMode && (
                  <button className="pf-btn-ghost" onClick={() => setEditMode(true)}><FaEdit /> Editar</button>
                )}
              </div>
              <form onSubmit={handleSubmitProfile} className="pf-form">
                <div className="pf-field">
                  <label>Email</label>
                  <input type="email" value={user?.email} disabled />
                  <span className="pf-field-hint">O e-mail não pode ser alterado</span>
                </div>
                <div className="pf-row">
                  <div className="pf-field">
                    <label>Nome Completo</label>
                    <input type="text" name="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} disabled={!editMode} />
                  </div>
                </div>
                <div className="pf-row">
                  <div className="pf-field">
                    <label>Telefone</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} disabled={!editMode} placeholder="(55) 99999-9999" />
                  </div>
                  <div className="pf-field">
                    <label>CPF</label>
                    <input type="text" name="cpf" value={formData.cpf} onChange={e => setFormData({...formData, cpf: e.target.value})} disabled={!editMode} placeholder="000.000.000-00" />
                  </div>
                </div>
                {editMode && (
                  <div className="pf-actions">
                    <button type="submit" className="pf-btn-primary" disabled={loading}><FaCheck /> {loading ? 'Salvando...' : 'Salvar'}</button>
                    <button type="button" className="pf-btn-secondary" onClick={() => { setEditMode(false); setFormData({ name: user.name, phone: user.phone || '', cpf: user.cpf || '' }); }}><FaTimes /> Cancelar</button>
                  </div>
                )}
              </form>

              {/* Stats strip */}
              <div className="pf-stats">
                <div className="pf-stat" onClick={() => setActiveTab('orders')} style={{cursor:'pointer'}}>
                  <span className="pf-stat-num">{orders.length}</span>
                  <span className="pf-stat-label">Pedidos</span>
                </div>
                <div className="pf-stat" onClick={() => setActiveTab('addresses')} style={{cursor:'pointer'}}>
                  <span className="pf-stat-num">{addresses.length}</span>
                  <span className="pf-stat-label">Endereços</span>
                </div>
                <div className="pf-stat" onClick={() => setActiveTab('favorites')} style={{cursor:'pointer'}}>
                  <span className="pf-stat-num">{favorites.length}</span>
                  <span className="pf-stat-label">Favoritos</span>
                </div>
              </div>
            </div>
          )}

          {/* ── Pedidos ── */}
          {activeTab === 'orders' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Meus Pedidos</h2>
                <Link to="/my-orders" className="pf-btn-ghost">Ver todos <FaChevronRight /></Link>
              </div>
              {orders.length === 0 ? (
                <div className="pf-empty"><FaBoxOpen className="pf-empty-icon" /><p>Nenhum pedido ainda</p><Link to="/products" className="pf-btn-primary">Explorar produtos</Link></div>
              ) : (
                <div className="pf-orders">
                  {orders.slice(0, 5).map(order => {
                    const st = STATUS_MAP[order.status] || STATUS_MAP.pending;
                    return (
                      <Link key={order.id} to={`/orders/${order.id}`} className="pf-order-row">
                        <div className="pf-order-info">
                          <span className="pf-order-num">#{order.orderNumber || order.id}</span>
                          <span className="pf-order-date">{new Date(order.createdAt).toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric' })}</span>
                        </div>
                        <span className="pf-order-status" style={{ color: st.color, background: st.bg }}>{st.label}</span>
                        <span className="pf-order-price">R$ {Number(order.totalPrice || 0).toFixed(2)}</span>
                        <FaChevronRight className="pf-order-arrow" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Endereços ── */}
          {activeTab === 'addresses' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Meus Endereços</h2>
                <button className="pf-btn-ghost" onClick={() => setAddingAddress(v => !v)}><FaPlus /> Adicionar</button>
              </div>

              {addingAddress && (
                <form onSubmit={handleAddAddress} className="pf-form pf-addr-form">
                  <div className="pf-row">
                    <div className="pf-field" style={{flex:2}}>
                      <label>Rua / Logradouro</label>
                      <input required value={newAddress.street} onChange={e => setNewAddress({...newAddress, street: e.target.value})} placeholder="Rua das Flores" />
                    </div>
                    <div className="pf-field">
                      <label>Número</label>
                      <input required value={newAddress.number} onChange={e => setNewAddress({...newAddress, number: e.target.value})} placeholder="123" />
                    </div>
                  </div>
                  <div className="pf-row">
                    <div className="pf-field">
                      <label>Complemento</label>
                      <input value={newAddress.complement} onChange={e => setNewAddress({...newAddress, complement: e.target.value})} placeholder="Apto 2" />
                    </div>
                    <div className="pf-field">
                      <label>Bairro</label>
                      <input required value={newAddress.neighborhood} onChange={e => setNewAddress({...newAddress, neighborhood: e.target.value})} placeholder="Centro" />
                    </div>
                  </div>
                  <div className="pf-row">
                    <div className="pf-field" style={{flex:2}}>
                      <label>Cidade</label>
                      <input required value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} placeholder="Uruguaiana" />
                    </div>
                    <div className="pf-field">
                      <label>Estado</label>
                      <input required value={newAddress.state} onChange={e => setNewAddress({...newAddress, state: e.target.value})} placeholder="RS" maxLength={2} />
                    </div>
                    <div className="pf-field">
                      <label>CEP</label>
                      <input required value={newAddress.cep} onChange={e => setNewAddress({...newAddress, cep: e.target.value})} placeholder="97500-000" />
                    </div>
                  </div>
                  <div className="pf-actions">
                    <button type="submit" className="pf-btn-primary" disabled={loading}><FaCheck /> {loading ? 'Salvando...' : 'Salvar endereço'}</button>
                    <button type="button" className="pf-btn-secondary" onClick={() => setAddingAddress(false)}><FaTimes /> Cancelar</button>
                  </div>
                </form>
              )}

              {addresses.length === 0 && !addingAddress ? (
                <div className="pf-empty"><FaMapMarkerAlt className="pf-empty-icon" /><p>Nenhum endereço cadastrado</p></div>
              ) : (
                <div className="pf-addr-grid">
                  {addresses.map(addr => (
                    <div key={addr.id} className="pf-addr-card">
                      <div className="pf-addr-top">
                        <FaMapMarkerAlt className="pf-addr-pin" />
                        <button className="pf-addr-del" onClick={() => handleDeleteAddress(addr.id)} title="Excluir"><FaTrash /></button>
                      </div>
                      <p className="pf-addr-street">{addr.street}, {addr.number}{addr.complement ? ` – ${addr.complement}` : ''}</p>
                      <p className="pf-addr-city">{addr.neighborhood && `${addr.neighborhood}, `}{addr.city} – {addr.state}</p>
                      <p className="pf-addr-cep">CEP: {addr.zipCode || addr.cep}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Favoritos ── */}
          {activeTab === 'favorites' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Meus Favoritos</h2>
                <Link to="/products" className="pf-btn-ghost">Ver produtos <FaChevronRight /></Link>
              </div>
              {favorites.length === 0 ? (
                <div className="pf-empty"><FaHeart className="pf-empty-icon" /><p>Nenhum favorito ainda</p><Link to="/products" className="pf-btn-primary">Explorar produtos</Link></div>
              ) : (
                <div className="pf-fav-grid">
                  {favorites.map(fav => {
                    const prod = fav.Product ?? fav;
                    return (
                      <div key={prod.id} className="pf-fav-card">
                        <button className="pf-fav-del" onClick={() => handleRemoveFavorite(prod.id)} title="Remover"><FaTimes /></button>
                        <Link to={`/products/${prod.id}`}>
                          {prod.images?.[0]
                            ? <img src={prod.images[0]} alt={prod.name} className="pf-fav-img" />
                            : <div className="pf-fav-img pf-fav-img--empty"><FaBoxOpen /></div>
                          }
                          <div className="pf-fav-info">
                            <span className="pf-fav-name">{prod.name}</span>
                            <span className="pf-fav-price">R$ {Number(prod.price || 0).toFixed(2)}</span>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Segurança ── */}
          {activeTab === 'security' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Segurança</h2>
              </div>
              <form onSubmit={handleChangePassword} className="pf-form">
                <p className="pf-section-sub">Alterar senha</p>
                {['currentPassword', 'newPassword', 'confirmPassword'].map(field => (
                  <div className="pf-field" key={field}>
                    <label>{field === 'currentPassword' ? 'Senha atual' : field === 'newPassword' ? 'Nova senha' : 'Confirmar nova senha'}</label>
                    <div className="pf-pwd-wrap">
                      <input
                        type={showPwd[field.replace('Password','').replace('confirm','confirm')] ? 'text' : 'password'}
                        name={field}
                        value={passwordData[field]}
                        onChange={e => setPasswordData({...passwordData, [field]: e.target.value})}
                        required
                      />
                      <button type="button" className="pf-pwd-eye" onClick={() => {
                        const k = field === 'currentPassword' ? 'current' : field === 'newPassword' ? 'new' : 'confirm';
                        setShowPwd(p => ({...p, [k]: !p[k]}));
                      }}>
                        {showPwd[field === 'currentPassword' ? 'current' : field === 'newPassword' ? 'new' : 'confirm'] ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                ))}
                <div className="pf-actions">
                  <button type="submit" className="pf-btn-primary" disabled={loading}><FaLock /> {loading ? 'Alterando...' : 'Alterar Senha'}</button>
                </div>
              </form>

              <div className="pf-security-tips">
                <p className="pf-section-sub">Dicas de segurança</p>
                <ul>
                  <li>✓ Mínimo de 8 caracteres</li>
                  <li>✓ Combine maiúsculas, minúsculas e números</li>
                  <li>✓ Não compartilhe sua senha</li>
                  <li>✓ Altere periodicamente</li>
                </ul>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}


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
