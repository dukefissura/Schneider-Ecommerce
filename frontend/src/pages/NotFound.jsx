import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MagnifyingGlass, WhatsappLogo } from '@phosphor-icons/react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import useDocumentTitle from '../utils/useDocumentTitle';
import { whatsappLink } from '../utils/whatsapp';
import './NotFound.css';

/**
 * Pagina para endereco que nao existe.
 *
 * Antes a rota `*` redirecionava para a home sem explicar nada: quem seguia
 * um link antigo de produto caia na vitrine achando que o site tinha falhado.
 * O servidor responde 404 para estes caminhos (SeoService.resolverRota); aqui
 * a SPA mostra para onde ir.
 */
export default function NotFound() {
  useDocumentTitle('Página não encontrada');
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { settings } = useStoreSettings();
  const [busca, setBusca] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [produtos, setProdutos] = useState([]);

  useEffect(() => {
    let ativo = true;
    Promise.allSettled([
      api.get('/categories'),
      api.get('/products', { params: { sortBy: 'bestsellers', limit: 4 } }),
    ]).then(([cats, prods]) => {
      if (!ativo) return;
      if (cats.status === 'fulfilled') {
        const lista = Array.isArray(cats.value.data) ? cats.value.data : cats.value.data?.data || [];
        setCategorias(lista.filter((c) => c?.name).slice(0, 12));
      }
      if (prods.status === 'fulfilled') setProdutos(prods.value.data?.data || []);
    });
    return () => { ativo = false; };
  }, []);

  // "Mais vendidos" so quando ha venda de verdade; sem vendas a ordenacao cai
  // no mais recente, e o titulo honesto e outro.
  const temVendas = produtos.some((p) => p.unitsSold > 0);

  const buscar = (e) => {
    e.preventDefault();
    const termo = busca.trim();
    if (termo) navigate(`/products?search=${encodeURIComponent(termo)}`);
  };

  const whatsapp = whatsappLink(settings, 'Olá! Não encontrei uma página no site e queria ajuda para achar um produto.');

  return (
    <div className="not-found">
      <div className="container">
        <section className="not-found-hero" aria-labelledby="nf-titulo">
          <p className="not-found-code">Erro 404</p>
          <h1 id="nf-titulo">Não encontramos esta página</h1>
          <p className="not-found-lead">
            O endereço pode ter mudado ou o produto saiu do catálogo. Procure pelo nome
            ou escolha um departamento.
          </p>

          <form className="not-found-search" role="search" onSubmit={buscar}>
            <label htmlFor="nf-busca" className="visually-hidden">Buscar produtos</label>
            <input
              id="nf-busca"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: torneira, disjuntor, cimento"
              enterKeyHint="search"
              autoComplete="off"
            />
            <button type="submit" className="btn-primary">
              <MagnifyingGlass size={18} aria-hidden="true" />
              Buscar
            </button>
          </form>

          <div className="not-found-actions">
            <Link to="/" className="not-found-link">Ir para a página inicial</Link>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="not-found-link">
                <WhatsappLogo size={18} aria-hidden="true" />
                Pedir ajuda no WhatsApp
              </a>
            )}
          </div>
        </section>

        {categorias.length > 0 && (
          <section className="not-found-section" aria-labelledby="nf-departamentos">
            <h2 id="nf-departamentos">Departamentos</h2>
            <ul className="not-found-departments">
              {categorias.map((c) => (
                <li key={c.id}>
                  <Link to={`/products?categoryId=${c.id}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {produtos.length > 0 && (
          <section className="not-found-section" aria-labelledby="nf-produtos">
            <h2 id="nf-produtos">{temVendas ? 'Mais vendidos' : 'Chegaram agora'}</h2>
            <div className="not-found-products">
              {produtos.map((p) => (
                <ProductCard key={p.id} product={p} onAddToCart={(prod) => addToCart(prod, 1)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
