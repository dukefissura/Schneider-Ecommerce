import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

import useCategories from '../utils/useCategories';
import { useStoreSettings } from '../context/StoreSettingsContext';
import ProductSearch from './ProductSearch';
import CartCount from './CartCount';
import useMenuKeyboard from '../utils/useMenuKeyboard';
import { numeroWhatsapp, formatarTelefone, whatsappLink } from '../utils/whatsapp';
import './Header.css';
import { CaretDown, CaretRight, GearSix, Phone, ShoppingCart, SignOut, User } from '@phosphor-icons/react';
import BotaoTema from './BotaoTema';

/* Faixa do topo quando o admin ainda nao configurou a sua. So fatos que o
   sistema cumpre: o fallback antigo anunciava "Até 10x sem juros" e "5% OFF no
   PIX", regras que o checkout nao aplicava. */
const FAIXA_PADRAO = [
  'Retire grátis na loja em Uruguaiana',
  'Pague no PIX ou no cartão',
  'Atendimento pelo WhatsApp',
];

export default function Header() {
  const { user, logout, isAdmin } = useAuth();
  const { getItemCount } = useCart();
  const navigate = useNavigate();
  // Compacto ao rolar: a faixa do topo sai de cena e o resto (busca,
  // carrinho, departamentos) continua a mao. Antes o cabecalho sumia inteiro
  // ao rolar para baixo, levando a busca e o carrinho junto.
  const [compacto, setCompacto] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isDeptMenuOpen, setIsDeptMenuOpen] = useState(false);
  // Departamentos e configuracoes vem das fontes compartilhadas. Antes o
  // cabecalho buscava os dois por conta propria e, sem resposta, inventava
  // departamentos que levavam a buscas por texto (?search=hidraulico) —
  // que dependiam de acertar a grafia do nome do produto.
  const { categorias: categories } = useCategories();
  const { settings } = useStoreSettings();
  const userMenuRef = useRef(null);
  const deptMenuRef = useRef(null);
  const userDropdownTimer = useRef(null);

  const departmentGroups = categories;

  const quickCategoryLinks = (() => {
    if (categories.length === 0) return [];
    try {
      const pinnedIds = JSON.parse(settings.quick_category_ids || '[]');
      if (Array.isArray(pinnedIds) && pinnedIds.length > 0) {
        const ordered = pinnedIds
          .map(id => categories.find(c => c.id === id || c.id === Number(id)))
          .filter(Boolean);
        if (ordered.length > 0) {
          return ordered.map(c => ({ label: c.name, to: `/products?categoryId=${c.id}` }));
        }
      }
    } catch { /* categorias indisponíveis: usa o fallback abaixo */ }
    return categories.slice(0, 7).map(c => ({ label: c.name, to: `/products?categoryId=${c.id}` }));
  })();



  const trustStripItems = (() => {
    try {
      const parsed = JSON.parse(settings.trust_strip_items || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => String(item));
      }
    } catch {
      // keep fallback when malformed JSON
    }

    return FAIXA_PADRAO;
  })();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserDropdownOpen(false);
      }
      if (deptMenuRef.current && !deptMenuRef.current.contains(event.target)) {
        setIsDeptMenuOpen(false);
      }
    };

    // Antes so escutava com o menu da conta aberto: o de departamentos,
    // aberto por clique, nao fechava ao clicar fora.
    if (isUserDropdownOpen || isDeptMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isUserDropdownOpen, isDeptMenuOpen]);

  const userTriggerRef = useRef(null);
  const userListRef = useRef(null);
  const deptTriggerRef = useRef(null);
  const deptListRef = useRef(null);
  const teclasConta = useMenuKeyboard({
    aberto: isUserDropdownOpen,
    abrir: () => setIsUserDropdownOpen(true),
    fechar: () => setIsUserDropdownOpen(false),
    gatilhoRef: userTriggerRef,
    menuRef: userListRef,
  });
  const teclasDepartamentos = useMenuKeyboard({
    aberto: isDeptMenuOpen,
    abrir: () => setIsDeptMenuOpen(true),
    fechar: () => setIsDeptMenuOpen(false),
    gatilhoRef: deptTriggerRef,
    menuRef: deptListRef,
  });

  useEffect(() => {
    const handleScroll = () => setCompacto(window.scrollY > 120);

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogoFallback = useCallback((event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = '/logo-ferragem-schneider.svg';
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/');
  }, [logout, navigate]);

  const closeMenu = useCallback(() => {
    setIsUserDropdownOpen(false);
    setIsDeptMenuOpen(false);
  }, []);


  return (
    <header className={`header${compacto ? ' is-compact' : ''}`}>
      <div className="trust-strip">
        <div className="container trust-strip-content">
          {trustStripItems.slice(0, 4).map((item, idx) => (
            <span key={`trust-item-${idx}`}>{item}</span>
          ))}
        </div>
      </div>
      <div className="container">
        <div className="header-content">
          <div className="header-left">
            {/* Logo */}
            <Link to="/" className="logo" onClick={closeMenu}>
              <img
                src={settings.header_logo_url || '/logo-ferragem-schneider.png'}
                alt="Ferragem Schneider"
                className="logo-image"
                // Proporção do logo: o espaço fica reservado antes de ele chegar.
                width="520"
                height="253"
                onError={handleLogoFallback}
              />
            </Link>

          </div>


          {/* Busca com sugestões. A regra (debounce, teclado, destaque) vive
              no ProductSearch, compartilhada com a barra do celular. */}
          <ProductSearch variant="header" onNavigate={closeMenu} />

          {/* Contact Section */}
          <div className="contact-section">
            <a href={`tel:+${numeroWhatsapp(settings.store_phone_link || settings.store_whatsapp)}`} className="contact-phone">
              <Phone /> {settings.store_phone || formatarTelefone(settings.store_whatsapp)}
            </a>
          </div>

          {/* Header Actions */}
          <div className="header-actions">
            <BotaoTema />
            {user && isAdmin() && (
              <Link to="/admin" className="admin-panel-btn" onClick={closeMenu}>
                <GearSix className="admin-badge" size={18} aria-hidden="true" /> Painel admin
              </Link>
            )}
            <Link
              to="/cart"
              className="cart-link"
              onClick={closeMenu}
              data-cart-target
              aria-label={getItemCount() > 0 ? `Carrinho, ${getItemCount()} ${getItemCount() === 1 ? 'item' : 'itens'}` : 'Carrinho vazio'}
            >
              <ShoppingCart aria-hidden="true" />
              <CartCount count={getItemCount()} className="badge" />
            </Link>

            {user ? (
              <div 
                ref={userMenuRef}
                className={`user-menu ${isUserDropdownOpen ? 'active' : ''}`}
                onMouseEnter={() => { clearTimeout(userDropdownTimer.current); setIsUserDropdownOpen(true); }}
                onMouseLeave={() => { userDropdownTimer.current = setTimeout(() => setIsUserDropdownOpen(false), 200); }}
                onKeyDown={teclasConta}
              >
                <button
                  ref={userTriggerRef}
                  type="button"
                  className="user-trigger"
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  aria-label={`Minha conta${user?.name ? ` (${user.name.split(' ')[0]})` : ''}`}
                  aria-expanded={isUserDropdownOpen}
                  aria-controls="menu-conta"
                >
                  <User aria-hidden="true" />
                </button>
                <div id="menu-conta" ref={userListRef} className={`dropdown ${isUserDropdownOpen ? 'open' : ''}`}>
                  <Link to="/profile" onClick={closeMenu}>Perfil</Link>
                  <Link to="/my-orders" onClick={closeMenu}>Meus pedidos</Link>
                  <button onClick={handleLogout} className="logout-btn">
                    <SignOut /> Sair
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="user-link" onClick={closeMenu} aria-label="Entrar">
                <User />
              </Link>
            )}
          </div>
        </div>

        <div className="category-strip">
          <div className="category-strip-inner">
            <div
              ref={deptMenuRef}
              className={`category-item-departments ${isDeptMenuOpen ? 'active' : ''}`}
              onMouseEnter={() => setIsDeptMenuOpen(true)}
              onMouseLeave={() => setIsDeptMenuOpen(false)}
              onKeyDown={teclasDepartamentos}
            >
              <button
                ref={deptTriggerRef}
                type="button"
                className="category-departments-trigger"
                onClick={() => setIsDeptMenuOpen((open) => !open)}
                aria-expanded={isDeptMenuOpen}
                aria-controls="menu-departamentos"
              >
                Departamentos
                <CaretDown className="category-chevron" aria-hidden="true" />
              </button>

              <div id="menu-departamentos" ref={deptListRef} className={`departments-dropdown ${isDeptMenuOpen ? 'open' : ''}`}>
                <div className="departments-grid">
                  <div className="departments-list">
                    {departmentGroups.map((item) => (
                      <Link
                        key={item.id}
                        to={`/products?categoryId=${item.id}`}
                        className="department-row"
                        onClick={closeMenu}
                      >
                        <span>{item.name}</span>
                        <CaretRight />
                      </Link>
                    ))}
                  </div>

                  {/* O painel dizia "Destaques da Semana — itens mais buscados",
                      mas listava as tres primeiras categorias: nenhuma busca
                      era medida. Agora aponta para o que existe de fato. */}
                  <div className="departments-highlight">
                    <h4>Ver também</h4>
                    <p>Não achou o que procura? Pergunte no WhatsApp se temos na loja.</p>
                    <div className="departments-highlight-links">
                      <Link to="/products" onClick={closeMenu}>Todos os produtos</Link>
                      <Link to="/products?sortBy=bestsellers" onClick={closeMenu}>Mais vendidos</Link>
                      <a href={whatsappLink(settings, 'Olá! Estou procurando um produto e não achei no site.')} target="_blank" rel="noopener noreferrer">
                        Perguntar no WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {quickCategoryLinks.map((item) => (
              <Link key={item.label} to={item.to} className="category-item-link" onClick={closeMenu}>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
