import React, { useState } from 'react';
import { FaBars, FaSearch, FaShoppingCart } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import './MobileTopBar.css';

export default function MobileTopBar({ onMenuClick }) {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { getItemCount } = useCart();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/products?search=${encodeURIComponent(search)}`);
      setSearch('');
    }
  };

  return (
    <div className="mobile-top-bar">
      <div className="mobile-topbar-left">
        <Link to="/" className="mobile-topbar-logo">
          <img src="/logo-ferragem-schneider.png" alt="Ferragem Schneider" />
        </Link>
      </div>
      <form className="mobile-topbar-search" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder=""
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Buscar produtos"
        />
        <button type="submit" className="mobile-topbar-search-btn" aria-label="Buscar">
          <FaSearch />
        </button>
      </form>
      <div className="mobile-topbar-actions">
        <button className="mobile-topbar-menu" onClick={onMenuClick} aria-label="Abrir menu">
          <FaBars />
        </button>
      </div>
    </div>
  );
}
