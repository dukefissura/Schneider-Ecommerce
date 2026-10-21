import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

import api from '../services/api';
import { numeroWhatsapp, formatarTelefone } from '../utils/whatsapp';
import './Header.css';
import { CaretDown, CaretRight, List, MagnifyingGlass, Phone, ShoppingCart, SignOut, User, X } from '@phosphor-icons/react';

const FALLBACK_DEPARTMENTS = [
  { name: 'Banheiro' },
  { name: 'Climatização e Ventilação' },
  { name: 'Cozinha' },
  { name: 'Organização da Casa' },
  { name: 'Iluminação' },
  { name: 'Jardim e Lazer' },
  { name: 'Segurança e Comunicação' },
  { name: 'Ferramentas' },
  { name: 'Tintas e Acessórios' },
  { name: 'Materiais de Construção' },
  { name: 'Materiais Elétricos' },
  { name: 'Materiais Hidráulicos' },
  { name: 'Ferragens' },
];

const FALLBACK_QUICK_LINKS = [
  { label: 'Construção', to: '/products?search=construcao' },
  { label: 'Hidráulicos', to: '/products?search=hidraulico' },
  { label: 'Elétricos', to: '/products?search=eletrico' },
  { label: 'Tintas', to: '/products?search=tinta' },
  { label: 'Iluminação', to: '/products?search=iluminacao' },
  { label: 'Ofertas', to: '/products?search=oferta' },
];

export default function Header() {
  const { user, logout, isAdmin } = useAuth();
  const { getItemCount } = useCart();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isDeptMenuOpen, setIsDeptMenuOpen] = useState(false);
  const [isMobileDeptOpen, setIsMobileDeptOpen] = useState(false);
  const [mobileDeptSearch, setMobileDeptSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({});
  const userMenuRef = useRef(null);
  const deptMenuRef = useRef(null);
  const userDropdownTimer = useRef(null);

  const departmentGroups = categories.length > 0
    ? categories.map((c) => ({ id: c.id, name: c.name }))
    : FALLBACK_DEPARTMENTS;

  const quickCategoryLinks = (() => {
    if (categories.length === 0) return FALLBACK_QUICK_LINKS;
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

  const featuredCategoryLinks = categories.length > 3
    ? categories.slice(0, 3).map((c) => ({ label: c.name, to: `/products?categoryId=${c.id}` }))
    : [
      { label: 'Lançamentos', to: '/products?search=lancamento' },
      { label: 'Promoções', to: '/products?search=promocao' },
      { label: 'Linha Profissional', to: '/products?search=profissional' },
    ];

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

    return [
      'Entrega garantida para todo o Brasil',
      'Até 10x sem juros no cartão',
      '5% OFF no PIX',
      'Compra 100% segura',
    ];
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

  useEffect(() => {
    const fetchHeaderData = async () => {
      try {
        const [categoriesRes, settingsRes] = await Promise.allSettled([
          api.get('/categories'),
          api.get('/store-settings'),
        ]);

        if (categoriesRes.status === 'fulfilled') {
          const raw = Array.isArray(categoriesRes.value.data) ? categoriesRes.value.data : (categoriesRes.value.data?.data || []);
          const normalized = raw
            .filter((c) => c && c.name)
            .map((c) => ({ id: c.id, name: c.name }));

          if (normalized.length > 0) {
            setCategories(normalized);
          }
        }

        if (settingsRes.status === 'fulfilled') {
          setSettings(settingsRes.value.data || {});
        }
      } catch {
        // Keep fallback categories if API fails.
      }
    };

    fetchHeaderData();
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

  const searchInputRef = useRef(null);

  // Limpa o campo e devolve o foco a ele — sem o foco de volta, quem usa
  // teclado é jogado para o início da página ao limpar.
  const clearSearch = useCallback(() => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);

  // Escape limpa o campo, comportamento esperado em campos de busca.
  const handleSearchKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && searchQuery) {
      e.preventDefault();
      clearSearch();
    }
  }, [searchQuery, clearSearch]);

  const handleSearch = useCallback((e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
      closeMenu();
    }
  }, [searchQuery, navigate, closeMenu]);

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
                      key={`m-${item.id || item.name}`}
                      to={item.id ? `/products?categoryId=${item.id}` : `/products?search=${encodeURIComponent(item.name)}`}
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

          {/* Search Bar — role="search" cria um marco de navegação que
              leitores de tela listam ("ir para a busca"). */}
          <form className="search-bar" onSubmit={handleSearch} role="search" aria-label="Buscar produtos">
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Buscar produtos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="search-input"
              aria-label="Buscar produtos"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={clearSearch}
                aria-label="Limpar busca"
                title="Limpar busca"
              >
                <X size={14} weight="bold" />
              </button>
            )}
            <button type="submit" className="search-btn" aria-label="Enviar busca">
              <MagnifyingGlass size={18} style={{ display: 'block', width: 18, height: 18, minWidth: 18, minHeight: 18 }} />
            </button>
          </form>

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
                        key={item.id || item.name}
                        to={item.id ? `/products?categoryId=${item.id}` : `/products?search=${encodeURIComponent(item.name)}`}
                        className="department-row"
                        onClick={closeMenu}
                      >
                        <span>{item.name}</span>
                        <CaretRight />
                      </Link>
                    ))}
                  </div>

                  <div className="departments-highlight">
                    <h4>Destaques da Semana</h4>
                    <p>Seleção especial com os itens mais buscados na loja.</p>
                    <div className="departments-highlight-links">
                      {featuredCategoryLinks.map((item) => (
                        <Link key={item.label} to={item.to} onClick={closeMenu}>{item.label}</Link>
                      ))}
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
