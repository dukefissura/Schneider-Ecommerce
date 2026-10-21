import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { FunnelSimple, MagnifyingGlass, Package, WarningCircle, WhatsappLogo } from '@phosphor-icons/react';
import api from '../services/api';
import useCategories from '../utils/useCategories';
import useAddToCart from '../utils/useAddToCart';
import useDocumentTitle from '../utils/useDocumentTitle';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { whatsappLink } from '../utils/whatsapp';
import { formatarMoeda, plural } from '../utils/format';
import ProductCard from '../components/ProductCard';
import { SkeletonGrid } from '../components/ui/Skeleton';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Tag } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Navigation';
import './Products.css';

const POR_PAGINA = 12;

const ORDENACOES = [
  { value: 'newest', label: 'Mais recentes' },
  { value: 'bestsellers', label: 'Mais vendidos' },
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'rating', label: 'Mais bem avaliados' },
];

/* O estado da listagem mora na URL: busca, categoria, ordem, preco e pagina.
   Antes ele ficava so no React — o link nao reproduzia a busca, o "voltar"
   do navegador perdia os filtros e a pagina, e a rolagem voltava ao topo. */
function lerFiltros(params) {
  return {
    search: params.get('search') || '',
    categoryId: params.get('categoryId') || '',
    sortBy: ORDENACOES.some((o) => o.value === params.get('sortBy')) ? params.get('sortBy') : 'newest',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    page: Math.max(1, parseInt(params.get('page'), 10) || 1),
  };
}

const chaveRolagem = (search) => `rolagem:/products${search}`;

