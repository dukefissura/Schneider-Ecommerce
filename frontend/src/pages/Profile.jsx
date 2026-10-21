import { useState, useEffect } from 'react';
import { toast, confirmar } from '../components/ui/feedback';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Profile.css';
import { CaretRight, Check, Eye, EyeSlash, Heart, Lock, MapPin, Package, PencilSimple, Plus, ShieldCheck, SignOut, Trash, User, X } from '@phosphor-icons/react';

// Apenas o rotulo. As cores por status (ambar, azul, roxo, verde, vermelho)
// somaram cinco tons alheios a paleta da loja, cada pedido puxando o olho
// para uma cor diferente numa lista que deveria ser lida em sequencia.
const STATUS_MAP = {
  pending:    { label: 'Pendente' },
  processing: { label: 'Processando' },
  shipped:    { label: 'Enviado' },
  delivered:  { label: 'Entregue' },
  cancelled:  { label: 'Cancelado' },
};

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'info');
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
      showMessage('Perfil atualizado.');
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
      const r = await api.post('/users/change-password', { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword });
      // A troca de senha invalida todos os tokens anteriores. O servidor
      // devolve um token novo para manter ESTA sessao ativa — as demais
      // (outros dispositivos) caem, que e o comportamento desejado.
      if (r.data?.token) {
        localStorage.setItem('token', r.data.token);
        api.defaults.headers.Authorization = `Bearer ${r.data.token}`;
      }
      showMessage('Senha alterada com sucesso! As sessões em outros dispositivos foram encerradas.');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { showMessage(err.response?.data?.message || 'Erro ao alterar senha', 'error'); }
    finally { setLoading(false); }
  };

  const handleDeleteAddress = async (id) => {
    if (!(await confirmar({ title: 'Excluir este endereço?', message: 'Pedidos já feitos para ele não mudam.', confirmLabel: 'Excluir', danger: true }))) return;
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch { toast.error('Não foi possível excluir o endereço.'); }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const r = await api.post('/addresses', newAddress);
      setAddresses(prev => [...prev, r.data]);
      setAddingAddress(false);
      setNewAddress({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', cep: '' });
      showMessage('Endereço adicionado.');
    } catch { showMessage('Erro ao adicionar endereço', 'error'); }
    finally { setLoading(false); }
  };

  const handleRemoveFavorite = async (productId) => {
    try {
      await api.delete(`/favorites/${productId}`);
      setFavorites(prev => prev.filter(f => (f.Product?.id ?? f.productId) !== productId));
    } catch { toast.error('Não foi possível remover dos favoritos.'); }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  const TABS = [
    { id: 'info',      icon: <User />,        label: 'Meu Perfil' },
    { id: 'orders',    icon: <Package />,      label: 'Pedidos' },
    { id: 'addresses', icon: <MapPin />, label: 'Endereços' },
    { id: 'favorites', icon: <Heart />,        label: 'Favoritos' },
    { id: 'security',  icon: <ShieldCheck />,    label: 'Segurança' },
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
                {t.id === 'addresses' && addresses.length > 0 && <span className="pf-nav-badge">{addresses.length}</span>}
                {t.id === 'favorites' && favorites.length > 0 && <span className="pf-nav-badge">{favorites.length}</span>}
                {/* Sem chevron: ele aparecia em TODOS os itens, sugerindo ida
                    para outra página quando isto apenas troca de aba na mesma
                    tela. O item ativo já se identifica pela barra laranja à
                    esquerda e pelo peso da fonte. */}
              </button>
            ))}
          </nav>

          <button className="pf-logout" onClick={handleLogout}>
            <SignOut /> Sair da conta
          </button>
        </aside>

        {/* Main */}
        <main className="pf-main">
          {message && (
            <div className={`pf-alert pf-alert--${messageType}`}>
              {messageType === 'success' ? <Check /> : <X />} {message}
            </div>
          )}

          {/* ── Meu Perfil ── */}
          {activeTab === 'info' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Informações pessoais</h2>
                {!editMode && (
                  <button className="pf-btn-ghost" onClick={() => setEditMode(true)}><PencilSimple /> Editar</button>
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
                    <label>Nome completo</label>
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
                    <button type="submit" className="pf-btn-primary" disabled={loading}><Check /> {loading ? 'Salvando...' : 'Salvar'}</button>
                    <button type="button" className="pf-btn-secondary" onClick={() => { setEditMode(false); setFormData({ name: user.name, phone: user.phone || '', cpf: user.cpf || '' }); }}><X /> Cancelar</button>
                  </div>
                )}
              </form>

              {/* A faixa de contadores (Pedidos / Endereços / Favoritos) foi
                  removida: repetia exatamente os três itens da barra lateral,
                  que já mostra as mesmas contagens em badge. Três números
                  grandes em colunas iguais é o formato de painel genérico — e
                  aqui ainda exibia "0 Favoritos", um dado morto ocupando um
                  terço da largura. As contagens vivem num lugar só agora. */}
            </div>
          )}

          {/* ── Pedidos ── */}
          {activeTab === 'orders' && (
            <div className="pf-card">
              <div className="pf-card-head">
                <h2>Meus pedidos</h2>
                <Link to="/my-orders" className="pf-btn-ghost">Ver todos <CaretRight /></Link>
              </div>
              {orders.length === 0 ? (
                <div className="pf-empty"><Package className="pf-empty-icon" /><p>Nenhum pedido ainda</p><Link to="/products" className="pf-btn-primary">Explorar produtos</Link></div>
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
                        <span className="pf-order-status">{st.label}</span>
                        <span className="pf-order-price">R$ {Number(order.totalPrice || 0).toFixed(2)}</span>
                        <CaretRight className="pf-order-arrow" />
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
                <h2>Meus endereços</h2>
                <button className="pf-btn-ghost" onClick={() => setAddingAddress(v => !v)}><Plus /> Adicionar</button>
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
                    <button type="submit" className="pf-btn-primary" disabled={loading}><Check /> {loading ? 'Salvando...' : 'Salvar endereço'}</button>
                    <button type="button" className="pf-btn-secondary" onClick={() => setAddingAddress(false)}><X /> Cancelar</button>
                  </div>
                </form>
              )}

              {addresses.length === 0 && !addingAddress ? (
                <div className="pf-empty"><MapPin className="pf-empty-icon" /><p>Nenhum endereço cadastrado</p></div>
              ) : (
                <div className="pf-addr-grid">
                  {addresses.map(addr => (
                    <div key={addr.id} className="pf-addr-card">
                      <div className="pf-addr-top">
                        <MapPin className="pf-addr-pin" />
                        <button type="button" className="pf-addr-del" onClick={() => handleDeleteAddress(addr.id)} aria-label="Excluir endereço" title="Excluir endereço"><Trash aria-hidden="true" /></button>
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
                <h2>Meus favoritos</h2>
                <Link to="/products" className="pf-btn-ghost">Ver produtos <CaretRight /></Link>
              </div>
              {favorites.length === 0 ? (
                <div className="pf-empty"><Heart className="pf-empty-icon" /><p>Nenhum favorito ainda</p><Link to="/products" className="pf-btn-primary">Explorar produtos</Link></div>
              ) : (
                <div className="pf-fav-grid">
                  {favorites.map(fav => {
                    const prod = fav.Product ?? fav;
                    return (
                      <div key={prod.id} className="pf-fav-card">
                        <button type="button" className="pf-fav-del" onClick={() => handleRemoveFavorite(prod.id)} aria-label={`Remover ${prod.name} dos favoritos`} title="Remover dos favoritos"><X aria-hidden="true" /></button>
                        <Link to={`/products/${prod.id}`}>
                          {prod.images?.[0]
                            ? <img src={prod.images[0]} alt={prod.name} className="pf-fav-img" />
                            : <div className="pf-fav-img pf-fav-img--empty"><Package /></div>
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
                        {showPwd[field === 'currentPassword' ? 'current' : field === 'newPassword' ? 'new' : 'confirm'] ? <EyeSlash /> : <Eye />}
                      </button>
                    </div>
                  </div>
                ))}
                <div className="pf-actions">
                  <button type="submit" className="pf-btn-primary" disabled={loading}><Lock /> {loading ? 'Alterando...' : 'Alterar Senha'}</button>
                </div>
              </form>

              <div className="pf-security-tips">
                <p className="pf-section-sub">Dicas de segurança</p>
                <ul>
                  {/* Sem "altere periodicamente": troca forçada leva a senhas
                      mais fracas e previsíveis, e deixou de ser recomendação. */}
                  <li>Use pelo menos 8 caracteres; uma frase longa é mais forte que uma palavra curta.</li>
                  <li>Não use a mesma senha de outro site.</li>
                  <li>Não compartilhe sua senha — a loja nunca vai pedi-la por WhatsApp ou e-mail.</li>
                </ul>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

