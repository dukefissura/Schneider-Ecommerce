import React from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useCart } from '../context/CartContext';
import './MobileBottomNav.css';
import { ShoppingCart, Storefront, UserCircle } from '@phosphor-icons/react';

/**
 * Dock de navegação mobile — adaptação do padrão "DockMorph" (ruixen.ui) ao
 * stack deste projeto (JSX + CSS com tokens, sem Tailwind/framer-motion).
 *
 * A adaptação mais importante é conceitual: no original, TODA a interação é
 * onMouseEnter/onMouseLeave — a bolha de vidro e o tooltip só aparecem no
 * hover. Em toque não existe hover, então um port literal seria um componente
 * morto no celular. Aqui o gatilho da bolha passa a ser a ROTA ATIVA: ela
 * desliza entre os itens conforme a navegação, e o toque tem retorno próprio
 * via :active.
 *
 * Outras equivalências:
 *   framer-motion (spring)  -> transition CSS com a curva do design system
 *   Tooltip no hover        -> rótulos sempre visíveis (ver nota no CSS)
 *   lucide-react            -> @phosphor-icons/react (já é dependência)
 *   bg-background/30 + blur -> backdrop-filter em CSS puro
 */

const navItems = [
  { label: 'Loja', path: '/', icon: <Storefront size={24} /> },
  { label: 'Carrinho', path: '/cart', icon: <ShoppingCart size={22} />, isCart: true },
  { label: 'Perfil', path: '/profile', icon: <UserCircle size={24} /> },
];

const isItemActive = (item, pathname) =>
  pathname === item.path ||
  (item.path === '/profile' && pathname === '/login');

export default function MobileBottomNav() {
  const location = useLocation();
  const { getItemCount } = useCart();

  const activeIndex = navItems.findIndex((item) => isItemActive(item, location.pathname));
  const itemCount = getItemCount();

  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="Navegação principal"
      style={{ '--dock-active': activeIndex, '--dock-count': navItems.length }}
    >
      {/* A "bolha" que desliza para trás do item ativo. aria-hidden porque é
          puramente decorativa — o estado real é anunciado por aria-current. */}
      <span
        className={`mobile-dock-bubble${activeIndex < 0 ? ' mobile-dock-bubble--hidden' : ''}`}
        aria-hidden="true"
      />

      {navItems.map((item) => {
        const active = isItemActive(item, location.pathname);
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`mobile-bottom-nav-item${active ? ' active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className="mobile-dock-icon">
              {item.icon}
              {item.isCart && itemCount > 0 && (
                <span className="mobile-bottom-nav-cart-badge" aria-hidden="true">
                  {itemCount}
                </span>
              )}
            </span>
            <span className="mobile-bottom-nav-label">{item.label}</span>
            {item.isCart && itemCount > 0 && (
              <span className="sr-only">{itemCount} itens no carrinho</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