function PainelDeFiltros({ filtros, categorias, aplicar, idPrefixo }) {
  const [busca, setBusca] = useState(filtros.search);
  const [min, setMin] = useState(filtros.minPrice);
  const [max, setMax] = useState(filtros.maxPrice);
  useEffect(() => { setBusca(filtros.search); }, [filtros.search]);
  useEffect(() => { setMin(filtros.minPrice); setMax(filtros.maxPrice); }, [filtros.minPrice, filtros.maxPrice]);

  return (
    <div className="products-filters">
      <form
        className="products-filter-section"
        role="search"
        onSubmit={(e) => { e.preventDefault(); aplicar({ search: busca.trim() }); }}
      >
        <label htmlFor={`${idPrefixo}-busca`} className="products-filter-title">Buscar</label>
        <div className="products-filter-search">
          <MagnifyingGlass aria-hidden="true" />
          <input
            id={`${idPrefixo}-busca`}
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome ou código"
            enterKeyHint="search"
          />
        </div>
      </form>

      <fieldset className="products-filter-section">
        <legend className="products-filter-title">Departamento</legend>
        <ul className="products-cat-list">
          <li>
            <button
              type="button"
              className={`products-cat-btn${!filtros.categoryId ? ' is-active' : ''}`}
              aria-pressed={!filtros.categoryId}
              onClick={() => aplicar({ categoryId: '' })}
            >Todos</button>
          </li>
          {categorias.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={`products-cat-btn${filtros.categoryId === String(c.id) ? ' is-active' : ''}`}
                aria-pressed={filtros.categoryId === String(c.id)}
                onClick={() => aplicar({ categoryId: String(c.id) })}
              >{c.name}</button>
            </li>
          ))}
        </ul>
      </fieldset>

      <form
        className="products-filter-section"
        onSubmit={(e) => { e.preventDefault(); aplicar({ minPrice: min, maxPrice: max }); }}
      >
        <fieldset>
          <legend className="products-filter-title">Preço</legend>
          <div className="products-price-row">
            <label>
              <span>De R$</span>
              <input type="text" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d,.]/g, ''))} placeholder="0" />
            </label>
            <label>
              <span>Até R$</span>
              <input type="text" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d,.]/g, ''))} placeholder="sem limite" />
            </label>
          </div>
          <Button type="submit" variant="secondary" size="sm" fullWidth>Aplicar preço</Button>
        </fieldset>
      </form>
    </div>
  );
}

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const tipoNavegacao = useNavigationType();
  const filtros = useMemo(() => lerFiltros(searchParams), [searchParams]);
  const { categorias } = useCategories();
  const { settings } = useStoreSettings();
  const adicionarAoCarrinho = useAddToCart();

  const [estado, setEstado] = useState({ carregando: true, erro: false, produtos: [], total: 0, paginas: 1 });
  const [tentativa, setTentativa] = useState(0);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const topoRef = useRef(null);

  const categoriaAtual = categorias.find((c) => String(c.id) === filtros.categoryId);
  useDocumentTitle(filtros.search ? `Busca: ${filtros.search}` : categoriaAtual ? categoriaAtual.name : 'Produtos');

  // Busca com os filtros da URL.
  useEffect(() => {
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: false }));
    const params = { page: filtros.page, limit: POR_PAGINA, sortBy: filtros.sortBy };
    if (filtros.search) params.search = filtros.search;
    if (filtros.categoryId) params.categoryId = filtros.categoryId;
    const preco = (v) => parseFloat(String(v).replace(',', '.'));
    if (filtros.minPrice && preco(filtros.minPrice) > 0) params.minPrice = preco(filtros.minPrice);
    if (filtros.maxPrice && preco(filtros.maxPrice) > 0) params.maxPrice = preco(filtros.maxPrice);
    api.get('/products', { params })
      .then((r) => {
        if (!ativo) return;
        setEstado({ carregando: false, erro: false, produtos: r.data?.data || [], total: r.data?.total || 0, paginas: r.data?.pages || 1 });
      })
      .catch(() => ativo && setEstado((e) => ({ ...e, carregando: false, erro: true })));
    return () => { ativo = false; };
  }, [filtros, tentativa]);

  // "Voltar" para a listagem devolve a rolagem de onde o cliente saiu.
  useLayoutEffect(() => {
    if (estado.carregando || tipoNavegacao !== 'POP') return;
    try {
      const y = parseInt(sessionStorage.getItem(chaveRolagem(location.search)), 10);
      if (y > 0) window.scrollTo(0, y);
    } catch { /* sem sessionStorage: fica no topo */ }
  }, [estado.carregando, tipoNavegacao, location.search]);

  useEffect(() => {
    const busca = location.search;
    const salvar = () => {
      try { sessionStorage.setItem(chaveRolagem(busca), String(Math.round(window.scrollY))); } catch { /* ignora */ }
    };
    window.addEventListener('scroll', salvar, { passive: true });
    return () => window.removeEventListener('scroll', salvar);
  }, [location.search]);

  /** Muda filtros na URL. Qualquer filtro novo volta para a pagina 1. */
  const aplicar = useCallback((mudancas, { manterPagina = false } = {}) => {
    setSearchParams((atual) => {
      const novo = new URLSearchParams(atual);
      Object.entries(mudancas).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined) novo.delete(k);
        else novo.set(k, String(v));
      });
      if (!manterPagina) novo.delete('page');
      if (novo.get('sortBy') === 'newest') novo.delete('sortBy');
      return novo;
    });
  }, [setSearchParams]);

  const limparTudo = () => setSearchParams({});

  const hrefPagina = (p) => {
    const novo = new URLSearchParams(searchParams);
    if (p <= 1) novo.delete('page'); else novo.set('page', String(p));
    const qs = novo.toString();
    return `/products${qs ? `?${qs}` : ''}`;
  };

  const handleAddToCart = useCallback((product, quantidade, origem) => (
    adicionarAoCarrinho({ ...product, image: product.ProductImages?.[0]?.imageUrl || product.image }, quantidade, origem)
  ), [adicionarAoCarrinho]);

  // Selos so com dado real (data de cadastro e estoque).
  const selo = (p) => {
    if (p.stock > 0 && p.stock <= 5) return { label: `Últimas ${p.stock} unidades`, cls: 'badge-low' };
    if (p.createdAt && new Date(p.createdAt) > new Date(Date.now() - 30 * 86400000)) return { label: 'Novo', cls: 'badge-new' };
    return null;
  };

  const chips = [
    filtros.search && { k: 'search', rotulo: `“${filtros.search}”` },
    categoriaAtual && { k: 'categoryId', rotulo: categoriaAtual.name },
    filtros.minPrice && { k: 'minPrice', rotulo: `A partir de ${formatarMoeda(String(filtros.minPrice).replace(',', '.'))}` },
    filtros.maxPrice && { k: 'maxPrice', rotulo: `Até ${formatarMoeda(String(filtros.maxPrice).replace(',', '.'))}` },
  ].filter(Boolean);

  const titulo = filtros.search ? `Resultados para “${filtros.search}”` : categoriaAtual ? categoriaAtual.name : 'Todos os produtos';

  return (
    <div className="products-page" ref={topoRef}>
      <div className="products-layout">
        <aside className="products-sidebar" aria-label="Filtros">
          <PainelDeFiltros filtros={filtros} categorias={categorias} aplicar={aplicar} idPrefixo="lateral" />
        </aside>

        <section className="products-main" aria-labelledby="products-titulo">
          <header className="products-head">
            <h1 id="products-titulo">{titulo}</h1>
            <p className="products-count" aria-live="polite">
              {estado.carregando ? 'Carregando…' : plural(estado.total, 'produto')}
            </p>
          </header>

          <div className="products-toolbar">
            <button type="button" className="products-filter-toggle" onClick={() => setFiltrosAbertos(true)}>
              <FunnelSimple aria-hidden="true" /> Filtrar{chips.length > 0 && <span className="products-filter-count">{chips.length}</span>}
            </button>
            <label className="products-sort">
              <span>Ordenar por</span>
              <select value={filtros.sortBy} onChange={(e) => aplicar({ sortBy: e.target.value })}>
                {ORDENACOES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          </div>

          {chips.length > 0 && (
            <div className="products-chips" aria-label="Filtros ativos">
              {chips.map((c) => (
                <Tag key={c.k} onRemove={() => aplicar({ [c.k]: '' })} removeLabel={`Remover filtro ${c.rotulo}`}>{c.rotulo}</Tag>
              ))}
              <button type="button" className="products-clear" onClick={limparTudo}>Limpar tudo</button>
            </div>
          )}

          {estado.carregando ? (
            <SkeletonGrid count={8} />
          ) : estado.erro ? (
            <EmptyState
              tone="error"
              icon={<WarningCircle />}
              title="Não foi possível carregar os produtos"
              action={<Button onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</Button>}
            >
              Confira sua conexão. Se continuar, tente de novo em alguns minutos.
            </EmptyState>
          ) : estado.produtos.length === 0 ? (
            <EmptyState
              icon={<Package />}
              title={filtros.search ? `Nenhum produto para “${filtros.search}”` : 'Nenhum produto com esses filtros'}
              action={(
                <>
                  {chips.length > 0 && <Button variant="secondary" onClick={limparTudo}>Limpar filtros</Button>}
                  <Button as="a" href={whatsappLink(settings, `Olá! Procuro ${filtros.search || 'um produto'} — vocês têm?`)} target="_blank" rel="noopener noreferrer" iconLeft={<WhatsappLogo />}>
                    Perguntar no WhatsApp
                  </Button>
                </>
              )}
            >
              Tente uma palavra mais curta ou outro departamento. Se não achar, pergunte se temos na loja.
            </EmptyState>
          ) : (
            <div className="products-grid">
              {estado.produtos.map((p) => (
                <ProductCard key={p.id} product={p} badge={selo(p)} onAddToCart={handleAddToCart} />
              ))}
            </div>
          )}

          {!estado.carregando && !estado.erro && (
            <Pagination
              page={filtros.page}
              totalPages={estado.paginas}
              hrefFor={hrefPagina}
              onChange={() => topoRef.current?.scrollIntoView({ block: 'start' })}
            />
          )}

          {categoriaAtual && !estado.carregando && (
            <p className="products-back">
              <Link to="/products">Ver todos os departamentos</Link>
            </p>
          )}
        </section>
      </div>

      <Drawer open={filtrosAbertos} onClose={() => setFiltrosAbertos(false)} side="bottom" title="Filtrar produtos"
        footer={(
          <Button fullWidth onClick={() => setFiltrosAbertos(false)}>
            {estado.carregando ? 'Atualizando…' : `Ver ${plural(estado.total, 'produto')}`}
          </Button>
        )}
      >
        <PainelDeFiltros filtros={filtros} categorias={categorias} aplicar={aplicar} idPrefixo="painel" />
      </Drawer>
    </div>
  );
}
