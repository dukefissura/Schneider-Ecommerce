import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { pixPercentFor, pixPriceFor, installmentPlanFor } from '../utils/pricing';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';

import ReviewList from '../components/ReviewList';
import ReviewForm from '../components/ReviewForm';
import ProductGallery from '../components/ProductGallery';
import ShippingEstimator from '../components/ShippingEstimator';
import './ProductDetail.css';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowsLeftRight,
  CheckCircle,
  Lock,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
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

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [cartFeedback, setCartFeedback] = useState('');
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  // As três buscas mudam só com o `id`. Ficam em useCallback porque
  // fetchReviews também é passada aos componentes de avaliação para recarregar
  // a lista depois de uma avaliação nova.
  const fetchProduct = useCallback(async () => {
    try {
      const response = await api.get(`/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      console.error('Failed to fetch product:', error);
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
      
      if (reviewsRes.data?.data) {
        setReviews(reviewsRes.data.data);
      }
      if (statsRes.data) {
        setReviewStats(statsRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setReviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProduct();
    fetchReviews();
    fetchProductImages();
  }, [fetchProduct, fetchReviews, fetchProductImages]);

  const handleAddToCart = () => {
    // Visitante tambem compra: o login so e pedido no checkout.
    const adicionados = addToCart(product, quantity);
    setCartFeedback(adicionados > 0
      ? `${adicionados}x ${product.name} adicionado ao carrinho`
      : 'Você já tem todo o estoque deste produto no carrinho');
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setCartFeedback(''), 2200);
    setQuantity(1);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Number(value || 0));
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={`star ${i <= rating ? 'filled' : ''}`}>
          ★
        </span>
      );
    }
    return stars;
  };

  if (loading) return (
    <div className="loading" style={{ height: '400px' }}>
      <div className="spinner"></div>
    </div>
  );

  if (!product) return (
    <div className="container" style={{ padding: '40px 0', textAlign: 'center' }}>
      <h2>Produto não encontrado</h2>
      <Link to="/products" className="btn-primary">Voltar ao catálogo</Link>
    </div>
  );

  const maxQuantity = product.stock || 100;

  return (
    <div className="product-detail-page">
      <div className="container">
        {/* Breadcrumb */}
        <Link to="/products" className="breadcrumb-back">
          <ArrowLeft /> Voltar ao catálogo
        </Link>

        {/* Product Info */}
        <div className="product-detail-layout">
          {/* Image Gallery */}
          <div className="product-image-section">
            <ProductGallery 
              productId={id} 
              images={Array.isArray(productImages) && productImages.length > 0
                ? productImages
                : (product?.image ? [{ id: 1, imageUrl: product.image, altText: product.name }] : [])}
            />
          </div>

          {/* Info */}
          <div className="product-info-section">
            <div className="product-header">
              {product.Category?.name && (
                <div className="product-category-badge">
                  {product.Category.name}
                </div>
              )}
              <h1 className="product-name">{product.name}</h1>
            </div>

            {/* Rating */}
            {reviewStats && reviewStats.totalReviews > 0 && (
              <div className="rating-section">
                <div className="rating-stars">
                  {renderStars(Math.round(reviewStats.averageRating))}
                </div>
                <span className="rating-value">
                  {parseFloat(reviewStats.averageRating).toFixed(1)}
                </span>
                <span className="rating-divider">·</span>
                <span className="rating-count">
                  {reviewStats.totalReviews} avaliações
                </span>
                {user && (
                  <button className="rating-write-link" onClick={() => setShowReviewForm(true)}>
                    Avaliar produto
                  </button>
                )}
              </div>
            )}

            {/* Price */}
            <div className="price-section">
              {(() => {
                const price = parseFloat(product.price) || 0;

                // Regra unica, compartilhada com o card e o checkout
                // (utils/pricing.js). O servidor aplica a mesma conta ao
                // valor cobrado no PIX.
                const pixDiscountPercent = pixPercentFor(product, settings.pixDiscount);
                const discountedPrice = pixPriceFor(price, pixDiscountPercent);
                const {
                  count: installments,
                  value: installmentValue,
                  feePercent,
                } = installmentPlanFor(product, price, settings);

                const compareAt = parseFloat(product.compareAtPrice) > 0 ? parseFloat(product.compareAtPrice) : null;

                // Hierarquia: cada valor aparece UMA vez.
                // Antes, R$ price saía riscado logo acima do preço PIX e de
                // novo na linha de parcelamento — tres numeros riscados
                // competindo. Agora: preco PIX em destaque, preco cheio como
                // referencia secundaria, e "De" so quando ha comparativo real.
                const temParcelamento = installments > 1;

                return (
                  <>
                    {product.promoLabel && (
                      <div className="price-promo-badge">{product.promoLabel}</div>
                    )}

                    {/* Sem desconto configurado o preco PIX e o preco cheio:
                        nao ha vantagem a anunciar. */}
                    <div className="price-current">{formatCurrency(discountedPrice)}</div>
                    {pixDiscountPercent > 0 && (
                      <div className="price-pix-note">
                        à vista no PIX · {pixDiscountPercent}% de desconto
                      </div>
                    )}

                    <div className="price-secondary">
                      <span className="price-full">R$ {price.toFixed(2)}</span> no cartão
                      {temParcelamento && (
                        <>
                          {' '}em até <strong>{installments}x de R$ {installmentValue.toFixed(2)}</strong>
                          {feePercent > 0 ? ` (${feePercent}% a.m.)` : ' sem juros'}
                        </>
                      )}
                    </div>

                    {compareAt && compareAt > price && (
                      <div className="price-compare">
                        De <s>R$ {compareAt.toFixed(2)}</s>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Description */}
            <div className="description-section">
              <h3>Descrição</h3>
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
            </div>

            {/* Specs — linha de dados, não dois cards */}
            <dl className="specs-section">
              <div className="spec">
                <dt className="spec-label">SKU</dt>
                <dd className="spec-value">{product.sku}</dd>
              </div>
              <div className="spec">
                <dt className="spec-label">Estoque</dt>
                <dd className={`spec-value ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                  {product.stock > 0 ? `${product.stock} unidades` : 'Fora de estoque'}
                </dd>
              </div>
            </dl>

            {/* Quantity & Add to Cart */}
            <div className="purchase-section">
              <div className="quantity-row">
                <label className="quantity-label" htmlFor="quantity">Quantidade:</label>
                <div className="quantity-input">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="qty-btn"
                    disabled={quantity <= 1}
                    aria-label="Diminuir quantidade"
                  >−</button>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={maxQuantity}
                    value={quantity}
                    onChange={e => setQuantity(Math.min(maxQuantity, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                    aria-label="Quantidade"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                    className="qty-btn"
                    disabled={quantity >= maxQuantity}
                    title={quantity >= maxQuantity ? 'Quantidade máxima em estoque atingida' : 'Adicionar unidade'}
                    aria-label="Aumentar quantidade"
                  >+</button>
                </div>
              </div>

              {product.stock === 0 ? (
                <div className="btn-out-of-stock">Esgotado</div>
              ) : (
                <button onClick={handleAddToCart} className="btn-add-cart">
                  <ShoppingCart aria-hidden="true" /> Adicionar ao carrinho
                </button>
              )}
            </div>

            {/* Feedback */}
            {cartFeedback && (
              <div className="cart-feedback" role="status">
                {cartFeedback}
              </div>
            )}

            {product.stock > 0 && (
              <ShippingEstimator items={[{ productId: product.id, quantity }]} />
            )}

            {/* Trust Indicators */}
            {(() => {
              const DEFAULT_TRUST = [
                // Sem promessa de frete gratis enquanto o limite nao for
                // definido: o pedido cobra o preco cheio do metodo escolhido,
                // entao qualquer valor aqui e anuncio que a loja nao cumpre.
                { icon: 'truck',    text: 'Entrega ou retirada na loja' },
                { icon: 'lock',     text: 'Pagamento pelo Mercado Pago' },
                { icon: 'check',    text: 'Garantia legal de 90 dias' },
                { icon: 'exchange', text: 'Desistência em até 7 dias na compra online' },
              ];
              const ICON_MAP = {
                truck:    Truck,
                lock:     Lock,
                check:    CheckCircle,
                exchange: ArrowsLeftRight,
                star:     Star,
                tag:      Tag,
                shield:   ShieldCheck,
                undo:     ArrowCounterClockwise,
              };
              const items = (settings.trust_indicators && settings.trust_indicators.length > 0)
                ? settings.trust_indicators
                : DEFAULT_TRUST;
              return (
                <div className="trust-indicators">
                  {items.map((item, idx) => {
                    const Icon = ICON_MAP[item.icon] || CheckCircle;
                    return (
                      <div className="trust-item" key={idx}>
                        <Icon className="trust-icon" />
                        <span>{item.text}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Reviews Section */}
        <div className="reviews-section">
          <div className="reviews-header-action">
            <h2>Avaliações dos clientes</h2>
            {user ? (
              <button className="btn-primary" onClick={() => setShowReviewForm(true)}>
                Deixe uma Avaliação
              </button>
            ) : (
              <p style={{ color: '#888', fontSize: 14 }}>
                <Link to="/login">Faça login</Link> para avaliar
              </p>
            )}
          </div>

          {reviewsLoading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : (
            <ReviewList 
              productId={id}
              reviews={reviews}
              onRefresh={fetchReviews}
            />
          )}
        </div>

        {/* Review Form Modal */}
        <ReviewForm 
          isOpen={showReviewForm}
          onClose={() => setShowReviewForm(false)}
          onSubmitSuccess={fetchReviews}
        />
      </div>
    </div>
  );
}

