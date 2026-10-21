import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { CaretDown, List, SquaresFour, MagnifyingGlass } from '@phosphor-icons/react';
import { useSearchParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import ProductCard from "../components/ProductCard";
import "./Products.css";

const fmt = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v || 0));

function SkeletonCard() {
  return (
    <div className="product-card skeleton-card">
      <div className="skeleton skeleton-img" />
      <div className="product-info">
        <div className="skeleton skeleton-text short" />
        <div className="skeleton skeleton-text" />
        <div className="skeleton skeleton-text medium" />
        <div className="skeleton skeleton-btn" />
      </div>
    </div>
  );
}

export default function Products() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState("grid");
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [maxPrice, setMaxPrice] = useState(5000);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const searchTimeout = useRef(null);

  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    categoryId: searchParams.get("categoryId") || "",
    sortBy: "newest",
  });

  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    api.get("/categories").then(r => setCategories(r.data)).catch(() => setCategories([]));
  }, []);

  // Sync filters when URL params change (e.g. clicking category links in header)
  useEffect(() => {
    const newCategoryId = searchParams.get("categoryId") || "";
    const newSearch = searchParams.get("search") || "";
    setFilters(f => {
      if (f.categoryId === newCategoryId && f.search === newSearch) return f;
      return { ...f, categoryId: newCategoryId, search: newSearch };
    });
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
    // `maxPrice` e `fetchProducts` ficam fora de propósito. maxPrice é
    // derivado da própria resposta (fetchProducts o ajusta na primeira
    // busca): com ele nas dependências, toda listagem faria uma segunda
    // requisição idêntica logo depois da primeira.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters, priceRange]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12, ...filters };
      if (priceRange[0] > 0) params.minPrice = priceRange[0];
      if (priceRange[1] < maxPrice) params.maxPrice = priceRange[1];
      Object.keys(params).forEach(k => { if (!params[k] && params[k] !== 0) delete params[k]; });
      const r = await api.get("/products", { params });
      if (r?.data?.data) {
        setProducts(r.data.data);
        setTotalPages(r.data.pages || 1);
        setTotalProducts(r.data.total || r.data.data.length);
        if (maxPrice === 5000 && r.data.data.length > 0) {
          const prices = r.data.data.map(p => Number(p.price || 0)).filter(p => isFinite(p));
          if (prices.length > 0) {
            const max = Math.max(...prices);
            if (max > 0) setMaxPrice(Math.ceil(max / 100) * 100);
          }
        }
      } else setProducts([]);
    } catch {
      setProducts([]);
    }
    finally { setLoading(false); }
  };

  const handleSearchChange = useCallback((val) => {
    clearTimeout(searchTimeout.current);
    setFilters(f => ({ ...f, search: val }));
    searchTimeout.current = setTimeout(() => setPage(1), 400);
  }, []);

  const handleCategoryClick = useCallback((id) => {
    setFilters(f => ({ ...f, categoryId: f.categoryId === id ? "" : id }));
    setPage(1);
  }, []);

  const handleAddToCart = useCallback((product) => {
    if (!user) { navigate('/login'); return; }
    addToCart({ id: product.id, name: product.name, price: parseFloat(product.price) || 0, stock: product.stock, image: product.ProductImages?.[0]?.imageUrl || product.ProductImages?.[0]?.image_url || product.image, quantity: 1 });
  }, [addToCart, user, navigate]);

  const getBadge = useCallback((product, index) => {
    if (index < 3) return { label: "MAIS VENDIDO", cls: "badge-hot" };
    if (product.createdAt && new Date(product.createdAt) > new Date(Date.now() - 30 * 86400000))
      return { label: "NOVO", cls: "badge-new" };
    if (product.stock > 0 && product.stock <= 5) return { label: "ÚLTIMAS UNIDADES", cls: "badge-low" };
    return null;
  }, []);

  const { startItem, endItem } = useMemo(() => ({
    startItem: (page - 1) * 12 + 1,
    endItem: Math.min(page * 12, totalProducts),
  }), [page, totalProducts]);

  return (
    <div className="products-page">
      <div className="products-layout">

        {/* SIDEBAR */}
        <aside className="products-sidebar">
          {/* Busca */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Buscar</h3>
            <div className="sidebar-search-wrap">
              <MagnifyingGlass className="sidebar-search-icon" />
              <input
                type="text"
                className="sidebar-search"
                placeholder="Buscar produtos..."
                value={filters.search}
                onChange={e => handleSearchChange(e.target.value)}
              />
            </div>
          </div>

          {/* Categorias */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Categorias</h3>
            <ul className="sidebar-cat-list">
              <li>
                <button
                  className={`sidebar-cat-btn ${!filters.categoryId ? "active" : ""}`}
                  onClick={() => handleCategoryClick("")}
                >Todos os produtos</button>
              </li>
              {categories.map(cat => (
                <li key={cat.id}>
                  <button
                    className={`sidebar-cat-btn ${filters.categoryId === String(cat.id) ? "active" : ""}`}
                    onClick={() => handleCategoryClick(String(cat.id))}
                  >{cat.name}</button>
                </li>
              ))}
            </ul>
          </div>

          {/* Faixa de Preço */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Preço</h3>
            <div className="price-range">
              <div className="price-range-labels">
                <span>{fmt(priceRange[0])}</span>
                <span>{fmt(priceRange[1])}</span>
              </div>
              <input
                type="range"
                min={0}
                max={maxPrice}
                step={50}
                value={priceRange[1]}
                onChange={e => { setPriceRange([priceRange[0], Number(e.target.value)]); setPage(1); }}
                className="price-slider"
              />
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="products-main">
          {/* Toolbar */}
          <div className="products-toolbar">
            <div className="toolbar-left">
              <span className="toolbar-count">
                {totalProducts > 0 ? `Exibindo ${startItem}–${endItem} de ${totalProducts} produtos` : "Produtos"}
              </span>
            </div>
            <div className="toolbar-center">
              <span className="toolbar-label">Ordenar por:</span>
              <div className={`sort-dropdown${sortOpen ? " open" : ""}`} ref={sortRef}>
                <button className="sort-dropdown-btn" onClick={() => setSortOpen(o => !o)}>
                  {{ newest: "Mais recente", "price-asc": "Menor preço", "price-desc": "Maior preço", rating: "Mais avaliado" }[filters.sortBy]}
                  <CaretDown className="sort-dropdown-arrow" />
                </button>
                <ul className="sort-dropdown-menu">
                  {[
                    { value: "newest", label: "Mais recente" },
                    { value: "price-asc", label: "Menor preço" },
                    { value: "price-desc", label: "Maior preço" },
                    { value: "rating", label: "Mais avaliado" },
                  ].map(opt => (
                    <li key={opt.value}
                      className={`sort-dropdown-item${filters.sortBy === opt.value ? " selected" : ""}`}
                      onClick={() => { setFilters(f => ({ ...f, sortBy: opt.value })); setPage(1); setSortOpen(false); }}>
                      {opt.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="toolbar-right">
              <button className={`view-btn ${viewMode === "grid" ? "active" : ""}`} onClick={() => setViewMode("grid")}><SquaresFour /></button>
              <button className={`view-btn ${viewMode === "list" ? "active" : ""}`} onClick={() => setViewMode("list")}><List /></button>
            </div>
          </div>

          {/* Category chips — mobile only */}
          {categories.length > 0 && (
            <div className="mobile-category-chips">
              <button
                className={`category-chip${!filters.categoryId ? " active" : ""}`}
                onClick={() => handleCategoryClick("")}
              >Todos</button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  className={`category-chip${filters.categoryId === String(cat.id) ? " active" : ""}`}
                  onClick={() => handleCategoryClick(String(cat.id))}
                >{cat.name}</button>
              ))}
            </div>
          )}

          {/* Grid */}
          {loading ? (
            <div className={`products-grid ${viewMode === "list" ? "list-view" : ""}`}>
              {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="no-products">
              <p>Nenhum produto encontrado</p>
              <button className="btn-secondary" onClick={() => { setFilters({ search: "", categoryId: "", sortBy: "newest" }); setPriceRange([0, maxPrice]); setPage(1); }}>
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className={`products-grid ${viewMode === "list" ? "list-view" : ""}`}>
              {products.map((product, index) => {
                const badge = getBadge(product, index);
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    badge={badge ? { label: badge.label, className: `product-badge ${badge.cls}` } : null}
                    onAddToCart={handleAddToCart}
                  />
                );
              })}
            </div>
          )}

          {/* Paginação */}
          {!loading && totalPages > 1 && (
            <nav className="pagination" aria-label="Paginação de produtos">
              <button onClick={() => setPage(1)} disabled={page === 1} className="btn-page" aria-label="Primeira página">«</button>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-page" aria-label="Página anterior"><span className="btn-page-text">Anterior</span></button>
              <div className="page-numbers">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`btn-page-num ${p === page ? "active" : ""}`}
                      aria-label={`Página ${p}`}
                      aria-current={p === page ? "page" : undefined}
                    >{p}</button>
                  );
                })}
              </div>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-page" aria-label="Próxima página"><span className="btn-page-text">Próxima</span></button>
              <button onClick={() => setPage(totalPages)} disabled={page === totalPages} className="btn-page" aria-label="Última página">»</button>
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
