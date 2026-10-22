import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CaretRight, Heart, MapPin, Package, Plus, ShieldCheck, SignOut, ShoppingCart, Star, Trash, User, X } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AddressForm from '../components/AddressForm';
import PasswordField from '../components/PasswordField';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Price from '../components/ui/Price';
import { Input } from '../components/ui/Field';
import { toast, confirmar } from '../components/ui/feedback';
import { getOptimizedImageUrl } from '../utils/imageOptimization';
import { cpfValido, formatarCpf, formatarTelefone } from '../utils/masks';
import { validatePassword } from '../utils/passwordValidator';
import { formatarMoeda } from '../utils/format';
import { mensagemDeErro } from '../utils/apiError';
import useAddToCart from '../utils/useAddToCart';
import useDocumentTitle from '../utils/useDocumentTitle';
import { STATUS_PEDIDO, aguardandoPagamento } from '../utils/pedidos';
import { caminhoDoProduto } from '../utils/slug';
import './Profile.css';

const ABAS = [
  { id: 'info', icon: User, label: 'Meus dados' },
  { id: 'orders', icon: Package, label: 'Pedidos' },
  { id: 'addresses', icon: MapPin, label: 'Endereços' },
  { id: 'favorites', icon: Heart, label: 'Favoritos' },
  { id: 'security', icon: ShieldCheck, label: 'Senha e conta' },
];

function DadosPessoais({ user }) {
  const { atualizarUsuario } = useAuth();
  const inicial = () => ({ name: user?.name || '', phone: formatarTelefone(user?.phone || ''), cpf: formatarCpf(user?.cpf || '') });
  const [form, setForm] = useState(inicial);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const mudou = JSON.stringify(form) !== JSON.stringify(inicial());

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  const salvar = async (e) => {
    e.preventDefault();
    const novos = {};
    if (form.name.trim().length < 3) novos.name = 'Informe seu nome completo.';
    const tel = form.phone.replace(/\D/g, '');
    if (tel && tel.length < 10) novos.phone = 'Informe o telefone com DDD.';
    if (form.cpf && !cpfValido(form.cpf)) novos.cpf = 'Confira o CPF.';
    setErros(novos);
    const primeiro = Object.keys(novos)[0];
    if (primeiro) { document.getElementById(`pf-${primeiro}`)?.focus(); return; }

    setSalvando(true);
    try {
      const { data } = await api.put('/users/profile', { name: form.name.trim(), phone: tel, cpf: form.cpf.replace(/\D/g, '') });
      atualizarUsuario(data.user || { name: form.name.trim(), phone: tel, cpf: form.cpf.replace(/\D/g, '') });
      toast.success('Dados atualizados.');
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar. Tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} className="pf-form" noValidate>
      {/* Sem modo "Editar": os campos ja chegam editaveis e o botao so
          aparece ativo quando algo mudou. Antes eram dois cliques para
          corrigir um telefone, e os campos desabilitados nem tinham rotulo. */}
      <Input id="pf-email" label="E-mail" value={user?.email || ''} disabled hint="Para trocar o e-mail, fale com a loja." />
      <Input id="pf-name" label="Nome completo" autoComplete="name" value={form.name} onChange={mudar('name')} error={erros.name} />
      <div className="pf-grid-2">
        <Input id="pf-phone" label="Telefone" optional mask="telefone" value={form.phone} onChange={mudar('phone')} error={erros.phone} />
        <Input id="pf-cpf" label="CPF" optional mask="cpf" value={form.cpf} onChange={mudar('cpf')} error={erros.cpf} hint="Preenche o PIX na hora de pagar." />
      </div>
      <div className="pf-actions">
        {mudou && <Button variant="ghost" onClick={() => { setForm(inicial()); setErros({}); }}>Desfazer alterações</Button>}
        <Button type="submit" loading={salvando} disabled={!mudou}>Salvar</Button>
      </div>
    </form>
  );
}

