import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CreditCard, MapPin, Storefront, Truck, WhatsappLogo,
} from '@phosphor-icons/react';
import api from '../services/api';
import HeroCarousel from '../components/HeroCarousel';
import Reveal from '../components/Reveal';
import ProductCard from '../components/ProductCard';
import Button from '../components/ui/Button';
import { SkeletonGrid } from '../components/ui/Skeleton';
import { useStoreSettings } from '../context/StoreSettingsContext';
import useAddToCart from '../utils/useAddToCart';
import useCategories from '../utils/useCategories';
import useDocumentTitle from '../utils/useDocumentTitle';
import { getOptimizedImageUrl, getSrcSet } from '../utils/imageOptimization';
import { whatsappLink, formatarTelefone } from '../utils/whatsapp';
import './Home.css';

const POR_SECAO = 8;

const parseLista = (raw) => {
  if (!raw) return [];
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

const safeHref = (value, fallback = '/products') => {
  if (!value || typeof value !== 'string') return fallback;
  const v = value.trim();
  if (v.startsWith('/') && !v.startsWith('//')) return v;
  try {
    const url = new URL(v);
    return url.protocol === 'http:' || url.protocol === 'https:' ? v : fallback;
  } catch {
    return fallback;
  }
};

/** Banners que o admin cadastrou nas configurações da home (sem padrão). */
function BannersDaLoja({ itens, className }) {
  if (itens.length === 0) return null;
  return (
    <Reveal className={className}>
      {itens.map((b, i) => {
        const href = safeHref(b.link);
        const imagem = (
          <img
            src={getOptimizedImageUrl(b.image, { width: 720 })}
            srcSet={getSrcSet(b.image, [360, 720, 1080])}
            sizes={className.includes('mini') ? '(max-width: 768px) 50vw, 25vw' : '(max-width: 768px) 100vw, 50vw'}
            alt={b.alt || b.title || ''}
            loading="lazy"
            decoding="async"
          />
        );
        return href.startsWith('/')
          ? <Link key={i} to={href} className="home-banner">{imagem}</Link>
          : <a key={i} href={href} className="home-banner" rel="noopener noreferrer">{imagem}</a>;
      })}
    </Reveal>
  );
}

function SecaoProdutos({ id, titulo, link, produtos, carregando, onAdd, prioridade = false }) {
  if (!carregando && produtos.length === 0) return null;
  return (
    <section className="home-section" aria-labelledby={id}>
      <div className="home-section-head">
        <h2 id={id}>{titulo}</h2>
        {link && <Link to={link} className="home-section-link">Ver todos <ArrowRight size={16} aria-hidden="true" /></Link>}
      </div>
      {carregando ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="home-grid">
          {produtos.map((p, i) => (
            <ProductCard key={p.id} product={p} onAddToCart={onAdd} priority={prioridade && i < 4} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { settings } = useStoreSettings();
  const { categorias } = useCategories();
  const adicionarAoCarrinho = useAddToCart();
  const [banners, setBanners] = useState([]);
  const [secoes, setSecoes] = useState({ carregando: true, maisVendidos: [], destaques: [], novidades: [] });

  useDocumentTitle(null);

  useEffect(() => {
    api.get('/banners')
      .then((r) => {
        const lista = Array.isArray(r.data) ? r.data : (r.data?.banners || []);
        setBanners(lista.filter((b) => b.isActive).sort((a, b) => a.position - b.position));
      })
      .catch(() => setBanners([]));
  }, []);

  // Fixados pelo admin + mais vendidos + novidades, sem repetir produto entre
  // as seções. Antes as três seções eram fatias da mesma lista de 24.
  const fixadosRaw = settings.home_featured_product_ids;
  useEffect(() => {
    let ativo = true;
    const fixados = parseLista(fixadosRaw).map(Number).filter((n) => Number.isInteger(n) && n > 0);
    Promise.all([
      api.get('/products', { params: { sortBy: 'bestsellers', limit: POR_SECAO }, semProgresso: true }).catch(() => null),
      fixados.length
        ? api.get('/products', { params: { ids: fixados.join(','), limit: fixados.length }, semProgresso: true }).catch(() => null)
        : Promise.resolve(null),
      api.get('/products', { params: { sortBy: 'newest', limit: POR_SECAO * 3 }, semProgresso: true }).catch(() => null),
    ]).then(([vendidosRes, fixadosRes, novosRes]) => {
      if (!ativo) return;
      // "Mais vendidos" só com venda contada: produto sem venda não entra
      // num selo que diz que vendeu.
      const maisVendidos = (vendidosRes?.data?.data || []).filter((p) => Number(p.unitsSold) > 0);
      const porId = new Map((fixadosRes?.data?.data || []).map((p) => [p.id, p]));
      const destaques = fixados.map((id) => porId.get(id)).filter(Boolean);
      const vistos = new Set([...maisVendidos, ...destaques].map((p) => p.id));
      const novidades = (novosRes?.data?.data || []).filter((p) => !vistos.has(p.id)).slice(0, POR_SECAO);
      setSecoes({ carregando: false, maisVendidos, destaques, novidades });
    });
    return () => { ativo = false; };
  }, [fixadosRaw]);

  const mini = parseLista(settings.home_mini_banners)
    .map((b) => ({ image: b?.image || b?.slides?.[0]?.image, alt: b?.alt || b?.slides?.[0]?.alt || b?.title, link: b?.link }))
    .filter((b) => b.image)
    .slice(0, 4);
  const medios = parseLista(settings.home_medium_banners).filter((b) => b?.image).slice(0, 4);

  const telefone = formatarTelefone(settings.store_whatsapp);
  const linkWhats = whatsappLink(settings, 'Olá! Vim pelo site da loja.');
  const { carregando, maisVendidos, destaques, novidades } = secoes;

  return (
    <div className="home-page">
      {banners.length > 0 && (
        <>
          {/* Carrossel some abaixo de 1025px (banner largo fica ilegivel);
              ali a abertura em texto toma o lugar. No desktop o titulo da
              pagina fica so para leitor de tela. */}
          <h1 className="visually-hidden home-h1-desktop">Ferragem Schneider — ferragens e material de construção em Uruguaiana</h1>
          <HeroCarousel
            slides={banners.map((b) => ({
              id: b.id,
              image: b.imageUrl || b.image,
              alt: b.title || b.alt || 'Destaque da loja',
              href: safeHref(b.linkUrl || b.link),
            }))}
          />
        </>
      )}
      {/* Sem banner cadastrado, um titulo que diz o que e a loja, em vez de
          uma imagem padrao com promessa que ninguem mede. */}
      <section className={`home-hero${banners.length > 0 ? ' home-hero--celular' : ''}`} aria-labelledby="home-hero-titulo">
        <div className="home-container">
          {/* Sempre h1: com banners, este e o h1 escondido do desktop
              nunca aparecem juntos (display: none tira da leitura). */}
          <h1 id="home-hero-titulo" className="home-hero-title">Ferragens e material de construção em Uruguaiana</h1>
          <p>Compre pelo site e retire na loja, ou receba em casa. Preço e frete aparecem antes de pagar.</p>
          <div className="home-hero-actions">
            <Button as={Link} to="/products" size="lg">Ver produtos</Button>
            <Button as="a" href={linkWhats} target="_blank" rel="noopener noreferrer" variant="secondary" size="lg" iconLeft={<WhatsappLogo size={20} />}>
              Perguntar no WhatsApp
            </Button>
          </div>
        </div>
      </section>

      <div className="home-container">
        {/* Só o que o sistema faz de fato: retirada grátis (o pedido cobra
            zero), até 12x (a preferência do Mercado Pago aceita 12 parcelas),
            frete calculado antes de pagar, e o WhatsApp da loja. */}
        <ul className="home-facts" aria-label="Como comprar">
          <li><Storefront size={24} aria-hidden="true" /><span><strong>Retirada grátis</strong> na loja em Uruguaiana</span></li>
          <li><Truck size={24} aria-hidden="true" /><span><strong>Frete calculado</strong> antes de pagar</span></li>
          <li><CreditCard size={24} aria-hidden="true" /><span><strong>PIX ou cartão</strong> em até 12x pelo Mercado Pago</span></li>
          <li>
            <WhatsappLogo size={24} aria-hidden="true" />
            <span><strong>Dúvidas</strong> no <a href={linkWhats} target="_blank" rel="noopener noreferrer">WhatsApp {telefone}</a></span>
          </li>
        </ul>

        {categorias.length > 0 && (
          <section className="home-section" aria-labelledby="home-departamentos">
            <div className="home-section-head">
              <h2 id="home-departamentos">{settings.home_departments_title || 'Departamentos'}</h2>
            </div>
            <ul className="home-departments">
              {categorias.map((c) => {
                // Foto da categoria quando cadastrada. Icones por departamento
                // custavam ~3,4 kB cada no JS inicial (o Phosphor embute os
                // seis pesos em cada icone) — a home e carregada de cara.
                return (
                  <li key={c.id}>
                    <Link to={`/products?categoryId=${c.id}`} className={`home-department${c.image ? ' has-image' : ''}`}>
                      {c.image && <img src={getOptimizedImageUrl(c.image, { width: 160 })} alt="" width={64} height={64} loading="lazy" />}
                      <span>{c.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <BannersDaLoja itens={mini} className="home-banners home-banners--mini" />

        {destaques.length > 0 && (
          <SecaoProdutos id="home-destaques" titulo={settings.home_promo_title || 'Destaques da loja'} produtos={destaques} carregando={false} onAdd={adicionarAoCarrinho} prioridade />
        )}

        <SecaoProdutos
          id="home-vendidos"
          titulo="Mais vendidos"
          link="/products?sortBy=bestsellers"
          produtos={maisVendidos}
          carregando={carregando}
          onAdd={adicionarAoCarrinho}
          prioridade={destaques.length === 0}
        />

        <BannersDaLoja itens={medios} className="home-banners" />

        <SecaoProdutos
          id="home-novidades"
          // O titulo configurado nomeia so os fixados: em cima das novidades,
          // "Destaques da loja" diria outra coisa.
          titulo="Chegaram agora"
          link="/products"
          produtos={novidades}
          carregando={carregando}
          onAdd={adicionarAoCarrinho}
        />

        <Reveal className="home-cta">
          <h2>{settings.home_cta_title || 'Não achou o que procura?'}</h2>
          <p>{settings.home_cta_text || 'Use a busca ou escolha um departamento. Se mesmo assim não encontrar, pergunte no WhatsApp se temos na loja.'}</p>
          <div className="home-hero-actions">
            <Button as="a" href={linkWhats} target="_blank" rel="noopener noreferrer" iconLeft={<WhatsappLogo size={20} />}>Perguntar no WhatsApp</Button>
            <Button as={Link} to="/sobre" variant="secondary" iconLeft={<MapPin size={20} />}>Endereço da loja</Button>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
