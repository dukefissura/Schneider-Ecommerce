import React, { memo } from 'react';
import { Link } from 'react-router-dom';

import { useStoreSettings } from '../context/StoreSettingsContext';
import ImageWithFallback from './ImageWithFallback';
import { getOptimizedImageUrl, getResponsiveSizes } from '../utils/imageOptimization';
import './ProductCard.css';
import { Star } from '@phosphor-icons/react';

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const ProductCard = memo(function ProductCard({ product, badge, onAddToCart, priority = false }) {
  const { settings } = useStoreSettings();

  const imageUrl = getOptimizedImageUrl(product.image || '/images/placeholder.png', { width: 420 });
  const reviewCount = product.reviews?.length || product.reviewCount || 0;
  const avgRating = parseFloat(product.averageRating) || 0;
  const filledStars = Math.round(avgRating);
  const price = parseFloat(product.price) || 0;
  const pixDiscountPercent = parseFloat(product.pixDiscountPercent) || settings.pixDiscount || 5;
  const pixPrice = price * (1 - pixDiscountPercent / 100);

  // Use per-product installment settings if set by admin, otherwise fall back to store divider
  let installments, installmentValue, installmentHasFee;
  const productMaxInstallments = product.maxInstallments ? parseInt(product.maxInstallments) : null;
  const productFeePercent = parseFloat(product.installmentFeePercent) || 0;
  if (productMaxInstallments && productMaxInstallments > 1) {
    installments = productMaxInstallments;
    installmentHasFee = productFeePercent > 0;
    if (productFeePercent === 0) {
      installmentValue = (price / installments).toFixed(2);
    } else {
      const r = productFeePercent / 100;
      const pmt = (price * r * Math.pow(1 + r, installments)) / (Math.pow(1 + r, installments) - 1);
      installmentValue = pmt.toFixed(2);
    }
  } else {
    installments = Math.ceil(price / settings.installmentDivider) || 1;
    installmentValue = (price / installments).toFixed(2);
    installmentHasFee = false;
  }

  return (
    <div className="product-card">
      <Link
        to={`/products/${product.id}`}
        className="product-image-wrapper"
      >
        <ImageWithFallback
          src={imageUrl}
          alt={product.name}
          width={420}
          height={420}
          className="product-image"
          sizes={getResponsiveSizes('product-card')}
          // priority: cards da primeira dobra (ex: seção "Destaques") carregam
          // eager para evitar o "flash" de shimmer visto ao rolar a página —
          // antes da otimização de imagens, todos os cards carregavam eager.
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'low'}
        />
        {product.discount && (
          <span className="discount-badge">-{product.discount}%</span>
        )}
        {badge && <span className={badge.className}>{badge.label}</span>}
      </Link>

      <div className="product-info">
        <Link to={`/products/${product.id}`} className="product-category">
          {product.Category?.name || 'Produtos'}
        </Link>

        <Link to={`/products/${product.id}`} className="product-name">
          {product.name}
        </Link>

        {/* Sempre renderiza (visibility, nao display:none) para reservar a
            altura mesmo sem avaliacoes — evita card mais baixo que os demais
            quando sozinho na ultima fileira do grid. Seguro pois a imagem
            tem flex-shrink:0 e nao encolhe mais para compensar. */}
        <div className="product-rating" style={reviewCount === 0 ? { visibility: 'hidden' } : undefined}>
          <span className="stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} size={13} weight={i < filledStars ? 'fill' : 'regular'} style={{ color: i < filledStars ? '#f59e0b' : '#d1d5db' }} />
            ))}
          </span>
          <span className="rating-text">{reviewCount} avaliações</span>
        </div>

        <div className="product-price">
          <div className="price-row">
            <span className="price-main">{formatCurrency(price)}</span>
            {product.discount && (
              <span className="price-old">{formatCurrency(price * (1 + product.discount / 100))}</span>
            )}
          </div>
          <span className="price-installment">
            Em até {installments}x de R${installmentValue} {installmentHasFee ? `(com ${productFeePercent}% a.m.)` : 'sem juros'}
          </span>
          <span className="price-pix">
            {formatCurrency(pixPrice)} no PIX ({pixDiscountPercent}% off)
          </span>
        </div>

        <button
          className="btn-add-cart"
          onClick={() => onAddToCart(product)}
        >
          <span className="btn-cart-text-full">Adicionar ao Carrinho</span>
          <span className="btn-cart-text-short">+ Carrinho</span>
        </button>
      </div>
    </div>
  );
});

export default ProductCard;
