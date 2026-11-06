import { useState, useEffect, useRef } from 'react';

import { Link } from 'react-router-dom';
import ProductSearch from './ProductSearch';
import './MobileTopBar.css';
import { House, List } from '@phosphor-icons/react';

export default function MobileTopBar({ onMenuClick }) {
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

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


  return (
    <div className={`mobile-top-bar${hidden ? ' mobile-top-bar--hidden' : ''}`}>
      <Link to="/" className="mobile-topbar-home" aria-label="Ir para a página inicial">
        <House />
      </Link>

      <ProductSearch variant="mobile" />

      <button className="mobile-topbar-menu" onClick={onMenuClick} aria-label="Menu">
        <List />
      </button>
    </div>
  );
}
