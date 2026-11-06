import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import DOMPurify from 'dompurify';
import api from '../services/api';
import useAddToCart from '../utils/useAddToCart';
import useDocumentTitle from '../utils/useDocumentTitle';
import { whatsappLink } from '../utils/whatsapp';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';

import ReviewList from '../components/ReviewList';
import ReviewForm from '../components/ReviewForm';
import ProductGallery from '../components/ProductGallery';
import ProductCard from '../components/ProductCard';
import ShippingEstimator from '../components/ShippingEstimator';
import { ProductDetailSkeleton } from '../components/PageSkeletons';
import Button from '../components/ui/Button';
import Price from '../components/ui/Price';
import Rating from '../components/ui/Rating';
import Spinner from '../components/ui/Spinner';
import QuantityStepper from '../components/ui/QuantityStepper';
import EmptyState from '../components/ui/EmptyState';
import { Breadcrumb } from '../components/ui/Navigation';
import { toast } from '../components/ui/feedback';
import './ProductDetail.css';
import { caminhoDoProduto, idDoSlug } from '../utils/slug';
import { registrarVisto } from '../utils/vistos';
import VistosRecentemente from '../components/VistosRecentemente';
import AvisoDeEstoque from '../components/AvisoDeEstoque';
import {
  ArrowCounterClockwise,
  ArrowsLeftRight,
  CheckCircle,
  Lock,
  MagnifyingGlass,
  ShareNetwork,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  WhatsappLogo,
} from '@phosphor-icons/react';

/**
 * Segunda camada de sanitizacao (defesa em profundidade). O backend ja
 * sanitiza a descricao com sanitize-html ao gravar; isto protege conteudo
 * que tenha sido gravado ANTES dessa protecao existir, ou que chegue por
 * qualquer outro caminho.
 *
 * Usa DOMPurify em vez de uma varredura manual do DOM: a implementacao
 * anterior removia apenas uma lista fixa de tags e atributos `on*`, deixando
 * passar vetores como `<svg><animate onbegin=...>` e mXSS por reparsing.
 */
const sanitizeDescriptionHtml = (html) => {
  if (!html || typeof html !== 'string' || typeof window === 'undefined') {
    return '';
  }

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
      'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote',
      'a',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
  });
};

const DEFAULT_TRUST = [
  // Sem promessa de frete gratis enquanto o limite nao for definido: o
  // pedido cobra o preco cheio do metodo escolhido, entao qualquer valor
  // aqui seria anuncio que a loja nao cumpre.
  { icon: 'truck', text: 'Entrega ou retirada na loja' },
  { icon: 'lock', text: 'Pagamento pelo Mercado Pago' },
  { icon: 'check', text: 'Garantia legal de 90 dias' },
  { icon: 'exchange', text: 'Desistência em até 7 dias na compra online' },
];

const ICON_MAP = {
  truck: Truck,
  lock: Lock,
  check: CheckCircle,
  exchange: ArrowsLeftRight,
  star: Star,
  tag: Tag,
  shield: ShieldCheck,
  undo: ArrowCounterClockwise,
};

// Abaixo disso o numero exato ajuda a decidir (vale levar tudo?). Acima,
// "Em estoque" basta — expor 3.000 unidades nao informa nada.
const ESTOQUE_BAIXO = 10;

const RELACIONADOS = 4;

function textoEstoque(estoque) {
  if (estoque <= 0) return 'Esgotado';
  if (estoque === 1) return 'Última unidade em estoque';
  if (estoque <= ESTOQUE_BAIXO) return `${estoque} unidades em estoque`;
  return 'Em estoque';
}