function TrocarSenha() {
  const [form, setForm] = useState({ atual: '', nova: '', confirma: '' });
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  const salvar = async (e) => {
    e.preventDefault();
    const novos = {};
    if (!form.atual) novos.atual = 'Informe a senha atual.';
    if (!validatePassword(form.nova).valid) novos.nova = 'A senha nova ainda não atende a todos os requisitos abaixo.';
    if (form.confirma !== form.nova) novos.confirma = 'As senhas não coincidem.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    setSalvando(true);
    try {
      const r = await api.post('/users/change-password', { currentPassword: form.atual, newPassword: form.nova });
      // A troca de senha invalida todos os tokens anteriores. O servidor
      // devolve um token novo para manter ESTA sessao ativa — as demais
      // (outros dispositivos) caem, que e o comportamento desejado.
      if (r.data?.token) {
        localStorage.setItem('token', r.data.token);
        api.defaults.headers.Authorization = `Bearer ${r.data.token}`;
      }
      toast.success('Senha alterada. As sessões em outros aparelhos foram encerradas.');
      setForm({ atual: '', nova: '', confirma: '' });
    } catch (err) {
      const msg = mensagemDeErro(err, 'Não foi possível alterar a senha. Tente de novo.');
      if (/senha atual/i.test(msg)) setErros({ atual: msg });
      else toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} className="pf-form" noValidate>
      <PasswordField label="Senha atual" value={form.atual} onChange={mudar('atual')} error={erros.atual} autoComplete="current-password" />
      <PasswordField label="Nova senha" value={form.nova} onChange={mudar('nova')} error={erros.nova} autoComplete="new-password" requisitos />
      <PasswordField label="Repita a nova senha" value={form.confirma} onChange={mudar('confirma')} error={erros.confirma} autoComplete="new-password" />
      <div className="pf-actions">
        <Button type="submit" loading={salvando}>Alterar senha</Button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const aba = ABAS.some((a) => a.id === searchParams.get('tab')) ? searchParams.get('tab') : 'info';
  const adicionarAoCarrinho = useAddToCart();
  const [orders, setOrders] = useState(null);
  const [favorites, setFavorites] = useState(null);
  const [addresses, setAddresses] = useState(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useDocumentTitle('Minha conta');

  const carregar = useCallback(() => {
    api.get('/orders/my-orders', { params: { limit: 5 } }).then((r) => setOrders(r.data?.data ?? [])).catch(() => setOrders([]));
    api.get('/addresses').then((r) => setAddresses(r.data?.data ?? r.data ?? [])).catch(() => setAddresses([]));
    api.get('/favorites').then((r) => setFavorites(r.data?.data ?? r.data ?? [])).catch(() => setFavorites([]));
  }, []);

  useEffect(() => { carregar(); }, [carregar]);


  const excluirEndereco = async (addr) => {
    const ok = await confirmar({
      title: 'Excluir este endereço?',
      message: `${addr.street}, ${addr.number} — ${addr.city}. Pedidos já feitos para ele não mudam.`,
      confirmLabel: 'Excluir endereço',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/addresses/${addr.id}`);
      setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
      toast.success('Endereço excluído.');
    } catch {
      toast.error('Não foi possível excluir o endereço.');
    }
  };

  const tornarPadrao = async (addr) => {
    try {
      await api.patch(`/addresses/${addr.id}/set-default`);
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === addr.id })));
      toast.success('Endereço padrão atualizado.');
    } catch {
      toast.error('Não foi possível mudar o endereço padrão.');
    }
  };

  const removerFavorito = async (prod) => {
    try {
      await api.delete(`/favorites/${prod.id}`);
      setFavorites((prev) => prev.filter((f) => (f.Product?.id ?? f.productId ?? f.id) !== prod.id));
      toast.info(`${prod.name} saiu dos favoritos.`);
    } catch {
      toast.error('Não foi possível remover dos favoritos.');
    }
  };

  const excluirConta = async () => {
    const ok = await confirmar({
      title: 'Excluir sua conta?',
      message: 'Apagamos seus dados pessoais, endereços, favoritos, avaliações e carrinho, e você sai da conta. Os pedidos já feitos ficam guardados sem seus dados, pelo prazo que a lei fiscal exige. Não dá para desfazer.',
      confirmLabel: 'Excluir minha conta',
      cancelLabel: 'Manter conta',
      danger: true,
    });
    if (!ok) return;
    setExcluindo(true);
    try {
      const { data } = await api.delete('/users/me');
      toast.success(data?.message || 'Sua conta foi excluída.');
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir a conta. Fale com a loja.'));
      setExcluindo(false);
    }
  };

  const contagem = { orders: orders?.length, addresses: addresses?.length, favorites: favorites?.length };
  const AbaAtual = ABAS.find((a) => a.id === aba);

  return (
    <div className="pf-page">
      <div className="pf-container">
        <aside className="pf-sidebar">
          <div className="pf-avatar-block">
            <div className="pf-avatar" aria-hidden="true">{user?.name?.charAt(0).toUpperCase()}</div>
            <div className="pf-avatar-text">
              <p className="pf-avatar-name">{user?.name}</p>
              <p className="pf-avatar-email">{user?.email}</p>
            </div>
          </div>

          <nav className="pf-nav" aria-label="Minha conta">
            {ABAS.map(({ id, icon: Icone, label }) => (
              <Link
                key={id}
                to={id === 'info' ? '/profile' : `/profile?tab=${id}`}
                replace
                className={`pf-nav-item${aba === id ? ' is-active' : ''}`}
                aria-current={aba === id ? 'page' : undefined}
              >
                <Icone size={20} aria-hidden="true" />
                <span className="pf-nav-label">{label}</span>
                {contagem[id] > 0 && <span className="pf-nav-badge">{contagem[id]}</span>}
              </Link>
            ))}
          </nav>

          <button type="button" className="pf-logout" onClick={() => { logout(); navigate('/'); }}>
            <SignOut size={20} aria-hidden="true" /> Sair da conta
          </button>
        </aside>

        <section className="pf-main" aria-labelledby="pf-titulo">
          <h1 id="pf-titulo" className="pf-title">{AbaAtual.label}</h1>

          {aba === 'info' && (
            <div className="pf-card"><DadosPessoais key={user?.id} user={user} /></div>
          )}

          {aba === 'orders' && (
            <div className="pf-card">
              {orders === null ? null : orders.length === 0 ? (
                <EmptyState icon={<Package size={40} />} title="Nenhum pedido ainda" headingLevel={2} action={<Button as={Link} to="/products">Ver produtos</Button>} />
              ) : (
                <>
                  <ul className="pf-orders">
                    {orders.map((order) => {
                      const st = STATUS_PEDIDO[order.status] || STATUS_PEDIDO.pending;
                      return (
                        <li key={order.id}>
                          <Link to={`/orders/${order.id}`} className="pf-order-row">
                            <span className="pf-order-info">
                              <span className="pf-order-num">Pedido #{order.orderNumber || order.id}</span>
                              <span className="pf-order-date">{new Date(order.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                            </span>
                            {aguardandoPagamento(order) ? <Badge tone="warning">Aguardando pagamento</Badge> : <Badge tone={st.tone}>{st.label}</Badge>}
                            <span className="pf-order-price">{formatarMoeda(order.totalPrice)}</span>
                            <CaretRight size={18} aria-hidden="true" className="pf-order-arrow" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <Link to="/my-orders" className="pf-more">Ver todos os pedidos</Link>
                </>
              )}
            </div>
          )}

          {aba === 'addresses' && (
            <div className="pf-card">
              {addingAddress ? (
                <AddressForm
                  inicial={{ name: user?.name || '', phone: formatarTelefone(user?.phone || '') }}
                  podeCancelar
                  onCancelar={() => setAddingAddress(false)}
                  onSalvo={(a) => {
                    setAddresses((prev) => [...(prev || []).map((x) => (a.isDefault ? { ...x, isDefault: false } : x)), a]);
                    setAddingAddress(false);
                    toast.success('Endereço salvo.');
                  }}
                />
              ) : (
                <Button variant="secondary" iconLeft={<Plus size={18} />} onClick={() => setAddingAddress(true)}>Novo endereço</Button>
              )}

              {addresses?.length === 0 && !addingAddress && (
                <EmptyState icon={<MapPin size={40} />} title="Nenhum endereço salvo" headingLevel={2}>
                  Salve um endereço para não precisar digitar de novo no checkout.
                </EmptyState>
              )}
              {addresses?.length > 0 && (
                <ul className="pf-addr-grid">
                  {addresses.map((addr) => (
                    <li key={addr.id} className={`pf-addr-card${addr.isDefault ? ' is-default' : ''}`}>
                      <p className="pf-addr-name">
                        {addr.name}
                        {addr.isDefault && <Badge tone="primary">Padrão</Badge>}
                      </p>
                      <p>{addr.street}, {addr.number}{addr.complement ? ` – ${addr.complement}` : ''}</p>
                      <p>{addr.neighborhood && `${addr.neighborhood}, `}{addr.city}/{addr.state} · CEP {addr.cep}</p>
                      <div className="pf-addr-actions">
                        {!addr.isDefault && (
                          <button type="button" className="pf-link" onClick={() => tornarPadrao(addr)}>
                            <Star size={16} aria-hidden="true" /> Usar como padrão
                          </button>
                        )}
                        <button type="button" className="pf-link pf-link--danger" onClick={() => excluirEndereco(addr)}>
                          <Trash size={16} aria-hidden="true" /> Excluir
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {aba === 'favorites' && (
            <div className="pf-card">
              {favorites === null ? null : favorites.length === 0 ? (
                <EmptyState icon={<Heart size={40} />} title="Nenhum favorito ainda" headingLevel={2} action={<Button as={Link} to="/products">Ver produtos</Button>}>
                  No carrinho, “Salvar para depois” guarda o produto aqui.
                </EmptyState>
              ) : (
                <ul className="pf-fav-grid">
                  {favorites.map((fav) => {
                    const prod = fav.Product ?? fav;
                    const esgotado = Number(prod.stock) <= 0;
                    return (
                      <li key={prod.id} className="pf-fav-card">
                        <Link to={caminhoDoProduto(prod)} className="pf-fav-link">
                          <span className="pf-fav-img">
                            {prod.image
                              ? <img src={getOptimizedImageUrl(prod.image, { width: 240 })} alt="" width={120} height={120} loading="lazy" />
                              : <Package size={28} aria-hidden="true" />}
                          </span>
                          <span className="pf-fav-name">{prod.name}</span>
                        </Link>
                        <Price product={prod} size="sm" showInstallments={false} />
                        <div className="pf-fav-actions">
                          <Button
                            size="sm"
                            disabled={esgotado}
                            iconLeft={<ShoppingCart size={16} />}
                            onClick={() => adicionarAoCarrinho(prod, 1)}
                          >
                            {esgotado ? 'Esgotado' : 'Adicionar'}
                          </Button>
                          <button type="button" className="pf-icon-btn" onClick={() => removerFavorito(prod)} aria-label={`Remover ${prod.name} dos favoritos`}>
                            <X size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {aba === 'security' && (
            <>
              <div className="pf-card">
                <h2 className="pf-card-title">Alterar senha</h2>
                <p className="pf-muted">Entrou com Google ou Facebook e nunca criou senha? Use “Esqueci minha senha” na tela de entrar para criar uma.</p>
                <TrocarSenha />
              </div>

              <div className="pf-card pf-danger-zone">
                <h2 className="pf-card-title">Excluir conta</h2>
                <p className="pf-muted">
                  Apaga seus dados pessoais, endereços, favoritos e avaliações. Pedidos já feitos ficam guardados
                  sem seus dados, como exige a lei fiscal. <Link to="/politica-de-privacidade#retencao">Saiba mais</Link>.
                </p>
                <div>
                  <Button variant="danger" onClick={excluirConta} loading={excluindo} iconLeft={<Trash size={18} />}>
                    Excluir minha conta
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
