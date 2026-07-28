import React, { useState, useEffect, useRef } from 'react';

import { useNavigate, Link } from 'react-router-dom';
import './MobileTopBar.css';
import { House, List, MagnifyingGlass, X } from '@phosphor-icons/react';

export default function MobileTopBar({ onMenuClick }) {
  const [search, setSearch] = useState('');
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      const current = Math.max(0, window.scrollY);
      if (current > lastScrollY.current && current > 60) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastScrollY.current = current;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const searchInputRef = useRef(null);

  const clearSearch = () => {
    setSearch('');
    searchInputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && search) {
      e.preventDefault();
      clearSearch();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/products?search=${encodeURIComponent(search)}`);
      setSearch('');
    }
  };

  return (
    <div className={`mobile-top-bar${hidden ? ' mobile-top-bar--hidden' : ''}`}>
      <Link to="/" className="mobile-topbar-home" aria-label="Ir para a página inicial">
        <House />
      </Link>

      <form className="mobile-topbar-search" onSubmit={handleSubmit} role="search" aria-label="Buscar produtos">
        {/* Lupa à esquerda como ADORNO, não botão: o envio acontece pela
            tecla "Buscar" do teclado do celular, que o type="search" ativa. */}
        <MagnifyingGlass className="mobile-topbar-search-icon" size={18} aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Buscar..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Buscar produtos"
          enterKeyHint="search"
        />
        {search && (
          <button
            type="button"
            className="mobile-topbar-clear"
            onClick={clearSearch}
            aria-label="Limpar busca"
          >
            <X size={14} weight="bold" />
          </button>
        )}
      </form>

      <button className="mobile-topbar-menu" onClick={onMenuClick} aria-label="Menu">
        <List />
      </button>
    </div>
  );
}
