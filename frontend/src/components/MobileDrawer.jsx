import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaTimes, FaUser, FaBoxOpen, FaSignOutAlt, FaHome, FaStore, FaInfoCircle, FaChevronRight, FaShieldAlt, FaTh } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './MobileDrawer.css';

const NAV_ITEMS = [
  { to: '/', icon: <FaHome />, label: 'Início' },
  { to: '/products', icon: <FaStore />, label: 'Produtos' },
  { to: '/sobre', icon: <FaInfoCircle />, label: 'Sobre Nós' },
];

const USER_ITEMS = [
  { to: '/profile', icon: <FaUser />, label: 'Minha Conta' },
  { to: '/my-orders', icon: <FaBoxOpen />, label: 'Meus Pedidos' },
];

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

export default function MobileDrawer({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get('/categories').then(r => {
      const raw = Array.isArray(r.data) ? r.data : (r.data?.data || []);
      setCategories(raw.filter(c => c && c.name));
    }).catch(() => {});
  }, []);

  useEffect(() => { onClose(); }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <>
      <div className={`mobile-drawer-overlay${isOpen ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />

      <aside className={`mobile-drawer${isOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Menu de navegação">

        {/* Header */}
        <div className="mobile-drawer-header">
          <Link to="/" className="mobile-drawer-logo-link">
            <img src="/logo-ferragem-schneider.png" alt="Ferragem Schneider" className="mobile-drawer-logo" />
          </Link>
          <button className="mobile-drawer-close" onClick={onClose} aria-label="Fechar menu">
            <FaTimes />
          </button>
        </div>

        {/* User block */}
        {user ? (
          <div className="mobile-drawer-user">
            <div className="mobile-drawer-avatar">
              {getInitials(user.name || user.email)}
            </div>
            <div className="mobile-drawer-user-info">
              <span className="mobile-drawer-user-name">{user.name || 'Usuário'}</span>
              <span className="mobile-drawer-user-email">{user.email}</span>
            </div>
          </div>
        ) : (
          <div className="mobile-drawer-guest">
            <div className="mobile-drawer-guest-text">
              <span>Bem-vindo!</span>
              <p>Entre para acessar sua conta</p>
            </div>
            <div className="mobile-drawer-guest-btns">
              <Link to="/login" className="mobile-drawer-btn-login">Entrar</Link>
              <Link to="/register" className="mobile-drawer-btn-register">Criar Conta</Link>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="mobile-drawer-nav">
          <p className="mobile-drawer-section-label">Navegação</p>
          {NAV_ITEMS.map(item => (
            <Link key={item.to} to={item.to} className={`mobile-drawer-item${location.pathname === item.to ? ' active' : ''}`}>
              <span className="mobile-drawer-item-icon">
                {item.icon}
              </span>
              <span className="mobile-drawer-item-label">{item.label}</span>
              <FaChevronRight className="mobile-drawer-item-arrow" />
            </Link>
          ))}

          {categories.length > 0 && (
            <>
              <p className="mobile-drawer-section-label">Departamentos</p>
              {categories.map(cat => (
                <Link key={cat.id} to={`/products?categoryId=${cat.id}`} className="mobile-drawer-item">
                  <span className="mobile-drawer-item-icon"><FaTh /></span>
                  <span className="mobile-drawer-item-label">{cat.name}</span>
                  <FaChevronRight className="mobile-drawer-item-arrow" />
                </Link>
              ))}
            </>
          )}

          {user && (
            <>
              <p className="mobile-drawer-section-label">Minha Conta</p>
              {USER_ITEMS.map(item => (
                <Link key={item.to} to={item.to} className={`mobile-drawer-item${location.pathname === item.to ? ' active' : ''}`}>
                  <span className="mobile-drawer-item-icon">
                    {item.icon}
                  </span>
                  <span className="mobile-drawer-item-label">{item.label}</span>
                  <FaChevronRight className="mobile-drawer-item-arrow" />
                </Link>
              ))}
              {user.role === 'admin' && (
                <Link to="/admin" className="mobile-drawer-item">
                  <span className="mobile-drawer-item-icon">
                    <FaShieldAlt />
                  </span>
                  <span className="mobile-drawer-item-label">Painel Admin</span>
                  <FaChevronRight className="mobile-drawer-item-arrow" />
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="mobile-drawer-footer">
          {user && (
            <button className="mobile-drawer-logout-btn" onClick={handleLogout}>
              <FaSignOutAlt />
              Sair da conta
            </button>
          )}
          <p className="mobile-drawer-footer-brand">Ferragem Schneider © 2026</p>
        </div>

      </aside>
    </>
  );
}

