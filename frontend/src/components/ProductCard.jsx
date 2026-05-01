import React, { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import ImageWithFallback from './ImageWithFallback';
import './ProductCard.css';

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const ProductCard = memo(function ProductCard({ product, badge, onAddToCart }) {
  const { settings } = useStoreSettings();
  const [hovered, setHovered] = useState(false);
  const imageUrl = product.ProductImages?.[0]?.imageUrl || product.ProductImages?.[0]?.image_url || product.image;
  const secondImageUrl = product.ProductImages?.[1]?.imageUrl || product.ProductImages?.[1]?.image_url || null;
  const reviewCount = product.reviews?.length || 0;
  const price = parseFloat(product.price) || 0;
  const installments = Math.ceil(price / settings.installmentDivider) || 1;
  const installmentValue = (price / installments).toFixed(2);
  const pixDiscountPercent = settings.pixDiscount || 5;

  return (
    <div className="product-card">
      <Link
        to={`/products/${product.id}`}
        className="product-image-wrapper"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <ImageWithFallback
          src={imageUrl}
          alt={product.name}
          width={150}
          height={150}
          className={`product-image product-image-primary${hovered && secondImageUrl ? ' hidden' : ''}`}
        />
        {secondImageUrl && (
          <ImageWithFallback
            src={secondImageUrl}
            alt={product.name}
            width={150}
            height={150}
            className={`product-image product-image-secondary${hovered ? ' visible' : ''}`}
          />
        )}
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

        <div className="product-rating">
          <span className="stars">★★★★★</span>
          <span className="rating-text">{reviewCount} avaliações</span>
        </div>

        <div className="product-price">
          <span className="price-label">No PIX ({pixDiscountPercent}%)</span>
          <span className="price-main">{formatCurrency(price * (1 - pixDiscountPercent / 100))}</span>
          <span className="price-original">{formatCurrency(price)}</span>
          <span className="price-installment">
            Em até {installments}x de R${installmentValue} sem juros
          </span>
        </div>

        <button
          className="btn-add-cart"
          onClick={() => onAddToCart(product)}
        >
          Adicionar ao Carrinho
        </button>
      </div>
    </div>
  );
});

export default ProductCard;
