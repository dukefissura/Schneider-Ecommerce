import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { getOptimizedImageUrl, getResponsiveSizes } from '../utils/imageOptimization';
import './Home.css';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [dbBanners, setDbBanners] = useState([]);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const defaultMiniCarousels = [
    {
      title: 'Torneiras & Duchas',
      link: '/products',
      slides: [
        { image: '/banners/banner-torneiras-duchas.png', alt: 'Torneiras & Duchas' },
      ]
    },
    {
      title: 'Tomadas & Interruptores',
      link: '/products',
      slides: [
        { image: '/banners/banner-interruptores.png', alt: 'Tomadas & Interruptores' },
      ]
    },
    {
      title: 'Ofertas Especiais',
      link: '/products',
      slides: [
        { image: '/banners/banner-ofertas-especiais.png', alt: 'Ofertas Especiais' },
      ]
    },
    {
      title: 'Novidades',
      link: '/products',
      slides: [
        { image: '/banners/banner-novidades.png', alt: 'Novidades' },
      ]
    },
  ];

  const staticBanners = [
    { id: 2, imageUrl: '/banners/banner-tramontina.png', title: 'Tramontina', linkUrl: '/products' },
    { id: 4, imageUrl: '/banners/banner-grande-3.png', title: 'Banner Grande 3', linkUrl: '/products' },
  ];

  const banners = dbBanners;

  const defaultMediumBanners = [
    {
      id: 1,
      image: '/banners/prancheta-1.png',
      alt: 'Compre no site e retire na loja',
      link: '/products'
    },
    {
      id: 2,
      image: '/banners/prancheta-2.png',
      alt: 'Parcele suas compras',
      link: '/products'
    },
    {
      id: 3,
      image: '/banners/prancheta-3.png',
      alt: 'Entrega rápida e flexível',
      link: '/products'
    },
    {
      id: 4,
      image: '/banners/prancheta-4.png',
      alt: 'Atendimento 100% humanizado',
      link: '/products'
    }
  ];

  const parseSettingsArray = (raw, fallback) => {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  };

  const safeHref = (value, fallback = '/products') => {
    if (!value || typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (trimmed.startsWith('/')) return trimmed;

    try {
      const url = new URL(trimmed);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return trimmed;
      }
      return fallback;
    } catch (_) {
      return fallback;
    }
  };

  const safeInternalRoute = (value, fallback = '/products') => {
    if (!value || typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    return trimmed.startsWith('/') ? trimmed : fallback;
  };

  const settingsMini = parseSettingsArray(siteSettings.home_mini_banners, [])
    .slice(0, 4)
    .map((item) => ({
      title: item?.title || '',
      link: item?.link || '/products',
      slides: [{
        image: item?.image || item?.slides?.[0]?.image || '',
        alt: item?.alt || item?.slides?.[0]?.alt || item?.title || 'Banner',
      }],
    }))
    .filter((item) => item.slides[0].image);

  const miniCarousels = settingsMini.length > 0 ? settingsMini : defaultMiniCarousels;

  const settingsMedium = parseSettingsArray(siteSettings.home_medium_banners, [])
    .slice(0, 4)
    .map((item, idx) => ({
      id: item?.id || idx + 1,
      image: item?.image || '',
      alt: item?.alt || `Banner medio ${idx + 1}`,
      link: item?.link || '/products',
    }))
    .filter((item) => item.image);

  const mediumBanners = settingsMedium.length > 0 ? settingsMedium : defaultMediumBanners;

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);

        // Etapa 1: categorias + settings + banners em PARALELO (antes: sequencial ~600ms)
        const [categoriesRes, settingsRes, bannersRes] = await Promise.allSettled([
          api.get('/categories'),
          api.get('/store-settings'),
          api.get('/banners'),
        ]);

        // Categorias
        if (categoriesRes.status === 'fulfilled') {
          const raw = categoriesRes.value.data;
          const data = Array.isArray(raw) ? raw : (raw?.data || []);
          setCategories(data.slice(0, 7));
        }

        // Settings
        const settingsData = settingsRes.status === 'fulfilled'
          ? (settingsRes.value.data || {})
          : {};
        setSiteSettings(settingsData);

        // Banners
        if (bannersRes.status === 'fulfilled') {
          const raw = bannersRes.value.data;
          const list = Array.isArray(raw) ? raw : (raw?.banners || []);
          const active = list.filter(b => b.isActive).sort((a, b) => a.position - b.position);
          if (active.length > 0) setDbBanners(active);
        }

        // Etapa 2: produtos (pode depender de settings para IDs fixados)
        let allProducts = [];
        try {
          const pinnedIds = JSON.parse(settingsData.home_featured_product_ids || '[]');
          if (Array.isArray(pinnedIds) && pinnedIds.length > 0) {
            const pinnedRes = await api.get(`/products?limit=200`);
            const all = pinnedRes.data?.data || [];
            const ordered = pinnedIds
              .map(id => all.find(p => p.id === id || p.id === Number(id)))
              .filter(Boolean);
            allProducts = ordered.length > 0 ? ordered : all.slice(0, 24);
          } else {
            const productsResponse = await api.get('/products?limit=24');
            allProducts = productsResponse.data?.data || [];
          }
        } catch (_) {
          const productsResponse = await api.get('/products?limit=24');
          allProducts = productsResponse.data?.data || [];
        }
        setProducts(allProducts);

      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();

  }, []);

  useEffect(() => {
    if (!banners.length) return;

    // Keep current slide index valid when banner list changes.
    setCurrentSlide((prev) => (prev >= banners.length ? 0 : prev));

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [banners.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % banners.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleAddToCart = (product) => {
    if (!user) { navigate('/login'); return; }
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      image: product.ProductImages?.[0]?.imageUrl || product.ProductImages?.[0]?.image_url || product.image,
      description: product.description
    });
  };

  // Dividir produtos em seções
  const promoProducts = products.slice(0, 8);
  const novosProducts = products.slice(8, 16);
  const middleProducts = novosProducts.length > 0 ? novosProducts : promoProducts;
  const maisProducts = products.slice(16, 24);

  return (
    <div className="home-page">
      {/* Main Carousel */}
      <section className="carousel-section">
          <div className="carousel-container">
            <div className="carousel-wrapper">
              <button className="carousel-btn prev" onClick={prevSlide}>❮</button>
              <div 
                className="carousel-slides"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {banners.map((banner, index) => (
                  <div key={banner.id} className="carousel-slide">
                    <a href={safeHref(banner.linkUrl || banner.link, '/products')}>
                      <img
                        src={getOptimizedImageUrl(banner.imageUrl || banner.image, { width: 1600 })}
                        alt={banner.title || banner.alt}
                        className="carousel-banner-img"
                        sizes={getResponsiveSizes('hero-banner')}
                        loading={index === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={index === 0 ? 'high' : 'low'}
                      />
                    </a>
                  </div>
                ))}
              </div>
              <button className="carousel-btn next" onClick={nextSlide}>❯</button>
            </div>
          </div>

          <div className="carousel-indicators">
            {banners.map((_, idx) => (
              <button
                key={idx}
                className={`indicator ${idx === currentSlide ? 'active' : ''}`}
                onClick={() => setCurrentSlide(idx)}
              />
            ))}
          </div>
        </section>

      {/* Mini Carrosséis */}
      <section className="mini-carousels-section">
        <div className="mini-carousels-track">
          {[...miniCarousels, ...miniCarousels].map((mc, i) => (
            <div key={i} className="mini-carousel">
              <div className="mini-carousel-wrapper">
                {/* O título ficava como legenda visível abaixo da imagem; o
                    próprio banner já comunica a categoria. Vira aria-label
                    para o link não ficar sem nome acessível — o alt da imagem
                    tem fallback genérico ("Banner") quando o banner não traz
                    texto alternativo próprio. */}
                <a
                  href={safeHref(mc.link, '/products')}
                  className="mini-carousel-img-wrap"
                  aria-label={mc.title || mc.slides[0].alt}
                >
                  <img
                    src={getOptimizedImageUrl(mc.slides[0].image, { width: 520 })}
                    alt={mc.slides[0].alt}
                    className="mini-carousel-img"
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                  />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Seção de Promoções */}
      <section className="products-section">
        <div className="section-header">
          <h2>{siteSettings.home_promo_title || 'PROMOÇÕES'}</h2>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Carregando produtos...</p>
          </div>
        ) : promoProducts.length === 0 ? (
          <div className="no-products">
            <p>Nenhum produto em promoção no momento</p>
          </div>
        ) : (
          <div className="products-grid">
            {promoProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} priority />
            ))}
          </div>
        )}
      </section>

      {/* Banners Médios */}
      <section className="medium-banners-section">
        <div className="medium-banners-grid">
          {mediumBanners.map((banner) => (
            <Link key={banner.id} to={safeInternalRoute(banner.link, '/products')} className="medium-banner-card">
              <img
                src={getOptimizedImageUrl(banner.image, { width: 720 })}
                alt={banner.alt}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Seção de Produtos no Meio */}
      <section className="middle-products-section">
        <div className="section-header middle-products-header">
          <h2>{siteSettings.home_middle_products_title || 'PRODUTOS EM DESTAQUE'}</h2>
          <Link to="/products" className="middle-products-link">Ver mais produtos</Link>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Carregando produtos...</p>
          </div>
        ) : middleProducts.length === 0 ? (
          <div className="no-products">
            <p>Nenhum produto disponível no momento</p>
          </div>
        ) : (
          <div className="products-grid middle-products-grid">
            {middleProducts.map((product) => (
              <ProductCard key={`middle-${product.id}`} product={product} onAddToCart={handleAddToCart} />
            ))}
          </div>
        )}
      </section>

      {/* CTA Final */}
      <section className="cta-section">
        <h2>{siteSettings.home_cta_title || 'Procurando algo especial?'}</h2>
        <p>{siteSettings.home_cta_text || 'Navegue por nossas categorias ou use a busca para encontrar exatamente o que você precisa'}</p>
        <Link to="/products" className="btn-primary btn-large">
          {siteSettings.home_cta_button_text || 'Ver Todos os Produtos'}
        </Link>
      </section>

      {/* Seção Mais Produtos */}
      {maisProducts.length > 0 && (
        <section className="products-section">
          <div className="section-header">
            <h2 className="section-title">{siteSettings.home_section3_title || 'Mais Produtos'}</h2>
            <Link to="/products" className="section-link">Ver todos →</Link>
          </div>
          <div className="products-grid">
            {maisProducts.map((product) => (
              <ProductCard key={`mais-${product.id}`} product={product} onAddToCart={handleAddToCart} />
            ))}
          </div>
        </section>
      )}

      {/* Categorias */}
      <section className="categories-section">
        <div className="categories-header">
          <h2>{siteSettings.home_departments_title || 'DEPARTAMENTOS'}</h2>
        </div>
        <div className="categories-grid">
          {categories.map((category) => (
            <Link 
              key={category.id} 
              to={`/products?categoryId=${category.id}`}
              className="category-card"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
