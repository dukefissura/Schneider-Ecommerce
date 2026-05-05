import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MdStorefront, MdPersonOutline } from 'react-icons/md';
import { FaShoppingCart } from 'react-icons/fa';
import { useCart } from '../context/CartContext';
import './MobileBottomNav.css';


const navItems = [
  { label: 'Loja', path: '/', icon: <MdStorefront size={26} /> },
  { label: 'Carrinho', path: '/cart', icon: <FaShoppingCart size={23} />, isCart: true },
  { label: 'Perfil', path: '/profile', icon: <MdPersonOutline size={25} /> },
];

export default function MobileBottomNav() {
  const location = useLocation();
  const { getItemCount } = useCart();
  return (
    <nav className="mobile-bottom-nav">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={
            'mobile-bottom-nav-item' +
            (location.pathname === item.path || (item.path === '/profile' && location.pathname === '/login') ? ' active' : '')
          }
        >
          {item.icon}
          {item.isCart && getItemCount() > 0 && (
            <span className="mobile-bottom-nav-cart-badge">{getItemCount()}</span>
          )}
          <span className="mobile-bottom-nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
