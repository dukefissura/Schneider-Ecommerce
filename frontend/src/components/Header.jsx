import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

import useCategories from '../utils/useCategories';
import { useStoreSettings } from '../context/StoreSettingsContext';
import ProductSearch from './ProductSearch';
import { numeroWhatsapp, formatarTelefone, whatsappLink } from '../utils/whatsapp';
import './Header.css';
import { CaretDown, CaretRight, List, MagnifyingGlass, Phone, ShoppingCart, SignOut, User, X } from '@phosphor-icons/react';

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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isDeptMenuOpen, setIsDeptMenuOpen] = useState(false);
  const [isMobileDeptOpen, setIsMobileDeptOpen] = useState(false);
  const [mobileDeptSearch, setMobileDeptSearch] = useState('');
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


  const filteredMobileDepartments = departmentGroups.filter((item) =>
    item.name.toLowerCase().includes(mobileDeptSearch.trim().toLowerCase())
  );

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

    if (isUserDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isUserDropdownOpen]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY < 50) {
        setIsHeaderVisible(true);
      } else if (currentScrollY > lastScrollY.current) {
        setIsHeaderVisible(false);
      } else {
        setIsHeaderVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogoFallback = useCallback((event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = '/logo-ferragem-schneider.svg';
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setIsMenuOpen(false);
    navigate('/');
  }, [logout, navigate]);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    setIsUserDropdownOpen(false);
    setIsDeptMenuOpen(false);
    setIsMobileDeptOpen(false);
    setMobileDeptSearch('');
  }, []);


  return (
    <header className={`header ${!isHeaderVisible ? 'header-hidden' : 'header-visible'}`}>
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
                onError={handleLogoFallback}
              />
            </Link>

            {/* Navigation */}
            <nav className={`nav ${isMenuOpen ? 'open' : ''}`}>



              <div className={`mobile-departments ${isMobileDeptOpen ? 'open' : ''}`}>
                <button
                  type="button"
                  className="mobile-departments-trigger"
                  aria-expanded={isMobileDeptOpen}
                  onClick={() => setIsMobileDeptOpen((open) => !open)}
                >
                  <span className="mobile-departments-trigger-text">
                    <strong>Departamentos</strong>
                    <small>{departmentGroups.length} categorias</small>
                  </span>
                  <CaretDown className="mobile-departments-chevron" />
                </button>

                <div className={`mobile-departments-list ${isMobileDeptOpen ? 'open' : ''}`}>
                  <div className="mobile-department-search-wrap">
                    <MagnifyingGlass className="mobile-department-search-icon" />
                    <input
                      type="text"
                      className="mobile-department-search-input"
                      placeholder="Buscar departamento"
                      value={mobileDeptSearch}
                      onChange={(e) => setMobileDeptSearch(e.target.value)}
                    />
                  </div>

                  <Link
                    to="/products"
                    onClick={closeMenu}
                    className="mobile-department-link mobile-department-link-all"
                  >
                    <span>Ver todos os produtos</span>
                    <CaretRight />
                  </Link>

                  {filteredMobileDepartments.map((item) => (
                    <Link
                      key={`m-${item.id}`}
                      to={`/products?categoryId=${item.id}`}
                      onClick={closeMenu}
                      className="mobile-department-link"
                    >
                      <span>{item.name}</span>
                      <CaretRight />
                    </Link>
                  ))}

                  {filteredMobileDepartments.length === 0 && (
                    <div className="mobile-department-empty">Nenhum departamento encontrado</div>
                  )}
                </div>
              </div>
            </nav>
          </div>

          {/* Menu Toggle (Mobile) */}
          <button
            className="menu-toggle"
            onClick={() => setIsMenuOpen(open => !open)}
            aria-label="Alternar menu"
            type="button"
          >
            {isMenuOpen ? <X /> : <List />}
          </button>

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
            {user && isAdmin() && (
              <Link to="/admin" className="admin-panel-btn" onClick={closeMenu}>
                <span className="admin-badge">⚙️</span> Painel Admin
              </Link>
            )}
            <Link to="/cart" className="cart-link" onClick={closeMenu}>
              <ShoppingCart />
              {getItemCount() > 0 && <span className="badge">{getItemCount()}</span>}
            </Link>

            {user ? (
              <div 
                ref={userMenuRef}
                className={`user-menu ${isUserDropdownOpen ? 'active' : ''}`}
                onMouseEnter={() => { clearTimeout(userDropdownTimer.current); setIsUserDropdownOpen(true); }}
                onMouseLeave={() => { userDropdownTimer.current = setTimeout(() => setIsUserDropdownOpen(false), 200); }}
              >
                <button
                  type="button"
                  className="user-trigger"
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  aria-label="Abrir menu do usuário"
                >
                  <User />
                </button>
                <div className={`dropdown ${isUserDropdownOpen ? 'open' : ''}`}>
                  <Link to="/profile" onClick={closeMenu}>Perfil</Link>
                  <Link to="/my-orders" onClick={closeMenu}>Meus Pedidos</Link>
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
            >
              <button
                type="button"
                className="category-departments-trigger"
                onClick={() => setIsDeptMenuOpen((open) => !open)}
              >
                Departamentos
                <CaretDown className="category-chevron" />
              </button>

              <div className={`departments-dropdown ${isDeptMenuOpen ? 'open' : ''}`}>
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
