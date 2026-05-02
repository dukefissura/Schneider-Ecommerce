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
  const reviewCount = product.reviews?.length || product.reviewCount || 0;
  const avgRating = parseFloat(product.averageRating) || 0;
  const filledStars = Math.round(avgRating);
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
        <img
          src={hovered && secondImageUrl ? secondImageUrl : imageUrl}
          alt={product.name}
          className="product-image"
          onError={e => { e.target.src = '/images/placeholder.png'; }}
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

        {reviewCount > 0 && (
          <div className="product-rating">
            <span className="stars">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} style={{ color: i < filledStars ? '#f59e0b' : '#d1d5db' }}>&#9733;</span>
              ))}
            </span>
            <span className="rating-text">{reviewCount} avaliações</span>
          </div>
        )}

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