export default function ProductDetail() {
  // /produto/torneira-inox-12 (atual) ou /products/12 (links antigos).
  const params = useParams();
  const id = params.id || idDoSlug(params.slug);
  const location = useLocation();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [erro, setErro] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [relacionados, setRelacionados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [compraVisivel, setCompraVisivel] = useState(true);
  const adicionarAoCarrinho = useAddToCart();
  const galeriaRef = useRef(null);
  const compraRef = useRef(null);
  const { user } = useAuth();
  const { settings } = useStoreSettings();

  useDocumentTitle(product?.name || null);

  useEffect(() => {
    if (product?.id) registrarVisto(product.id);
  }, [product?.id]);

  // Endereço antigo ou com o nome desatualizado vira o atual, sem entrada
  // nova no histórico (o servidor faz o mesmo com 301 na primeira carga).
  useEffect(() => {
    // Só com o produto DESTA URL carregado: ao ir de um produto a outro pelo
    // site, o anterior ainda está no estado por um instante, e corrigir a URL
    // com ele mandava o cliente de volta.
    if (!product || String(product.id) !== String(id)) return;
    const canonico = caminhoDoProduto(product);
    if (location.pathname !== canonico) navigate(`${canonico}${location.search}${location.hash}`, { replace: true });
  }, [product, id, location.pathname, location.search, location.hash, navigate]);

  // As buscas mudam so com o `id`. Ficam em useCallback porque fetchReviews
  // tambem e passada aos componentes de avaliacao para recarregar a lista
  // depois de uma avaliacao nova.
  const fetchProduct = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const response = await api.get(`/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      // 404 e "nao existe"; o resto (rede, 500) e falha que vale tentar de
      // novo — antes as duas viravam "Produto não encontrado".
      setProduct(null);
      setErro(error.response?.status === 404 ? 'nao-encontrado' : 'falha');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchProductImages = useCallback(async () => {
    try {
      const response = await api.get(`/products/${id}/images`);
      const images = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setProductImages(images);
    } catch {
      setProductImages([]);
    }
  }, [id]);

  const fetchReviews = useCallback(async () => {
    try {
      setReviewsLoading(true);
      const [reviewsRes, statsRes] = await Promise.all([
        api.get(`/reviews/product/${id}`),
        api.get(`/reviews/product/${id}/stats`)
      ]);
      setReviews(reviewsRes.data?.data || []);
      setReviewStats(statsRes.data || null);
    } catch (error) {
      console.error('Falha ao carregar avaliações:', error);
    } finally {
      setReviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setQuantity(1);
    fetchProduct();
    fetchReviews();
    fetchProductImages();
  }, [fetchProduct, fetchReviews, fetchProductImages]);

  // Relacionados da mesma categoria, os mais vendidos primeiro. Pede um a
  // mais porque o proprio produto pode vir na lista.
  const categoriaId = product?.categoryId;
  const produtoId = product?.id;
  useEffect(() => {
    if (!categoriaId) { setRelacionados([]); return undefined; }
    let ativo = true;
    api.get('/products', { params: { categoryId: categoriaId, limit: RELACIONADOS + 1, sortBy: 'bestsellers' }, semProgresso: true })
      .then((r) => {
        if (!ativo) return;
        const lista = (r.data?.data || []).filter((p) => p.id !== produtoId);
        setRelacionados(lista.slice(0, RELACIONADOS));
      })
      .catch(() => ativo && setRelacionados([]));
    return () => { ativo = false; };
  }, [categoriaId, produtoId]);

  // A barra fixa do celular so aparece depois que o bloco de compra passou
  // para cima da tela. Com os dois visiveis o mesmo botao aparece duas vezes;
  // e antes de chegar nele (bloco abaixo da dobra) a barra cobriria o nome
  // do produto que o cliente ainda nem leu.
  useEffect(() => {
    const alvo = compraRef.current;
    if (!alvo || typeof IntersectionObserver === 'undefined') return undefined;
    // A margem estende a area observada para baixo sem limite: "fora" passa a
    // ser so "acima da tela". Checar boundingClientRect no callback falhava
    // numa rolagem rapida, que leva o bloco de abaixo para acima sem
    // nenhuma mudanca de intersecao — e o callback nem disparava.
    const obs = new IntersectionObserver(
      ([e]) => setCompraVisivel(e.isIntersecting),
      { rootMargin: '0px 0px 100000px 0px' },
    );
    obs.observe(alvo);
    return () => obs.disconnect();
  }, [product]);

  const itensFrete = useMemo(
    () => (product ? [{ productId: product.id, quantity }] : []),
    [product, quantity],
  );

  const handleAddToCart = () => {
    // Visitante tambem compra: o login so e pedido no checkout. O aviso e a
    // animacao ate o carrinho vem do useAddToCart, iguais em toda a loja.
    const foto = galeriaRef.current?.querySelector('.gallery-main img');
    if (adicionarAoCarrinho(product, quantity, foto) > 0) setQuantity(1);
  };

  const compartilhar = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
      } catch {
        // Cancelar o painel de compartilhar tambem cai aqui; nao e erro.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link do produto copiado.');
    } catch {
      toast.error('Não foi possível copiar o link. Copie pela barra de endereço.');
    }
  };

  if (loading) return <ProductDetailSkeleton />;

  if (!product) {
    return (
      <div className="product-detail-page">
        <div className="container">
          {erro === 'falha' ? (
            <EmptyState
              title="Não foi possível carregar o produto"
              tone="error"
              action={<Button onClick={fetchProduct}>Tentar de novo</Button>}
            >
              Verifique sua conexão e tente outra vez.
            </EmptyState>
          ) : (
            <EmptyState
              icon={<MagnifyingGlass size={40} />}
              title="Produto não encontrado"
              action={<Button as={Link} to="/products">Ver todos os produtos</Button>}
            >
              Ele pode ter saído do catálogo. Procure por um parecido na loja.
            </EmptyState>
          )}
        </div>
      </div>
    );
  }

  const estoque = Number(product.stock) || 0;
  const esgotado = estoque <= 0;
  const temAvaliacoes = reviewStats?.totalReviews > 0;
  const trilha = [
    { label: 'Início', to: '/' },
    { label: 'Produtos', to: '/products' },
    ...(product.Category?.name ? [{ label: product.Category.name, to: `/products?categoryId=${product.categoryId}` }] : []),
    { label: product.name },
  ];
  const trustItems = settings.trust_indicators?.length > 0 ? settings.trust_indicators : DEFAULT_TRUST;
  const linkDuvida = whatsappLink(
    settings,
    `Olá! Tenho uma dúvida sobre o produto "${product.name}"${product.sku ? ` (código ${product.sku})` : ''}: ${window.location.href}`,
  );

  return (
    <div className={`product-detail-page${esgotado ? '' : ' has-buy-bar'}`}>
      <div className="container">
        <Breadcrumb items={trilha} />

        <div className="product-detail-layout">
          <div className="product-image-section" ref={galeriaRef}>
            <ProductGallery
              productId={id}
              productName={product.name}
              images={productImages.length > 0
                ? productImages
                : (product.image ? [{ id: 1, imageUrl: product.image, altText: product.name }] : [])}
            />
          </div>

          <div className="product-info-section">
            <div className="product-header">
              {product.Category?.name && (
                <p className="product-category-badge">{product.Category.name}</p>
              )}
              <h1 className="product-name">{product.name}</h1>
              <div className="product-meta">
                {temAvaliacoes && (
                  <a href="#avaliacoes" className="product-meta-rating">
                    <Rating value={reviewStats.averageRating} count={reviewStats.totalReviews} />
                  </a>
                )}
                {product.sku && <span className="product-meta-sku">Código {product.sku}</span>}
                <button type="button" className="product-share" onClick={compartilhar}>
                  <ShareNetwork size={18} aria-hidden="true" /> Compartilhar
                </button>
              </div>
            </div>

            <div className="price-section">
              {product.promoLabel && (
                <p className="price-promo-badge">{product.promoLabel}</p>
              )}
              {/* Mesma regra do card e do checkout (utils/pricing.js), que o
                  servidor espelha no valor cobrado do PIX. */}
              <Price product={product} size="lg" />
            </div>

            <div className="purchase-section" ref={compraRef}>
              <p className={`stock-status${esgotado ? ' is-out' : estoque <= ESTOQUE_BAIXO ? ' is-low' : ''}`}>
                {textoEstoque(estoque)}
              </p>
              {esgotado ? (
                <AvisoDeEstoque productId={product.id} />
              ) : (
                <div className="purchase-row">
                  <QuantityStepper value={quantity} onChange={setQuantity} max={estoque} size="lg" />
                  <Button
                    size="lg"
                    className="purchase-add"
                    onClick={handleAddToCart}
                    iconLeft={<ShoppingCart size={20} />}
                  >
                    Adicionar ao carrinho
                  </Button>
                </div>
              )}
              <a className="purchase-question" href={linkDuvida} target="_blank" rel="noopener noreferrer">
                <WhatsappLogo size={18} aria-hidden="true" /> Tirar dúvida sobre este produto no WhatsApp
              </a>
            </div>

            {!esgotado && <ShippingEstimator items={itensFrete} />}

            <ul className="trust-indicators">
              {trustItems.map((item, idx) => {
                const Icon = ICON_MAP[item.icon] || CheckCircle;
                return (
                  <li className="trust-item" key={idx}>
                    <Icon className="trust-icon" aria-hidden="true" />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="product-details-grid">
          <section className="description-section" aria-labelledby="pd-descricao">
            <h2 id="pd-descricao">Descrição</h2>
            {/* Sem descricao, nada de texto generico ("Produto de alta
                qualidade...") que a loja nao escreveu nem pode garantir. */}
            {product.description && /<[a-z][\s\S]*>/i.test(product.description) ? (
              <div
                className="product-description-html"
                dangerouslySetInnerHTML={{ __html: sanitizeDescriptionHtml(product.description) }}
              />
            ) : (
              <p>{product.description || 'A descrição deste produto ainda não foi cadastrada. Tire dúvidas pelo WhatsApp.'}</p>
            )}
          </section>

          <section className="specs-section" aria-labelledby="pd-ficha">
            <h2 id="pd-ficha">Ficha técnica</h2>
            <dl>
              {product.sku && (
                <div className="spec"><dt>Código</dt><dd>{product.sku}</dd></div>
              )}
              {product.Category?.name && (
                <div className="spec"><dt>Categoria</dt><dd>{product.Category.name}</dd></div>
              )}
              <div className="spec">
                <dt>Disponibilidade</dt>
                <dd className={esgotado ? 'out-of-stock' : 'in-stock'}>{textoEstoque(estoque)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="reviews-section" id="avaliacoes" aria-labelledby="pd-avaliacoes">
          <div className="reviews-header-action">
            <h2 id="pd-avaliacoes">Avaliações dos clientes</h2>
            {user ? (
              <Button variant="secondary" onClick={() => setShowReviewForm(true)}>
                Avaliar este produto
              </Button>
            ) : (
              <p className="reviews-login-hint">
                <Link to="/login" state={{ from: { pathname: location.pathname } }}>Entre na sua conta</Link> para avaliar
              </p>
            )}
          </div>

          {reviewsLoading ? (
            <Spinner label="Carregando avaliações" />
          ) : (
            <ReviewList reviews={reviews} stats={reviewStats || {}} onRefresh={fetchReviews} />
          )}
        </section>

        {relacionados.length > 0 && (
          <section className="related-section" aria-labelledby="pd-relacionados">
            <h2 id="pd-relacionados">Da mesma categoria</h2>
            <div className="related-grid">
              {relacionados.map((p) => (
                <ProductCard key={p.id} product={p} onAddToCart={adicionarAoCarrinho} />
              ))}
            </div>
          </section>
        )}

        <VistosRecentemente excluir={product.id} />

        <ReviewForm
          productId={product.id}
          isOpen={showReviewForm}
          onClose={() => setShowReviewForm(false)}
          onSubmitSuccess={fetchReviews}
        />
      </div>

      {/* Barra de compra do celular: o botao principal fica la em cima,
          depois da galeria, e some ao rolar ate a descricao. */}
      {!esgotado && (
        <div className={`buy-bar${compraVisivel ? '' : ' is-visible'}`} aria-hidden={compraVisivel}>
          <Price product={product} quantity={quantity} size="sm" showInstallments={false} />
          <Button
            onClick={handleAddToCart}
            iconLeft={<ShoppingCart size={18} />}
            tabIndex={compraVisivel ? -1 : undefined}
          >
            Adicionar
          </Button>
        </div>
      )}
    </div>
  );
}
