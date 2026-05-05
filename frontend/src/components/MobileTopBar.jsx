import React, { useState, useEffect, useRef } from 'react';
import { FaBars, FaSearch } from 'react-icons/fa';
import { FiHeart } from 'react-icons/fi';
import { useNavigate, Link } from 'react-router-dom';
import './MobileTopBar.css';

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/products?search=${encodeURIComponent(search)}`);
      setSearch('');
    }
  };

  return (
    <div className={`mobile-top-bar${hidden ? ' mobile-top-bar--hidden' : ''}`}>
      <Link to="/profile?tab=favorites" className="mobile-topbar-heart" aria-label="Favoritos">
        <FiHeart />
      </Link>

      <form className="mobile-topbar-search" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder=""
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Buscar produtos"
        />
        <button type="submit" aria-label="Buscar">
          <FaSearch />
        </button>
      </form>

      <button className="mobile-topbar-menu" onClick={onMenuClick} aria-label="Menu">
        <FaBars />
      </button>
    </div>
  );
}
